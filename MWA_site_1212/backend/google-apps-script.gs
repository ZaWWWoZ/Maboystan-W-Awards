/**
 * MWA · Maboystan W-Awards — бесплатное хранилище голосов в Google Таблице.
 * Как поставить и обновлять — в README.md. Коротко:
 *   1. Новая Google Таблица → Расширения → Apps Script → вставить этот файл.
 *   2. Выбрать функцию setup → Выполнить (дать доступ).
 *   3. Развернуть → Новое развёртывание → Веб-приложение:
 *      «Выполнять от имени: я», «Доступ: все». Скопировать адрес (/exec) в js/data.js → backend.
 * Таблицу видишь только ты. Лист «Итоги» считается сам и учитывает ТОЛЬКО актуальные голоса.
 */
var SCRIPT_VERSION = 4;         // версия скрипта: сайт сравнивает её и подсказывает, если скрипт устарел
var NOMINATIONS = 15;           // сколько номинаций на сайте
var VOTING_OPEN = false;        // false — голосование закрыто: скрипт перестаёт принимать голоса (таблицу не трогает). true — снова открыто

// <LISTS:begin> — этот блок собирается автоматически из js/data.js (tools/update-script.js). Руками не править.
var LISTS_VERSION = "7aa0dc2";
var LISTS = {"1":{"t":"p","names":{"zhavoronkov":"Жаворонков","misha":"Миша","vera":"Вера","andrey":"Андрей","anya":"Аня Хрусталева","mitya":"Митя Силантьев"}},"2":{"t":"p","names":{"yesenka":"Есенька-Пипенька","vova":"Вова","anya":"Аня Хрусталева","dubyansky":"Дубянский","zhavoronkov":"Жаворонков","mitya":"Митя Силантьев","misha":"Миша"}},"3":{"t":"p","names":{"mitya":"Митя Силантьев","budkevich":"Будкевич","lyonya":"Лёня","anya":"Аня Хрусталева","slava":"Слава","chyorny":"Чёрный"}},"4":{"t":"p","names":{"dima":"Дима","misha":"Миша","stepanov":"Степанов","budkevich":"Будкевич","vova":"Вова","slava":"Слава"}},"5":{"t":"c","names":{"timur-vera":"Тимур и Вера","dima-toma":"Дима и Тома","zhenya-vika":"Женя и Вика"}},"6":{"t":"o","names":{"risunki":"Рисунки Тимофея и Лёни","cyganka":"Цыганка Вики и Ксюши","perron":"Алексия Степанова забыли на перроне","dr-miti":"ДР Мити в школе","spisyvanie":"Списывание Жаворонкова","peremeny":"Перемены перед алгеброй и её уроки"}},"7":{"t":"p","names":{"mitya":"Митя Силантьев","darya":"Дарья Эрзяйкина","kram":"Крам","bespapov":"Беспапов","ilyusha":"Илюша","vova":"Вова"}},"8":{"t":"p","names":{"misha":"Миша","dima":"Дима","andrey":"Андрей","vera":"Вера","vova":"Вова","kram":"Крам"}},"9":{"t":"k","names":{"co1":"Аня Х., Вика, Митя, Артемий Плак","co2":"Далер, Дима, Арсений, Тимур, Эркин","co3":"Вера, Аня Л.","co4":"Ярик Жаворонков, Крам, Кирилл, Журкин, Андрей","co5":"Дима, Вова, Илья","co6":"Миша, Вова, Митя","co7":"Будкевич, Чеснок, Беспапов"}},"10":{"t":"p","names":{"darya":"Дарья Эрзяйкина","bespapov":"Беспапов","mitya":"Митя Силантьев","budkevich":"Будкевич","lyonya":"Лёня"}},"11":{"t":"p","names":{"vera":"Вера","mitya":"Митя Силантьев","lyonya":"Лёня","bespapov":"Беспапов","ferz":"Ферзь","stepanov":"Степанов"}},"12":{"t":"p","names":{"andrey":"Андрей","anya":"Аня Хрусталева","budkevich":"Будкевич","vera":"Вера","vika":"Вика","darya":"Дарья Эрзяйкина","dima":"Дима","zhavoronkov":"Жаворонков","katya":"Катя","lyonya":"Лёня","misha":"Миша","slava":"Слава","stelis":"Стелис","stepanov":"Степанов","yashin":"Яшин","arseniy":"Арсений","bespapov":"Беспапов","dubyansky":"Дубянский","yesenka":"Есенька-Пипенька","zhurkin":"Журкин","ilyusha":"Илюша","kirill":"Кирилл","timur":"Тимур","ferz":"Ферзь","chyorny":"Чёрный","erkin":"Эркин","anya-l":"Аня Лукуцова","artemiy":"Артемий Плак","mitya":"Митя Силантьев","kram":"Крам","vova":"Вова","chesnok":"Чеснок"}},"13":{"t":"o","names":{"rozov":"Розов Алексей Анатольевич","mitrofanova":"Митрофанова","konevtsev":"Коневцев","karlyuga":"Карлюга","astashova":"Асташова Ольга Георгиевна","kuzmichev":"Валентин Владимирович Кузьмичев"}},"14":{"t":"p","names":{"anya-l":"Аня Лукуцова","anya":"Аня Хрусталева","vera":"Вера","darya":"Дарья Эрзяйкина","yesenka":"Есенька-Пипенька","vika":"Вика","katya":"Катя"}},"15":{"t":"p","names":{"vova":"Вова","budkevich":"Будкевич","misha":"Миша","kram":"Крам","mitya":"Митя Силантьев"}}};
// <LISTS:end>

