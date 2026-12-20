// Пересобирает блок со списками кандидатов в backend/google-apps-script.gs из js/data.js.
// Запуск (нужен Node.js):  node tools/update-script.js
// После этого вставь свежий backend/google-apps-script.gs в Google Apps Script (см. README, «Обновить скрипт»).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const D = require(path.join(root, 'js', 'data.js'));
const lists = {};
for (const n of D.nominations) {
  const L = D.listOf(n);
  if (!L) continue;
  lists[n.id] = { t: L.t, names: Object.fromEntries(L.items) };
}
const block = '// <LISTS:begin> — этот блок собирается автоматически из js/data.js (tools/update-script.js). Руками не править.\n' +
  'var LISTS_VERSION = ' + JSON.stringify(D.listsSignature()) + ';\n' +
  'var LISTS = ' + JSON.stringify(lists) + ';\n' +
  '// <LISTS:end>';
const file = path.join(root, 'backend', 'google-apps-script.gs');
let src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('// <LISTS:begin>'), b = src.indexOf('// <LISTS:end>');
if (a < 0 || b < 0) { console.error('Не нашёл маркеры LISTS в скрипте'); process.exit(1); }
src = src.slice(0, a) + block + src.slice(b + '// <LISTS:end>'.length);
fs.writeFileSync(file, src);
console.log('Готово. Номинаций со списками: ' + Object.keys(lists).length + ', подпись: ' + D.listsSignature());
