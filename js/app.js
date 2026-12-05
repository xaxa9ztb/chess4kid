/* Giao diện game Cờ Vua Nhí */
(function () {
  'use strict';
  const { Chess, sqName, sqIndex, bestMove } = window.ChessLib;
  const $ = (id) => document.getElementById(id);

  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const NAME = { k: 'Vua', q: 'Hậu', r: 'Xe', b: 'Tượng', n: 'Mã', p: 'Tốt' };
  const TEXT_STYLE = '︎'; // ép hiển thị dạng chữ, không phải emoji
  const PRAISE = ['Giỏi quá!', 'Tuyệt vời!', 'Xuất sắc!', 'Hay lắm!', 'Siêu quá!'];

  /* ---------- Lưu tiến độ ---------- */
  const STORE_KEY = 'chess4kid-progress-v1';
  let progress = { lessons: {}, wins: 0, sound: true };
  try { Object.assign(progress, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* bỏ qua */ }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* bỏ qua */ } }
  function lessonStars(id) { return (progress.lessons[id] || []).reduce((a, b) => a + (b || 0), 0); }
  function totalStars() {
    return LESSONS.reduce((s, l) => s + lessonStars(l.id), 0) + progress.wins * 5;
  }
  function updateStarCount() { $('total-stars').textContent = '⭐ ' + totalStars(); }

  /* ---------- Âm thanh ---------- */
  let audioCtx = null;
  function tone(freq, dur, type, delay) {
    if (!progress.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = audioCtx.currentTime + (delay || 0);
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.18, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0); o.stop(t0 + dur);
    } catch (e) { /* trình duyệt không hỗ trợ */ }
  }
  const sfx = {
    move: () => tone(520, 0.08, 'triangle'),
    capture: () => { tone(300, 0.1, 'square'); tone(200, 0.12, 'square', 0.06); },
    star: () => { tone(880, 0.1); tone(1320, 0.15, 'sine', 0.08); },
    wrong: () => tone(160, 0.2, 'sawtooth'),
    check: () => { tone(700, 0.1, 'square'); tone(700, 0.1, 'square', 0.15); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', i * 0.12)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', i * 0.18))
  };
  function refreshSoundBtn() { $('btn-sound').textContent = progress.sound ? '🔊' : '🔇'; }

  /* ---------- Đọc to (tiếng Việt nếu máy có giọng đọc) ---------- */
  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ''));
    u.lang = 'vi-VN';
    const vi = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('vi'));
    if (vi) u.voice = vi;
    u.rate = 0.9;
    speechSynthesis.speak(u);
  }

  /* ---------- Chuyển màn hình ---------- */
  function show(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    $('screen-' + name).classList.add('active');
    window.scrollTo(0, 0);
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  /* ---------- Hộp thông báo ---------- */
  function modal({ emoji, title, text, stars, buttons }) {
    $('modal-emoji').textContent = emoji || '';
    $('modal-title').textContent = title || '';
    $('modal-text').textContent = text || '';
    const st = $('modal-stars');
    st.innerHTML = '';
    if (stars) for (let i = 1; i <= 3; i++) {
      const s = document.createElement('span');
      s.textContent = '⭐';
      if (i > stars) s.className = 'off';
      st.appendChild(s);
    }
    const bx = $('modal-buttons');
    bx.innerHTML = '';
    (buttons || [{ label: 'OK' }]).forEach(b => {
      const el = document.createElement('button');
      el.className = 'pill-btn' + (b.primary ? ' primary' : '');
      el.textContent = b.label;
      el.onclick = () => { $('modal').hidden = true; if (b.action) b.action(); };
      bx.appendChild(el);
    });
    $('modal').hidden = false;
  }

  function confetti() {
    const box = $('confetti');
    const colors = ['#ff5252', '#ffeb3b', '#4caf50', '#2196f3', '#e040fb', '#ff9800'];
    for (let i = 0; i < 70; i++) {
      const c = document.createElement('div');
      c.className = 'confetti-piece';
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = (1.6 + Math.random() * 1.6) + 's';
      c.style.animationDelay = Math.random() * 0.4 + 's';
      box.appendChild(c);
      setTimeout(() => c.remove(), 3800);
    }
  }

  /* ---------- Vẽ bàn cờ ---------- */
  function renderBoard(el, game, o) {
    o = o || {};
    el.innerHTML = '';
    const dotSet = new Map((o.moves || []).map(m => [m.to, m]));
    for (let d = 0; d < 64; d++) {
      const sq = o.flipped ? 63 - d : d;
      const f = sq % 8, r = Math.floor(sq / 8);
      const cell = document.createElement('div');
      cell.className = 'sq ' + ((f + r) % 2 === 0 ? 'light' : 'dark');
      cell.dataset.sq = sq;
      const name = sqName(sq);
      if (d % 8 === 0) cell.insertAdjacentHTML('beforeend', `<span class="coord rank">${name[1]}</span>`);
      if (d >= 56) cell.insertAdjacentHTML('beforeend', `<span class="coord file">${name[0]}</span>`);
      if (o.last && (o.last.from === sq || o.last.to === sq)) cell.classList.add('last');
      if (o.selected === sq) cell.classList.add('selected');
      if (o.checkSq === sq) cell.classList.add('in-check');
      if (o.hint && (o.hint.from === sq || o.hint.to === sq)) cell.classList.add('hint-from');
      if (o.target === name) cell.classList.add('target');
      const p = game.get(sq);
      if (p) {
        const s = document.createElement('span');
        s.className = 'piece ' + p.color + (o.last && o.last.to === sq ? ' moved-in' : '');
        s.textContent = GLYPH[p.type] + TEXT_STYLE;
        cell.appendChild(s);
      } else if (o.stars && o.stars.has(name)) {
        cell.insertAdjacentHTML('beforeend', '<span class="star">⭐</span>');
      }
      if (dotSet.has(sq)) {
        const occupied = p || (o.stars && o.stars.has(name)) || dotSet.get(sq).flags.includes('e');
        cell.insertAdjacentHTML('beforeend', occupied ? '<span class="ring"></span>' : '<span class="dot"></span>');
      }
      el.appendChild(cell);
    }
  }

  function flashWrong(el, sq) {
    const cell = el.querySelector(`[data-sq="${sq}"]`);
    if (!cell) return;
    cell.classList.add('wrong');
    setTimeout(() => cell.classList.remove('wrong'), 400);
  }

  /* ================= BÀI HỌC ================= */
  function renderLessonGrid() {
    const grid = $('lesson-grid');
    grid.innerHTML = '';
    LESSONS.forEach((l, i) => {
      const got = lessonStars(l.id), max = l.levels.length * 3;
      const card = document.createElement('button');
      card.className = 'lesson-card' + (got >= l.levels.length ? ' done' : '');
      const icon = l.piece ? `<span class="piece w" style="font-size:inherit">${GLYPH[l.piece]}${TEXT_STYLE}</span>` : l.icon;
      card.innerHTML = `<div class="num">Bài ${i + 1}</div><div class="icon">${icon}</div>
        <div class="name">${l.title}</div><div class="stars">⭐ ${got}/${max}</div>`;
      card.onclick = () => openIntro(i);
      grid.appendChild(card);
    });
  }

  let cur = { lesson: 0, level: 0, puzzle: null, selected: null, last: null };

  function openIntro(i) {
    cur.lesson = i;
    const l = LESSONS[i];
    $('intro-icon').innerHTML = l.piece ? `<span class="piece w" style="font-size:inherit">${GLYPH[l.piece]}${TEXT_STYLE}</span>` : l.icon;
    $('intro-title').textContent = 'Bài ' + (i + 1) + ': ' + l.title;
    $('intro-text').innerHTML = l.intro.map(t => `<p>${t}</p>`).join('');
    show('intro');
  }

  function startLevel(levelIdx) {
    const l = LESSONS[cur.lesson];
    cur.level = levelIdx;
    cur.puzzle = new Puzzle(l.levels[levelIdx]);
    cur.selected = null;
    cur.last = null;
    $('puzzle-level').textContent = `${l.title} – Màn ${levelIdx + 1}/${l.levels.length}`;
    setPuzzleText(l.levels[levelIdx].text);
    renderPuzzle();
    show('puzzle');
  }

  function setPuzzleText(t) { $('puzzle-text').textContent = t; }

  function goalLine() {
    const p = cur.puzzle, lv = p.level;
    switch (lv.goal) {
      case 'tap': return p.targets.length ? `Bấm vào ô: ${p.targets[0]}` : '';
      case 'stars': return `⭐ còn ${p.stars.size}  •  Số nước: ${p.moveCount}`;
      case 'capture': return `Quân Đen còn: ${p.blackPiecesLeft()}  •  Số nước: ${p.moveCount}`;
      case 'check': return '🎯 Chiếu Vua Đen';
      case 'mate': return '🎯 Chiếu hết Vua Đen';
      case 'promote': return '🎯 Phong cấp cho Tốt';
      case 'castle': return '🎯 Nhập thành';
    }
    return '';
  }

  function renderPuzzle() {
    const p = cur.puzzle;
    const moves = cur.selected !== null ? p.legalMoves(cur.selected) : [];
    renderBoard($('puzzle-board'), p.game, {
      moves, selected: cur.selected, last: cur.last, stars: p.stars,
      target: p.goal === 'tap' ? p.targets[0] : null,
      checkSq: p.game.inCheck('b') ? p.game.kingSquare('b') : -1
    });
    $('puzzle-progress').textContent = goalLine();
  }

  function onPuzzleClick(sq) {
    const p = cur.puzzle;
    if (p.done || p.failed) return;
    if (p.goal === 'tap') {
      const ok = p.tap(sqName(sq));
      if (ok) {
        sfx.star();
        renderPuzzle();
        if (p.done) puzzleWon();
      } else {
        sfx.wrong();
        flashWrong($('puzzle-board'), sq);
        setPuzzleText(`Ô này là ${sqName(sq)}. Hãy tìm ô ${p.targets[0]} nhé!`);
      }
      return;
    }
    const piece = p.game.get(sq);
    if (cur.selected !== null) {
      const legal = p.legalMoves(cur.selected).some(m => m.to === sq);
      if (legal) {
        const res = p.play(cur.selected, sq);
        cur.last = res.move;
        cur.selected = null;
        if (res.move.captured) sfx.capture(); else sfx.move();
        if (res.star) sfx.star();
        if (res.check && !res.done) sfx.check();
        if (res.move.promotion) setPuzzleText('Tốt đã biến thành Hậu! 👑');
        else if (res.move.flags === 'k' || res.move.flags === 'q') setPuzzleText('Nhập thành rồi! Vua đã an toàn trong lâu đài 🏰');
        renderPuzzle();
        if (res.done) setTimeout(puzzleWon, 450);
        else if (res.failed) setTimeout(puzzleFailed, 450);
        return;
      }
      if (piece && piece.color === 'w' && sq !== cur.selected) { cur.selected = sq; renderPuzzle(); return; }
      if (sq === cur.selected) { cur.selected = null; renderPuzzle(); return; }
      sfx.wrong();
      flashWrong($('puzzle-board'), sq);
      setPuzzleText(`${NAME[p.game.get(cur.selected).type]} không đi tới ô đó được. Chọn một chấm xanh nhé!`);
      return;
    }
    if (piece && piece.color === 'w') {
      cur.selected = sq;
      renderPuzzle();
    } else if (piece && piece.color === 'b') {
      sfx.wrong();
      setPuzzleText('Đó là quân Đen. Em cầm quân Trắng nhé!');
    }
  }

  function puzzleWon() {
    const p = cur.puzzle, l = LESSONS[cur.lesson];
    const r = p.rating();
    const arr = progress.lessons[l.id] || [];
    arr[cur.level] = Math.max(arr[cur.level] || 0, r);
    progress.lessons[l.id] = arr;
    save();
    updateStarCount();
    sfx.win();
    confetti();
    const lastLevel = cur.level === l.levels.length - 1;
    const hasNextLesson = cur.lesson < LESSONS.length - 1;
    const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
    let text = r === 3 ? 'Em làm hoàn hảo luôn!' : `Em dùng ${p.moveCount} nước. Thử lại để được 3 sao nhé!`;
    const buttons = [{ label: '🔄 Chơi lại', action: () => startLevel(cur.level) }];
    if (!lastLevel) buttons.push({ label: 'Màn tiếp ▶', primary: true, action: () => startLevel(cur.level + 1) });
    else if (hasNextLesson) {
      text += ' Em đã xong bài này!';
      buttons.push({ label: 'Bài tiếp ▶', primary: true, action: () => openIntro(cur.lesson + 1) });
    } else {
      text = 'Em đã học xong tất cả các bài! Giờ thử chơi với máy nhé!';
      buttons.push({ label: '🎮 Chơi với máy', primary: true, action: () => show('play-setup') });
    }
    modal({ emoji: '🎉', title: praise, stars: r, text, buttons });
    speak(praise);
  }

  function puzzleFailed() {
    sfx.wrong();
    modal({
      emoji: '🤔', title: 'Chưa đúng rồi!', text: 'Không sao cả, mình thử lại nhé!',
      buttons: [{ label: '🔄 Thử lại', primary: true, action: () => startLevel(cur.level) }]
    });
  }

  /* ================= CHƠI CỜ ================= */
  const play = { game: null, mode: 'ai', color: 'w', level: 1, flipped: false, selected: null, hint: null, thinking: false, over: false };
  const LEVEL_NAME = { 1: 'Dễ 🐣', 2: 'Vừa 🐥', 3: 'Khó 🦅' };

  function startGame(mode) {
    play.mode = mode;
    play.game = new Chess();
    play.selected = null;
    play.hint = null;
    play.over = false;
    play.thinking = false;
    play.flipped = mode === 'ai' && play.color === 'b';
    $('play-title').textContent = mode === 'ai' ? `Em đấu với máy (${LEVEL_NAME[play.level]})` : 'Hai bạn cùng chơi';
    $('btn-hint').hidden = mode !== 'ai';
    show('play');
    renderPlay();
    updateStatus();
    if (mode === 'ai' && play.game.turn !== play.color) aiMove();
  }

  function lastMove() {
    const h = play.game.history;
    return h.length ? h[h.length - 1].move : null;
  }

  function renderPlay() {
    const g = play.game;
    const showHints = $('chk-hints').checked;
    const moves = play.selected !== null && showHints ? g.moves({ square: play.selected }) : [];
    renderBoard($('play-board'), g, {
      flipped: play.flipped, moves, selected: play.selected, last: lastMove(), hint: play.hint,
      checkSq: g.inCheck() ? g.kingSquare(g.turn) : -1
    });
    // Quân bị ăn
    const taken = { w: [], b: [] };
    for (const h of g.history) if (h.move.captured) taken[h.move.color].push(h.move.captured);
    const order = 'qrbnp';
    const fmt = (list, color) => list.sort((a, b) => order.indexOf(a) - order.indexOf(b))
      .map(t => `<span class="piece ${color}">${GLYPH[t]}${TEXT_STYLE}</span>`).join('');
    // hàng dưới hiển thị quân mà bên ở dưới đã ăn được
    const bottom = play.flipped ? 'b' : 'w', top = bottom === 'w' ? 'b' : 'w';
    $('captured-bottom').innerHTML = fmt(taken[bottom], top);
    $('captured-top').innerHTML = fmt(taken[top], bottom);
  }

  function sideName(c) {
    if (play.mode === 'ai') return c === play.color ? 'Em' : 'Máy';
    return c === 'w' ? 'Bên Trắng' : 'Bên Đen';
  }

  function updateStatus() {
    const g = play.game;
    let msg;
    if (g.isCheckmate()) {
      const winner = g.turn === 'w' ? 'b' : 'w';
      msg = `Chiếu hết! ${sideName(winner)} thắng!`;
    } else if (g.isStalemate()) msg = 'Hết nước đi mà không bị chiếu: hòa cờ!';
    else if (g.insufficientMaterial()) msg = 'Không đủ quân để chiếu hết: hòa cờ!';
    else if (g.halfmove >= 100) msg = '50 nước không ăn quân, không đi Tốt: hòa cờ!';
    else if (play.thinking) msg = 'Máy đang suy nghĩ... 🤔';
    else {
      const who = play.mode === 'ai' ? (g.turn === play.color ? 'Đến lượt em!' : 'Đến lượt máy') : `Đến lượt ${sideName(g.turn)} (${g.turn === 'w' ? 'Trắng' : 'Đen'})`;
      msg = (g.inCheck() ? '⚠️ Chiếu! Vua phải thoát ngay. ' : '') + who;
    }
    $('play-status').textContent = msg;
    $('btn-undo').disabled = !g.history.length || play.thinking;
  }

  function checkGameOver() {
    const g = play.game;
    if (!g.isGameOver()) return false;
    play.over = true;
    updateStatus();
    if (g.isCheckmate()) {
      const winner = g.turn === 'w' ? 'b' : 'w';
      if (play.mode === 'ai' && winner === play.color) {
        progress.wins++; save(); updateStarCount();
        sfx.win(); confetti();
        modal({ emoji: '🏆', title: 'Em thắng rồi!', text: 'Chiếu hết! Em được thưởng 5 sao ⭐', buttons: endButtons() });
        speak('Em thắng rồi! Giỏi quá!');
      } else if (play.mode === 'ai') {
        sfx.lose();
        modal({ emoji: '🤖', title: 'Máy thắng ván này', text: 'Thua cũng là học! Mình chơi lại nhé?', buttons: endButtons() });
      } else {
        sfx.win(); confetti();
        modal({ emoji: '🏆', title: `${sideName(winner)} thắng!`, text: 'Chiếu hết! Ván cờ thật hay!', buttons: endButtons() });
      }
    } else {
      modal({ emoji: '🤝', title: 'Hòa cờ!', text: $('play-status').textContent, buttons: endButtons() });
    }
    return true;
  }

  function endButtons() {
    return [
      { label: '👀 Xem bàn cờ' },
      { label: '🆕 Ván mới', primary: true, action: () => startGame(play.mode) }
    ];
  }

  function doMove(m) {
    play.game.makeMove(m);
    play.selected = null;
    play.hint = null;
    if (m.captured) sfx.capture(); else sfx.move();
    if (play.game.inCheck() && !play.game.isCheckmate()) sfx.check();
    renderPlay();
    updateStatus();
    return !checkGameOver();
  }

  function aiMove() {
    play.thinking = true;
    updateStatus();
    setTimeout(() => {
      const g = play.game;
      if (g.turn === play.color || play.over) { play.thinking = false; updateStatus(); return; }
      const m = bestMove(g, play.level);
      play.thinking = false;
      if (m) doMove(m);
    }, 450);
  }

  function onPlayClick(sq) {
    const g = play.game;
    if (play.over || play.thinking) return;
    if (play.mode === 'ai' && g.turn !== play.color) return;
    const piece = g.get(sq);
    if (play.selected !== null) {
      const cand = g.moves({ square: play.selected }).filter(m => m.to === sq);
      if (cand.length) {
        const m = cand.find(c => !c.promotion || c.promotion === 'q');
        const continues = doMove(m);
        if (m.promotion) $('play-status').textContent = 'Tốt đã phong cấp thành Hậu! 👑';
        if (continues && play.mode === 'ai') aiMove();
        return;
      }
      if (piece && piece.color === g.turn) { play.selected = sq === play.selected ? null : sq; renderPlay(); return; }
      sfx.wrong();
      flashWrong($('play-board'), sq);
      return;
    }
    if (piece && piece.color === g.turn) {
      play.selected = sq;
      if (!g.moves({ square: sq }).length) $('play-status').textContent = `${NAME[piece.type]} này chưa đi được. Chọn quân khác nhé!`;
      renderPlay();
    }
  }

  function undo() {
    const g = play.game;
    if (play.thinking || !g.history.length) return;
    g.undo();
    if (play.mode === 'ai' && g.turn !== play.color && g.history.length) g.undo();
    play.over = false;
    play.selected = null;
    play.hint = null;
    renderPlay();
    updateStatus();
    if (play.mode === 'ai' && g.turn !== play.color) aiMove();
  }

  function hint() {
    const g = play.game;
    if (play.over || play.thinking || g.turn !== play.color) return;
    const m = bestMove(g, 3);
    if (!m) return;
    play.hint = m;
    play.selected = null;
    renderPlay();
    $('play-status').textContent = `Gợi ý: thử đi ${NAME[m.piece]} từ ${sqName(m.from)} đến ${sqName(m.to)} xem!`;
  }

  /* ================= GẮN SỰ KIỆN ================= */
  function bindBoard(el, handler) {
    el.addEventListener('click', (e) => {
      const cell = e.target.closest('.sq');
      if (cell) handler(parseInt(cell.dataset.sq, 10));
    });
  }

  function init() {
    bindBoard($('puzzle-board'), onPuzzleClick);
    bindBoard($('play-board'), onPlayClick);

    $('btn-home').onclick = () => show('home');
    $('btn-sound').onclick = () => { progress.sound = !progress.sound; save(); refreshSoundBtn(); };
    document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
      const go = b.dataset.go;
      if (go === 'lessons') { renderLessonGrid(); show('lessons'); }
      else if (go === 'friend') startGame('friend');
      else show(go);
    });

    $('btn-intro-speak').onclick = () => speak(LESSONS[cur.lesson].intro.join(' '));
    $('btn-intro-start').onclick = () => {
      // bắt đầu ở màn đầu tiên chưa hoàn thành
      const done = progress.lessons[LESSONS[cur.lesson].id] || [];
      let idx = LESSONS[cur.lesson].levels.findIndex((_, i) => !done[i]);
      startLevel(idx < 0 ? 0 : idx);
    };
    $('btn-puzzle-speak').onclick = () => speak($('puzzle-text').textContent + '. ' + goalLine());
    $('btn-puzzle-reset').onclick = () => startLevel(cur.level);
    $('btn-puzzle-back').onclick = () => { renderLessonGrid(); show('lessons'); };

    document.querySelectorAll('.choice').forEach(group => {
      group.querySelectorAll('.choice-btn').forEach(btn => btn.onclick = () => {
        group.querySelectorAll('.choice-btn').forEach(x => x.classList.remove('selected'));
        btn.classList.add('selected');
        if (group.dataset.name === 'color') play.color = btn.dataset.value;
        else play.level = parseInt(btn.dataset.value, 10);
      });
    });
    $('btn-play-start').onclick = () => startGame('ai');
    $('btn-new').onclick = () => startGame(play.mode);
    $('btn-undo').onclick = undo;
    $('btn-hint').onclick = hint;
    $('btn-flip').onclick = () => { play.flipped = !play.flipped; renderPlay(); };
    $('chk-hints').onchange = renderPlay;

    refreshSoundBtn();
    updateStarCount();
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
  }

  init();
})();
