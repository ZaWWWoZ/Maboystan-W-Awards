/* ============================================================
   MWA · Maboystan W-Awards — данные и общие правила голосования
   Этот файл читают и браузер, и server.js (одни и те же правила).
   Здесь редактируем: участников, номинации, настройки.
   ============================================================ */
(function () {
  const config = {
    year: 2026,
    // Адрес Google Apps Script (см. README). Пусто — сайт работает в демо-режиме (голоса только в браузере)
    backend: 'https://script.google.com/macros/s/AKfycbwIucUQnE2Ipn-xByVVSHzPe53YnqOY5Sqo9DnHs_nyQzjEtSMseC3nRkAfRYALdMWQwQ/exec',
    // Версия данных. Меняешь строку — все голоса (на сервере и в браузерах) обнуляются, старый файл сохраняется в резерв.
    // true — голосование закрыто: сайт показывает только кандидатов и правила, голосовать нельзя. Чтобы открыть заново — false.
    closed: true,
    dataVersion: 'reset-2026-12-06',
    // Версия скрипта Google Таблицы, которая нужна этому сайту (сравнивается при запуске)
    scriptVersion: 4,
    brand: 'Maboystan W-Awards',
    short: 'MWA',
    sponsor: 'Maboystan',
    // Логотип спонсора (файл в assets/). null — показывается текстовый знак с названием
    sponsorLogo: null,
    // Партнёры под главным спонсором: [{ name: 'Название', logo: 'assets/partner1.svg' }]. Пусто — блок скрыт
    partners: [],
    // Дата церемонии под заголовком, например '16.12.26'. null — показывается год
    date: null,
    // Результаты на сайте не показываются; смотреть их можно только через админ-ссылки (см. README).
    resultsMode: 'hidden',
    // Дата окончания голосования, ISO. null — без ограничения. Пример: '2026-12-31T23:59:00+03:00'
    deadline: null,
    // В демо-режиме (без сервера) показывать примерные результаты
    demoSeed: true,
  };

  // gender: 'm' | 'f' — нужен только для фильтра в «Король / Королева»
  const people = [
    { id: 'andrey',      name: 'Андрей',          short: 'Андрей',   gender: 'm' },
    { id: 'anya',        name: 'Аня Хрусталева',  short: 'Аня',      gender: 'f' },
    { id: 'budkevich',   name: 'Будкевич',        short: 'Будкевич', gender: 'm' },
    { id: 'vera',        name: 'Вера',            short: 'Вера',     gender: 'f' },
    { id: 'vika',        name: 'Вика',            short: 'Вика',     gender: 'f' },
    { id: 'darya',       name: 'Дарья Эрзяйкина', short: 'Дарья',    gender: 'f', full: 'Дарья Эрзяйкина Павловна' },
    { id: 'dima',        name: 'Дима',            short: 'Дима',     gender: 'm' },
    { id: 'zhavoronkov', name: 'Жаворонков',      short: 'Жаворонков', gender: 'm' },
    { id: 'katya',       name: 'Катя',            short: 'Катя',     gender: 'f' },
    { id: 'lyonya',      name: 'Лёня',            short: 'Лёня',     gender: 'm' },
    { id: 'misha',       name: 'Миша',            short: 'Миша',     gender: 'm' },
    { id: 'slava',       name: 'Слава',           short: 'Слава',    gender: 'm' },
    { id: 'stelis',      name: 'Стелис',          short: 'Стелис',   gender: 'm' },
    { id: 'stepanov',    name: 'Степанов',        short: 'Степанов', gender: 'm' },
    { id: 'yashin',      name: 'Яшин',            short: 'Яшин',     gender: 'm' },
    { id: 'arseniy',     name: 'Арсений',         short: 'Арсений',  gender: 'm' },
    { id: 'bespapov',    name: 'Беспапов',        short: 'Беспапов', gender: 'm' },
    { id: 'dubyansky',   name: 'Дубянский',       short: 'Дубянский', gender: 'm' },
    { id: 'yesenka',     name: 'Есенька-Пипенька', short: 'Есенька', gender: 'f' },
    { id: 'zhurkin',     name: 'Журкин',          short: 'Журкин',   gender: 'm' },
    { id: 'ilyusha',     name: 'Илюша',           short: 'Илюша',    gender: 'm' },
    { id: 'kirill',      name: 'Кирилл',          short: 'Кирилл',   gender: 'm' },
    { id: 'timur',       name: 'Тимур',           short: 'Тимур',    gender: 'm' },
    { id: 'ferz',        name: 'Ферзь',           short: 'Ферзь',    gender: 'm' },
    { id: 'chyorny',     name: 'Чёрный',          short: 'Чёрный',   gender: 'm' },
    { id: 'erkin',       name: 'Эркин',           short: 'Эркин',    gender: 'm' },
    { id: 'anya-l',      name: 'Аня Лукуцова',    short: 'Аня Л.',   gender: 'f' },
    { id: 'artemiy',     name: 'Артемий Плак',    short: 'Артемий',  gender: 'm' },
    { id: 'mitya',       name: 'Митя Силантьев',  short: 'Митя',     gender: 'm', full: 'Дмитрий Силантьев' },
    { id: 'kram',        name: 'Крам',            short: 'Крам',     gender: 'm', full: 'Крам (тренер)' },
    { id: 'vova',        name: 'Вова',            short: 'Вова',     gender: 'm', full: 'Нестеров Владимир Алексеевич' },
    { id: 'chesnok',     name: 'Чеснок',          short: 'Чеснок',   gender: 'm' },
  ].map(p => ({ ...p, photo: 'assets/cut/' + p.id + '.webp' }));

  // Пары — отдельные фотографии. Добавить пару: положить файл в assets/couples/ и дописать строку сюда.
  // «Дима и Тома»: пока стоит заглушка — просто замени файл assets/couples/dima-toma.webp настоящим фото (имя файла то же).
  const couples = [
    { id: 'timur-vera',  name: 'Тимур и Вера', short: 'Тимур & Вера', photo: 'assets/couples/timur-vera.webp' },
    { id: 'dima-toma',   name: 'Дима и Тома',  short: 'Дима & Тома',  photo: 'assets/couples/dima-toma.webp' },
    { id: 'zhenya-vika', name: 'Женя и Вика',  short: 'Женя & Вика',  photo: 'assets/couples/zhenya-vika.webp' },
  ];
  // Готовые компании. members — id людей из списка выше (рисуются на коллаже assets/companies/<id>.webp);
  // names — как компания подписана на сайте. Фото-коллаж можно заменить настоящей фотографией (имя файла то же).
  const companies = [
    { id: 'co1', members: ['anya', 'vika', 'mitya', 'artemiy'],                 names: ['Аня Х.', 'Вика', 'Митя', 'Артемий Плак'] },
    { id: 'co2', members: ['chyorny', 'dima', 'arseniy', 'timur', 'erkin'],     names: ['Далер', 'Дима', 'Арсений', 'Тимур', 'Эркин'] },
    { id: 'co3', members: ['vera', 'anya-l'],                                   names: ['Вера', 'Аня Л.'] },
    { id: 'co4', members: ['zhavoronkov', 'kram', 'kirill', 'zhurkin', 'andrey'], names: ['Ярик Жаворонков', 'Крам', 'Кирилл', 'Журкин', 'Андрей'] },
    { id: 'co5', members: ['dima', 'vova', 'ilyusha'],                          names: ['Дима', 'Вова', 'Илья'] },
    { id: 'co6', members: ['misha', 'vova', 'mitya'],                           names: ['Миша', 'Вова', 'Митя'] },
    { id: 'co7', members: ['budkevich', 'chesnok', 'bespapov'],                 names: ['Будкевич', 'Чеснок', 'Беспапов'] },
  ].map(c => ({ ...c, name: c.names.join(', '), short: c.names.join(' · '), photo: 'assets/companies/' + c.id + '.webp' }));

  // Варианты-«не люди» (завозы и учителя). Картинка: положи файл assets/zavoz/<id>.(webp|png|jpg) или assets/teachers/<id>.(webp|png|jpg).
  // Нет файла — на сайте показывается карточка с названием.
  const opts = (dir, list) => list.map(([id, name]) => ({ id, name, short: name, photo: 'assets/' + dir + '/' + id }));
  const zavozy = opts('zavoz', [
    ['risunki',    'Рисунки Тимофея и Лёни'],
    ['cyganka',    'Цыганка Вики и Ксюши'],
    ['perron',     'Алексия Степанова забыли на перроне'],
    ['dr-miti',    'ДР Мити в школе'],
    ['spisyvanie', 'Списывание Жаворонкова'],
    ['peremeny',   'Перемены перед алгеброй и её уроки'],
  ]);
  const teachers = opts('teachers', [
    ['rozov',       'Розов Алексей Анатольевич'],
    ['mitrofanova', 'Митрофанова'],
    ['konevtsev',   'Коневцев'],
    ['karlyuga',    'Карлюга'],
    ['astashova',   'Асташова Ольга Георгиевна'],
    ['kuzmichev',   'Валентин Владимирович Кузьмичев'],
  ]);

  // type: person (candidates — кто в списке, в нужном порядке) | couple | group (компании) | choice (options: завозы, учителя).
  // Порядок в списке = порядок на сайте. featured: показывается ещё и отдельным блоком над списком.
  const nominations = [
    { id: 1,  type: 'person', icon: 'sheetx',   title: 'Худшее списывание года', desc: 'Человек, который так ужасно списывал, что его почти на каждом уроке палили.',
      candidates: ['zhavoronkov', 'misha', 'vera', 'andrey', 'anya', 'mitya'] },
    { id: 2,  type: 'person', icon: 'sheetok',  title: 'Лучшее списывание года', desc: 'Человек, который так идеально списывал, что его почти никогда не палили.',
      candidates: ['yesenka', 'vova', 'anya', 'dubyansky', 'zhavoronkov', 'mitya', 'misha'] },
    { id: 3,  type: 'person', icon: 'swap',     title: 'Человек «хамелеон»',     desc: 'Тот, кто за год очень сильно изменился. Неважно, в лучшую или худшую сторону.',
      candidates: ['mitya', 'budkevich', 'lyonya', 'anya', 'slava', 'chyorny'] },
    { id: 4,  type: 'person', icon: 'sparkle',  title: 'Харизма года',           desc: 'Человек, который всех затмил. Все на его фоне просто пешки, а он идеал!',
      candidates: ['dima', 'misha', 'stepanov', 'budkevich', 'vova', 'slava'] },
    { id: 5,  type: 'couple', icon: 'heart',    title: 'Отношения года',         desc: 'Та пара, которая была влюблённее всех и милее.' },
    { id: 6,  type: 'choice', icon: 'bolt',     title: 'Завоз года',             desc: 'Полный W!!! Одним словом, не событие — а завоз!', options: zavozy },
    { id: 7,  type: 'person', icon: 'user',     title: 'Человек года',           desc: 'Тот человек, который чаще всего помогал другим. Вот он — настоящий человек!',
      candidates: ['mitya', 'darya', 'kram', 'bespapov', 'ilyusha', 'vova'] },
    { id: 8,  type: 'person', icon: 'smile',    title: 'Человек-мем года',       desc: 'Помнишь смешной локальный мем из класса? А кто его создатель? Голосуй за него!',
      candidates: ['misha', 'dima', 'andrey', 'vera', 'vova', 'kram'] },
    { id: 9,  type: 'group',  icon: 'users',    title: 'Компания года',          desc: 'Та группа людей, которая самая сплочённая и которых ты слишком часто видишь вместе.' },
    { id: 10, type: 'person', icon: 'glasses',  title: 'Зубрила года',           desc: 'Все мы знаем, кому отдать. Но так или иначе…',
      candidates: ['darya', 'bespapov', 'mitya', 'budkevich', 'lyonya'] },
    { id: 11, type: 'person', icon: 'alert',    title: 'Позор года',             desc: 'Человек, который ну о-о-о-очень сильно опозорился в этом году.',
      candidates: ['vera', 'mitya', 'lyonya', 'bespapov', 'ferz', 'stepanov'] },
    { id: 12, type: 'person', icon: 'plus',     title: 'На твой выбор!',         desc: 'Тема этого года — «Вечно опаздывает». Голосуй за того, кто опаздывает чаще всех! В списке весь класс.' },
    { id: 13, type: 'choice', icon: 'book',     title: 'Учитель года',           desc: 'Самый добрый, отличный и в общем лучший учитель в этом году.', options: teachers },
    { id: 14, type: 'person', icon: 'tiara',    title: 'Королева класса',        desc: 'Та девочка, которая ну просто «королева» в классе этого года!', featured: true,
      candidates: ['anya-l', 'anya', 'vera', 'darya', 'yesenka', 'vika', 'katya'] },
    { id: 15, type: 'person', icon: 'crown',    title: 'Король класса',          desc: 'Тот мальчик, который ну просто «король» в классе этого года!', featured: true,
      candidates: ['vova', 'budkevich', 'misha', 'kram', 'mitya'] },
  ];

  /* ---------- общие правила (используются и на сервере) ---------- */
  const byId = Object.fromEntries(nominations.map(n => [n.id, n]));
  const peopleIds = new Set(people.map(p => p.id));
  const coupleIds = new Set(couples.map(c => c.id));
  const companyIds = new Set(companies.map(c => c.id));

  const clean = (s, max) =>
    String(s == null ? '' : s)
      .replace(/[\u0000-\u001f\u007f<>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max);

  /** Проверяет и чистит выбор. Возвращает безопасный объект или null (в т.ч. если такого кандидата уже нет в списке). */
  function sanitize(catId, c) {
    const n = byId[catId];
    if (!n || !c || typeof c !== 'object') return null;
    switch (n.type) {
      case 'person': {
        const ids = Array.isArray(c.ids) ? [...new Set(c.ids.map(String))].filter(i => peopleIds.has(i)) : [];
        if (c.title) return null;   // старые голоса из прежней «свободной» номинации не годятся
        return ids.length === 1 && (!n.candidates || n.candidates.includes(ids[0])) ? { ids } : null;
      }
      case 'couple': { const id = String(c.couple || ''); return coupleIds.has(id) ? { couple: id } : null; }
      case 'group':  { const id = String(c.company || ''); return companyIds.has(id) ? { company: id } : null; }
      case 'choice': { const id = String(c.opt || ''); return n.options.some(o => o.id === id) ? { opt: id } : null; }
    }
    return null;
  }

  /** Ключ для подсчёта одинаковых ответов. */
  function keyOf(catId, c) {
    switch (byId[catId].type) {
      case 'person': return 'p:' + c.ids[0];
      case 'couple': return 'couple:' + c.couple;
      case 'group':  return 'co:' + c.company;
      case 'choice': return 'o:' + c.opt;
    }
  }

  /** Человекочитаемая подпись выбора (для таблицы). */
  function labelOf(catId, c) {
    const n = byId[catId]; if (!n || !c) return '';
    if (c.couple) return (couples.find(x => x.id === c.couple) || { name: c.couple }).name;
    if (c.company) return (companies.find(x => x.id === c.company) || { name: c.company }).name;
    if (c.opt) return ((n.options || []).find(o => o.id === c.opt) || { name: c.opt }).name;
    if (c.ids) return c.ids.map(id => (people.find(p => p.id === id) || { name: id }).name).join(' + ');
    return '';
  }

  /** Допустимые варианты номинации: [[id, подпись], …] — по ним скрипт Google Таблицы проверяет голоса. */
  function listOf(n) {
    switch (n.type) {
      case 'person': return { t: 'p', items: (n.candidates || people.map(p => p.id)).map(id => [id, people.find(p => p.id === id).name]) };
      case 'couple': return { t: 'c', items: couples.map(x => [x.id, x.name]) };
      case 'group':  return { t: 'k', items: companies.map(x => [x.id, x.name]) };
      case 'choice': return { t: 'o', items: n.options.map(o => [o.id, o.name]) };
    }
  }
  /** Подпись списков кандидатов: сайт и скрипт сравнивают её, чтобы заметить, что скрипт надо обновить. */
  function listsSignature() {
    const str = JSON.stringify(nominations.map(n => [n.id, listOf(n)]));
    let h = 5381; for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return h.toString(16);
  }

  const api = { labelOf, config, people, couples, companies, nominations, byId, sanitize, keyOf, clean, listOf, listsSignature };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.MWA_DATA = api;
})();
