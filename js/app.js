/* ============================================================
   MWA · Maboystan W-Awards — интерфейс (SPA без сборки)
   ============================================================ */
(function () {
  'use strict';
  const D = window.MWA_DATA, api = window.MWA_API, fx = window.MWA_FX;
  const { people, nominations, config } = D;
  const P = Object.fromEntries(people.map(p => [p.id, p]));
  const N = D.byId;
  const COUPLE = Object.fromEntries(D.couples.map(x => [x.id, x]));
  const COMPANY = Object.fromEntries(D.companies.map(x => [x.id, x]));
  const TOTAL = nominations.length;

  /* ---------- утилиты ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v; // только статичная разметка иконок
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(kid));
    }
    return el;
  }
  const $ = (s, r = document) => r.querySelector(s);
  const pad = n => String(n).padStart(2, '0');
  const plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; return f[a > 10 && a < 20 ? 2 : b > 1 && b < 5 ? 1 : b === 1 ? 0 : 2]; };
  const votesWord = n => `${n} ${plural(n, ['голос', 'голоса', 'голосов'])}`;
  const cap = s => { s = String(s == null ? '' : s); return s.charAt(0).toUpperCase() + s.slice(1); };

  const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
  const ICO = {
    bolt: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
    sparkle: svg('<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z"/><path d="M19 17v4M17 19h4"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5"/>'),
    smile: svg('<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.8 2.4 2.6 4 2.6s3-.8 4-2.6M9 9.5h.01M15 9.5h.01"/>'),
    heart: svg('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>'),
    book: svg('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 5.5v16M9 8h7"/>'),
    sheetok: svg('<path d="M6 3h9l4 4v14H6z"/><path d="m9 14 2.2 2.2L15.5 12"/>'),
    sheetx: svg('<path d="M6 3h9l4 4v14H6z"/><path d="m9.5 11.5 5 5m0-5-5 5"/>'),
    users: svg('<circle cx="9" cy="8" r="3.4"/><circle cx="17" cy="9.5" r="2.6"/><path d="M2.5 20c.8-3.8 3.2-5.6 6.5-5.6s5.7 1.8 6.5 5.6M16 14.6c2.8-.2 4.8 1.2 5.5 4.4"/>'),
    crown: svg('<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>'),
    tiara: svg('<path d="m3 9 4.5 3L12 4l4.5 8L21 9l-2 10H5z"/><circle cx="12" cy="14" r="1.4"/>'),
    glasses: svg('<circle cx="6.5" cy="14" r="3.5"/><circle cx="17.5" cy="14" r="3.5"/><path d="M10 14h4M3 14l1.5-6M21 14l-1.5-6"/>'),
    alert: svg('<path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.5h.01"/>'),
    swap: svg('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
    plus: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>'),
    arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 'class="arr"'),
    back: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    fwd: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    lock: svg('<rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    trophy: svg('<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.2 4.6 3.6 5M16 6h3.5c0 3-1.2 4.6-3.6 5M12 13v4M8.5 20h7M10 17h4"/>'),
    home: svg('<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5"/>'),
    grid: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>'),
    close: svg('<path d="m6 6 12 12M18 6 6 18"/>'),
    play: svg('<path d="M7 4.5v15l12-7.5z"/>'),
    sound: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),
    mute: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/>'),
  };
  const icon = (name, cls = '') => h('span', { class: cls, html: ICO[name] || '' });

  /* ---------- состояние ---------- */
  const S = { my: {}, timers: [], idx: 0 };
  const votedCount = () => Object.keys(S.my).length;
  const firstUnvoted = (from = 0) => {
    for (let i = 1; i <= TOTAL; i++) { const id = ((from + i - 1) % TOTAL) + 1; if (!S.my[id]) return id; }
    return null;
  };
  /* ---------- общие кусочки ---------- */
  /** Вырезанный человек на студийном тайле. */
  function cut(p, opts = {}) {
    const extra = p.full && p.full !== p.name ? p.full.replace(p.name, '').trim() : '';
    return h('div', { class: 'cut' + (opts.cls ? ' ' + opts.cls : '') },
      h('img', { src: p.photo, alt: p.name, loading: opts.eager ? 'eager' : 'lazy', decoding: 'async' }),
      opts.name ? h('div', { class: 'nm' }, p.name, extra ? h('small', {}, extra) : null) : null);
  }
  const av = p => h('div', { class: 'av' }, h('img', { src: p.photo, alt: '', loading: 'lazy' }));

  /** Кто изображён в выборе: люди, пара или компания (у всех есть photo и name). */
  function entries(c) {
    if (!c) return [];
    if (c.ids && c.ids.length) return c.ids.map(i => P[i]).filter(Boolean);
    if (c.couple && COUPLE[c.couple]) return [COUPLE[c.couple]];
    if (c.company && COMPANY[c.company]) return [COMPANY[c.company]];
    return [];
  }
  function labelOf(n, c) {
    if (n.type === 'person') return P[c.ids[0]].name;
    if (n.type === 'couple') return COUPLE[c.couple].short;
    if (n.type === 'group') return c.company ? COMPANY[c.company].name : c.ids ? c.ids.map(i => P[i].short).join(' · ') : cap(c.text);
    if (n.type === 'text') return cap(c.text);
    if (n.type === 'event') return cap(c.text);
    if (n.type === 'custom') return `«${cap(c.title)}» — ${P[c.ids[0]].short}`;
    return '';
  }
  function subOf(n, c) {
    if (n.type === 'person' && P[c.ids[0]].full) return P[c.ids[0]].full;
    if (n.type === 'couple') return 'Пара года';
    if (n.type === 'group') return c.ids ? `Компания из ${c.ids.length}` : 'Своя компания';
    if (n.type === 'text') return 'Учитель';
    if (n.type === 'event') return 'Завоз года';
    if (n.type === 'custom') return 'Номинация от зрителей';
    return '';
  }
  const avatars = c => { const e = c && c.company ? COMPANY[c.company].members.map(i => P[i]) : entries(c); return e.length ? h('div', { class: 'stackav' }, e.slice(0, 3).map(av)) : null; };

  function toast(msg, kind) {
    const t = h('div', { class: 'toast ' + (kind || '') }, msg);
    $('#toasts').append(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
  }
  const lockBody = () => document.body.classList.toggle('lock', !$('#sheet').hidden);
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#sheet').hidden) closePicker();
  });

  /* ---------- музыка (стартует после первого касания — так требуют браузеры) ---------- */
  const music = (() => {
    const a = new Audio('assets/music/theme.mp3'); a.loop = true; a.preload = 'auto'; a.volume = 0;
    let want = true, started = false, timer = null;
    try { want = localStorage.getItem('mwa_music') !== 'off'; } catch (e) {}
    const TARGET = .3;
    const fade = (to, ms, done) => {
      clearInterval(timer); const from = a.volume, t0 = performance.now();
      timer = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
        if (k >= 1) { clearInterval(timer); done && done(); }
      }, 40);
    };
    async function start() {
      if (started || !want) return;
      try { await a.play(); started = true; fade(TARGET, 2200); } catch (e) { /* ждём следующего касания */ }
    }
    ['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, start, { passive: true }));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) a.pause(); else if (want && started) a.play().catch(() => {});
    });
    return {
      get on() { return want; },
      toggle() {
        want = !want;
        try { localStorage.setItem('mwa_music', want ? 'on' : 'off'); } catch (e) {}
        if (want) { if (started) { a.play().catch(() => {}); fade(TARGET, 900); } else start(); }
        else fade(0, 500, () => a.pause());
      },
    };
  })();

  /* ---------- спонсор ---------- */
  function sponsorMark(size) {
    if (config.sponsorLogo) return h('img', { class: 'sp-logo ' + (size || ''), src: config.sponsorLogo, alt: config.sponsor });
    return h('span', { class: 'sp-mark ' + (size || '') }, h('b', {}, config.sponsor.toUpperCase()));
  }

  /* ---------- шапка ---------- */
  function renderNav() {
    const done = votedCount(), pct = Math.round(done / TOTAL * 100);
    $('#nav').replaceChildren(
      h('a', { class: 'brand', href: '#/', 'aria-label': 'MWA' },
        h('img', { src: 'assets/logo-dark.png', alt: 'MWA Awards' })),
      h('a', { class: 'nav-sp', href: '#/', 'aria-label': config.sponsor }, sponsorMark()),
      h('div', { class: 'nav-r' },
        h('button', { class: 'snd' + (music.on ? ' on' : ''), type: 'button', 'aria-label': music.on ? 'Выключить музыку' : 'Включить музыку', title: music.on ? 'Выключить музыку' : 'Включить музыку',
          onclick: () => { music.toggle(); renderNav(); } }, icon(music.on ? 'sound' : 'mute')),
        h('button', { class: 'pill' + (done === TOTAL ? ' full' : ''), type: 'button', style: `--p:${pct}`, title: 'Твой прогресс', onclick: () => openPicker(firstUnvoted() || 1) },
          h('span', { class: 'ring' }, h('span', {}, done)), done === TOTAL ? 'Всё отдано' : `${done} из ${TOTAL}`)));
  }

  function footer() {
    return h('footer', { class: 'footer' }, h('div', { class: 'container' },
      sponsorMark(),
      h('span', {}, `${config.brand} · ${config.year}`),
      h('span', {}, 'Всё создано при поддержке ', h('b', {}, config.sponsor))));
  }

  /* ---------- эмблемы номинаций (assets/art/eNN.webp) ---------- */
  const emblem = n => `assets/art/${n.icon}.webp`;
  function gem(n, cls, tag = 'div', attrs = {}, c = null) {
    const kids = [h('img', { class: 'gem-img', src: emblem(n), alt: n.title, decoding: 'async', draggable: 'false' })];
    const ent = entries(c).slice(0, 3);
    if (ent.length) {
      kids.push(h('div', { class: 'gem-people n' + ent.length + (c.couple || c.company ? ' wide' : '') }, ent.map(e => h('img', { src: e.photo, alt: e.name, decoding: 'async', draggable: 'false' }))));
    } else if (c) {
      kids.push(h('div', { class: 'gem-letter' }, (c.event ? 'W' : (c.text || c.title || '?').trim().charAt(0).toUpperCase())));
    }
    return h(tag, { class: 'gem ' + cls + (c ? ' has' : ''), ...attrs }, kids);
  }

  /* ============================================================
     ГЛАВНАЯ
     ============================================================ */
  const STAGE = ['arseniy', 'katya', 'budkevich', 'vera', 'dima', 'vika', 'timur', 'lyonya', 'yesenka'];
  function homeView() {
    const page = h('div', { class: 'page' });
    const countBox = h('div', { class: 'count', hidden: !config.deadline });
    const motes = Array.from({ length: 16 }, () => h('i', { class: 'mote', style:
      `--x:${(Math.random() * 100).toFixed(1)}%;--s:${(2 + Math.random() * 4).toFixed(1)};--t:${(14 + Math.random() * 16).toFixed(1)}s;--d:${(-Math.random() * 24).toFixed(1)}s;--dx:${((Math.random() - .5) * 120).toFixed(0)}px` }));

    page.append(
      h('section', { class: 'hero' },
        h('div', { class: 'hero-sky', 'aria-hidden': 'true' }),
        h('img', { class: 'flora l', src: 'assets/art/flora.webp', alt: '', 'aria-hidden': 'true' }),
        h('img', { class: 'flora r', src: 'assets/art/flora.webp', alt: '', 'aria-hidden': 'true' }),
        h('div', { class: 'motes', 'aria-hidden': 'true' }, motes),
        h('div', { class: 'container hero-txt' },
          h('img', { class: 'hero-logo', src: 'assets/logo-dark.png', alt: 'MWA Awards' }),
          h('h1', {}, 'Главная премия года'),
          h('div', { class: 'year' }, config.date || config.year),
          h('div', { class: 'cta' },
            h('button', { class: 'gem-btn', type: 'button', onclick: () => openPicker(firstUnvoted() || 1) },
              h('span', { class: 'gem-btn-in' }, votedCount() ? (votedCount() === TOTAL ? 'Изменить голоса' : 'Продолжить') : 'Проголосовать'))),
          countBox),
        h('div', { class: 'stage', 'aria-hidden': 'true' }, h('div', { class: 'stage-people' }, STAGE.map((id, i) => h('img', { class: 'hp', src: P[id].photo, alt: '', style: `--d:${Math.abs(i - 4)}`, decoding: 'async' }))))),

      h('section', { class: 'sponsors' }, h('div', { class: 'container' },
        h('div', { class: 'sp-cap' }, 'При поддержке'),
        sponsorMark('lg'),
        (config.partners && config.partners.length)
          ? h('div', { class: 'partners' }, config.partners.map(p => p.logo ? h('img', { src: p.logo, alt: p.name }) : h('span', {}, p.name)))
          : null)),

      h('section', { class: 'section royal-sec', id: 'royal' }, h('div', { class: 'container center' },
        h('h2', { class: 'title' }, 'Король и Королева класса'),
        h('p', { class: 'sub' }, 'Главные номинации вечера. Голосуй за них в первую очередь!'),
        royal())),

      h('section', { class: 'section', id: 'noms' },
        h('img', { class: 'flora l', src: 'assets/art/flora.webp', alt: '', 'aria-hidden': 'true' }),
        h('img', { class: 'flora r', src: 'assets/art/flora.webp', alt: '', 'aria-hidden': 'true' }),
        h('div', { class: 'container center' },
        h('h2', { class: 'title' }, `Номинации ${config.year}`),
        h('p', { class: 'sub' }, 'Выбери, кто заслужил каждую награду. Голос можно поменять, пока голосование открыто.'),
        carousel())),

      h('section', { class: 'section', id: 'faq' }, h('div', { class: 'container center' },
        h('h2', { class: 'title sm' }, 'Вопрос — ответ'),
        h('div', { class: 'faq' },
          faq('Как проголосовать?', 'Выбери номинацию, нажми на фото нужного человека и подтверди. Регистрация не нужна.'),
          faq('Сколько у меня голосов?', `По одному в каждой из ${TOTAL} номинаций. Для пар и компаний выбираешь сразу нескольких человек.`),
          faq('Можно ли поменять голос?', 'Да. Пока голосование открыто, просто открой номинацию и выбери другого.'),
          faq('Когда итоги?', 'Победителей объявим на церемонии. До неё результаты скрыты.')))),
      footer());

    if (config.deadline) {
      const upd = () => {
        const ms = new Date(config.deadline) - Date.now();
        if (ms <= 0) { countBox.replaceChildren(h('div', {}, h('b', {}, 'Закрыто'))); return; }
        const d = Math.floor(ms / 864e5), hh = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
        countBox.replaceChildren(...[[d, 'дн'], [hh, 'час'], [m, 'мин'], [s, 'сек']].map(([v, l]) => h('div', {}, h('b', {}, pad(v)), h('span', {}, l))));
      };
      upd(); S.timers.push(setInterval(upd, 1000));
    }
    return page;
  }
  const faq = (q, a) => h('details', {}, h('summary', {}, q), h('p', {}, a));

  /* ---------- главный блок: Королева и Король ---------- */
  let royalRoot = null;
  function royal() { royalRoot = h('div', { class: 'royal' }); buildRoyal(); return royalRoot; }
  function buildRoyal() {
    royalRoot.replaceChildren(...[14, 15].map(id => {
      const n = N[id], c = S.my[id];
      return h('div', { class: 'royal-card' },
        gem(n, 'lg', 'div', {}, c),
        h('h3', {}, n.title),
        c ? h('div', { class: 'car-chosen' }, avatars(c), h('span', {}, labelOf(n, c))) : h('p', {}, n.desc),
        h('button', { class: 'gem-btn', type: 'button', onclick: () => openPicker(n.id) },
          h('span', { class: 'gem-btn-in' }, c ? 'Изменить выбор' : 'Выбрать')));
    }));
  }
  const refreshRoyal = () => { if (royalRoot) buildRoyal(); };

  /* ---------- карусель номинаций ---------- */
  let carRoot = null, busy = false;
  function carousel() {
    carRoot = h('div', { class: 'car' });
    build();
    let x0 = null;
    carRoot.addEventListener('pointerdown', e => { x0 = e.clientX; });
    carRoot.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 60) go(e.clientX < x0 ? 1 : -1); x0 = null; });
    addEventListener('keydown', e => {
      if (!$('#sheet').hidden) return;
      if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1);
    });
    return carRoot;
  }
  function go(d) {
    if (busy || !carRoot) return;
    busy = true; carRoot.classList.add('out');
    setTimeout(() => {
      S.idx = (S.idx + d + TOTAL) % TOTAL;
      try { build(); } catch (e) { console.error(e); delete S.my[nominations[S.idx].id]; try { build(); } catch (e2) { console.error(e2); const nn = nominations[S.idx]; carRoot.replaceChildren(h('div', { class: 'car-info' }, h('h3', {}, nn.title), h('p', {}, nn.desc), h('button', { class: 'gem-btn', type: 'button', onclick: () => openPicker(nn.id) }, h('span', { class: 'gem-btn-in' }, 'Выбрать')), h('div', { class: 'car-count' }, h('span', {}, `${pad(nn.id)} / ${TOTAL}`)))); } }
      carRoot.classList.remove('out'); busy = false;
    }, 280);
  }
  function build() {
    const n = nominations[S.idx], pv = nominations[(S.idx + TOTAL - 1) % TOTAL], nx = nominations[(S.idx + 1) % TOTAL];
    const c = S.my[n.id];
    const arrow = (name, label, d, cls) => h('button', { class: cls, type: 'button', 'aria-label': label, onclick: () => go(d) }, icon(name));
    carRoot.replaceChildren(
      h('div', { class: 'car-row' },
        arrow('back', 'Предыдущая номинация', -1, 'side'),
        h('div', { class: 'car-gems' },
          gem(pv, 'sm', 'button', { type: 'button', 'aria-label': pv.title, onclick: () => go(-1) }),
          gem(n, 'lg', 'div', {}, c),
          gem(nx, 'sm', 'button', { type: 'button', 'aria-label': nx.title, onclick: () => go(1) })),
        arrow('fwd', 'Следующая номинация', 1, 'side')),
      h('div', { class: 'car-info' },
        h('h3', {}, n.title),
        c ? h('div', { class: 'car-chosen' }, avatars(c) || icon('check', 'chip g'), h('span', {}, labelOf(n, c)))
          : h('p', {}, n.desc),
        h('button', { class: 'gem-btn', type: 'button', onclick: () => openPicker(n.id) },
          h('span', { class: 'gem-btn-in' }, c ? 'Изменить выбор' : 'Выбрать'))),
      h('div', { class: 'car-count' },
        arrow('back', 'Предыдущая номинация', -1, 'mini'),
        h('span', {}, `${pad(n.id)} / ${TOTAL}`),
        arrow('fwd', 'Следующая номинация', 1, 'mini')));
  }
  function refreshCar() { if (carRoot) build(); }

  /* ============================================================
     ОКНО ГОЛОСОВАНИЯ
     ============================================================ */
  function closePicker() {
    const s = $('#sheet'); s.hidden = true; s.replaceChildren(); lockBody();
    refreshCar(); refreshRoyal(); renderNav();
  }

  function openPicker(id, pick) {
    const n = N[id];
    if (!n) return;
    S.idx = id - 1;
    const sheet = $('#sheet');
    let prev = S.my[id] || null;
    const st = { event: (prev && prev.event) || '', ids: prev && prev.ids ? [...prev.ids] : [], text: (prev && prev.text) || '', title: (prev && prev.title) || '', couple: (prev && prev.couple) || '', company: (prev && prev.company) || '' };
    if (pick && P[pick] && !prev && n.type !== 'text') { st.ids = [pick]; }

    const prevId = id === 1 ? TOTAL : id - 1, nextId = id === TOTAL ? 1 : id + 1;
    const need = n.type === 'couple' ? 'Выбери пару' : n.type === 'group' ? (D.companies.length ? 'Выбери компанию' : `Выбери от ${n.min} до ${n.max}`) : n.type === 'text' ? 'Впиши ответ' : n.type === 'event' ? 'Выбери завоз или предложи свой' : n.type === 'custom' ? 'Придумай и выбери' : 'Выбери одного';

    const root = h('div', { class: 'sheet-in' });
    const bar = h('div', { class: 'abar' });
    const body = h('div', { class: 'sh-body' });
    const gridBox = h('div', { class: 'cgrid', role: 'group', 'aria-label': 'Участники' });
    const tools = h('div', { class: 'vtools' });
    let cards = [];

    const top = () => h('div', { class: 'sh-top' },
      h('button', { class: 'xbtn', type: 'button', onclick: closePicker }, icon('close'), h('span', { class: 'lbl' }, 'Закрыть')),
      h('div', { class: 'sh-nav' },
        h('button', { type: 'button', 'aria-label': 'Предыдущая номинация', onclick: () => openPicker(prevId) }, icon('back')),
        h('span', {}, `${pad(id)} / ${TOTAL}`),
        h('button', { type: 'button', 'aria-label': 'Следующая номинация', onclick: () => openPicker(nextId) }, icon('fwd'))));

    function fieldText(key, label, ph_, ideas) {
      const inp = h('input', { class: 'input', type: 'text', maxlength: String(n.len || 50), placeholder: ph_, value: st[key], autocomplete: 'off', 'aria-label': label });
      inp.addEventListener('input', () => { st[key] = inp.value; refresh(); });
      return h('div', { class: 'field' }, h('label', {}, label), inp,
        ideas ? h('div', { class: 'ideas' }, ideas.map(t => h('button', { type: 'button', onclick: () => { inp.value = t; st[key] = t; refresh(); inp.focus(); } }, t))) : null);
    }

    function toggle(pid) {
      const i = st.ids.indexOf(pid);
      if (n.type === 'person' || n.type === 'custom') st.ids = i >= 0 ? [] : [pid];
      else if (i >= 0) st.ids.splice(i, 1);
      else {
        if (st.ids.length >= n.max) { toast(`Максимум ${n.max} человек`, 'err'); return; }
        st.ids.push(pid);
      }
      if (n.type === 'group' && st.ids.length) { st.text = ''; st.company = ''; }
      refresh();
    }
    function pickOne(key, id_) {
      st[key] = st[key] === id_ ? '' : id_;
      if (n.type === 'group') { st.ids = []; st.text = ''; }
      refresh();
    }
    function current() {
      if (n.type === 'couple') return { couple: st.couple };
      if (n.type === 'event') return { event: st.event, text: st.text };
      if (n.type === 'text') return { text: st.text };
      if (n.type === 'custom') return { ids: st.ids, title: st.title };
      if (n.type === 'group') return st.company ? { company: st.company } : st.ids.length ? { ids: st.ids } : { text: st.text };
      return { ids: st.ids };
    }
    const choice = () => D.sanitize(id, current());
    const same = (a, b) => a && b && D.keyOf(id, a) === D.keyOf(id, b);

    function card(p, kind, onclick) {
      const tick = h('span', { class: 'tick', 'aria-hidden': 'true' });
      const el = h('button', { type: 'button', class: 'cand' + (kind !== 'p' ? ' ' + kind : ''), 'aria-pressed': 'false', onclick }, tick, cut(p, { name: true }));
      return { p, el, tick, kind };
    }
    function buildGrid() {
      if (n.type === 'couple') {
        cards = D.couples.map(cp => card(cp, 'couple', () => pickOne('couple', cp.id)));
        gridBox.replaceChildren(...cards.map(c => c.el)); gridBox.classList.add('couples');
        return;
      }
      if (n.type === 'group' && D.companies.length) {
        cards = D.companies.map(co => card(co, 'company', () => pickOne('company', co.id)));
        gridBox.replaceChildren(...cards.map(c => c.el)); gridBox.classList.add('companies');
        return;
      }
      cards = people.filter(p => !n.filter || p.gender === n.filter).map(p => card(p, 'p', () => toggle(p.id)));
      gridBox.replaceChildren(...cards.map(c => c.el));
    }
    function buildTools() {
      tools.replaceChildren(h('span', {}, need + (n.type === 'group' && !D.companies.length ? ' — нажимай на фото' : '') + (n.filter ? (n.filter === 'm' ? ' · только парни' : ' · только девушки') : '')));
    }

    /* ---------- «Завоз года»: предложенные события ---------- */
    const evList = h('div', { class: 'evlist' });
    let evs = [];
    function drawEvs() {
      if (!evs.length) { evList.replaceChildren(h('div', { class: 'evempty' }, h('b', {}, 'Пока пусто'), h('span', {}, 'Никто ещё не предложил завоз. Будь первым — напиши событие выше.'))); return; }
      evList.replaceChildren(...evs.map(ev => {
        const on = st.event === ev.id;
        return h('button', { type: 'button', class: 'evc' + (on ? ' sel' : ''), 'aria-pressed': on, onclick: () => { st.event = on ? '' : ev.id; st.text = on ? '' : ev.text; drawEvs(); refresh(); } },
          h('span', { class: 'evw' }, 'W'), h('span', { class: 'evt' }, ev.text), h('span', { class: 'tick' }, on ? '✓' : ''));
      }));
    }
    function evForm() {
      const inp = h('input', { class: 'input', type: 'text', maxlength: '120', placeholder: n.placeholder, autocomplete: 'off', 'aria-label': n.label });
      const btn = h('button', { type: 'button', class: 'btn btn-primary', onclick: send }, 'Предложить', icon('arrow'));
      async function send() {
        const t = inp.value.trim(); if (t.length < 5) { toast('Опиши событие чуть подробнее', 'err'); return; }
        btn.disabled = true;
        try {
          const ev = await api.propose(t);
          if (!evs.some(x => x.id === ev.id)) evs.push(ev);
          st.event = ev.id; st.text = ev.text; inp.value = '';
          toast('Завоз предложен — он уже среди номинантов', 'ok');
          drawEvs(); refresh();
        } catch (err) { toast(err.message || 'Ошибка', 'err'); }
        btn.disabled = false;
      }
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
      return h('div', { class: 'field evform' }, h('label', {}, n.label), h('div', { class: 'evin' }, inp, btn));
    }

    function refresh() {
      cards.forEach(({ p, el, tick, kind }) => {
        const i = st.ids.indexOf(p.id);
        const on = kind === 'couple' ? st.couple === p.id : kind === 'company' ? st.company === p.id : i >= 0;
        el.classList.toggle('sel', on); el.setAttribute('aria-pressed', on);
        tick.textContent = on ? (kind === 'p' && n.type === 'group' ? i + 1 : '✓') : '';
      });
      renderBar();
    }

    function renderBar() {
      const c = choice(), saved = !!prev, changed = c && !(saved && same(c, prev));
      let small, main, a = null;
      if (!c) {
        small = n.type === 'couple' ? 'Выбери пару' : n.type === 'group' ? (D.companies.length ? 'Выбери компанию или впиши свою' : `Выбрано ${st.ids.length} (нужно ${n.min}–${n.max})`) : n.type === 'custom' ? (st.title.trim().length < 3 ? 'Сначала название номинации' : 'Теперь выбери человека') : 'Твой выбор';
        main = n.type === 'text' ? 'Впиши ответ выше' : 'Пока ничего не выбрано';
      } else { small = saved && !changed ? 'Твой текущий голос' : 'Твой выбор'; main = labelOf(n, c); a = avatars(c); }
      const btn = h('button', { type: 'button', class: 'btn btn-primary', disabled: !changed || api.closed, onclick: submit },
        saved ? 'Изменить голос' : 'Выбрать', icon('check'));
      bar.replaceChildren(h('div', { class: 'abar-in' },
        h('div', { class: 'sel-info' }, a, h('div', { class: 'sel-txt' }, h('small', {}, small), h('b', {}, main))), btn));
    }

    async function submit(e) {
      const c = choice(); if (!c) return;
      const btn = e.currentTarget; btn.disabled = true;
      const x = e.clientX, y = e.clientY;
      try {
        await api.vote(id, c);
        const wasNew = !S.my[id];
        S.my[id] = c; prev = c;
        fx.burst(x || undefined, y || undefined, 90);
        renderNav(); showDone(c, wasNew);
      } catch (err) { toast(err.message || 'Ошибка', 'err'); btn.disabled = false; }
    }

    function showDone(c, wasNew) {
      bar.remove();
      const all = votedCount() === TOTAL;
      const next = firstUnvoted(id);
      const ent = entries(c);
      const picked = ent.length
        ? h('div', { class: 'picked' }, ent.slice(0, 3).map(e => cut(e, { eager: true })))
        : h('div', { class: 'picked' }, h('div', { class: 'cut', style: 'display:grid;place-items:center;font:900 80px var(--display);color:#fff;aspect-ratio:1' }, (c.text || '?')[0].toUpperCase()));
      if (all && wasNew) setTimeout(() => { fx.rain(3000); }, 300);
      sheet.scrollTop = 0;
      root.replaceChildren(top(), h('div', { class: 'done' },
        h('div', { class: 'okmark', html: ICO.check }),
        h('h2', {}, all && wasNew ? 'Все голоса отданы!' : 'Голос отправлен!'),
        picked,
        h('div', { class: 'who' }, labelOf(n, c)),
        h('p', { style: 'color:var(--mute)' }, `${n.title} · ${votedCount()} из ${TOTAL} готово`),
        h('div', { class: 'row' },
          next ? h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openPicker(next) }, 'Следующая номинация', icon('arrow'))
            : h('button', { class: 'btn btn-primary', type: 'button', onclick: closePicker }, 'Готово', icon('check')),
          h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => openPicker(id) }, 'Изменить выбор'))));
    }

    /* сборка */
    if (n.type === 'text') {
      body.append(fieldText('text', n.label, n.placeholder));
    } else if (n.type === 'event') {
      body.append(evForm(), h('div', { class: 'sep' }, 'Номинанты'), evList);
      drawEvs();
      api.events().then(l => { evs = l; if (st.event && !evs.some(x => x.id === st.event)) { st.event = ''; st.text = ''; } drawEvs(); refresh(); });
    } else {
      if (n.type === 'custom') body.append(fieldText('title', n.label, n.placeholder, n.ideas), h('div', { class: 'sep' }, 'Кто это заслужил'));
      buildTools(); buildGrid();
      body.append(tools, gridBox);
      if (n.type === 'group') body.append(h('div', { class: 'sep', style: 'margin-top:34px' }, 'или'), fieldText('text', n.label, n.placeholder));
    }
    root.append(top(),
      h('div', { class: 'sh-head' },
        h('img', { class: 'sh-emblem', src: emblem(n), alt: '', decoding: 'async' }),
        h('h2', {}, n.title), h('p', {}, n.desc),
        h('div', { class: 'sh-tags' }, h('span', { class: 'chip g' }, need), prev ? h('span', { class: 'chip' }, 'Ты уже голосовал') : null)),
      body);
    sheet.replaceChildren(root, bar); sheet.hidden = false; sheet.scrollTop = 0; lockBody();
    refresh();
  }

  /* ============================================================
     ЗАПУСК
     ============================================================ */
  function openFromHash() {
    const m = (location.hash || '').match(/^#\/n\/(\d+)(?:\?(.*))?/);
    if (!m || !N[+m[1]]) return;
    const pick = new URLSearchParams(m[2] || '').get('pick');
    history.replaceState(null, '', location.pathname + location.search);
    openPicker(+m[1], pick);
  }

  async function boot() {
    await api.init();
    S.my = await api.myVotes();
    // выкидываем всё, что не проходит проверку (старые/битые голоса не должны ломать сайт)
    for (const k of Object.keys(S.my)) { const ok = D.sanitize(+k, S.my[k]); if (ok) S.my[k] = { ...S.my[k], ...ok }; else delete S.my[k]; }
    $('#app').replaceChildren(homeView());
    renderNav();
    document.title = `MWA — ${config.brand} ${config.year}`;
    openFromHash();
    addEventListener('hashchange', openFromHash);
  }
  boot();
})();
