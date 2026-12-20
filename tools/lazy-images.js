// Makes the pictures of the spreads load only when the spread is opened.
//   node tools/lazy-images.js apply   -> adds  data-lz loading="lazy" decoding="async"  to every <img> inside the spreads
//   node tools/lazy-images.js revert  -> takes exactly those attributes away again (nothing else is touched)
//   node tools/lazy-images.js status  -> how many pictures are marked
// Run it again after pasting new spreads into index.html: new pictures get the same treatment.
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'index.html');
const MARK = ' data-lz loading="lazy" decoding="async"';
const html = fs.readFileSync(file, 'utf8');
const cmd = process.argv[2];
const start = html.indexOf('class="spread');                       // the toolbar and the home stay as they are
const end = html.indexOf('<script src=', start);
if (start < 0 || end < 0) { console.error('spreads not found'); process.exit(1); }
const head = html.slice(0, start), body = html.slice(start, end), tail = html.slice(end);
const count = (s) => (s.match(/<img data-lz /g) || []).length;
if (cmd === 'status') { console.log('marked pictures:', count(body), '/', (body.match(/<img\b/g) || []).length); process.exit(0); }
let out;
if (cmd === 'apply') {
  out = body.replace(/<img\b([^>]*)>/g, (m, a) => /\bloading=|\bdata-lz\b/.test(a) ? m : `<img${MARK}${a}>`);
} else if (cmd === 'revert') {
  out = body.split('<img' + MARK).join('<img');
} else { console.error('use: apply | revert | status'); process.exit(1); }
fs.writeFileSync(file, head + out + tail);
console.log(cmd, 'done: marked pictures now', count(out));
