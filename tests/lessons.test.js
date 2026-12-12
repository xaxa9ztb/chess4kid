// Kiểm tra mọi bài tập trong giáo trình đều giải được, và bài kiểm tra chấm đúng/sai chính xác.
// Chạy: node tests/lessons.test.js
const LESSONS = require('../js/lessons.js');
const Puzzle = require('../js/puzzle.js');
const { Chess, sqName, bestMoveFixed } = require('../js/chess.js');
let ok = true, count = 0;
const fail = (...a) => { console.log('FAIL', ...a); ok = false; };

function solve(lv) {
  const p = new Puzzle(lv, true);
  if (lv.goal === 'tap' || lv.goal === 'tapall') for (const t of lv.targets) p.tap(t);
  else if (lv.goal === 'find') {
    for (const f of lv.finds) {
      const sq = p.game.board.findIndex(x => x && x.type === f.toLowerCase() && x.color === (f === f.toUpperCase() ? 'w' : 'b'));
      p.tap(sqName(sq));
    }
  } else if (lv.goal === 'ask') p.answer(lv.answer);
  else if (lv.goal === 'mate' && lv.n > 1) {
    for (let i = 0; i < lv.n && !p.done && !p.failed; i++) {
      const m = bestMoveFixed(p.game, 3);
      p.play(m.from, m.to);
    }
  } else {
    const sol = lv.solution || [lv.accept[0]];
    for (const mv of sol) if (!p.play(mv.slice(0, 2), mv.slice(2, 4))) return { p, err: 'illegal ' + mv };
  }
  return { p, err: p.clean ? null : `not clean done=${p.done} failed=${p.failed} mistakes=${p.mistakes} moves=${p.moveCount}/${lv.par}` };
}

// Một nước sai phải bị chấm sai trong bài kiểm tra
function wrongIsWrong(lv) {
  const p = new Puzzle(lv, true);
  if (lv.goal === 'ask') { const w = lv.answer === 0 ? 1 : 0; p.answer(w); return p.failed; }
  if (lv.goal === 'tapall' || lv.goal === 'tap') {
    const sq = Array.from({ length: 64 }, (_, i) => sqName(i)).find(s => !lv.targets.includes(s));
    p.tap(sq); return p.failed;
  }
  if (!p.oneMove) return true;
  const accept = lv.accept || lv.solution;
  for (let s = 0; s < 64; s++) {
    for (const m of p.legalMoves(s)) {
      const u = sqName(m.from) + sqName(m.to);
      if (accept.includes(u)) continue;
      const q = new Puzzle(lv, true);
      const r = q.play(m.from, m.to);
      if (r && !r.done) return q.failed;
    }
  }
  return false; // không có nước sai nào: bài quá dễ
}

for (const lesson of LESSONS) {
  for (const [kind, list] of [['p', lesson.levels], ['q', lesson.quiz]]) {
    const fens = new Set();
    list.forEach((lv, i) => {
      count++;
      if (!lv.text) fail(lesson.id, kind, i, 'no text');
      const { err } = solve(lv);
      if (err) fail(lesson.id, kind, i + 1, err, lv.fen);
      if (!wrongIsWrong(lv)) fail(lesson.id, kind, i + 1, 'wrong answer not detected', lv.fen);
      const key = lv.fen + (lv.goal === 'tap' || lv.goal === 'tapall' ? lv.targets.join() : '') + (lv.stars || '') + (lv.text || '') + JSON.stringify([lv.marks, lv.options, lv.answer]);
      if (fens.has(key) && lv.goal !== 'find') fail(lesson.id, kind, i + 1, 'duplicate');
      fens.add(key);
    });
  }
  if (lesson.quiz.length !== 5) fail(lesson.id, 'quiz must have 5');
  if (lesson.levels.length < 8) fail(lesson.id, 'practice too short');
}
console.log(`OK   ${count} bài tập giải được và chấm đúng/sai`);

// Thông tin bài, chặng, huy hiệu
const ids = new Set();
for (const l of LESSONS) {
  if (!l.badge || !l.badge.emoji || !l.badge.name || !LESSONS.chapters[l.chapter] || ids.has(l.id) || !l.intro.length) fail('meta', l.id);
  ids.add(l.id);
  for (const s of l.intro) if (s.fen) new Chess(s.fen);
}
if (LESSONS.length !== 24) fail('cần 24 bài, có', LESSONS.length);
// Bài tập cố định: mở lại vẫn giống nhau
{
  delete require.cache[require.resolve('../js/lessons.js')];
  const again = require('../js/lessons.js');
  if (JSON.stringify(again[5].levels) !== JSON.stringify(LESSONS[5].levels)) fail('bài tập phải cố định theo hạt giống');
}
// Luyện tập: làm sai thì được làm lại, không bị đánh trượt
{
  const lv = LESSONS.find(l => l.id === 'mate1').levels[0];
  const p = new Puzzle(lv, false);
  let wrong = null;
  for (let s = 0; s < 64 && !wrong; s++) for (const m of p.legalMoves(s)) { const u = sqName(m.from) + sqName(m.to); if (!lv.accept.includes(u)) { wrong = m; break; } }
  const r = p.play(wrong.from, wrong.to);
  if (!r.wrong || p.failed || p.mistakes !== 1 || p.game.fen() !== new Chess(lv.fen).fen()) fail('practice wrong move should reset');
  const mv = lv.accept[0];
  p.play(mv.slice(0, 2), mv.slice(2, 4));
  if (!p.done || p.rating() !== 2) fail('practice rating after one mistake');
}
// Vua không được đi vào ô bị đánh
{
  const p = new Puzzle({ fen: '8/8/8/5r2/3K4/8/8/8 w - - 0 1', goal: 'stars', stars: ['c3'], pseudo: true, safe: true }, false);
  const r = p.play('d4', 'e5');
  if (!r || r.wrong !== 'illegal') fail('king into attacked square must be illegal');
}
process.exit(ok ? 0 : 1);
