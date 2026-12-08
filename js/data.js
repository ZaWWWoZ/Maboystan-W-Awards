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
    dataVersion: 'reset-2026-12-06',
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
    { id: 'erkin',       name: 'Эклеркин',        short: 'Эклеркин', gender: 'm' },
    { id: 'anya-l',      name: 'Аня Лукуцова',    short: 'Аня Л.',   gender: 'f' },
    { id: 'artemiy',     name: 'Артемий Плак',    short: 'Артемий',  gender: 'm' },
    { id: 'mitya',       name: 'Митя Силантьев',  short: 'Митя',     gender: 'm', full: 'Дмитрий Силантьев' },
    { id: 'kram',        name: 'Крам',            short: 'Крам',     gender: 'm', full: 'Крам (тренер)' },
    { id: 'vova',        name: 'Вова',            short: 'Вова',     gender: 'm', full: 'Нестеров Владимир Алексеевич' },
    { id: 'chesnok',     name: 'Чеснок',          short: 'Чеснок',   gender: 'm' },
  ].map(p => ({ ...p, photo: 'assets/cut/' + p.id + '.webp' }));

  // Пары — отдельные фотографии. Добавить пару: положить файл в assets/couples/ и дописать строку сюда.
  const couples = [
    { id: 'zhenya-vika', name: 'Женя и Вика', short: 'Женя & Вика', photo: 'assets/couples/zhenya-vika.webp' },
    { id: 'timur-vera',  name: 'Тимур и Вера', short: 'Тимур & Вера', photo: 'assets/couples/timur-vera.webp' },
    // НОВАЯ ПАРА: замени имя и положи фото вместо assets/couples/pair3.webp (пока там заглушка)
    { id: 'pair3', name: 'Дима и Тома', short: 'Дима & Томатоматома', photo: 'assets/couples/pair3.webp' },
  ];
  // Готовые компании. members — те, у кого есть фото на сайте (рисуются в коллаже);
  // names — полный состав для подписи (в т.ч. тех, кого пока нет в people).
  // Добавить фото потом: положить вырезанный файл в assets/cut/, добавить в people и дописать id в members.
  const companies = [
    { id: 'co1', members: ['mitya', 'vova', 'dima', 'ilyusha', 'misha'], names: ['Митя', 'Вова', 'Дима', 'Илья', 'Миша'] },
    { id: 'co2', members: ['chyorny', 'arseniy', 'slava', 'timur'],      names: ['Далер', 'Тимофей', 'Арсений', 'Слава', 'Тимур'] },
    { id: 'co3', members: ['lyonya', 'darya'],                           names: ['Лёня', 'Даша'] },
    { id: 'co4', members: ['yesenka', 'katya', 'vera', 'anya-l'],        names: ['Есения', 'Катя', 'Вера', 'Аня Л.'] },
    { id: 'co5', members: ['misha', 'zhavoronkov', 'andrey'],            names: ['Миша', 'Ярослав Ж.', 'Игорь', 'Марк', 'Андрей'] },
    { id: 'co6', members: ['anya', 'vika', 'mitya', 'artemiy'],          names: ['Аня Х.', 'Вика', 'Митя', 'Артемий'] },
  ].map(c => ({ ...c, name: c.names.join(', '), short: c.names.join(' · '), photo: 'assets/companies/' + c.id + '.webp' }));

  // type: person | couple | group | text | custom.  Порядок в списке = порядок на сайте.
  // featured: показывается ещё и отдельным блоком над списком.
  const nominations = [
    { id: 1,  type: 'person', icon: 'sheetx',   title: 'Худшее списывание года', desc: 'Человек, который так ужасно списывал, что его почти на каждом уроке палили.' },
    { id: 2,  type: 'person', icon: 'sheetok',  title: 'Лучшее списывание года', desc: 'Человек, который так идеально списывал, что его почти никогда не палили.' },
    { id: 3,  type: 'person', icon: 'swap',     title: 'Человек «хамелеон»',     desc: 'Тот, кто за год очень сильно изменился. Неважно, в лучшую или худшую сторону.' },
    { id: 4,  type: 'person', icon: 'sparkle',  title: 'Харизма года',           desc: 'Человек, который всех затмил. Все на его фоне просто пешки, а он идеал!' },
    { id: 5,  type: 'couple', icon: 'heart',    title: 'Отношения года',         desc: 'Та пара, которая была влюблённее всех и милее.' },
    { id: 6,  type: 'text',   icon: 'bolt',     title: 'Завоз года',             desc: 'Полный W!!! Одним словом, не событие — а завоз! Опиши ситуацию, которая, по-твоему, была завозом.',
      label: 'Что за завоз?', placeholder: 'Опиши ситуацию одной фразой', len: 120 },
    { id: 7,  type: 'person', icon: 'user',     title: 'Человек года',           desc: 'Тот человек, который чаще всего помогал другим. Вот он — настоящий человек!' },
    { id: 8,  type: 'person', icon: 'smile',    title: 'Человек-мем года',       desc: 'Помнишь смешной локальный мем из класса? А кто его создатель? Голосуй за него!' },
    { id: 9,  type: 'group',  icon: 'users',    title: 'Компания года',          desc: 'Та группа людей, которая самая сплочённая и которых ты слишком часто видишь вместе.', min: 2, max: 5,
      label: 'Или впиши название компании', placeholder: 'Например: «Задние парты»' },
    { id: 10, type: 'person', icon: 'glasses',  title: 'Зубрила года',           desc: 'Все мы знаем, кому отдать. Но так или иначе…' },
    { id: 11, type: 'person', icon: 'alert',    title: 'Позор года',             desc: 'Человек, который ну о-о-о-очень сильно опозорился в этом году.' },
    { id: 12, type: 'custom', icon: 'plus',     title: 'На твой выбор!',         desc: 'Выбери сам, что ты хочешь!',
      label: 'Название твоей номинации', placeholder: 'Например: Самый громкий смех',
      ideas: ['Самый громкий смех', 'Мастер отмазок', 'Вечно опаздывает', 'Лучший стиль', 'Душа компании', 'Спит на любом уроке'] },
    { id: 13, type: 'text',   icon: 'book',     title: 'Учитель года',           desc: 'Самый добрый, отличный и в общем лучший учитель в этом году.',
      label: 'Кто он?', placeholder: 'Имя или фамилия учителя' },
    { id: 14, type: 'person', icon: 'tiara',    title: 'Королева класса',        desc: 'Та девочка, которая ну просто «королева» в классе этого года!', filter: 'f', featured: true },
    { id: 15, type: 'person', icon: 'crown',    title: 'Король класса',          desc: 'Тот мальчик, который ну просто «король» в классе этого года!', filter: 'm', featured: true },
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

  /** Проверяет и чистит выбор. Возвращает безопасный объект или null. */
  function sanitize(catId, c) {
    const n = byId[catId];
    if (!n || !c || typeof c !== 'object') return null;
    let ids = Array.isArray(c.ids) ? [...new Set(c.ids.map(String))].filter(i => peopleIds.has(i)) : [];
    switch (n.type) {
      case 'person': return ids.length === 1 ? { ids } : null;
      case 'couple': { const id = String(c.couple || ''); return coupleIds.has(id) ? { couple: id } : null; }
      case 'group': {
        const co = String(c.company || ''); if (companyIds.has(co)) return { company: co };
        if (ids.length >= (n.min || 2) && ids.length <= (n.max || 5)) return { ids };
        const text = clean(c.text, 50);
        return ids.length === 0 && text.length >= 2 ? { text } : null;
      }
      case 'text': {
        const text = clean(c.text, n.len || 50);
        return text.length >= 2 ? { text } : null;
      }
      case 'event': {
        const event = String(c.event || '');
        return /^[a-z0-9]{4,24}$/.test(event) ? { event, text: clean(c.text, 120) } : null;
      }
      case 'custom': {
        const title = clean(c.title, 50);
        return ids.length === 1 && title.length >= 3 ? { ids, title } : null;
      }
    }
    return null;
  }

  /** Ключ для подсчёта одинаковых ответов. */
  function keyOf(catId, c) {
    const n = byId[catId];
    const lc = s => clean(s, 60).toLowerCase().replace(/ё/g, 'е');
    switch (n.type) {
      case 'person': return 'p:' + c.ids[0];
      case 'couple': return 'couple:' + c.couple;
      case 'group':  return c.company ? 'co:' + c.company : c.ids ? 'g:' + [...c.ids].sort().join('+') : 't:' + lc(c.text);
      case 'text':   return 't:' + lc(c.text);
      case 'event':  return 'e:' + c.event;
      case 'custom': return 'c:' + lc(c.title) + '|' + c.ids[0];
    }
  }

  /** Человекочитаемая подпись выбора (для таблицы и CSV). */
  function labelOf(catId, c) {
    const n = byId[catId]; if (!n || !c) return '';
    const P = id => (people.find(p => p.id === id) || { name: id }).name;
    if (c.couple) return (couples.find(x => x.id === c.couple) || { name: c.couple }).name;
    if (c.company) return (companies.find(x => x.id === c.company) || { name: c.company }).name;
    if (c.event) return c.text || c.event;
    if (c.ids) return c.ids.map(P).join(' + ') + (c.title ? ' — «' + c.title + '»' : '');
    return c.text || '';
  }

  const api = { labelOf, config, people, couples, companies, nominations, byId, sanitize, keyOf, clean };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.MWA_DATA = api;
})();
