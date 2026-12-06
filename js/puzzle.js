/* Logic của một màn chơi trong bài học (không có giao diện). */
(function (global) {
  'use strict';
  const lib = (typeof module !== 'undefined' && module.exports) ? require('./chess.js') : global.ChessLib;
  const { Chess, sqName, sqIndex } = lib;

  class Puzzle {
    constructor(level) {
      this.level = level;
      this.game = new Chess(level.fen);
      this.stars = new Set(level.stars || []);
      this.targets = (level.targets || level.finds || []).slice();
      this.moveCount = 0;
      this.done = false;
      this.failed = false;
    }

    get goal() { return this.level.goal; }
    get isTapGoal() { return this.goal === 'tap' || this.goal === 'find'; }

    legalMoves(sq) {
      if (this.isTapGoal || this.done || this.failed) return [];
      const p = this.game.get(sq);
      if (!p || p.color !== 'w') return [];
      return this.game.moves({ square: sq });
    }

    /* Mục tiêu "tap": bấm đúng ô được gọi tên. "find": bấm đúng quân được gọi tên. */
    matches(name) {
      const want = this.targets[0];
      if (this.goal === 'tap') return name === want;
      const p = this.game.get(sqIndex(name));
      return !!p && p.type === want.toLowerCase() && p.color === (want === want.toUpperCase() ? 'w' : 'b');
    }

    tap(name) {
      if (!this.isTapGoal || this.done) return null;
      if (this.matches(name)) {
        this.targets.shift();
        if (!this.targets.length) this.done = true;
        return true;
      }
      return false;
    }

    blackPiecesLeft() {
      return this.game.board.filter(p => p && p.color === 'b' && p.type !== 'k').length;
    }

    /* Trả về { move, star, check, done, failed } hoặc null nếu nước đi không hợp lệ */
    play(from, to) {
      if (this.done || this.failed) return null;
      if (typeof from === 'string') from = sqIndex(from);
      if (typeof to === 'string') to = sqIndex(to);
      const m = this.game.move(from, to, 'q');
      if (!m) return null;
      this.moveCount++;
      const res = { move: m, star: false, check: this.game.inCheck('b') };
      const name = sqName(to);
      if (this.stars.has(name)) { this.stars.delete(name); res.star = true; }
      switch (this.goal) {
        case 'stars': this.done = this.stars.size === 0; break;
        case 'capture': this.done = this.blackPiecesLeft() === 0; break;
        case 'check': this.done = res.check; break;
        case 'escape': this.done = !this.game.inCheck('w'); break;
        case 'mate': this.done = this.game.isCheckmate(); break;
        case 'promote': this.done = !!m.promotion; break;
        case 'castle': this.done = m.flags === 'k' || m.flags === 'q'; break;
      }
      if (!this.done) {
        // Trong bài học, bên Đen đứng yên: luôn đến lượt Trắng
        this.game.turn = 'w';
        this.game.ep = -1;
        if (this.level.maxMoves && this.moveCount >= this.level.maxMoves) this.failed = true;
      }
      res.done = this.done;
      res.failed = this.failed;
      return res;
    }

    /* Số sao đạt được (1–3) */
    rating() {
      const par = this.level.par;
      if (!par) return 3;
      if (this.moveCount <= par) return 3;
      if (this.moveCount <= par + 2) return 2;
      return 1;
    }
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = Puzzle;
  else global.Puzzle = Puzzle;
})(this);
