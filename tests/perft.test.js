// Kiểm tra bộ luật bằng perft (số nước đi đã biết). Chạy: node tests/perft.test.js
const { Chess, bestMove } = require('../js/chess.js');
function perft(g, d) {
  if (d === 0) return 1;
  let n = 0;
  for (const m of g.moves()) { g.makeMove(m); n += perft(g, d - 1); g.undo(); }
  return n;
}
const cases = [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 3, 8902],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
];
let ok = true;
for (const [fen, d, exp] of cases) {
  const got = perft(new Chess(fen), d);
  console.log(got === exp ? 'OK  ' : 'FAIL', fen, d, got, exp);
  if (got !== exp) ok = false;
}
// Máy phải thấy chiếu hết trong 1 nước
const g = new Chess('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
const m = bestMove(g, 3); g.makeMove(m);
console.log(g.isCheckmate() ? 'OK   máy chiếu hết' : 'FAIL máy chiếu hết');
if (!g.isCheckmate()) ok = false;
process.exit(ok ? 0 : 1);
