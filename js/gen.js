/* Bộ sinh bài tập: tạo thế cờ ngẫu nhiên nhưng cố định theo "hạt giống" (seed),
 * rồi dùng luật cờ và các phép tính chiến thuật để kiểm tra bài có đúng và có đáp án.
 * Nhờ vậy mỗi chủ đề có nhiều bài tập mà không phải viết tay từng thế cờ.
 */
(function (global) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const lib = node ? require('./chess.js') : global.ChessLib;
  const T = node ? require('./tactics.js') : global.Tactics;
  const { Chess, sqName, sqIndex, searchScore } = lib;

  const NAME = { k: 'Vua', q: 'Hậu', r: 'Xe', b: 'Tượng', n: 'Mã', p: 'Tốt' };
  const uci = (m) => sqName(m.from) + sqName(m.to);
  const fileOf = (s) => s % 8, rowOf = (s) => Math.floor(s / 8);
  const dist = (a, b) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rowOf(a) - rowOf(b)));

  /* ---------- Số ngẫu nhiên có hạt giống ---------- */
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    const f = () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const R = { f };
    R.int = (n) => Math.floor(f() * n);
    R.range = (a, b) => a + R.int(b - a + 1);
    R.pick = (arr) => arr[R.int(arr.length)];
    R.chance = (p) => f() < p;
    R.shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    return R;
  }

  /* ---------- Bàn cờ ---------- */
  // pieces: mảng 64 phần tử, mỗi ô là null hoặc chữ FEN ('R', 'p', ...)
  function toFen(pieces, turn, castling, ep) {
    let s = '';
    for (let r = 0; r < 8; r++) {
      let e = 0;
      for (let f = 0; f < 8; f++) {
        const p = pieces[r * 8 + f];
        if (!p) { e++; continue; }
        if (e) { s += e; e = 0; }
        s += p;
      }
      if (e) s += e;
      if (r < 7) s += '/';
    }
    return `${s} ${turn || 'w'} ${castling || '-'} ${ep || '-'} 0 1`;
  }
  const emptyBoard = () => new Array(64).fill(null);
  function freeSquare(R, pieces, filter) {
    for (let i = 0; i < 200; i++) {
      const s = R.int(64);
      if (!pieces[s] && (!filter || filter(s))) return s;
    }
    return -1;
  }
  const game = (pieces, turn, castling, ep) => new Chess(toFen(pieces, turn, castling, ep));
  const legalKings = (g) => {
    const wk = g.kingSquare('w'), bk = g.kingSquare('b');
    if (wk >= 0 && bk >= 0 && dist(wk, bk) < 2) return false;
    const enemy = g.turn === 'w' ? 'b' : 'w';
    return !(g.kingSquare(enemy) >= 0 && g.inCheck(enemy));
  };

  // thử tạo nhiều lần cho tới khi được bài hợp lệ
  function retry(R, fn, tries) {
    for (let i = 0; i < (tries || 3000); i++) { const v = fn(); if (v) return v; }
    throw new Error('Không sinh được bài tập');
  }

  /* Ô mà một quân đi tới được trên bàn cố định (dùng để tìm đường ngắn nhất). */
  function stepSquares(type, sq, board) {
    if (type === 'p') {
      const out = [], one = sq - 8;
      if (one >= 0 && !board[one]) {
        out.push(one);
        if (rowOf(sq) === 6 && !board[sq - 16]) out.push(sq - 16);
      }
      return out;
    }
    const b = board.slice();
    b[sq] = { type, color: 'w' };
    return T.attackSquares(b, sq).filter(s => !board[s]);
  }

  function bfs(type, start, board, allowed) {
    const d = new Array(64).fill(Infinity), par = new Array(64).fill(-1);
    d[start] = 0;
    const q = [start];
    while (q.length) {
      const s = q.shift();
      for (const t of stepSquares(type, s, board)) {
        if (d[t] !== Infinity || !allowed(t)) continue;
        d[t] = d[s] + 1; par[t] = s; q.push(t);
      }
    }
    return { d, par };
  }
  const pathTo = (par, t) => { const p = []; while (par[t] >= 0) { p.unshift([par[t], t]); t = par[t]; } return p; };

  function permutations(arr) {
    if (arr.length <= 1) return [arr];
    const out = [];
    arr.forEach((x, i) => permutations(arr.slice(0, i).concat(arr.slice(i + 1))).forEach(p => out.push([x].concat(p))));
    return out;
  }

  const objBoard = (pieces) => pieces.map(p => p ? { type: p.toLowerCase(), color: p === p.toUpperCase() ? 'w' : 'b' } : null);

  /* ================= CÁC DẠNG BÀI ================= */

  /* Lấy sao: một quân Trắng đi lấy n ngôi sao.
   * enemies: số quân Đen (khi đó không được đứng vào ô quân Đen ăn được). friends: số Tốt Trắng chắn đường. */
  function stars(R, o) {
    const type = o.piece, n = o.n || 2;
    return retry(R, () => {
      const P = emptyBoard();
      const start = type === 'p' ? 48 + R.int(8) : freeSquare(R, P, o.startFilter);
      P[start] = type.toUpperCase();
      for (let i = 0; i < (o.enemies || 0); i++) P[freeSquare(R, P, s => dist(s, start) > 1)] = R.pick(o.enemyTypes || ['p', 'n', 'b', 'r']);
      for (let i = 0; i < (o.friends || 0); i++) P[freeSquare(R, P, s => rowOf(s) > 0 && rowOf(s) < 7)] = 'P';
      const B = objBoard(P);
      B[start] = null;
      const attacked = new Set();
      if (o.enemies) for (let s = 0; s < 64; s++) if (T.isAttackedBy(B, s, 'b')) attacked.add(s);
      if (attacked.has(start)) return null;
      const allowed = (s) => !B[s] && !attacked.has(s);
      const from0 = bfs(type, start, B, allowed);
      const cands = [];
      for (let s = 0; s < 64; s++) if (from0.d[s] >= (o.minDist || 1) && from0.d[s] < Infinity) cands.push(s);
      if (cands.length < n) return null;
      const st = R.shuffle(cands).slice(0, n);
      const nodes = [start].concat(st);
      const runs = nodes.map(s => bfs(type, s, B, allowed));
      let best = null;
      for (const perm of permutations(st)) {
        let cur = start, sum = 0, ok = true;
        for (const s of perm) { const dd = runs[nodes.indexOf(cur)].d[s]; if (dd === Infinity) { ok = false; break; } sum += dd; cur = s; }
        if (ok && (!best || sum < best.sum)) best = { sum, perm };
      }
      if (!best || best.sum > (o.maxPar || 6) || best.sum < (o.minPar || n)) return null;
      const solution = [];
      let cur = start;
      for (const s of best.perm) { pathTo(runs[nodes.indexOf(cur)].par, s).forEach(([a, b]) => solution.push(sqName(a) + sqName(b))); cur = s; }
      return {
        fen: toFen(P), goal: 'stars', stars: st.map(sqName), par: best.sum, solution, safe: !!o.enemies, pseudo: type === 'k',
        text: o.text || (o.enemies ? `Lấy hết sao, nhưng đừng đứng vào ô quân Đen ăn được nhé!` : `Lấy hết sao bằng ít nước nhất nhé!`)
      };
    });
  }

  /* Bấm hết các ô quân Trắng đi tới được */
  function reach(R, o) {
    const type = o.piece;
    return retry(R, () => {
      const P = emptyBoard();
      const start = freeSquare(R, P, o.startFilter || (type === 'p' ? (s => rowOf(s) >= 2 && rowOf(s) <= 6) : null));
      P[start] = type.toUpperCase();
      for (let i = 0; i < (o.friends || 0); i++) P[freeSquare(R, P, s => dist(s, start) <= 3 && rowOf(s) > 0 && rowOf(s) < 7)] = 'P';
      for (let i = 0; i < (o.enemies || 0); i++) P[freeSquare(R, P, s => dist(s, start) <= 3 && rowOf(s) > 0 && rowOf(s) < 7)] = R.pick(o.enemyTypes || ['p', 'n', 'b', 'r']);
      const g = game(P);
      const targets = [...new Set(g.moves({ square: start }).map(m => sqName(m.to)))];
      if (targets.length < (o.min || 2) || targets.length > (o.max || 12)) return null;
      const empty = new Chess(toFen(P.map((p, i) => i === start ? p : null))).moves({ square: start }).length;
      if (o.friends && empty === targets.length) return null;
      return { fen: toFen(P), goal: 'tapall', targets, marks: [sqName(start)], text: o.text || `Bấm hết các ô ${NAME[type]} đi tới được nhé (cả ô ăn được quân Đen)!` };
    });
  }

  /* Ăn hết quân Đen: quân Trắng đi một đường, mỗi nước ăn một quân */
  function captureAll(R, o) {
    const type = o.piece, n = o.n || 3;
    return retry(R, () => {
      const P = emptyBoard();
      const start = type === 'p' ? 48 + R.int(8) : R.int(64);
      let cur = start;
      const path = [start];
      for (let i = 0; i < n; i++) {
        const B = objBoard(emptyBoard());
        let opts;
        if (type === 'p') opts = [cur - 9, cur - 7].filter(s => s >= 0 && Math.abs(fileOf(s) - fileOf(cur)) === 1);
        else opts = stepSquares(type, cur, B);
        opts = opts.filter(s => !path.includes(s));
        if (!opts.length) return null;
        cur = R.pick(opts);
        path.push(cur);
      }
      P[start] = type.toUpperCase();
      path.slice(1).forEach(s => { P[s] = R.pick(o.enemyTypes || ['p', 'n', 'b', 'r', 'q']); });
      if (type === 'p' && path.some(s => rowOf(s) === 0)) return null;
      const g = game(P);
      for (let i = 0; i < n; i++) {
        const m = g.move(path[i], path[i + 1]);
        if (!m || !m.captured) return null;
        g.turn = 'w'; g.ep = -1;
      }
      return { fen: toFen(P), goal: 'capture', par: n, solution: path.slice(1).map((s, i) => sqName(path[i]) + sqName(s)), text: o.text || `Ăn hết quân Đen, mỗi nước ăn một quân nhé!` };
    });
  }

  /* Đặt ngẫu nhiên vài quân hai bên (không có Vua) */
  function scatter(R, P, list, rowsOk) {
    for (const p of list) {
      const s = freeSquare(R, P, s => (rowsOk ? rowsOk(s, p) : true) && !(p.toLowerCase() === 'p' && (rowOf(s) === 0 || rowOf(s) === 7)));
      if (s < 0) return false;
      P[s] = p;
    }
    return true;
  }
  const near = (center, d) => (s) => dist(s, center) <= d;

  /* Chọn nước ăn quân: free = ăn quân không được bảo vệ; bigger = ăn quân nhiều điểm hơn; gain = ăn có lời nhất */
  function chooseCapture(R, o) {
    return retry(R, () => {
      const P = emptyBoard();
      const W = o.white || [R.pick(['Q', 'R', 'B', 'N'])];
      const center = 18 + R.int(28);
      const nb = o.blacks || R.range(2, 4);
      const blacks = [];
      for (let i = 0; i < nb; i++) blacks.push(R.pick(o.blackTypes || ['p', 'n', 'b', 'r', 'q']));
      if (!scatter(R, P, W.concat(blacks), () => true)) return null;
      const g = game(P);
      const B = g.board;
      const caps = g.moves().filter(m => m.captured);
      if (caps.length < 2) return null;
      const gains = caps.map(m => T.captureGain(B, m));
      let accept;
      if (o.mode === 'bigger') {
        if (caps.some(m => T.attackers(B, m.to, 'b').length)) return null;
        const best = Math.max(...caps.map(m => T.POINTS[m.captured]));
        accept = caps.filter(m => T.POINTS[m.captured] === best);
        if (accept.length === caps.length) return null;
      } else {
        const best = Math.max(...gains);
        if (best <= 0) return null;
        accept = caps.filter((m, i) => gains[i] === best);
        if (!gains.some(x => x < 0)) return null; // phải có "bẫy": ăn quân có bảo vệ
        if (o.mode === 'free' && accept.some(m => T.attackers(B, m.to, 'b').length)) return null;
      }
      if (accept.length > 2) return null;
      return {
        fen: toFen(P), goal: 'move', accept: accept.map(uci),
        text: o.text || (o.mode === 'bigger' ? 'Ăn quân nào được nhiều điểm nhất?' : o.mode === 'free' ? 'Ăn quân Đen không có ai bảo vệ nhé!' : 'Tìm nước ăn quân có lời nhất!'),
        hint: o.mode === 'bigger' ? 'Nhớ điểm: Tốt 1, Mã 3, Tượng 3, Xe 5, Hậu 9.' : 'Quân đó có bạn bảo vệ, ăn vào là bị ăn lại! Tìm quân không ai bảo vệ.'
      };
    });
  }

  /* Bấm quân: attacked = quân Trắng đang bị đánh; loose = quân Đen không có ai bảo vệ */
  function tapPieces(R, o) {
    return retry(R, () => {
      const P = emptyBoard();
      const W = [], Bl = [];
      for (let i = 0; i < (o.nw || 3); i++) W.push(R.pick(['Q', 'R', 'B', 'N', 'P', 'P']));
      for (let i = 0; i < (o.nb || 3); i++) Bl.push(R.pick(['q', 'r', 'b', 'n', 'p', 'p']));
      const c = 18 + R.int(28);
      if (!scatter(R, P, W.concat(Bl), near(c, 3))) return null;
      const B = objBoard(P);
      let targets = [], others = 0;
      for (let s = 0; s < 64; s++) {
        const p = B[s];
        if (!p) continue;
        if (o.mode === 'attacked' && p.color === 'w') { if (T.isAttackedBy(B, s, 'b')) targets.push(s); else others++; }
        if (o.mode === 'loose' && p.color === 'b') { if (!T.isAttackedBy(B, s, 'b')) targets.push(s); else others++; }
      }
      if (targets.length < 1 || targets.length > 2 || others < 1) return null;
      return {
        fen: toFen(P), goal: 'tapall', targets: targets.map(sqName),
        text: o.mode === 'attacked' ? 'Bấm vào các quân Trắng đang bị quân Đen đánh!' : 'Bấm vào các quân Đen không có ai bảo vệ!'
      };
    });
  }

  /* Cứu quân đang bị đánh (chạy đi, nhờ bạn bảo vệ, hoặc chặn đường) */
  function defend(R, o) {
    return retry(R, () => {
      const P = emptyBoard();
      const W = [R.pick(['Q', 'R', 'B', 'N'])], Bl = [];
      for (let i = 0; i < R.range(1, 2); i++) W.push(R.pick(['R', 'B', 'N', 'P']));
      for (let i = 0; i < R.range(2, 3); i++) Bl.push(R.pick(['r', 'b', 'n', 'p']));
      const c = 18 + R.int(28);
      if (!scatter(R, P, W.concat(Bl), near(c, 3))) return null;
      const g = game(P);
      const B = g.board;
      const hang = T.hangingSquares(B, 'w');
      if (hang.length !== 1) return null;
      const moves = g.moves();
      if (moves.some(m => m.captured && T.captureGain(B, m) > 0)) return null;
      const accept = [];
      for (const m of moves) {
        g.makeMove(m);
        if (!T.hangingSquares(g.board, 'w').length) accept.push(uci(m));
        g.undo();
      }
      if (!accept.length || accept.length > moves.length * 0.6) return null;
      if (o.needDefend && !accept.some(a => sqIndex(a.slice(0, 2)) !== hang[0])) return null;
      return {
        fen: toFen(P), goal: 'move', accept, marks: [sqName(hang[0])],
        text: o.text || `${NAME[g.board[hang[0]].type]} Trắng đang bị đánh! Cứu nó đi: chạy đi, hoặc nhờ bạn bảo vệ.`,
        hint: 'Sau nước đó vẫn còn quân Trắng bị ăn. Thử cách khác nhé!'
      };
    });
  }

  function addKings(R, P, o) {
    o = o || {};
    const wk = freeSquare(R, P, o.wk);
    if (wk < 0) return false;
    P[wk] = 'K';
    const bk = freeSquare(R, P, s => dist(s, wk) > 1 && (!o.bk || o.bk(s)));
    if (bk < 0) return false;
    P[bk] = 'k';
    return true;
  }

  /* Chiếu Vua Đen bằng một nước */
  function check(R, o) {
    return retry(R, () => {
      const P = emptyBoard();
      const type = o.piece || R.pick(['Q', 'R', 'B', 'N']);
      if (!addKings(R, P)) return null;
      P[freeSquare(R, P, s => type !== 'P' || (rowOf(s) > 1 && rowOf(s) < 7))] = type;
      const g = game(P);
      if (!legalKings(g)) return null;
      const checks = g.moves().filter(m => { g.makeMove(m); const c = g.inCheck('b'); g.undo(); return c; });
      if (!checks.length || checks.length > (o.max || 4)) return null;
      return { fen: toFen(P), goal: 'check', solution: [uci(checks[0])], accept: checks.map(uci), text: o.text || `Dùng ${NAME[type.toLowerCase()]} chiếu Vua Đen!`, hint: 'Nước đó chưa tấn công Vua Đen. Nhìn đường đi của quân nhé!' };
    });
  }

  /* Thoát chiếu: way = run (chạy Vua), block (chặn), capture (ăn quân đang chiếu), any */
  function escape(R, o) {
    const way = o.way || 'any';
    return retry(R, () => {
      const P = emptyBoard();
      const wk = R.int(64);
      P[wk] = 'K';
      const ct = R.pick(o.checkers || ['r', 'b', 'q']);
      const cs = freeSquare(R, P, s => dist(s, wk) >= (way === 'capture' ? 1 : 2));
      P[cs] = ct;
      const bk = freeSquare(R, P, s => dist(s, wk) > 2);
      P[bk] = 'k';
      if (way !== 'run') P[freeSquare(R, P, s => dist(s, wk) <= 4)] = R.pick(['R', 'B', 'N', 'Q']);
      if (R.chance(0.4)) P[freeSquare(R, P, s => rowOf(s) > 0 && rowOf(s) < 7)] = R.pick(['p', 'n']);
      const g = game(P);
      if (!g.inCheck('w') || T.attackers(g.board, wk, 'b').length !== 1 || T.attackers(g.board, wk, 'b')[0] !== cs) return null;
      if (g.kingSquare('b') >= 0 && T.isAttackedBy(g.board, bk, 'w')) return null;
      const L = g.moves();
      const runs = L.filter(m => m.piece === 'k' && m.to !== cs);
      const caps = L.filter(m => m.to === cs);
      const blocks = L.filter(m => m.piece !== 'k' && m.to !== cs);
      const illegal = g.pseudoMoves('w').length - L.length;
      const acc = { run: runs, block: blocks, capture: caps, any: L }[way];
      if (!acc.length || illegal < 1) return null;
      if (way === 'any' && (L.length > 6 || illegal < 2)) return null;
      if (way !== 'any' && way !== 'run' && acc.length === L.length) return null;
      const text = {
        run: 'Vua Trắng bị chiếu! Cho Vua chạy tới ô an toàn.',
        block: 'Vua Trắng bị chiếu! Đưa một quân vào chặn đường chiếu.',
        capture: 'Vua Trắng bị chiếu! Ăn luôn quân đang chiếu đi.',
        any: 'Vua Trắng bị chiếu! Cứu Vua bằng cách nào cũng được.'
      }[way];
      return {
        fen: toFen(P), goal: 'move', pseudo: true, accept: acc.map(uci), marks: [sqName(cs)], text: o.text || text,
        hint: { run: 'Lần này thầy muốn Vua tự chạy nhé.', block: 'Lần này thầy muốn em chặn đường chiếu.', capture: 'Lần này thầy muốn em ăn quân đang chiếu.', any: 'Vua vẫn bị chiếu đấy!' }[way]
      };
    });
  }

  /* ---------- Chiếu hết 1 nước ---------- */
  const EDGE = [];
  for (let s = 0; s < 64; s++) if (rowOf(s) === 0 || rowOf(s) === 7 || fileOf(s) === 0 || fileOf(s) === 7) EDGE.push(s);

  function matePosition(R, family) {
    const P = emptyBoard();
    let bk;
    if (family === 'back') {
      const f = R.pick([0, 1, 2, 5, 6, 7]);
      bk = f; P[bk] = 'k';
      for (const df of [-1, 0, 1]) {
        const ff = f + df;
        if (ff < 0 || ff > 7) continue;
        const adv = R.chance(0.2) ? 16 : 8;
        P[ff + adv] = 'p';
      }
      P[freeSquare(R, P, s => rowOf(s) >= 3)] = R.pick(['R', 'Q', 'R']);
      if (R.chance(0.5)) P[freeSquare(R, P, s => rowOf(s) >= 2)] = R.pick(['R', 'B', 'N']);
      P[freeSquare(R, P, s => rowOf(s) >= 6)] = 'K';
      if (R.chance(0.6)) P[freeSquare(R, P, s => rowOf(s) >= 1 && rowOf(s) <= 3)] = R.pick(['n', 'b', 'r']);
    } else {
      bk = R.pick(EDGE); P[bk] = 'k';
      if (family === 'queen') {
        P[freeSquare(R, P, s => dist(s, bk) === 2)] = 'K';
        P[freeSquare(R, P, s => dist(s, bk) >= 2)] = 'Q';
      } else if (family === 'rook') {
        P[freeSquare(R, P, s => dist(s, bk) === 2 && (rowOf(s) === rowOf(bk) || fileOf(s) === fileOf(bk) || true))] = 'K';
        P[freeSquare(R, P, s => dist(s, bk) >= 2)] = 'R';
      } else if (family === 'tworooks') {
        P[freeSquare(R, P, s => dist(s, bk) >= 2)] = 'R';
        P[freeSquare(R, P, s => dist(s, bk) >= 2)] = R.pick(['R', 'Q']);
        P[freeSquare(R, P, s => dist(s, bk) >= 3)] = 'K';
      } else { // mixed: Hậu hoặc Xe cùng một quân nhẹ
        P[freeSquare(R, P, s => dist(s, bk) <= 3 && dist(s, bk) >= 2)] = R.pick(['Q', 'R']);
        P[freeSquare(R, P, s => dist(s, bk) <= 3 && dist(s, bk) >= 1)] = R.pick(['N', 'B', 'P']);
        P[freeSquare(R, P, s => dist(s, bk) >= 2)] = 'K';
        if (R.chance(0.6)) P[freeSquare(R, P, s => dist(s, bk) === 1 && rowOf(s) > 0 && rowOf(s) < 7)] = R.pick(['p', 'n', 'b', 'r']);
      }
    }
    if (P.some((p, s) => p === 'P' && (rowOf(s) === 0 || rowOf(s) === 7))) return null;
    return P;
  }

  function mateMoves(g) {
    return g.moves().filter(m => { g.makeMove(m); const r = g.isCheckmate(); g.undo(); return r; });
  }
  function stalemateMoves(g) {
    return g.moves().filter(m => { g.makeMove(m); const r = g.isStalemate(); g.undo(); return r; });
  }

  function mate1(R, o) {
    o = o || {};
    return retry(R, () => {
      const fam = R.pick(o.families || ['back', 'queen', 'rook', 'tworooks', 'mixed']);
      const P = matePosition(R, fam);
      if (!P || P.filter(x => x === 'K').length !== 1) return null;
      const g = game(P);
      if (!legalKings(g) || g.inCheck('w')) return null;
      const mates = mateMoves(g);
      if (!mates.length || mates.length > (o.maxSolutions || 2)) return null;
      if (o.stalemateTrap && !stalemateMoves(g).length) return null;
      return {
        fen: toFen(P), goal: 'mate', solution: [uci(mates[0])], accept: mates.map(uci),
        text: o.text || 'Chiếu hết Vua Đen trong 1 nước!', hint: 'Vua Đen vẫn còn đường chạy. Tìm nước khác nhé!', family: fam
      };
    }, 6000);
  }

  /* Câu hỏi: đã chiếu hết chưa / hòa (hết nước đi) / chưa */
  function mateQuestion(R, o) {
    const kind = o.kind || 'mate';
    return retry(R, () => {
      const lv = mate1(R, { families: o.families, stalemateTrap: kind === 'stale' && R.chance(0.6) });
      const g = new Chess(lv.fen);
      const want = R.pick(kind === 'stale' ? ['mate', 'stale', 'play'] : ['mate', 'nomate']);
      let m;
      if (want === 'mate') m = mateMoves(g)[0];
      else if (want === 'stale') m = stalemateMoves(g)[0];
      else m = R.pick(g.moves().filter(x => {
        g.makeMove(x); const ok = !g.isCheckmate() && !g.isStalemate() && (want === 'play' || g.inCheck('b')); g.undo(); return ok;
      }) || []);
      if (!m) return null;
      g.makeMove(m);
      if (want === 'nomate' && !g.inCheck('b')) return null;
      const fen = g.fen();
      if (kind === 'stale') {
        return {
          fen, goal: 'ask', marks: [sqName(g.kingSquare('b'))], last: uci(m),
          text: 'Trắng vừa đi. Đến lượt Đen. Ván cờ thế nào rồi?',
          options: ['🏆 Chiếu hết', '🤝 Hòa (Đen hết nước đi)', '▶ Chưa hết, chơi tiếp'],
          answer: { mate: 0, stale: 1, play: 2 }[want]
        };
      }
      return {
        fen, goal: 'ask', marks: [sqName(g.kingSquare('b'))], last: uci(m),
        text: 'Trắng vừa chiếu. Vua Đen bị chiếu hết chưa?',
        options: ['🏆 Chiếu hết rồi!', '🏃 Chưa, Vua còn cách thoát'], answer: want === 'mate' ? 0 : 1
      };
    });
  }

  /* Chiếu hết 2 nước (máy cầm Đen đáp trả). Tìm kiếm khá nặng nên dùng danh sách thế cờ có sẵn. */
  function mate2(fen, text) {
    return { fen, goal: 'mate', n: 2, text: text || 'Chiếu hết trong 2 nước! Máy sẽ cầm quân Đen chạy.', hint: 'Vua Đen thoát được rồi. Thử lại, dồn Vua vào mép bàn nhé!' };
  }
  // dùng khi chuẩn bị dữ liệu: kiểm tra một thế cờ có chiếu hết đúng 2 nước không
  function isMateIn2(fen) {
    const g = new Chess(fen);
    if (!legalKings(g) || mateMoves(g).length) return false;
    return searchScore(g, 3) > 90000;
  }

  /* Câu hỏi có đang bị chiếu không */
  function inCheckQuestion(R) {
    return retry(R, () => {
      const lv = check(R, { max: 6 });
      const g = new Chess(lv.fen);
      const yes = R.chance(0.5);
      const m = R.pick(g.moves().filter(x => { g.makeMove(x); const c = g.inCheck('b'); g.undo(); return c === yes; }));
      if (!m) return null;
      g.makeMove(m);
      return { fen: g.fen(), goal: 'ask', last: uci(m), text: 'Vua Đen có đang bị chiếu không?', options: ['⚡ Có, đang bị chiếu', '😌 Không'], answer: yes ? 0 : 1 };
    });
  }

  /* ---------- Nước đặc biệt ---------- */
  function promote(R) {
    return retry(R, () => {
      const P = emptyBoard();
      const f = R.int(8);
      P[8 + f] = 'P';
      if (R.chance(0.5)) {
        P[f] = R.pick(['n', 'b', 'r']);
        const side = f + (R.chance(0.5) ? -1 : 1);
        if (side < 0 || side > 7) return null;
        P[side] = R.pick(['n', 'b', 'r', 'q']);
      }
      if (!addKings(R, P, { wk: s => rowOf(s) >= 4, bk: s => rowOf(s) >= 2 })) return null;
      const g = game(P);
      if (!legalKings(g)) return null;
      const pr = g.moves().filter(m => m.promotion === 'q');
      if (!pr.length) return null;
      return { fen: toFen(P), goal: 'promote', solution: [uci(pr[0])], accept: pr.map(uci), text: 'Đưa Tốt lên hàng cuối để biến thành Hậu!', hint: 'Tốt cần lên hàng cuối cùng. Tốt ăn chéo được đấy!' };
    });
  }

  function castle(R) {
    return retry(R, () => {
      const P = emptyBoard();
      P[60] = 'K'; P[63] = 'R'; P[56] = 'R';
      P[48 + R.int(3)] = 'P'; P[53 + R.int(3)] = 'P';
      P[freeSquare(R, P, s => rowOf(s) <= 2 && dist(s, 60) > 2)] = 'k';
      P[freeSquare(R, P, s => rowOf(s) >= 1 && rowOf(s) <= 5)] = R.pick(['b', 'r', 'n', 'q']);
      const g = game(P, 'w', 'KQ');
      if (!legalKings(g) || g.inCheck('w')) return null;
      const cs = g.moves({ square: 60 }).filter(m => m.flags === 'k' || m.flags === 'q');
      if (cs.length !== 1 && !R.chance(0.3)) return null;
      if (!cs.length) return null;
      return { fen: g.fen(), goal: 'castle', solution: [uci(cs[0])], accept: cs.map(uci), text: 'Nhập thành để giữ Vua an toàn! Bấm Vua rồi bấm ô cách 2 ô về phía Xe.', hint: 'Không nhập thành được bên đó: Vua không được đi qua ô bị đánh.' };
    });
  }

  function canCastleQuestion(R) {
    return retry(R, () => {
      const P = emptyBoard();
      P[60] = 'K'; P[63] = 'R'; P[52] = 'P'; P[54] = 'P'; P[55] = 'P';
      const kind = R.pick(['ok', 'between', 'check', 'through']);
      P[freeSquare(R, P, s => rowOf(s) <= 2)] = 'k';
      if (kind === 'between') P[R.pick([61, 62])] = R.pick(['B', 'N']);
      if (kind === 'check' || kind === 'through' || kind === 'ok') P[freeSquare(R, P, s => rowOf(s) >= 1 && rowOf(s) <= 5)] = R.pick(['b', 'r', 'n']);
      const g = game(P, 'w', 'K');
      if (!legalKings(g)) return null;
      const can = g.moves({ square: 60 }).some(m => m.flags === 'k');
      const inCheck = g.inCheck('w');
      const blocked = !!(P[61] || P[62]);
      if (kind === 'ok' && !can) return null;
      if (kind === 'check' && !inCheck) return null;
      if (kind === 'through' && (can || inCheck || blocked)) return null;
      if (kind === 'between' && inCheck) return null;
      return {
        fen: toFen(P, 'w', 'K'), goal: 'ask', marks: ['e1', 'h1'],
        text: 'Trắng nhập thành về phía Xe h1 được không?',
        options: ['✅ Được', '❌ Không được'], answer: can ? 0 : 1,
        explain: { ok: 'Đường trống, Vua không bị chiếu, không đi qua ô bị đánh.', between: 'Có quân đứng giữa Vua và Xe.', check: 'Vua đang bị chiếu thì không được nhập thành.', through: 'Vua không được đi qua hoặc đứng vào ô bị đánh.' }[kind]
      };
    });
  }

  function enPassant(R) {
    return retry(R, () => {
      const P = emptyBoard();
      const f = R.int(8), side = f + (R.chance(0.5) ? -1 : 1);
      if (side < 0 || side > 7) return null;
      P[24 + f] = 'P'; P[24 + side] = 'p';
      if (!addKings(R, P, { wk: s => rowOf(s) >= 5, bk: s => rowOf(s) <= 1 })) return null;
      if (R.chance(0.5)) P[freeSquare(R, P, s => rowOf(s) >= 2 && rowOf(s) <= 5)] = 'p';
      const ep = sqName(16 + side);
      const g = game(P, 'w', '-', ep);
      if (!legalKings(g)) return null;
      const acc = g.moves().filter(m => m.flags === 'e');
      if (!acc.length) return null;
      return { fen: g.fen(), goal: 'move', accept: acc.map(uci), last: sqName(8 + side) + sqName(24 + side), text: 'Tốt Đen vừa đi 2 ô, đứng cạnh Tốt Trắng. Bắt tốt qua đường đi!', hint: 'Tốt Trắng ăn chéo vào ô Tốt Đen vừa đi qua.' };
    });
  }

  /* ---------- Đòn đôi và ghim quân ---------- */
  function noFreeCaptureOutside(g, accept) {
    return !g.moves().some(m => m.captured && T.captureGain(g.board, m) > 0 && !accept.includes(uci(m)));
  }

  function fork(R, o) {
    const type = o.piece || 'n';
    return retry(R, () => {
      const P = emptyBoard();
      const F = R.int(64);
      if (type === 'p' && (rowOf(F) < 2 || rowOf(F) > 4)) return null;
      const fb = emptyBoard().map(() => null);
      fb[F] = { type, color: 'w' };
      const look = T.attackSquares(fb, F);
      if (look.length < 2) return null;
      const tgs = R.shuffle(look).slice(0, 2);
      const big = type === 'q' ? ['r', 'b', 'n'] : ['r', 'q', 'b', 'n'].filter(t => T.POINTS[t] > T.POINTS[type] || type === 'p');
      P[tgs[0]] = R.chance(type === 'p' ? 0 : 0.5) ? 'k' : R.pick(big);
      P[tgs[1]] = R.pick(big);
      if (type === 'p' && tgs.some(s => P[s] === 'k')) return null;
      let S;
      if (type === 'p') S = F + 8;
      else {
        const opts = stepSquares(type, F, objBoard(P)).filter(s => !P[s] && dist(s, F) >= 1);
        if (!opts.length) return null;
        S = R.pick(opts);
      }
      if (S > 63 || P[S]) return null;
      P[S] = type.toUpperCase();
      if (!P.includes('k')) { const k = freeSquare(R, P, s => !tgs.includes(s)); P[k] = 'k'; }
      P[freeSquare(R, P, s => rowOf(s) >= 5)] = 'K';
      if (type === 'p') P[freeSquare(R, P, s => rowOf(s) === rowOf(F) + 1 && Math.abs(fileOf(s) - fileOf(F)) === 1)] = 'P';
      if (R.chance(0.5)) P[freeSquare(R, P, s => rowOf(s) > 0 && rowOf(s) < 7)] = R.pick(['p', 'P']);
      if (P.some((p, s) => (p === 'P' || p === 'p') && (rowOf(s) === 0 || rowOf(s) === 7))) return null;
      const g = game(P);
      if (!legalKings(g) || g.inCheck('w') || g.inCheck('b')) return null;
      const accept = [];
      for (const m of g.moves()) {
        g.makeMove(m);
        if (T.forkTargets(g.board, m.to).length >= 2) accept.push(uci(m));
        g.undo();
      }
      if (!accept.length || accept.length > 2 || !noFreeCaptureOutside(g, accept)) return null;
      return {
        fen: toFen(P), goal: 'move', accept,
        text: o.text || `Tìm nước ${NAME[type]} đánh đôi: một nước đánh hai quân!`,
        hint: 'Nước đó chưa đánh được hai quân cùng lúc (hoặc quân của em bị ăn). Thử ô khác nhé!'
      };
    }, 8000);
  }

  function pin(R, o) {
    const type = o.piece || R.pick(['b', 'r', 'q']);
    const DIRS = { r: [[1, 0], [-1, 0], [0, 1], [0, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]] };
    return retry(R, () => {
      const P = emptyBoard();
      const dirs = type === 'q' ? DIRS.r.concat(DIRS.b) : DIRS[type];
      const [df, dr] = R.pick(dirs);
      const K0 = R.int(64);
      const line = [];
      let f = fileOf(K0) + df, r = rowOf(K0) + dr;
      while (f >= 0 && f < 8 && r >= 0 && r < 8) { line.push(r * 8 + f); f += df; r += dr; }
      if (line.length < 3) return null;
      const pi = R.int(Math.min(2, line.length - 2));
      const fi = R.range(pi + 1, line.length - 1);
      const target = o.toQueen ? 'q' : 'k';
      P[K0] = target;
      const lineDiag = df !== 0 && dr !== 0;
      P[line[pi]] = R.pick(lineDiag ? ['n', 'r', 'p'] : ['n', 'b', 'p']);
      if (P[line[pi]] === 'p' && (rowOf(line[pi]) === 0 || rowOf(line[pi]) === 7)) return null;
      const F = line[fi];
      const opts = stepSquares(type, F, objBoard(P)).filter(s => !P[s] && !line.includes(s));
      if (!opts.length) return null;
      P[R.pick(opts)] = type.toUpperCase();
      if (target === 'q') P[freeSquare(R, P, s => !line.includes(s))] = 'k';
      P[freeSquare(R, P, s => rowOf(s) >= 5 && !line.includes(s))] = 'K';
      if (R.chance(0.5)) P[freeSquare(R, P, s => rowOf(s) > 0 && rowOf(s) < 7)] = R.pick(['p', 'P']);
      const g = game(P);
      if (!legalKings(g) || g.inCheck('w') || g.inCheck('b')) return null;
      const accept = [];
      for (const m of g.moves()) {
        g.makeMove(m);
        const safe = !T.isAttackedBy(g.board, m.to, 'b');
        if (safe && T.pinsBy(g.board, m.to).length) accept.push(uci(m));
        g.undo();
      }
      if (!accept.length || accept.length > 3 || !noFreeCaptureOutside(g, accept)) return null;
      return {
        fen: toFen(P), goal: 'move', accept,
        text: o.text || (target === 'k' ? `Dùng ${NAME[type]} ghim một quân Đen vào Vua của nó!` : `Dùng ${NAME[type]} ghim một quân Đen vào Hậu của nó!`),
        hint: 'Đứng thẳng hàng: quân của em, rồi quân Đen, rồi Vua (hoặc Hậu) Đen phía sau. Và đừng đứng vào ô bị ăn!'
      };
    }, 8000);
  }

  function pinnedTap(R) {
    return retry(R, () => {
      const lv = pin(R, {});
      const g = new Chess(lv.fen);
      const m = g.move(lv.accept[0].slice(0, 2), lv.accept[0].slice(2, 4));
      if (!m) return null;
      const pinned = T.pinnedPieces(g.board, 'b');
      if (!pinned.length) return null;
      g.turn = 'w';
      return { fen: g.fen(), goal: 'tapall', targets: pinned.map(sqName), last: lv.accept[0], text: 'Bấm vào quân Đen đang bị ghim (không dám chạy vì Vua đứng sau)!' };
    });
  }

  /* ---------- Khai cuộc ---------- */
  function opening(seq, task, text) {
    const g = new Chess();
    for (const mv of seq) if (!g.move(mv.slice(0, 2), mv.slice(2, 4))) throw new Error('Sai nước khai cuộc ' + mv);
    const accept = [];
    for (const m of g.moves()) {
      let ok = false;
      if (task === 'castle') ok = m.flags === 'k' || m.flags === 'q';
      else {
        g.makeMove(m);
        const safe = !T.isHanging(g.board, m.to);
        g.undo();
        if (task === 'centre') ok = m.piece === 'p' && [35, 36].includes(m.to) && safe;
        if (task === 'develop') ok = (m.piece === 'n' || m.piece === 'b') && rowOf(m.from) === 7 && safe && !(m.piece === 'n' && (fileOf(m.to) === 0 || fileOf(m.to) === 7)) && !m.captured;
      }
      if (ok) accept.push(uci(m));
    }
    if (!accept.length) throw new Error('Khai cuộc không có đáp án ' + seq.join(' '));
    const last = seq.length ? seq[seq.length - 1] : null;
    return {
      fen: g.fen(), goal: 'move', accept, last,
      text: text || { centre: 'Đưa Tốt chiếm trung tâm (ô d4 hoặc e4)!', develop: 'Ra quân! Đưa một Mã hoặc Tượng ra trận (đừng để bị ăn).', castle: 'Nhập thành để giữ Vua an toàn!' }[task],
      hint: { centre: 'Trung tâm là 4 ô giữa bàn: d4, e4, d5, e5.', develop: 'Mã, Tượng đang ở hàng cuối. Đưa chúng ra ô an toàn. Mã ở mép bàn thì yếu lắm!', castle: 'Bấm Vua rồi bấm ô cách 2 ô về phía Xe.' }[task]
    };
  }

  /* ---------- Bàn cờ và quân cờ ---------- */
  const FILES = 'abcdefgh';
  function tapSquares(R, o) {
    const t = [];
    while (t.length < (o.n || 3)) { const s = sqName(R.int(64)); if (!t.includes(s)) t.push(s); }
    return { fen: '8/8/8/8/8/8/8/8 w - - 0 1', goal: 'tap', targets: t, hideTarget: !o.show, text: o.show ? 'Bấm vào ô đang nhấp nháy nhé!' : 'Thầy gọi tên ô, em tìm và bấm vào nhé!' };
  }
  function tapLine(R, kind) {
    let targets, text;
    if (kind === 'file') { const f = R.pick(FILES); targets = [1, 2, 3, 4, 5, 6, 7, 8].map(n => f + n); text = `Bấm hết các ô của cột <b>${f}</b>!`; }
    else if (kind === 'rank') { const n = R.range(1, 8); targets = FILES.split('').map(f => f + n); text = `Bấm hết các ô của hàng <b>${n}</b>!`; }
    else {
      const a1 = R.chance(0.5);
      targets = FILES.split('').map((f, i) => f + (a1 ? i + 1 : 8 - i));
      text = a1 ? 'Bấm hết các ô trên đường chéo từ <b>a1</b> tới <b>h8</b>!' : 'Bấm hết các ô trên đường chéo từ <b>a8</b> tới <b>h1</b>!';
    }
    return { fen: '8/8/8/8/8/8/8/8 w - - 0 1', goal: 'tapall', targets, text };
  }
  function squareQuestion(R) {
    const s = R.int(64), name = sqName(s);
    const opts = [name];
    while (opts.length < 3) { const x = sqName(R.int(64)); if (!opts.includes(x)) opts.push(x); }
    const sh = R.shuffle(opts);
    return { fen: '8/8/8/8/8/8/8/8 w - - 0 1', goal: 'ask', marks: [name], noCoords: R.chance(0.5), text: 'Ô đang sáng tên là gì?', options: sh, answer: sh.indexOf(name) };
  }
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  function findPieces(R, color) {
    const codes = R.shuffle(['K', 'Q', 'R', 'B', 'N', 'P']).map(c => color === 'b' ? c.toLowerCase() : c);
    return { fen: START, goal: 'find', finds: codes.slice(0, 4), text: color === 'b' ? 'Tìm quân Đen thầy gọi tên nhé!' : 'Tìm quân Trắng thầy gọi tên nhé!' };
  }
  function pieceQuestion(R) {
    const g = new Chess(START);
    const sq = R.pick(g.board.map((p, i) => p ? i : -1).filter(i => i >= 0));
    const t = g.board[sq].type;
    const opts = R.shuffle([t].concat(R.shuffle(['k', 'q', 'r', 'b', 'n', 'p'].filter(x => x !== t)).slice(0, 2)));
    return { fen: START, goal: 'ask', marks: [sqName(sq)], text: 'Quân đang sáng là quân gì?', options: opts.map(x => NAME[x]), answer: opts.indexOf(t) };
  }
  function homeSquare(R) {
    const items = [['K', 'e1', 'Vua Trắng'], ['Q', 'd1', 'Hậu Trắng'], ['k', 'e8', 'Vua Đen'], ['q', 'd8', 'Hậu Đen']];
    const [, sq, label] = R.pick(items);
    return { fen: '8/8/8/8/8/8/8/8 w - - 0 1', goal: 'tap', targets: [sq], hideTarget: true, text: `Lúc bắt đầu, <b>${label}</b> đứng ở ô nào? Bấm vào ô đó!` };
  }
  function valueQuestion(R, k) {
    if (k !== undefined ? k < 5 : R.chance(0.5)) {
      const t = k !== undefined ? ['p', 'n', 'r', 'q', 'b'][k] : R.pick(['p', 'n', 'b', 'r', 'q']);
      const opts = ['1', '3', '5', '9'];
      const P = emptyBoard(); P[35] = t.toUpperCase();
      return { fen: toFen(P), goal: 'ask', marks: ['d4'], text: `${NAME[t]} được mấy điểm?`, options: opts.map(x => x + ' điểm'), answer: opts.indexOf(String(T.POINTS[t])) };
    }
    const pool = R.shuffle(['p', 'n', 'r', 'q', 'b']);
    let a = pool[0], b = pool[1];
    if (T.POINTS[a] === T.POINTS[b]) b = pool[2];
    const P = emptyBoard(); P[34] = a.toUpperCase(); P[37] = b.toUpperCase();
    return { fen: toFen(P), goal: 'ask', marks: ['c4', 'f4'], text: 'Quân nào nhiều điểm hơn?', options: [NAME[a] + ' (ô c4)', NAME[b] + ' (ô f4)'], answer: T.POINTS[a] > T.POINTS[b] ? 0 : 1 };
  }
  function pawnQuestion(R) {
    return retry(R, () => {
      const P = emptyBoard();
      const s = 8 * R.range(2, 5) + R.int(8);
      P[s] = 'P';
      const blocked = R.chance(0.5);
      if (blocked) P[s - 8] = R.pick(['p', 'n', 'b', 'P']);
      if (R.chance(0.6)) P[freeSquare(R, P, x => rowOf(x) === rowOf(s) - 1 && Math.abs(fileOf(x) - fileOf(s)) === 1)] = R.pick(['p', 'n', 'P']);
      const g = game(P);
      const can = g.moves({ square: s }).length > 0;
      return { fen: toFen(P), goal: 'ask', marks: [sqName(s)], text: 'Tốt Trắng đang sáng có đi được nước nào không?', options: ['✅ Đi được', '⛔ Không đi được'], answer: can ? 0 : 1 };
    });
  }

  const api = {
    rng, hash, toFen, stars, reach, captureAll, chooseCapture, tapPieces, defend, check, escape,
    mate1, mateQuestion, mate2, isMateIn2, inCheckQuestion, promote, castle, canCastleQuestion, enPassant,
    fork, pin, pinnedTap, opening, tapSquares, tapLine, squareQuestion, findPieces, pieceQuestion, homeSquare,
    valueQuestion, pawnQuestion, NAME
  };
  if (node) module.exports = api;
  else global.Gen = api;
})(this);
