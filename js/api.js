/* MWA · слой данных. Работает в двух режимах:
   server — настоящее общее голосование (запущен server.js)
   local  — демо: голоса хранятся в браузере, результаты примерные */
(function () {
  const D = window.MWA_DATA;
  const LS = 'mwa_v1_';
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(LS + k)); return v == null ? d : v; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {} };

  // Версия данных сменилась — забываем старые голоса и выдаём новый идентификатор
  if (get('ver', null) !== D.config.dataVersion) {
    try { Object.keys(localStorage).filter(k => k.startsWith(LS)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    set('ver', D.config.dataVersion);
  }
  let voter = get('voter', null);
  if (!voter) {
    voter = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : 'v' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    set('voter', voter);
  }

  const closed = () => D.config.closed || (D.config.deadline && Date.now() > new Date(D.config.deadline).getTime());

  /* ---------- демо-данные (детерминированные) ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function demoResults(my) {
    const ids = D.people.map(p => p.id);
    const cats = {};
    for (const n of D.nominations) {
      const r = rng(n.id * 7919 + 13);
      const map = new Map();
      const add = (choice, cnt) => { const k = D.keyOf(n.id, choice); const e = map.get(k) || { choice, count: 0 }; e.count += cnt; map.set(k, e); };
      const pool = ids.filter(i => !n.filter || D.byId[n.id].filter === undefined || D.people.find(p => p.id === i).gender === n.filter);
      const shuffled = [...pool].sort(() => r() - .5);
      if (n.type === 'person') shuffled.slice(0, 9).forEach((id, i) => add({ ids: [id] }, Math.round(34 / (i + 1.4) + r() * 4)));
      if (n.type === 'pair') { for (let i = 0; i < 6; i++) add({ ids: [shuffled[i * 2], shuffled[i * 2 + 1]] }, Math.round(30 / (i + 1.3) + r() * 3)); }
      if (n.type === 'group') {
        for (let i = 0; i < 4; i++) add({ ids: shuffled.slice(i, i + 3 + (i % 2)) }, Math.round(26 / (i + 1.2) + r() * 3));
        add({ text: 'Задние парты' }, 9);
      }
      if (n.type === 'text') [['Марина Ивановна', 31], ['Алексей Петрович', 22], ['Ольга Сергеевна', 14], ['Физрук', 9]].forEach(([t, c]) => add({ text: t }, c));
      if (n.type === 'custom') [['Самый громкий смех', 0], ['Мастер отмазок', 1], ['Душа компании', 2], ['Вечно опаздывает', 3], ['Лучший стиль', 4]].forEach(([t, i]) => add({ title: t, ids: [shuffled[i]] }, Math.round(20 / (i + 1.2) + r() * 3)));
      // мои голоса добавляем сверху
      if (my[n.id]) add(my[n.id], 1);
      const items = [...map.values()].sort((a, b) => b.count - a.count);
      cats[n.id] = { total: items.reduce((s, e) => s + e.count, 0), items };
    }
    return { total: 87 + (Object.keys(my).length ? 1 : 0), cats, demo: true };
  }

  /* ---------- транспорт ---------- */
  const post = async (url, payload, headers = {}) => {
    const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload), cache: 'no-store', redirect: 'follow' });
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok || (j && j.error)) {
      let m = (j && j.error) || 'Не удалось отправить. Попробуй ещё раз';
      // сообщения старой версии скрипта в Google Таблице — владельцу сайта надо обновить скрипт (см. README)
      if (/Такого завоза нет|Неизвестное действие/.test(m)) { console.error('MWA: скрипт в Google Таблице устарел — вставь свежий backend/google-apps-script.gs и опубликуй новую версию'); m = 'Сервер обновляется. Попробуй чуть позже или напиши организаторам'; }
      throw new Error(m);
    }
    return j || {};
  };
  const mkId = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

  const api = {
    mode: 'local',   // local — демо в браузере; remote — Google Таблица; server — свой Node-сервер
    voter,
    get closed() { return !!closed(); },

    async rpc(a, data = {}) {
      if (this.mode === 'remote') return post(D.config.backend, { a, voter, ver: D.config.dataVersion, ...data }, { 'content-type': 'text/plain;charset=utf-8' });
      const routes = { vote: 'api/vote', propose: 'api/propose' };
      if (routes[a]) return post(routes[a], data, { 'content-type': 'application/json', 'x-voter': voter });
      const r = await fetch('api/' + a, { headers: { 'x-voter': voter }, cache: 'no-store' });
      if (!r.ok) throw new Error('Сервер не ответил');
      return r.json();
    },

    async init() {
      if (D.config.backend) {
        try {
          const j = await Promise.race([post(D.config.backend, { a: 'ping' }, { 'content-type': 'text/plain;charset=utf-8' }), new Promise((_, no) => setTimeout(no, 9000))]);
          if (j && j.mwa) {
            this.mode = 'remote';
            if ((j.v || 0) < (D.config.scriptVersion || 0)) console.warn('MWA: скрипт в Google Таблице старой версии (' + (j.v || 1) + '), нужна ' + D.config.scriptVersion + '. Обнови его: README, раздел «Обновить скрипт».');
            else if (j.lists && j.lists !== D.listsSignature()) console.warn('MWA: списки кандидатов на сайте и в скрипте Google различаются. Обнови скрипт: README, раздел «Обновить скрипт».');
            return this.mode;
          }
        } catch (e) { /* дальше пробуем остальное */ }
      }
      try {
        const r = await fetch('api/ping', { cache: 'no-store' });
        if (r.ok) { const j = await r.json(); if (j && j.mwa) this.mode = 'server'; }
      } catch (e) { /* демо-режим */ }
      return this.mode;
    },

    stale: [],   // номинации, где голос сброшен из-за обновлённого списка кандидатов (сообщает скрипт)

    async myVotes() {
      if (this.mode !== 'local') {
        try { const j = await this.rpc('me'); this.stale = j.stale || []; set('my', j.votes || {}); return j.votes || {}; } catch (e) {}
      }
      return get('my', {});
    },

    async vote(cat, choice) {
      if (closed()) throw new Error('Голосование уже закрыто');
      const clean = D.sanitize(cat, choice);
      if (!clean) throw new Error('Проверь выбор — что-то не так');
      if (this.mode !== 'local') {
        const j = await this.rpc('vote', { cat, choice: clean, label: D.labelOf(cat, clean), title: D.byId[cat].title });
        if (j.choice) Object.assign(clean, j.choice);
      }
      const my = get('my', {}); my[cat] = clean; set('my', my);
      return clean;
    },

    /** Предложенные «завозы». */
    async events() {
      if (this.mode !== 'local') { const j = await this.rpc('events'); return j.events || []; }
      return get('events', []);
    },
    async propose(text) {
      const t = D.clean(text, 120);
      if (t.length < 5) throw new Error('Опиши событие чуть подробнее');
      if (closed()) throw new Error('Приём предложений закрыт');
      if (this.mode !== 'local') { const j = await this.rpc('propose', { text: t }); return j.event; }
      const list = get('events', []);
      const lc = x => x.toLowerCase().replace(/ё/g, 'е');
      const dup = list.find(e => lc(e.text) === lc(t));
      if (dup) return dup;
      const ev = { id: mkId(), text: t }; list.push(ev); set('events', list); return ev;
    },

    async results() {
      if (this.mode === 'server') {
        const r = await fetch('api/results', { headers: { 'x-voter': voter }, cache: 'no-store' });
        if (!r.ok) throw new Error('Результаты недоступны');
        return r.json();
      }
      if (!D.config.demoSeed) return { total: Object.keys(get('my', {})).length ? 1 : 0, cats: {} };
      return demoResults(get('my', {}));
    },
  };
  window.MWA_API = api;
})();
