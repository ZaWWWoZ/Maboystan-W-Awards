#!/usr/bin/env node
/* MWA · сервер голосования. Без зависимостей: только Node.js 18+.
   Запуск:  node server.js
   Переменные окружения:
     PORT        порт (по умолчанию 3000)
     ADMIN_KEY   секрет для /api/admin/* (если пусто — админка выключена)
     DATA_DIR    папка для votes.json (по умолчанию ./data)
     MAX_PER_IP  сколько разных голосующих может быть с одного IP (по умолчанию 40)
*/
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const D = require('./js/data.js');

const PORT = +process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const FILE = path.join(DATA_DIR, 'votes.json');
const ADMIN_KEY = process.env.ADMIN_KEY || '';
const MAX_PER_IP = +process.env.MAX_PER_IP || 40;
const SALT = crypto.createHash('sha256').update(ADMIN_KEY + ROOT).digest('hex').slice(0, 16);

/* ---------- хранилище ---------- */
fs.mkdirSync(DATA_DIR, { recursive: true });
let db = { voters: {}, events: [] };
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (!db.voters) db.voters = {}; if (!db.events) db.events = []; } catch (e) {}
// Версия данных поменялась (D.config.dataVersion) — начинаем с чистого листа, старый файл остаётся в резерве
if (db.version !== D.config.dataVersion) {
  if (Object.keys(db.voters).length) {
    try { fs.copyFileSync(FILE, path.join(DATA_DIR, 'votes.backup-' + Date.now() + '.json')); } catch (e) {}
  }
  db = { voters: {}, events: [], version: D.config.dataVersion };
  try { fs.writeFileSync(FILE, JSON.stringify(db)); } catch (e) {}
}

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = FILE + '.tmp';
    fs.writeFile(tmp, JSON.stringify(db), err => { if (!err) fs.rename(tmp, FILE, () => {}); });
  }, 150);
}
process.on('SIGINT', () => { try { fs.writeFileSync(FILE, JSON.stringify(db)); } catch (e) {} process.exit(0); });
process.on('SIGTERM', () => { try { fs.writeFileSync(FILE, JSON.stringify(db)); } catch (e) {} process.exit(0); });

/* ---------- утилиты ---------- */
const ipOf = req => {
  const x = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return crypto.createHash('sha256').update(SALT + (x || req.socket.remoteAddress || '')).digest('hex').slice(0, 16);
};
const validVoter = v => typeof v === 'string' && /^[\w-]{8,64}$/.test(v);
const closed = () => D.config.deadline && Date.now() > new Date(D.config.deadline).getTime();

const hits = new Map();
function limited(ip, max = 40, windowMs = 60000) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < windowMs);
  arr.push(now); hits.set(ip, arr);
  return arr.length > max;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some(t => now - t < 60000)) hits.delete(k); }, 60000).unref();

function send(res, code, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(code, {
    'content-type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...headers,
  });
  res.end(isObj ? JSON.stringify(body) : body);
}

function readBody(req, limit = 4096) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

/* ---------- подсчёт ---------- */
function aggregate(onlyCats /* Set | null */) {
  const out = {};
  for (const n of D.nominations) {
    if (onlyCats && !onlyCats.has(String(n.id))) continue;
    out[n.id] = new Map();
  }
  for (const v of Object.values(db.voters)) {
    for (const [cat, rec] of Object.entries(v.votes || {})) {
      const m = out[cat]; if (!m) continue;
      const k = D.keyOf(+cat, rec.choice);
      const e = m.get(k);
      if (e) e.count++; else m.set(k, { choice: rec.choice, count: 1 });
    }
  }
  const cats = {};
  for (const [cat, m] of Object.entries(out)) {
    const items = [...m.values()].sort((a, b) => b.count - a.count).slice(0, 25);
    cats[cat] = { total: [...m.values()].reduce((s, e) => s + e.count, 0), items };
  }
  return cats;
}

const isAdmin = url => ADMIN_KEY && url.searchParams.get('key') === ADMIN_KEY;

