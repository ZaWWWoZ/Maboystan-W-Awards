/**
 * MWA · Maboystan W-Awards — бесплатное хранилище голосов в Google Таблице.
 * Как поставить — в README.md, раздел «Данные». Коротко:
 *   1. Новая Google Таблица → Расширения → Apps Script → вставить этот файл.
 *   2. Выбрать функцию setup → Выполнить (дать доступ).
 *   3. Развернуть → Новое развёртывание → Веб-приложение:
 *      «Выполнять от имени: я», «Доступ: все». Скопировать адрес (/exec) в js/data.js → backend.
 * Таблицу видишь только ты. Лист «Итоги» считается сам.
 */
var NOMINATIONS = 15;           // сколько номинаций на сайте
var MAX_EVENTS_PER_VOTER = 5;   // сколько завозов может предложить один человек
var MAX_EVENTS_TOTAL = 300;

var S_VOTES = 'Голоса', S_EVENTS = 'Завоз', S_TOTAL = 'Итоги';

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var v = ss.getSheetByName(S_VOTES) || ss.insertSheet(S_VOTES);
  if (v.getLastRow() === 0) {
    v.appendRow(['Ключ', 'Голосующий', '№', 'Номинация', 'Выбор', 'Время', 'JSON']);
    v.setFrozenRows(1); v.getRange('A1:G1').setFontWeight('bold').setBackground('#0f3b27').setFontColor('#ffffff');
    v.setColumnWidth(5, 340); v.hideColumns(1); v.hideColumns(7);
  }
  var e = ss.getSheetByName(S_EVENTS) || ss.insertSheet(S_EVENTS);
  if (e.getLastRow() === 0) {
    e.appendRow(['ID', 'Предложенный завоз', 'Автор', 'Время']);
    e.setFrozenRows(1); e.getRange('A1:D1').setFontWeight('bold').setBackground('#0f3b27').setFontColor('#ffffff');
    e.setColumnWidth(2, 520);
  }
  var t = ss.getSheetByName(S_TOTAL) || ss.insertSheet(S_TOTAL, 0);
  t.clear();
  t.getRange('A1').setFormula(
    '=QUERY(\'' + S_VOTES + '\'!C2:E; "select Col1, Col2, Col3, count(Col3) where Col1 is not null ' +
    'group by Col1, Col2, Col3 order by Col1, count(Col3) desc ' +
    'label Col1 \'№\', Col2 \'Номинация\', Col3 \'Выбор\', count(Col3) \'Голосов\'"; 0)');
  t.getRange('F1').setValue('Всего проголосовало человек:');
  t.getRange('F2').setFormula('=IFERROR(COUNTA(UNIQUE(\'' + S_VOTES + '\'!B2:B));0)');
  t.getRange('A1:D1').setFontWeight('bold').setBackground('#0f3b27').setFontColor('#ffffff');
  t.setColumnWidth(2, 220); t.setColumnWidth(3, 340); t.setColumnWidth(6, 220); t.setFrozenRows(1);
  var def = ss.getSheetByName('Лист1') || ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(s, max) {
  var t = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(t) ? "'" + t : t;   // защита от формул в таблице
}
function validVoter_(v) { return typeof v === 'string' && /^[\w-]{8,64}$/.test(v); }

function doGet() { return out_({ mwa: true }); }

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ error: 'Некорректный запрос' }); }
  if (req.a === 'ping') return out_({ mwa: true });
  if (!validVoter_(req.voter)) return out_({ error: 'Не удалось определить голосующего' });
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) { return out_({ error: 'Сервер занят, попробуй ещё раз' }); }
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    switch (req.a) {
      case 'me': return out_(me_(ss, req.voter));
      case 'events': return out_(events_(ss));
      case 'propose': return out_(propose_(ss, req));
      case 'vote': return out_(vote_(ss, req));
    }
    return out_({ error: 'Неизвестное действие' });
  } catch (err) {
    return out_({ error: 'Ошибка сервера: ' + err.message });
  } finally { lock.releaseLock(); }
}

function me_(ss, voter) {
  var sh = ss.getSheetByName(S_VOTES), votes = {};
  if (sh.getLastRow() < 2) return { votes: votes };
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues();
  rows.forEach(function (r) {
    if (r[1] === voter) { try { votes[r[2]] = JSON.parse(r[6]); } catch (e) {} }
  });
  return { votes: votes };
}

function events_(ss) {
  var sh = ss.getSheetByName(S_EVENTS);
  if (sh.getLastRow() < 2) return { events: [] };
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  return { events: rows.map(function (r) { return { id: String(r[0]), text: String(r[1]) }; }) };
}

function propose_(ss, req) {
  var text = clean_(req.text, 120);
  if (text.length < 5) return { error: 'Опиши событие чуть подробнее' };
  var sh = ss.getSheetByName(S_EVENTS), n = sh.getLastRow() - 1;
  var rows = n > 0 ? sh.getRange(2, 1, n, 3).getValues() : [];
  var lc = function (x) { return String(x).toLowerCase().replace(/ё/g, 'е'); };
  var mine = 0;
  for (var i = 0; i < rows.length; i++) {
    if (lc(rows[i][1]) === lc(text)) return { event: { id: String(rows[i][0]), text: String(rows[i][1]) } };
    if (rows[i][2] === req.voter.slice(0, 8)) mine++;
  }
  if (mine >= MAX_EVENTS_PER_VOTER) return { error: 'Можно предложить не больше ' + MAX_EVENTS_PER_VOTER + ' завозов' };
  if (rows.length >= MAX_EVENTS_TOTAL) return { error: 'Предложений уже слишком много' };
  var id = Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  sh.appendRow([id, text, req.voter.slice(0, 8), new Date()]);
  return { event: { id: id, text: text } };
}

function vote_(ss, req) {
  var cat = parseInt(req.cat, 10);
  if (!(cat >= 1 && cat <= NOMINATIONS)) return { error: 'Нет такой номинации' };
  var choice = req.choice;
  if (!choice || typeof choice !== 'object') return { error: 'Проверь выбор' };
  var label = clean_(req.label, 200), title = clean_(req.title, 80);
  if (!label) label = clean_(JSON.stringify(choice), 200);
  var json = JSON.stringify(choice).slice(0, 2000);
  var sh = ss.getSheetByName(S_VOTES), key = req.voter + '|' + cat, now = new Date();
  var hit = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(key).matchEntireCell(true).findNext() : null;
  var row = [key, req.voter, cat, title, label, now, json];
  if (hit) sh.getRange(hit.getRow(), 1, 1, 7).setValues([row]); else sh.appendRow(row);
  return { ok: true, choice: choice };
}
