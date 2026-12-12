/* Bộ luật cờ vua đơn giản, không phụ thuộc thư viện ngoài.
 * Ô được đánh số 0..63: 0 = a8, 7 = h8, 56 = a1, 63 = h1.
 */
(function (global) {
  'use strict';

  const FILES = 'abcdefgh';
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const KNIGHT_STEPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const KING_STEPS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

  function fileOf(sq) { return sq % 8; }
  function rowOf(sq) { return Math.floor(sq / 8); }
  function sqName(sq) { return FILES[fileOf(sq)] + (8 - rowOf(sq)); }
  function sqIndex(name) { return (8 - parseInt(name[1], 10)) * 8 + FILES.indexOf(name[0]); }
  function at(f, r) { return (f < 0 || f > 7 || r < 0 || r > 7) ? -1 : r * 8 + f; }
  function other(color) { return color === 'w' ? 'b' : 'w'; }

  class Chess {
    constructor(fen) { this.load(fen || START_FEN); }

    load(fen) {
      const parts = fen.trim().split(/\s+/);
      this.board = new Array(64).fill(null);
      let sq = 0;
      for (const ch of parts[0]) {
        if (ch === '/') continue;
        if (/\d/.test(ch)) { sq += parseInt(ch, 10); continue; }
        const color = ch === ch.toUpperCase() ? 'w' : 'b';
        this.board[sq++] = { type: ch.toLowerCase(), color };
      }
      this.turn = parts[1] || 'w';
      this.castling = (parts[2] && parts[2] !== '-') ? parts[2] : '';
      this.ep = (parts[3] && parts[3] !== '-') ? sqIndex(parts[3]) : -1;
      this.halfmove = parseInt(parts[4] || '0', 10);
      this.history = [];
    }

    fen() {
      let s = '';
      for (let r = 0; r < 8; r++) {
        let empty = 0;
        for (let f = 0; f < 8; f++) {
          const p = this.board[r * 8 + f];
          if (!p) { empty++; continue; }
          if (empty) { s += empty; empty = 0; }
          s += p.color === 'w' ? p.type.toUpperCase() : p.type;
        }
        if (empty) s += empty;
        if (r < 7) s += '/';
      }
      return [s, this.turn, this.castling || '-', this.ep >= 0 ? sqName(this.ep) : '-', this.halfmove, 1].join(' ');
    }

    get(sq) { return this.board[sq]; }

    kingSquare(color) {
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (p && p.type === 'k' && p.color === color) return i;
      }
      return -1;
    }

    /* Ô sq có bị quân màu byColor tấn công không? */
    isAttacked(sq, byColor) {
      const f = fileOf(sq), r = rowOf(sq);
      const b = this.board;
      // Tốt: tốt trắng tấn công lên trên (hàng nhỏ hơn)
      const pr = byColor === 'w' ? r + 1 : r - 1;
      for (const df of [-1, 1]) {
        const s = at(f + df, pr);
        if (s >= 0 && b[s] && b[s].color === byColor && b[s].type === 'p') return true;
      }
      for (const [df, dr] of KNIGHT_STEPS) {
        const s = at(f + df, r + dr);
        if (s >= 0 && b[s] && b[s].color === byColor && b[s].type === 'n') return true;
      }
      for (const [df, dr] of KING_STEPS) {
        const s = at(f + df, r + dr);
        if (s >= 0 && b[s] && b[s].color === byColor && b[s].type === 'k') return true;
      }
      const slide = (dirs, types) => {
        for (const [df, dr] of dirs) {
          let nf = f + df, nr = r + dr, s;
          while ((s = at(nf, nr)) >= 0) {
            const p = b[s];
            if (p) {
              if (p.color === byColor && types.includes(p.type)) return true;
              break;
            }
            nf += df; nr += dr;
          }
        }
        return false;
      };
      return slide(ROOK_DIRS, 'rq') || slide(BISHOP_DIRS, 'bq');
    }

    inCheck(color) {
      color = color || this.turn;
      const k = this.kingSquare(color);
      return k >= 0 && this.isAttacked(k, other(color));
    }

    /* Nước đi giả hợp lệ (chưa kiểm tra vua bị chiếu). */
    pseudoMoves(color, onlyFrom) {
      const moves = [];
      const b = this.board;
      const enemy = other(color);
      const add = (from, to, flags, promotion) => {
        moves.push({ from, to, piece: b[from].type, color, captured: b[to] ? b[to].type : (flags === 'e' ? 'p' : null), flags: flags || '', promotion: promotion || null });
      };
      for (let from = 0; from < 64; from++) {
        const p = b[from];
        if (!p || p.color !== color) continue;
        if (onlyFrom !== undefined && onlyFrom !== from) continue;
        const f = fileOf(from), r = rowOf(from);
        if (p.type === 'p') {
          const dir = color === 'w' ? -1 : 1;
          const startRow = color === 'w' ? 6 : 1;
          const lastRow = color === 'w' ? 0 : 7;
          const pushPawn = (to, flags) => {
            if (rowOf(to) === lastRow) {
              for (const pr of ['q', 'r', 'b', 'n']) add(from, to, flags ? flags + 'p' : 'p', pr);
            } else add(from, to, flags);
          };
          const one = at(f, r + dir);
          if (one >= 0 && !b[one]) {
            pushPawn(one, '');
            const two = at(f, r + 2 * dir);
            if (r === startRow && two >= 0 && !b[two]) add(from, two, 'd');
          }
          for (const df of [-1, 1]) {
            const t = at(f + df, r + dir);
            if (t < 0) continue;
            if (b[t] && b[t].color === enemy) pushPawn(t, 'c');
            else if (t === this.ep && !b[t]) add(from, t, 'e');
          }
        } else if (p.type === 'n' || p.type === 'k') {
          const steps = p.type === 'n' ? KNIGHT_STEPS : KING_STEPS;
          for (const [df, dr] of steps) {
            const t = at(f + df, r + dr);
            if (t < 0) continue;
            if (!b[t]) add(from, t, '');
            else if (b[t].color === enemy) add(from, t, 'c');
          }
          if (p.type === 'k') this._castleMoves(from, color, add);
        } else {
          const dirs = p.type === 'r' ? ROOK_DIRS : p.type === 'b' ? BISHOP_DIRS : ROOK_DIRS.concat(BISHOP_DIRS);
          for (const [df, dr] of dirs) {
            let nf = f + df, nr = r + dr, t;
            while ((t = at(nf, nr)) >= 0) {
              if (!b[t]) add(from, t, '');
              else { if (b[t].color === enemy) add(from, t, 'c'); break; }
              nf += df; nr += dr;
            }
          }
        }
      }
      return moves;
    }

    _castleMoves(from, color, add) {
      const home = color === 'w' ? 60 : 4;
      if (from !== home) return;
      const b = this.board;
      const enemy = other(color);
      const rights = color === 'w' ? ['K', 'Q'] : ['k', 'q'];
      if (this.isAttacked(home, enemy)) return;
      // Nhập thành cánh vua
      if (this.castling.includes(rights[0])) {
        const rook = b[home + 3];
        if (rook && rook.type === 'r' && rook.color === color && !b[home + 1] && !b[home + 2] &&
            !this.isAttacked(home + 1, enemy) && !this.isAttacked(home + 2, enemy)) add(from, home + 2, 'k');
      }
      // Nhập thành cánh hậu
      if (this.castling.includes(rights[1])) {
        const rook = b[home - 4];
        if (rook && rook.type === 'r' && rook.color === color && !b[home - 1] && !b[home - 2] && !b[home - 3] &&
            !this.isAttacked(home - 1, enemy) && !this.isAttacked(home - 2, enemy)) add(from, home - 2, 'q');
      }
    }

    /* Áp dụng nước đi (không kiểm tra hợp lệ). */
    _apply(m) {
      const b = this.board;
      this.history.push({ board: b.slice(), turn: this.turn, castling: this.castling, ep: this.ep, halfmove: this.halfmove, move: m });
      const piece = b[m.from];
      b[m.to] = m.promotion ? { type: m.promotion, color: piece.color } : piece;
      b[m.from] = null;
      if (m.flags.includes('e')) {
        const capSq = m.to + (piece.color === 'w' ? 8 : -8);
        b[capSq] = null;
      }
      if (m.flags === 'k') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = null; }
      if (m.flags === 'q') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = null; }
      // Cập nhật quyền nhập thành
      const strip = (chars) => { for (const c of chars) this.castling = this.castling.replace(c, ''); };
      if (piece.type === 'k') strip(piece.color === 'w' ? 'KQ' : 'kq');
      for (const s of [m.from, m.to]) {
        if (s === 63) strip('K');
        if (s === 56) strip('Q');
        if (s === 7) strip('k');
        if (s === 0) strip('q');
      }
      this.ep = m.flags === 'd' ? (m.from + m.to) / 2 : -1;
      this.halfmove = (piece.type === 'p' || m.captured) ? 0 : this.halfmove + 1;
      this.turn = other(this.turn);
    }

    undo() {
      const h = this.history.pop();
      if (!h) return null;
      this.board = h.board;
      this.turn = h.turn;
      this.castling = h.castling;
      this.ep = h.ep;
      this.halfmove = h.halfmove;
      return h.move;
    }

    /* Các nước đi hợp lệ của bên đang đi. Nếu bên đó không có Vua
     * (dùng cho bài học), mọi nước giả hợp lệ đều được chấp nhận. */
    moves(opts) {
      opts = opts || {};
      const color = this.turn;
      const from = opts.square !== undefined ? (typeof opts.square === 'string' ? sqIndex(opts.square) : opts.square) : undefined;
      const pseudo = this.pseudoMoves(color, from);
      if (this.kingSquare(color) < 0) return pseudo;
      const legal = [];
      for (const m of pseudo) {
        this._apply(m);
        if (!this.inCheck(color)) legal.push(m);
        this.undo();
      }
      return legal;
    }

    move(from, to, promotion) {
      if (typeof from === 'string') from = sqIndex(from);
      if (typeof to === 'string') to = sqIndex(to);
      const cands = this.moves({ square: from }).filter(m => m.to === to);
      if (!cands.length) return null;
      const m = cands.find(c => !c.promotion || c.promotion === (promotion || 'q'));
      this._apply(m);
      return m;
    }

    makeMove(m) { this._apply(m); return m; }

    isCheckmate() { return this.inCheck() && this.moves().length === 0; }
    isStalemate() { return !this.inCheck() && this.moves().length === 0; }

    insufficientMaterial() {
      const pieces = this.board.filter(p => p && p.type !== 'k');
      if (pieces.length === 0) return true;
      if (pieces.length === 1 && (pieces[0].type === 'b' || pieces[0].type === 'n')) return true;
      return false;
    }

    isDraw() { return this.isStalemate() || this.insufficientMaterial() || this.halfmove >= 100; }
    isGameOver() { return this.moves().length === 0 || this.insufficientMaterial() || this.halfmove >= 100; }
  }

  /* ---------- Máy chơi cờ ---------- */
  const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const CENTER = [0, 1, 2, 3, 3, 2, 1, 0];

  function evaluate(game) {
    // Điểm theo góc nhìn bên Trắng
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const p = game.board[i];
      if (!p) continue;
      const f = fileOf(i), r = rowOf(i);
      let v = VALUE[p.type];
      if (p.type === 'n' || p.type === 'b') v += (CENTER[f] + CENTER[r]) * 4;
      if (p.type === 'p') {
        const adv = p.color === 'w' ? 6 - r : r - 1;
        v += adv * 6 + (f >= 2 && f <= 5 ? adv * 2 : 0);
      }
      score += p.color === 'w' ? v : -v;
    }
    return score;
  }

  function orderMoves(moves) {
    return moves.sort((a, b) => {
      const va = (a.captured ? VALUE[a.captured] * 10 - VALUE[a.piece] : 0) + (a.promotion ? 800 : 0);
      const vb = (b.captured ? VALUE[b.captured] * 10 - VALUE[b.piece] : 0) + (b.promotion ? 800 : 0);
      return vb - va;
    });
  }

  function negamax(game, depth, alpha, beta) {
    const moves = game.moves();
    const sign = game.turn === 'w' ? 1 : -1;
    if (moves.length === 0) return game.inCheck() ? -100000 - depth : 0;
    if (depth === 0) return sign * evaluate(game);
    let best = -Infinity;
    for (const m of orderMoves(moves)) {
      game._apply(m);
      const v = -negamax(game, depth - 1, -beta, -alpha);
      game.undo();
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  /* level: 1 = Dễ, 2 = Vừa, 3 = Khó */
  function bestMove(game, level) {
    const moves = game.moves();
    if (!moves.length) return null;
    if (level <= 1) {
      // Dễ: thường đi ngẫu nhiên, đôi khi ăn quân
      const caps = moves.filter(m => m.captured);
      if (caps.length && Math.random() < 0.5) return caps[Math.floor(Math.random() * caps.length)];
      return moves[Math.floor(Math.random() * moves.length)];
    }
    const depth = level === 2 ? 1 : 3;
    let best = [], bestScore = -Infinity;
    for (const m of orderMoves(moves)) {
      game._apply(m);
      let v = -negamax(game, depth - 1, -Infinity, Infinity);
      game.undo();
      if (level === 2) v += Math.random() * 40; // thêm chút ngẫu nhiên cho vui
      if (v > bestScore + 0.5) { bestScore = v; best = [m]; }
      else if (Math.abs(v - bestScore) <= 0.5) best.push(m);
    }
    return best[Math.floor(Math.random() * best.length)];
  }

  /* Nước tốt nhất, không ngẫu nhiên (dùng cho bài tập có máy đáp trả, để kết quả luôn giống nhau). */
  function bestMoveFixed(game, depth) {
    const moves = game.moves();
    if (!moves.length) return null;
    let best = null, bestScore = -Infinity;
    for (const m of orderMoves(moves)) {
      game._apply(m);
      const v = -negamax(game, depth - 1, -Infinity, Infinity);
      game.undo();
      if (v > bestScore) { bestScore = v; best = m; }
    }
    return best;
  }

  /* Điểm của bên đang đi khi tìm sâu depth nước (lớn hơn 90000 nghĩa là chiếu hết được). */
  function searchScore(game, depth) { return negamax(game, depth, -Infinity, Infinity); }

  const api = { Chess, START_FEN, sqName, sqIndex, bestMove, bestMoveFixed, searchScore, evaluate, VALUE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.ChessLib = api;
})(this);
