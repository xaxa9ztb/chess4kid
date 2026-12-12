// Kiểm tra luật thắng/thua của mini-game và sổ ôn tập. Chạy: node tests/minigame.test.js
const MiniGame = require('../js/minigame.js');
const Review = require('../js/review.js');
const LESSONS = require('../js/lessons.js');
let ok = true;
const check = (cond, name) => { console.log(cond ? 'OK  ' : 'FAIL', name); if (!cond) ok = false; };

{ const g = new MiniGame({ type: 'race', fen: '8/P7/8/8/8/8/7p/8 w - - 0 1' }); g.play(8, 0); check(g.status === 'won', 'Cướp cờ: Tốt Trắng lên cuối bàn là thắng'); }
{ const g = new MiniGame({ type: 'race', fen: '8/8/8/8/8/8/p6P/8 b - - 0 1', ai: 1 }); g.game.turn = 'b'; g.aiMove(); check(g.status === 'lost', 'Cướp cờ: Tốt Đen lên cuối bàn là thua'); }
{ const g = new MiniGame({ type: 'hunt', fen: '8/p7/8/8/8/8/8/R7 w - - 0 1' }); g.play(56, 8); check(g.status === 'won', 'Săn Tốt: ăn hết là thắng'); }
{ const g = new MiniGame({ type: 'hunt', fen: '8/8/8/8/8/1p6/R7/8 b - - 0 1', ai: 2 }); g.aiMove(); check(g.status === 'lost', 'Săn Tốt: bị ăn quân là thua'); }
{ const g = new MiniGame({ type: 'mate', fen: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1', maxMoves: 5 }); g.play(63, 9); check(g.status === 'won', 'Chiếu hết: thắng'); }
{ const g = new MiniGame({ type: 'mate', fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1', maxMoves: 5 }); g.play(58, 10); check(g.status === 'lost' && /hòa/.test(g.reason), 'Chiếu hết: để hòa (hết nước đi) là thua'); }
{
  const g = new MiniGame({ type: 'opening', fen: LESSONS.START, maxMoves: 4, ai: 1 });
  const W = [['e2', 'e4'], ['g1', 'f3'], ['f1', 'c4'], ['e1', 'g1']];
  const { sqIndex } = require('../js/chess.js');
  for (const [a, b] of W) {
    if (g.over) break;
    if (!g.play(sqIndex(a), sqIndex(b))) { // máy có thể chặn nước đi; khi đó bỏ qua
      const m = g.game.moves()[0]; g.play(m.from, m.to);
    }
    g.aiMove();
  }
  const c = g.openingChecks();
  check(g.over && c.length === 4, 'Khai cuộc: chấm điểm sau số nước quy định');
}
{ const g = new MiniGame({ type: 'score', fen: '8/8/8/3p4/8/8/8/3R4 w - - 0 1', maxMoves: 1, need: 1, ai: 1 }); g.play(59, 27); g.aiMove(); check(g.status === 'won', 'Đội quân đói bụng: hơn điểm là thắng'); }
// Mọi mini-game trong giáo trình đều khởi tạo được và có nước đi
for (const l of LESSONS) if (l.game) { const g = new MiniGame(l.game); check(g.game.moves().length > 0 && !g.over, 'mini-game ' + l.id); }

// Sổ ôn tập
{
  const items = {};
  Review.record(items, 'a:p:0', true, '2026-01-01');
  Review.record(items, 'a:p:1', false, '2026-01-01');
  Review.record(items, 'a:p:2', true, '2026-01-01');
  Review.record(items, 'a:p:2', true, '2026-01-02');
  check(items['a:p:2'].due === '2026-01-04', 'ôn tập: làm đúng liên tiếp thì giãn ngày');
  const picked = Review.pick(items, 5, '2026-01-02');
  check(picked[0] === 'a:p:0' || picked[0] === 'a:p:1', 'ôn tập: bài đến hạn lên trước');
  check(Review.pick(items, 5, '2026-01-02')[2] === 'a:p:2', 'ôn tập: chưa đến hạn thì xếp sau');
  let st = Review.streak(null, '2026-01-01'); st = Review.streak(st, '2026-01-02'); st = Review.streak(st, '2026-01-02');
  check(st.days === 2, 'ôn tập: đếm ngày liền');
  st = Review.streak(st, '2026-01-05');
  check(st.days === 1, 'ôn tập: bỏ ngày thì đếm lại');
  check(Review.addDays('2026-12-31', 1) === '2027-01-01', 'ôn tập: cộng ngày qua năm mới');
}
process.exit(ok ? 0 : 1);
