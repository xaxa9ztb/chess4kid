// Kiểm tra mọi màn trong bài học đều giải được bằng lời giải mẫu. Chạy: node tests/lessons.test.js
const LESSONS = require('../js/lessons.js');
const Puzzle = require('../js/puzzle.js');
let ok = true;
for (const lesson of LESSONS) {
  lesson.levels.forEach((lv, i) => {
    const p = new Puzzle(lv);
    let err = null;
    if (lv.goal === 'tap') {
      for (const t of lv.targets) if (!p.tap(t)) err = 'tap ' + t;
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
process.exit(ok ? 0 : 1);
