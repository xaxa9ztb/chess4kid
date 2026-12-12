/* Logic của một bài tập (không có giao diện).
 *
 * goal:
 *   tap      – bấm lần lượt vào các ô trong targets
 *   find     – bấm vào quân được gọi tên trong finds (chữ hoa = Trắng, chữ thường = Đen)
 *   tapall   – bấm hết các ô trong targets, thứ tự nào cũng được
 *   ask      – chọn đáp án đúng trong options (answer là số thứ tự)
 *   stars    – ăn hết các ngôi sao (safe: không được đứng vào ô quân Đen ăn được)
 *   capture  – ăn hết quân Đen (trừ Vua)
 *   check    – chiếu Vua Đen bằng một nước
 *   mate     – chiếu hết Vua Đen (n: số nước, nếu n > 1 thì máy cầm Đen đáp trả)
 *   promote  – phong cấp cho Tốt
 *   castle   – nhập thành
 *   move     – đi một nước nằm trong danh sách accept (dạng "e2e4")
 * pseudo: cho phép bấm cả nước làm Vua bị chiếu, để thầy giải thích vì sao sai.
 *
 * strict = true (bài kiểm tra, ôn tập): sai một lần là tính sai.
 * strict = false (luyện tập): sai thì quay lại, thầy gợi ý, làm tiếp.
 */
