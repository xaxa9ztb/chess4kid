/* Các phép tính chiến thuật đơn giản dùng chung cho bài tập, mini-game và bộ sinh bài:
 * quân nào bị đánh, quân nào được bảo vệ, quân nào đang "treo", đánh đôi, ghim quân.
 * Điểm quân theo cách dạy trẻ: Tốt 1, Mã 3, Tượng 3, Xe 5, Hậu 9.
 */
(function (global) {
  'use strict';
  const lib = (typeof module !== 'undefined' && module.exports) ? require('./chess.js') : global.ChessLib;
  const { Chess, sqName } = lib;

  const POINTS = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
  const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const KING = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const other = (c) => (c === 'w' ? 'b' : 'w');
  const at = (f, r) => (f < 0 || f > 7 || r < 0 || r > 7 ? -1 : r * 8 + f);

  /* Các ô mà quân ở ô from đang "nhìn" (tấn công / bảo vệ), tính cả ô có quân. */
  function attackSquares(board, from) {
    const p = board[from];
    if (!p) return [];
    const f = from % 8, r = Math.floor(from / 8), out = [];
    if (p.type === 'p') {
      const dr = p.color === 'w' ? -1 : 1;
      for (const df of [-1, 1]) { const s = at(f + df, r + dr); if (s >= 0) out.push(s); }
      return out;
    }
    if (p.type === 'n' || p.type === 'k') {
      for (const [df, dr] of (p.type === 'n' ? KNIGHT : KING)) { const s = at(f + df, r + dr); if (s >= 0) out.push(s); }
      return out;
    }
    const dirs = p.type === 'r' ? ROOK : p.type === 'b' ? BISHOP : ROOK.concat(BISHOP);
    for (const [df, dr] of dirs) {
      let nf = f + df, nr = r + dr, s;
      while ((s = at(nf, nr)) >= 0) { out.push(s); if (board[s]) break; nf += df; nr += dr; }
    }
    return out;
  }

  /* Danh sách ô của các quân màu color đang nhìn ô sq. */
  function attackers(board, sq, color) {
    const out = [];
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (p && p.color === color && i !== sq && attackSquares(board, i).includes(sq)) out.push(i);
    }
    return out;
  }

  const isAttackedBy = (board, sq, color) => attackers(board, sq, color).length > 0;

  /* Quân ở ô sq có đang "treo" không: bị đánh mà không ai bảo vệ, hoặc bị quân nhỏ hơn đánh. */
  function isHanging(board, sq) {
    const p = board[sq];
    if (!p || p.type === 'k') return false;
    const atk = attackers(board, sq, other(p.color));
    if (!atk.length) return false;
    if (!attackers(board, sq, p.color).length) return true;
    return atk.some(a => POINTS[board[a].type] < POINTS[p.type]);
  }

  function hangingSquares(board, color) {
    const out = [];
    for (let i = 0; i < 64; i++) if (board[i] && board[i].color === color && isHanging(board, i)) out.push(i);
    return out;
  }

  /* Ăn quân này được lời bao nhiêu điểm (tính đơn giản: ăn quân có bảo vệ thì mất quân đi ăn). */
  function captureGain(board, m) {
    if (!m.captured) return 0;
    const target = POINTS[m.captured];
    const defended = m.flags.includes('e') ? false : attackers(board, m.to, board[m.to].color).length > 0;
    return defended ? target - POINTS[m.piece] : target;
  }

  function material(board, color) {
    return board.reduce((s, p) => s + (p && p.color === color && p.type !== 'k' ? POINTS[p.type] : 0), 0);
  }

  /* Sau nước m (đã đi), quân vừa đi có đánh đôi không: nhìn ít nhất 2 mục tiêu đáng giá
   * (Vua, quân to hơn nó, hoặc quân không được bảo vệ) và bản thân đứng an toàn. */
  function forkTargets(board, sq) {
    const p = board[sq];
    const enemy = other(p.color);
    if (isAttackedBy(board, sq, enemy)) {
      // đứng ở ô bị đánh thì chỉ được tính nếu có bảo vệ và mọi quân đánh nó đều to hơn
      const atk = attackers(board, sq, enemy);
      const defended = attackers(board, sq, p.color).length > 0;
      if (!defended || atk.some(a => POINTS[board[a].type] <= POINTS[p.type])) return [];
    }
    return attackSquares(board, sq).filter(s => {
      const t = board[s];
      if (!t || t.color !== enemy) return false;
      if (t.type === 'k') return true;
      return POINTS[t.type] > POINTS[p.type] || !attackers(board, s, enemy).length;
    });
  }

  /* Các quân màu color đang bị ghim vào Vua của mình. */
  function pinnedPieces(board, color) {
    const k = board.findIndex(p => p && p.type === 'k' && p.color === color);
    if (k < 0) return [];
    const out = [];
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p || p.color !== color || p.type === 'k') continue;
      const b2 = board.slice();
      b2[i] = null;
      const before = attackers(board, k, other(color)).length;
      const after = attackers(b2, k, other(color)).filter(a => 'rbq'.includes(b2[a].type)).length;
      if (after > before) out.push(i);
    }
    return out;
  }

  /* Quân vừa đi tới ô sq có ghim được quân nào vào Vua hoặc Hậu không. */
  function pinsBy(board, sq) {
    const p = board[sq];
    if (!p || !'rbq'.includes(p.type)) return [];
    const enemy = other(p.color);
    const f = sq % 8, r = Math.floor(sq / 8), out = [];
    const dirs = p.type === 'r' ? ROOK : p.type === 'b' ? BISHOP : ROOK.concat(BISHOP);
    for (const [df, dr] of dirs) {
      let nf = f + df, nr = r + dr, s, first = -1;
      while ((s = at(nf, nr)) >= 0) {
        const t = board[s];
        if (t) {
          if (first < 0) { if (t.color !== enemy || t.type === 'k') break; first = s; }
          else {
            if (t.color === enemy && (t.type === 'k' || POINTS[t.type] > POINTS[board[first].type])) out.push(first);
            break;
          }
        }
        nf += df; nr += dr;
      }
    }
    return out;
  }

  const api = { POINTS, attackSquares, attackers, isAttackedBy, isHanging, hangingSquares, captureGain, material, forkTargets, pinnedPieces, pinsBy, other, Chess, sqName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.Tactics = api;
})(this);