var S_VOTES = 'Голоса', S_TOTAL = 'Итоги';
var C_ACTUAL = 8;               // колонка H: «да» — голос подходит под текущий список кандидатов, «нет» — сброшен

/* ---------- первый запуск / обновление: безопасно запускать сколько угодно раз ---------- */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var v = ss.getSheetByName(S_VOTES) || ss.insertSheet(S_VOTES);
  if (v.getLastRow() === 0) {
    v.appendRow(['Ключ', 'Голосующий', '№', 'Номинация', 'Выбор', 'Время', 'JSON', 'Актуален']);
    v.setFrozenRows(1); v.setColumnWidth(5, 340); v.hideColumns(1); v.hideColumns(7);
  }
  v.getRange(1, C_ACTUAL).setValue('Актуален');
  v.getRange('A1:H1').setFontWeight('bold').setBackground('#0f3b27').setFontColor('#ffffff');
  revalidate_(v);   // пересчитать, какие из уже поданных голосов подходят под новый список кандидатов

  var t = ss.getSheetByName(S_TOTAL) || ss.insertSheet(S_TOTAL, 0);
  t.clear();
  // Формулы: в таблицах с русской и многими другими локалями аргументы разделяются «;», в английской — «,».
  // Скрипт пробует подходящий вариант и проверяет, что формула не выдала ошибку разбора.
  putFormula_(ss, t.getRange('A1'),
    '=IFERROR(QUERY(\'' + S_VOTES + '\'!C2:H|SEP|"select Col1, Col2, Col3, count(Col3) where Col1 is not null and Col6 = \'да\' ' +
    'group by Col1, Col2, Col3 order by Col1, count(Col3) desc ' +
    'label Col1 \'№\', Col2 \'Номинация\', Col3 \'Выбор\', count(Col3) \'Голосов\'"|SEP|0)|SEP|"Пока нет голосов")');
  t.getRange('F1').setValue('Всего проголосовало человек:');
  putFormula_(ss, t.getRange('F2'), '=IFERROR(COUNTA(UNIQUE(FILTER(\'' + S_VOTES + '\'!B2:B|SEP|\'' + S_VOTES + '\'!H2:H="да")))|SEP|0)');
  t.getRange('F4').setValue('Голосов сброшено (кандидата уже нет в списке):');
  putFormula_(ss, t.getRange('F5'), '=COUNTIF(\'' + S_VOTES + '\'!H2:H|SEP|"нет")');
  t.getRange('A1:D1').setFontWeight('bold').setBackground('#0f3b27').setFontColor('#ffffff');
  t.setColumnWidth(2, 220); t.setColumnWidth(3, 340); t.setColumnWidth(6, 330); t.setFrozenRows(1);

  var old = ss.getSheetByName('Завоз');   // больше не нужен: завозы теперь — готовый список на сайте
  if (old && old.getLastRow() <= 1) ss.deleteSheet(old);
  var def = ss.getSheetByName('Лист1') || ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
}

var SEMI_LANGS = 'ru uk be bg cs da de el es et fi fr hr hu id it lt lv nb nl no pl pt ro sk sl sr sv tr vi ca'.split(' ');
/** Ставит формулу, подбирая разделитель аргументов под локаль таблицы. |SEP| в шаблоне — место разделителя. */
function putFormula_(ss, range, tpl) {
  var lang = String(ss.getSpreadsheetLocale() || 'en_US').split(/[_-]/)[0].toLowerCase();
  var seps = SEMI_LANGS.indexOf(lang) >= 0 ? [';', ','] : [',', ';'];
  for (var i = 0; i < seps.length; i++) {
    range.setFormula(tpl.split('|SEP|').join(seps[i]));
    SpreadsheetApp.flush();
    var shown = String(range.getDisplayValue());
    if (shown.indexOf('#ERROR') !== 0 && shown.indexOf('#NAME') !== 0) return true;
  }
  return false;
}

