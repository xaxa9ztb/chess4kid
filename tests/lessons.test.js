// Kiểm tra mọi màn trong bài học đều giải được bằng lời giải mẫu. Chạy: node tests/lessons.test.js
const LESSONS = require('../js/lessons.js');
const Puzzle = require('../js/puzzle.js');
const { sqName } = require('../js/chess.js');
let ok = true;
for (const lesson of LESSONS) {
  lesson.levels.forEach((lv, i) => {
    const p = new Puzzle(lv);
    let err = null;
    if (lv.goal === 'tap') {
      for (const t of lv.targets) if (!p.tap(t)) err = 'tap ' + t;
    } else if (lv.goal === 'find') {
      for (const f of lv.finds) {
        const sq = p.game.board.findIndex(x => x && x.type === f.toLowerCase() && x.color === (f === f.toUpperCase() ? 'w' : 'b'));
        if (sq < 0 || !p.tap(sqName(sq))) { err = 'find ' + f; break; }
      }
      if (!err && p.tap('e4') !== null) err = 'tap after done';
    } else {
      for (const mv of lv.solution) {
        const r = p.play(mv.slice(0, 2), mv.slice(2, 4));
        if (!r) { err = 'illegal ' + mv; break; }
      }
      if (!err && p.rating() !== 3) err = 'rating ' + p.rating();
    }
    if (!err && !p.done) err = 'not done';
    console.log(err ? 'FAIL' : 'OK  ', lesson.id, i + 1, err || '');
    if (err) ok = false;
  });
}
// Mỗi bài phải có huy hiệu, chặng hợp lệ và id không trùng
const ids = new Set();
for (const l of LESSONS) {
  const bad = !l.badge || !l.badge.emoji || !l.badge.name || !LESSONS.chapters[l.chapter] || ids.has(l.id) || !l.intro.length;
  ids.add(l.id);
  if (bad) { console.log('FAIL meta', l.id); ok = false; }
}
// Bấm sai trong màn "find" không được tính là đúng
{
  const lv = LESSONS.find(l => l.id === 'army').levels[0];
  const p = new Puzzle(lv);
  if (p.tap('d1') !== false || p.tap('e4') !== false || p.tap('e1') !== true) { console.log('FAIL find wrong-tap'); ok = false; }
}
process.exit(ok ? 0 : 1);
