/* Mini-game: trận nhỏ đấu với máy, có luật thắng riêng (không có giao diện).
 *
 * type:
 *   race     – Cướp cờ: ai đưa Tốt lên cuối bàn trước thì thắng; hết nước đi hoặc hết Tốt là thua
 *   hunt     – quân Trắng săn hết quân Đen; để Tốt Đen phong cấp hoặc bị ăn mất quân là thua
 *   promote  – đưa Tốt Trắng lên phong cấp
 *   mate     – chiếu hết Vua Đen trong số nước cho phép, không để hòa, không mất quân
 *   score    – sau maxMoves nước, Trắng phải hơn Đen ít nhất need điểm so với lúc đầu
 *   opening  – chơi maxMoves nước đầu theo 3 nguyên tắc khai cuộc
 * Trắng luôn là bé, Đen là máy (ai: 1 Dễ, 2 Vừa, 3 Khó).
 */
(function (global) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const lib = node ? require('./chess.js') : global.ChessLib;
  const T = node ? require('./tactics.js') : global.Tactics;
  const { Chess, bestMove } = lib;

  const count = (g, color, types) => g.board.filter(p => p && p.color === color && types.includes(p.type)).length;

  class MiniGame {
    constructor(def) {
      this.def = def;
      this.game = new Chess(def.fen);
      this.status = 'playing';
      this.reason = '';
      this.whiteMoves = 0;
      this.startPieces = count(this.game, 'w', 'qrbn');
      this.startDiff = T.material(this.game.board, 'w') - T.material(this.game.board, 'b');
      this.startMat = T.material(this.game.board, 'w');
    }

    get over() { return this.status !== 'playing'; }

    legalMoves(sq) {
      if (this.over || this.game.turn !== 'w') return [];
      const p = this.game.get(sq);
      if (!p || p.color !== 'w') return [];
      return this.game.moves({ square: sq });
    }

    play(from, to) {
      const cand = this.legalMoves(from).filter(m => m.to === to);
      if (!cand.length) return null;
      const m = cand.find(c => !c.promotion || c.promotion === 'q');
      this.game.makeMove(m);
      this.whiteMoves++;
      this._judge(m);
      if (!this.over && !this.game.moves().length && this.game.turn === 'b') this._noMoves('b');
      return m;
    }

    aiMove() {
      if (this.over || this.game.turn !== 'b') return null;
      const m = bestMove(this.game, this.def.ai || 2);
      if (!m) { this._noMoves('b'); return null; }
      this.game.makeMove(m);
      this._judge(m);
      if (!this.over && !this.game.moves().length) this._noMoves('w');
      return m;
    }

    _end(status, reason) { if (!this.over) { this.status = status; this.reason = reason; } }

    _noMoves(color) {
      const d = this.def, g = this.game;
      if (d.type === 'race') return this._end(color === 'w' ? 'lost' : 'won', color === 'w' ? 'Em hết nước đi rồi.' : 'Máy hết nước đi rồi!');
      if (g.kingSquare(color) >= 0) {
        if (g.inCheck(color)) return this._end(color === 'b' ? 'won' : 'lost', color === 'b' ? 'Chiếu hết!' : 'Vua Trắng bị chiếu hết.');
        if (d.type === 'mate' || d.type === 'promote') return this._end('lost', 'Vua Đen hết nước đi mà không bị chiếu: hòa mất rồi!');
        return this._end('lost', 'Hết nước đi: hòa cờ.');
      }
      // bên không có Vua mà hết nước (ví dụ Tốt Đen bị chặn hoặc bị ăn hết): bỏ lượt
      g.turn = color === 'w' ? 'b' : 'w';
      g.ep = -1;
      if (color === 'b') this._turnLimit();
    }

    _judge(m) {
      const d = this.def, g = this.game;
      const white = m.color === 'w';
      switch (d.type) {
        case 'race':
          if (m.promotion) return this._end(white ? 'won' : 'lost', white ? 'Tốt Trắng lên tới cuối bàn rồi!' : 'Tốt Đen lên tới cuối bàn mất rồi.');
          if (!count(g, 'b', 'p')) return this._end('won', 'Em ăn hết Tốt Đen rồi!');
          if (!count(g, 'w', 'p')) return this._end('lost', 'Em bị ăn hết Tốt rồi.');
          break;
        case 'hunt':
          if (!white && m.promotion) return this._end('lost', 'Tốt Đen phong cấp mất rồi.');
          if (!white && m.captured) return this._end('lost', 'Ối, quân của em bị ăn mất rồi.');
          if (!count(g, 'b', 'pnbrq')) return this._end('won', 'Em săn hết quân Đen rồi!');
          break;
        case 'promote':
          if (white && m.promotion) return this._end('won', 'Tốt phong cấp thành Hậu rồi!');
          if (!count(g, 'w', 'p')) return this._end('lost', 'Tốt của em bị ăn mất rồi.');
          break;
        case 'mate':
          if (white && g.isCheckmate()) return this._end('won', 'Chiếu hết!');
          if (!white && m.captured) return this._end('lost', 'Ối, Vua Đen ăn mất quân của em rồi.');
          if (white && g.isStalemate()) return this._end('lost', 'Vua Đen hết nước đi mà không bị chiếu: hòa mất rồi!');
          break;
      }
      if (!white) this._turnLimit();
    }

    /* Hết số nước cho phép (tính sau khi máy đã đáp lại) */
    _turnLimit() {
      const d = this.def;
      if (this.over || !d.maxMoves || this.whiteMoves < d.maxMoves) return;
      if (d.type === 'score') {
        const gain = this.scoreGain();
        return gain >= (d.need || 1) ? this._end('won', `Em hơn máy ${gain} điểm!`) : this._end('lost', gain > 0 ? `Em chỉ hơn ${gain} điểm, cần hơn ${d.need} điểm.` : 'Em chưa hơn điểm máy.');
      }
      if (d.type === 'opening') {
        const ok = this.openingChecks().filter(c => c.ok).length;
        return ok >= 3 ? this._end('won', `Em làm đúng ${ok}/4 điều!`) : this._end('lost', `Em mới làm đúng ${ok}/4 điều, cần 3.`);
      }
      this._end('lost', 'Hết lượt rồi!');
    }

    scoreGain() {
      const b = this.game.board;
      return T.material(b, 'w') - T.material(b, 'b') - this.startDiff;
    }

    openingChecks() {
      const b = this.game.board;
      const at = (sq, t) => b[sq] && b[sq].color === 'w' && b[sq].type === t;
      const centre = [35, 36, 27, 28].some(s => at(s, 'p')); // d4, e4, d5, e5
      const minors = [[57, 'n'], [62, 'n'], [58, 'b'], [61, 'b']].filter(([s, t]) => !at(s, t)).length;
      const castled = (at(62, 'k') && at(61, 'r')) || (at(58, 'k') && at(59, 'r'));
      const safe = T.material(b, 'w') >= this.startMat;
      return [
        { label: 'Tốt chiếm trung tâm', ok: centre },
        { label: `Ra quân nhẹ (${Math.min(minors, 3)}/3)`, ok: minors >= 3 },
        { label: 'Nhập thành', ok: castled },
        { label: 'Không mất quân', ok: safe }
      ];
    }

    movesLeft() { return this.def.maxMoves ? Math.max(0, this.def.maxMoves - this.whiteMoves) : null; }
  }

  if (node) module.exports = MiniGame;
  else global.MiniGame = MiniGame;
})(this);