/* ---------- проверка по списку кандидатов ---------- */
function pickId_(t, ch) {
  if (!ch || typeof ch !== 'object') return '';
  if (t === 'p') return (ch.ids && ch.ids.length === 1 && !ch.title) ? String(ch.ids[0]) : '';
  if (t === 'c') return String(ch.couple || '');
  if (t === 'k') return String(ch.company || '');
  if (t === 'o') return String(ch.opt || '');
  return '';
}
/** Возвращает подпись варианта, если он есть в текущем списке номинации, иначе null. */
function labelFor_(cat, ch) {
  var L = LISTS[cat];
  if (!L) return null;
  var id = pickId_(L.t, ch);
  return id && Object.prototype.hasOwnProperty.call(L.names, id) ? L.names[id] : null;
}
function revalidate_(sh) {
  var n = sh.getLastRow() - 1;
  if (n < 1) return;
  var rows = sh.getRange(2, 1, n, 7).getValues(), flags = [], labels = [];
  for (var i = 0; i < rows.length; i++) {
    var ch = null; try { ch = JSON.parse(rows[i][6]); } catch (e) {}
    var lab = labelFor_(parseInt(rows[i][2], 10), ch);
    flags.push([lab !== null ? 'да' : 'нет']);
    labels.push([lab !== null ? lab : rows[i][4]]);   // у актуальных голосов подпись приводим к единому виду
  }
  sh.getRange(2, 5, n, 1).setValues(labels);
  sh.getRange(2, C_ACTUAL, n, 1).setValues(flags);
}

/* ---------- ответы ---------- */
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(s, max) {
  var t = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(t) ? "'" + t : t;   // защита от формул в таблице
}
function validVoter_(v) { return typeof v === 'string' && /^[\w-]{8,64}$/.test(v); }
function info_() { return { mwa: true, v: SCRIPT_VERSION, lists: LISTS_VERSION }; }

function doGet() { return out_(info_()); }

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ error: 'Некорректный запрос' }); }
  if (req.a === 'ping') return out_(info_());
  if (!validVoter_(req.voter)) return out_({ error: 'Не удалось определить голосующего' });
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) { return out_({ error: 'Сервер занят, попробуй ещё раз' }); }
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    switch (req.a) {
      case 'me': return out_(me_(ss, req.voter));
      case 'events': return out_({ events: [] });   // предложения завозов отключены: завозы — готовый список
      case 'vote': return out_(vote_(ss, req));
    }
    return out_({ error: 'Неизвестное действие' });
  } catch (err) {
    return out_({ error: 'Ошибка сервера: ' + err.message });
  } finally { lock.releaseLock(); }
}

/** Мои голоса. Голоса, которых уже нет в списке кандидатов, не отдаём — а номинации перечисляем в stale. */
function me_(ss, voter) {
  var sh = ss.getSheetByName(S_VOTES), votes = {}, stale = [];
  if (sh.getLastRow() < 2) return { votes: votes, stale: stale };
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues();
  rows.forEach(function (r) {
    if (r[1] !== voter) return;
    var cat = parseInt(r[2], 10), ch = null;
    try { ch = JSON.parse(r[6]); } catch (e) {}
    if (ch && labelFor_(cat, ch) !== null) votes[cat] = ch; else stale.push(cat);
  });
  return { votes: votes, stale: stale };
}

function vote_(ss, req) {
  if (!VOTING_OPEN) return { error: 'Голосование завершено' };
  var cat = parseInt(req.cat, 10);
  if (!(cat >= 1 && cat <= NOMINATIONS)) return { error: 'Нет такой номинации' };
  var choice = req.choice;
  if (!choice || typeof choice !== 'object') return { error: 'Проверь выбор' };
  var label = labelFor_(cat, choice);   // подпись берём из списка, а не от пользователя
  if (label === null) return { error: 'Этого варианта уже нет в списке. Обнови страницу (Ctrl+F5) и выбери заново' };
  var json = JSON.stringify(choice).slice(0, 2000);
  var title = clean_(req.title, 80);
  var sh = ss.getSheetByName(S_VOTES), key = req.voter + '|' + cat, now = new Date();
  var hit = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(key).matchEntireCell(true).findNext() : null;
  var row = [key, req.voter, cat, title, label, now, json, 'да'];
  if (hit) sh.getRange(hit.getRow(), 1, 1, 8).setValues([row]); else sh.appendRow(row);
  return { ok: true, choice: choice };
}