/* ---------- API ---------- */
async function handleApi(req, res, url) {
  const route = url.pathname;
  const ip = ipOf(req);

  if (route === '/api/ping') return send(res, 200, { mwa: true, year: D.config.year });

  if (route === '/api/me' && req.method === 'GET') {
    const id = req.headers['x-voter'];
    if (!validVoter(id)) return send(res, 400, { error: 'bad voter' });
    const v = db.voters[id];
    const votes = {};
    if (v) for (const [c, r] of Object.entries(v.votes)) votes[c] = r.choice;
    return send(res, 200, { votes });
  }

  if (route === '/api/vote' && req.method === 'POST') {
    if (limited(ip, 60)) return send(res, 429, { error: 'Слишком часто. Подожди минутку.' });
    if (closed()) return send(res, 403, { error: 'Голосование закрыто' });
    const id = req.headers['x-voter'];
    if (!validVoter(id)) return send(res, 400, { error: 'Не удалось определить голосующего' });
    let body;
    try { body = await readBody(req); } catch (e) { return send(res, 400, { error: 'Некорректный запрос' }); }
    const cat = +body.cat;
    const choice = D.sanitize(cat, body.choice);
    if (!choice) return send(res, 400, { error: 'Проверь выбор' });
    if (choice.event) {
      const ev = db.events.find(e => e.id === choice.event);
      if (!ev) return send(res, 400, { error: 'Такого завоза нет' });
      choice.text = ev.text;
    }

    let v = db.voters[id];
    if (!v) {
      const sameIp = Object.values(db.voters).filter(x => x.ip === ip).length;
      if (sameIp >= MAX_PER_IP) return send(res, 429, { error: 'С этой сети уже проголосовало слишком много людей' });
      v = db.voters[id] = { ip, created: Date.now(), votes: {} };
    }
    v.votes[cat] = { choice, at: Date.now() };
    save();
    return send(res, 200, { ok: true });
  }

  if (route === '/api/events' && req.method === 'GET') {
    return send(res, 200, { events: db.events.slice(-300).map(e => ({ id: e.id, text: e.text })) });
  }

  if (route === '/api/propose' && req.method === 'POST') {
    if (limited(ip, 12)) return send(res, 429, { error: 'Слишком часто. Подожди минутку.' });
    if (closed()) return send(res, 403, { error: 'Приём предложений закрыт' });
    const voter = req.headers['x-voter'];
    if (!validVoter(voter)) return send(res, 400, { error: 'Не удалось определить автора' });
    let body;
    try { body = await readBody(req); } catch (e) { return send(res, 400, { error: 'Некорректный запрос' }); }
    const text = D.clean(body.text, 120);
    if (text.length < 5) return send(res, 400, { error: 'Опиши событие чуть подробнее' });
    const lc = x => x.toLowerCase().replace(/ё/g, 'е');
    let ev = db.events.find(e => lc(e.text) === lc(text));
    if (!ev) {
      if (db.events.filter(e => e.by === voter).length >= 5) return send(res, 429, { error: 'Можно предложить не больше 5 завозов' });
      ev = { id: crypto.randomBytes(4).toString('hex'), text, by: voter.slice(0, 8), at: Date.now() };
      db.events.push(ev); save();
    }
    return send(res, 200, { event: { id: ev.id, text: ev.text } });
  }

  if (route === '/api/results' && req.method === 'GET') {
    const mode = D.config.resultsMode;
    const total = Object.keys(db.voters).length;
    if (mode === 'open') return send(res, 200, { total, cats: aggregate(null) });
    if (mode === 'after-vote') {
      const v = db.voters[req.headers['x-voter']];
      const mine = new Set(v ? Object.keys(v.votes) : []);
      return send(res, 200, { total, cats: aggregate(mine) });
    }
    return send(res, 200, { total, cats: {} });
  }

  /* админка */
  if (route.startsWith('/api/admin/')) {
    if (!isAdmin(url)) return send(res, 403, { error: 'forbidden' });
    if (route === '/api/admin/results') return send(res, 200, { total: Object.keys(db.voters).length, cats: aggregate(null), events: db.events });
    if (route === '/api/admin/export.csv') {
      const esc = s => '"' + String(s).replace(/"/g, '""') + '"';
      const rows = [['voter', 'category', 'choice', 'time']];
      for (const [id, v] of Object.entries(db.voters)) {
        for (const [cat, r] of Object.entries(v.votes)) {
          const c = r.choice;
          const label = D.labelOf(+cat, c);
          rows.push([id.slice(0, 8), D.byId[cat].title, label, new Date(r.at).toISOString()]);
        }
      }
      return send(res, 200, '﻿' + rows.map(r => r.map(esc).join(',')).join('\n'),
        { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="mwa-votes.csv"' });
    }
    return send(res, 404, { error: 'not found' });
  }
  return send(res, 404, { error: 'not found' });
}

/* ---------- статика ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const PUBLIC = ['css', 'js', 'assets'];

function serveStatic(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (p === '/' || p === '') p = '/index.html';
  const parts = p.split('/').filter(Boolean);
  const allowed = p === '/index.html' || PUBLIC.includes(parts[0]);
  const file = path.normalize(path.join(ROOT, p));
  if (!allowed || !file.startsWith(ROOT + path.sep)) return send(res, 404, 'Not found');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    const ext = path.extname(file).toLowerCase();
    const immutable = parts[0] === 'assets';
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream',
      'cache-control': immutable ? 'public, max-age=604800' : 'no-cache',
      'x-content-type-options': 'nosniff',
    });
    fs.createReadStream(file).pipe(res);
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url).catch(() => send(res, 500, { error: 'server error' }));
  } else if (req.method === 'GET' || req.method === 'HEAD') {
    serveStatic(req, res, url);
  } else send(res, 405, 'Method not allowed');
}).listen(PORT, () => {
  console.log(`\n  MWA · Maboystan W-Awards\n  → http://localhost:${PORT}\n  голосов сохранено: ${Object.keys(db.voters).length}\n`);
});