(function (global) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const lib = node ? require('./chess.js') : global.ChessLib;
  const T = node ? require('./tactics.js') : global.Tactics;
  const { Chess, sqName, sqIndex, bestMoveFixed } = lib;

  const uci = (m) => sqName(m.from) + sqName(m.to);

  class Puzzle {
    constructor(level, strict) {
      this.level = level;
      this.strict = !!strict;
      this.game = new Chess(level.fen);
      this.stars = new Set(level.stars || []);
      this.targets = (level.targets || level.finds || []).slice();
      this.found = new Set();
      this.moveCount = 0;
      this.whiteMoves = 0;
      this.mistakes = 0;
      this.done = false;
      this.failed = false;
    }

    get goal() { return this.level.goal; }
    get isTapGoal() { return ['tap', 'find', 'tapall'].includes(this.goal); }
    get isMoveGoal() { return !this.isTapGoal && this.goal !== 'ask'; }
    get oneMove() { return ['check', 'promote', 'castle', 'move'].includes(this.goal) || (this.goal === 'mate' && !(this.level.n > 1)); }
    get clean() { return this.done && !this.failed && this.mistakes === 0 && (!this.level.par || this.moveCount <= this.level.par); }

    legalMoves(sq) {
      if (!this.isMoveGoal || this.done || this.failed) return [];
      if (typeof sq === 'string') sq = sqIndex(sq);
      const p = this.game.get(sq);
      if (!p || p.color !== 'w' || this.game.turn !== 'w') return [];
      return this.level.pseudo ? this.game.pseudoMoves('w', sq) : this.game.moves({ square: sq });
    }

    _miss() {
      this.mistakes++;
      if (this.strict) this.failed = true;
    }

    /* Mục tiêu "tap"/"find": đúng thứ tự. "tapall": thứ tự nào cũng được.
     * Trả về true (đúng), false (sai) hoặc null (bỏ qua). */
    tap(name) {
      if (!this.isTapGoal || this.done || this.failed) return null;
      if (this.goal === 'tapall') {
        if (this.found.has(name)) return null;
        if (this.targets.includes(name)) {
          this.found.add(name);
          if (this.found.size === this.targets.length) this.done = true;
          return true;
        }
        this._miss();
        return false;
      }
      const want = this.targets[0];
      let ok;
      if (this.goal === 'tap') ok = name === want;
      else {
        const p = this.game.get(sqIndex(name));
        ok = !!p && p.type === want.toLowerCase() && p.color === (want === want.toUpperCase() ? 'w' : 'b');
      }
      if (ok) {
        this.targets.shift();
        if (!this.targets.length) this.done = true;
        return true;
      }
      this._miss();
      return false;
    }

    get remaining() { return this.goal === 'tapall' ? this.targets.length - this.found.size : this.targets.length; }

    answer(i) {
      if (this.goal !== 'ask' || this.done || this.failed) return null;
      if (i === this.level.answer) { this.done = true; return true; }
      this._miss();
      return false;
    }

    blackPiecesLeft() {
      return this.game.board.filter(p => p && p.color === 'b' && p.type !== 'k').length;
    }

    _reset() {
      while (this.game.history.length) this.game.undo();
      this.stars = new Set(this.level.stars || []);
      this.moveCount = 0;
      this.whiteMoves = 0;
    }

    /* Trả về { move, star, check, done, failed, wrong, reply } hoặc null nếu không đi được.
     * wrong: 'illegal' | 'unsafe' | 'stalemate' | 'nomate' | 'miss' | 'toomany' */
    play(from, to) {
      if (this.done || this.failed) return null;
      if (typeof from === 'string') from = sqIndex(from);
      if (typeof to === 'string') to = sqIndex(to);
      const cands = this.legalMoves(from).filter(m => m.to === to);
      if (!cands.length) return null;
      const m = cands.find(c => !c.promotion || c.promotion === 'q');
      const g = this.game;
      g.makeMove(m);
      const res = { move: m, star: false, check: g.inCheck('b'), done: false, failed: false, wrong: null, reply: null };
      const lv = this.level;
      const back = () => { g.undo(); };

      // Nước làm Vua Trắng bị chiếu là nước không hợp lệ
      if (lv.pseudo && g.inCheck('w')) {
        back();
        res.wrong = 'illegal';
      } else if (lv.safe && T.isAttackedBy(g.board, m.to, 'b')) {
        back();
        res.wrong = 'unsafe';
      }
      if (res.wrong) { this._miss(); res.failed = this.failed; return res; }

      this.moveCount++;
      const name = sqName(to);
      switch (this.goal) {
        case 'stars':
          if (this.stars.has(name)) { this.stars.delete(name); res.star = true; }
          this.done = this.stars.size === 0;
          break;
        case 'capture': this.done = this.blackPiecesLeft() === 0; break;
        case 'check': this.done = res.check; break;
        case 'promote': this.done = !!m.promotion; break;
        case 'castle': this.done = m.flags === 'k' || m.flags === 'q'; break;
        case 'move': this.done = (lv.accept || []).includes(uci(m)); break;
        case 'mate':
          this.whiteMoves++;
          if (g.isCheckmate()) this.done = true;
          else if (g.isStalemate()) res.wrong = 'stalemate';
          else if (lv.n > 1) {
            if (this.whiteMoves >= lv.n) res.wrong = 'nomate';
            else { res.reply = bestMoveFixed(g, 2); g.makeMove(res.reply); }
          }
          break;
      }
      if (this.done) { res.done = true; return res; }

      if (this.oneMove && !res.wrong) res.wrong = 'miss';
      if (res.wrong) {
        // sai: đưa bàn cờ về như lúc đầu bài
        if (this.goal === 'mate' && lv.n > 1) this._reset();
        else { back(); this.moveCount--; if (this.goal === 'mate') this.whiteMoves--; }
        this._miss();
        res.failed = this.failed;
        return res;
      }
      if (this.goal === 'stars' || this.goal === 'capture') {
        // Bên Đen đứng yên: luôn đến lượt Trắng
        g.turn = 'w';
        g.ep = -1;
        if (this.strict && lv.par && this.moveCount >= lv.par) { this.failed = true; res.wrong = 'toomany'; }
      }
      res.failed = this.failed;
      return res;
    }

    /* Số sao đạt được (1–3) */
    rating() {
      let r = 3 - this.mistakes;
      const par = this.level.par;
      if (par && this.moveCount > par) r -= this.moveCount > par + 2 ? 2 : 1;
      return Math.max(1, r);
    }

    /* Đáp án để chỉ cho bé khi làm sai trong bài kiểm tra */
    solutionHint() {
      const lv = this.level;
      if (lv.goal === 'tap') return { squares: this.targets.slice(0, 1) };
      if (lv.goal === 'find') {
        const want = this.targets[0];
        if (!want) return null;
        const sq = this.game.board.findIndex(p => p && p.type === want.toLowerCase() && p.color === (want === want.toUpperCase() ? 'w' : 'b'));
        return { squares: [sqName(sq)] };
      }
      if (lv.goal === 'tapall') return { squares: this.targets.filter(t => !this.found.has(t)) };
      if (lv.goal === 'ask') return { answer: lv.answer };
      const mv = (lv.accept && lv.accept[0]) || (lv.solution && lv.solution[0]);
      return mv ? { move: { from: mv.slice(0, 2), to: mv.slice(2, 4) } } : null;
    }
  }

  if (node) module.exports = Puzzle;
  else global.Puzzle = Puzzle;
})(this);
