/* Giao diện game Cờ Vua Nhí – học cờ cùng Giáo sư Cú */
(function () {
  'use strict';
  const { Chess, sqName, bestMove } = window.ChessLib;
  const $ = (id) => document.getElementById(id);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const NAME = { k: 'Vua', q: 'Hậu', r: 'Xe', b: 'Tượng', n: 'Mã', p: 'Tốt' };
  const TEXT_STYLE = '︎'; // ép hiển thị dạng chữ, không phải emoji
  const PRAISE = ['Giỏi quá!', 'Tuyệt vời!', 'Xuất sắc!', 'Hay lắm!', 'Siêu quá!', 'Đỉnh quá!'];
  const SMALL_PRAISE = ['Đúng rồi! 👍', 'Giỏi lắm! ⭐', 'Chính xác! 🎯', 'Hay quá! 😄'];
  const TIPS = [
    'Bấm vào một quân để xem nó đi được những ô nào nhé!',
    'Hậu là quân mạnh nhất. Giữ Hậu cẩn thận nhé!',
    'Mã nhảy hình chữ L, nhảy qua đầu quân khác được!',
    'Thua cũng là học. Mỗi ván em lại giỏi hơn! 💪',
    'Học xong hết các bài, em sẽ nhận được Giấy khen! 📜',
    'Hu hu! Thầy là cú, thầy thức khuya học cờ đấy! 🌙'
  ];
  const pieceHTML = (type, color) => `<span class="piece ${color}">${GLYPH[type]}${TEXT_STYLE}</span>`;

  /* Huy hiệu ngoài bài học */
  const EXTRA_BADGES = [
    { id: 'graduate', emoji: '🎓', name: 'Tốt nghiệp', from: 'Học xong tất cả bài' },
    { id: 'win1', emoji: '🤖', name: 'Thắng máy', from: 'Thắng máy 1 ván' },
    { id: 'winHard', emoji: '🦅', name: 'Hạ máy Khó', from: 'Thắng máy mức Khó' },
    { id: 'duo', emoji: '🤝', name: 'Bạn cờ thân', from: 'Chơi hết 1 ván với bạn' }
  ];

  /* ---------- Lưu tiến độ ---------- */
  const STORE_KEY = 'chess4kid-progress-v1';
  let progress = { lessons: {}, wins: 0, sound: true, badges: [], unlockAll: false, name: '', gradDate: '' };
  try { Object.assign(progress, JSON.parse(localStorage.getItem(STORE_KEY)) || {}); } catch (e) { /* bỏ qua */ }
  if (!Array.isArray(progress.badges)) progress.badges = [];
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* bỏ qua */ } }
  function lessonStars(id) { return (progress.lessons[id] || []).reduce((a, b) => a + (b || 0), 0); }
  function lessonDone(i) { const l = LESSONS[i], a = progress.lessons[l.id] || []; return l.levels.every((_, k) => a[k] > 0); }
  function lessonsDoneCount() { return LESSONS.filter((_, i) => lessonDone(i)).length; }
  function allDone() { return lessonsDoneCount() === LESSONS.length; }
  function unlocked(i) { return progress.unlockAll || i === 0 || lessonDone(i - 1) || lessonStars(LESSONS[i].id) > 0; }
  function totalStars() { return LESSONS.reduce((s, l) => s + lessonStars(l.id), 0) + progress.wins * 5; }
  function hasBadge(id) { return progress.badges.includes(id); }
  function giveBadge(id) { if (hasBadge(id)) return false; progress.badges.push(id); save(); return true; }
  function updateStarCount(bump) {
    const el = $('total-stars');
    el.textContent = '⭐ ' + totalStars();
    if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }

  /* ---------- Âm thanh & giọng đọc ---------- */
  Sfx.enabled = progress.sound;
  function refreshSoundBtn() { $('btn-sound').textContent = progress.sound ? '🔊' : '🔇'; }
  function speak(text) {
    if (!('speechSynthesis' in window) || !progress.sound) return;
    speechSynthesis.cancel();
    const clean = text.replace(/<[^>]+>/g, '').replace(/[\p{Extended_Pictographic}☀-➿️]/gu, '');
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'vi-VN';
    const vi = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('vi'));
    if (vi) u.voice = vi;
    u.rate = 0.9;
    speechSynthesis.speak(u);
  }

  /* ---------- Giáo sư Cú nói ---------- */
  function say(bubble, text, owl, mood) {
    if (typeof bubble === 'string') bubble = $(bubble);
    if (typeof owl === 'string') owl = $(owl);
    bubble.innerHTML = text;
    bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
    if (owl) Owl.mood(owl, mood || 'talk', mood === 'cheer' ? 1900 : 1800);
  }

  /* ---------- Chuyển màn hình ---------- */
  let screen = 'home';
  function show(name) {
    if (screen === 'duo' && name !== 'duo') leaveDuo();
    screen = name;
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    $('screen-' + name).classList.add('active');
    window.scrollTo(0, 0);
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  /* ---------- Hộp thông báo ---------- */
  function medalHTML(emoji, big) { return `<div class="medal${big ? ' big' : ''}">${emoji}</div>`; }
  function modal({ emoji, title, text, stars, badge, mood, buttons }) {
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
    $('modal-badge').innerHTML = badge ? `${medalHTML(badge.emoji, true)}<div class="bname">Huy hiệu "${badge.name}"</div>` : '';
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
    Owl.mood($('modal-owl'), mood || 'cheer', 2000);
  }

  function confetti(n) {
    const box = $('confetti');
    const colors = ['#ff5252', '#ffeb3b', '#4caf50', '#2196f3', '#e040fb', '#ff9800'];
    for (let i = 0; i < (n || 70); i++) {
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
        cell.insertAdjacentHTML('beforeend', pieceHTML(p.type, p.color));
        if (o.last && o.last.to === sq) cell.lastChild.classList.add('moved-in');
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

  function flashSq(el, sq, cls) {
    const cell = el.querySelector(`[data-sq="${sq}"]`);
    if (!cell) return;
    cell.classList.add(cls);
    setTimeout(() => cell.classList.remove(cls), 500);
  }

  /* ================= BẢN ĐỒ BÀI HỌC ================= */
  const ZIGZAG = [50, 74, 50, 26];
  function renderMap() {
    const map = $('lesson-map');
    map.innerHTML = '';
    const current = LESSONS.findIndex((_, i) => unlocked(i) && !lessonDone(i));
    let lastChapter = -1;
    LESSONS.forEach((l, i) => {
      const ch = LESSONS.chapters[l.chapter];
      if (l.chapter !== lastChapter) {
        lastChapter = l.chapter;
        map.insertAdjacentHTML('beforeend', `<div class="chapter" style="background:${ch.color}"><span>${ch.emoji}</span>${ch.title}</div>`);
      }
      const pos = ZIGZAG[i % ZIGZAG.length];
      const got = lessonStars(l.id), max = l.levels.length * 3;
      const done = lessonDone(i), open = unlocked(i);
      const row = document.createElement('div');
      row.className = 'node-row';
      row.style.paddingLeft = `calc(${pos}% - 70px)`;
      const node = document.createElement('button');
      node.className = 'node' + (done ? ' done' : '') + (open ? '' : ' locked') + (i === current ? ' current' : '');
      node.style.setProperty('--c', ch.color);
      const icon = l.piece ? pieceHTML(l.piece, 'w') : l.icon;
      node.innerHTML = `<div class="disc">${open ? icon : ''}</div>
        ${open ? '' : '<div class="nlock">🔒</div>'}
        ${done ? `<div class="nbadge">${l.badge.emoji}</div>` : ''}
        <div class="nname">${i + 1}. ${l.title}</div>
        <div class="nstars">⭐ ${got}/${max}</div>`;
      if (i === current) {
        const here = document.createElement('div');
        here.className = 'here';
        if (pos < 50) { here.style.left = 'auto'; here.style.right = '-64px'; }
        here.innerHTML = '<div class="owl owl-s"></div>';
        node.appendChild(here);
        Owl.mountAll(here);
      }
      node.onclick = () => {
        if (!open) { Sfx.wrong(); say('map-bubble', `Bài này đang khoá 🔒. Học xong bài ${i} trước nhé!`, document.querySelector('#screen-lessons .owl'), 'think'); return; }
        openIntro(i);
      };
      row.appendChild(node);
      map.appendChild(row);
    });
    const n = lessonsDoneCount();
    const msg = n === 0 ? 'Mình bắt đầu từ bài 1 nhé! Bấm vào chỗ thầy đứng.' :
      n < LESSONS.length ? `Em đã học xong ${n}/${LESSONS.length} bài. Cố lên! 💪` :
        'Em đã học xong hết! Vào Tủ quà xem Giấy khen nhé! 📜';
    say('map-bubble', msg, document.querySelector('#screen-lessons .owl'));
    $('btn-unlock-all').hidden = progress.unlockAll;
  }

  function openMap() { renderMap(); show('lessons'); }

  /* ================= GIỚI THIỆU BÀI ================= */
  let cur = { lesson: 0, level: 0, slide: 0, autoRead: false, puzzle: null, selected: null, last: null };

  function openIntro(i) {
    cur.lesson = i;
    cur.slide = 0;
    const l = LESSONS[i];
    $('intro-icon').innerHTML = l.piece ? pieceHTML(l.piece, 'w') : l.icon;
    $('intro-title').textContent = 'Bài ' + (i + 1) + ': ' + l.title;
    show('intro');
    renderSlide();
  }

  function renderSlide() {
    const l = LESSONS[cur.lesson], n = l.intro.length;
    say('intro-text', l.intro[cur.slide], 'intro-owl');
    $('intro-dots').innerHTML = l.intro.map((_, k) => `<span class="${k === cur.slide ? 'on' : ''}"></span>`).join('');
    $('btn-intro-prev').disabled = cur.slide === 0;
    $('btn-intro-next').textContent = cur.slide === n - 1 ? 'Chơi thôi! ▶' : 'Tiếp ▶';
    if (cur.autoRead) speak(l.intro[cur.slide]);
  }

  function startLessonFromIntro() {
    const l = LESSONS[cur.lesson];
    const done = progress.lessons[l.id] || [];
    const idx = l.levels.findIndex((_, k) => !done[k]);
    startLevel(idx < 0 ? 0 : idx);
  }

  /* ================= MÀN CHƠI BÀI HỌC ================= */
  function startLevel(levelIdx) {
    const l = LESSONS[cur.lesson];
    cur.level = levelIdx;
    cur.puzzle = new Puzzle(l.levels[levelIdx]);
    cur.selected = null;
    cur.last = null;
    $('puzzle-level').textContent = `Bài ${cur.lesson + 1}: ${l.title} · Màn ${levelIdx + 1}/${l.levels.length}`;
    show('puzzle');
    setPuzzleText(l.levels[levelIdx].text);
    renderPuzzle();
    Sfx.start();
  }

  function setPuzzleText(t, mood) { say('puzzle-text', t, 'puzzle-owl', mood); }

  function findName(code) {
    const color = code === code.toUpperCase() ? 'w' : 'b';
    return `${pieceHTML(code.toLowerCase(), color)} ${NAME[code.toLowerCase()]} ${color === 'w' ? 'Trắng' : 'Đen'}`;
  }

  function goalLine() {
    const p = cur.puzzle, lv = p.level;
    switch (lv.goal) {
      case 'tap': return p.targets.length ? `👉 Bấm ô: <b>${p.targets[0]}</b>` : '';
      case 'find': return p.targets.length ? `👉 Tìm: ${findName(p.targets[0])}` : '';
      case 'stars': return `⭐ Còn ${p.stars.size} sao · 👣 ${p.moveCount} nước`;
      case 'capture': return `🎯 Còn ${p.blackPiecesLeft()} quân Đen · 👣 ${p.moveCount}`;
      case 'check': return '🎯 Chiếu Vua Đen';
      case 'escape': return '🏃 Cứu Vua Trắng';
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
      target: p.goal === 'tap' && !p.level.hideTarget ? p.targets[0] : null,
      checkSq: p.game.inCheck('b') ? p.game.kingSquare('b') : (p.game.inCheck('w') ? p.game.kingSquare('w') : -1)
    });
    $('puzzle-progress').innerHTML = goalLine();
  }

  function onPuzzleClick(sq) {
    const p = cur.puzzle;
    if (p.done || p.failed) return;
    const board = $('puzzle-board');
    if (p.isTapGoal) {
      const ok = p.tap(sqName(sq));
      if (ok) {
        Sfx.star();
        renderPuzzle();
        flashSq(board, sq, 'right');
        if (p.done) puzzleWon();
        else setPuzzleText(pick(SMALL_PRAISE), 'cheer');
      } else {
        Sfx.wrong();
        flashSq(board, sq, 'wrong');
        if (p.goal === 'tap') setPuzzleText(`Ô này là <b>${sqName(sq)}</b>. Tìm ô <b>${p.targets[0]}</b> nhé!`, 'think');
        else {
          const here = p.game.get(sq);
          setPuzzleText((here ? `Đây là ${findName(here.color === 'w' ? here.type.toUpperCase() : here.type)}.` : 'Ô này trống.') + ' Thử lại nhé!', 'think');
        }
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
        if (res.move.captured) Sfx.capture(); else Sfx.move();
        if (res.star) { setTimeout(Sfx.star, 80); Owl.mood($('puzzle-owl'), 'cheer', 900); }
        if (res.check && !res.done) Sfx.check();
        if (res.move.promotion) setPuzzleText('Tốt biến thành Hậu rồi! 👑', 'cheer');
        else if (res.move.flags === 'k' || res.move.flags === 'q') setPuzzleText('Nhập thành rồi! Vua đã vào lâu đài 🏰', 'cheer');
        renderPuzzle();
        if (res.done) setTimeout(puzzleWon, 450);
        else if (res.failed) setTimeout(puzzleFailed, 450);
        return;
      }
      if (piece && piece.color === 'w' && sq !== cur.selected) { cur.selected = sq; Sfx.select(); renderPuzzle(); return; }
      if (sq === cur.selected) { cur.selected = null; renderPuzzle(); return; }
      Sfx.wrong();
      flashSq(board, sq, 'wrong');
      setPuzzleText(`${NAME[p.game.get(cur.selected).type]} không tới ô đó được. Chọn chấm xanh nhé!`, 'think');
      return;
    }
    if (piece && piece.color === 'w') {
      cur.selected = sq;
      Sfx.select();
      renderPuzzle();
    } else if (piece && piece.color === 'b') {
      Sfx.wrong();
      setPuzzleText('Đó là quân Đen. Em cầm quân Trắng nhé!', 'think');
    }
  }

  function puzzleWon() {
    const p = cur.puzzle, l = LESSONS[cur.lesson];
    const r = p.rating();
    const wasDone = lessonDone(cur.lesson), wasAll = allDone();
    const arr = progress.lessons[l.id] || [];
    arr[cur.level] = Math.max(arr[cur.level] || 0, r);
    progress.lessons[l.id] = arr;
    const newBadge = !wasDone && lessonDone(cur.lesson);
    const graduated = !wasAll && allDone();
    if (graduated) { giveBadge('graduate'); progress.gradDate = new Date().toISOString().slice(0, 10); }
    save();
    updateStarCount(true);
    Owl.mood($('puzzle-owl'), 'cheer', 2000);
    const lastLevel = cur.level === l.levels.length - 1;
    const nextLesson = cur.lesson < LESSONS.length - 1 ? cur.lesson + 1 : -1;
    const praise = pick(PRAISE);
    let text = r === 3 ? 'Em làm hoàn hảo luôn!' : `Em dùng ${p.moveCount} nước. Thử lại để được 3 sao nhé!`;
    const buttons = [{ label: '🔄 Chơi lại', action: () => startLevel(cur.level) }];
    if (graduated) {
      text = 'Em đã học xong cả khoá! Thầy tặng em Giấy khen 📜';
      buttons.push({ label: '📜 Nhận Giấy khen', primary: true, action: openCertificate });
    } else if (!lastLevel) buttons.push({ label: 'Màn tiếp ▶', primary: true, action: () => startLevel(cur.level + 1) });
    else if (nextLesson >= 0) buttons.push({ label: 'Bài tiếp ▶', primary: true, action: () => openIntro(nextLesson) });
    else buttons.push({ label: '🗺️ Bản đồ', primary: true, action: openMap });
    if (newBadge) {
      text = (graduated ? text : 'Em học xong bài này rồi!') + ' Thầy tặng em một huy hiệu!';
      Sfx.win();
      setTimeout(Sfx.badge, 700);
      confetti(110);
      modal({ title: praise, stars: r, badge: l.badge, text, buttons });
    } else {
      Sfx.win();
      confetti();
      modal({ emoji: '🎉', title: praise, stars: r, text, buttons });
    }
    speak(praise);
  }

  function puzzleFailed() {
    Sfx.wrong();
    Owl.mood($('puzzle-owl'), 'sad', 900);
    modal({
      emoji: '🤔', title: 'Chưa đúng rồi!', text: 'Không sao cả, thầy tin em làm được! Thử lại nhé!', mood: 'think',
      buttons: [{ label: '🔄 Thử lại', primary: true, action: () => startLevel(cur.level) }]
    });
  }

  /* ================= CHƠI CỜ ================= */
  const play = { game: null, mode: 'ai', color: 'w', level: 1, flipped: false, selected: null, hint: null, thinking: false, over: false, note: null };
  const LEVEL_NAME = { 1: 'Dễ 🐣', 2: 'Vừa 🐥', 3: 'Khó 🦅' };
  const boardEl = () => $(play.mode === 'duo' ? 'duo-board' : 'play-board');

  function startGame(mode) {
    play.mode = mode;
    play.game = new Chess();
    play.selected = null;
    play.hint = null;
    play.over = false;
    play.thinking = false;
    play.note = null;
    play.flipped = mode === 'ai' && play.color === 'b';
    if (mode === 'duo') {
      if (screen !== 'duo') show('duo');
    } else {
      $('play-title').textContent = mode === 'ai' ? `Em đấu với máy (${LEVEL_NAME[play.level]})` : 'Hai bạn cùng chơi';
      $('btn-hint').hidden = mode !== 'ai';
      show('play');
    }
    Sfx.start();
    renderPlay();
    updateStatus();
    if (mode === 'ai' && play.game.turn !== play.color) aiMove();
  }

  function lastMove() {
    const h = play.game.history;
    return h.length ? h[h.length - 1].move : null;
  }

  function capturedBy(color) {
    const order = 'qrbnp';
    const list = play.game.history.filter(h => h.move.captured && h.move.color === color).map(h => h.move.captured);
    return list.sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(t => pieceHTML(t, color === 'w' ? 'b' : 'w')).join('');
  }

  function renderPlay() {
    const g = play.game;
    const showDots = play.mode === 'duo' || $('chk-hints').checked;
    const moves = play.selected !== null && showDots ? g.moves({ square: play.selected }) : [];
    renderBoard(boardEl(), g, {
      flipped: play.flipped, moves, selected: play.selected, last: lastMove(), hint: play.hint,
      checkSq: g.inCheck() ? g.kingSquare(g.turn) : -1
    });
    if (play.mode === 'duo') {
      document.querySelectorAll('#screen-duo .duo-panel').forEach(panel => {
        panel.querySelector('.duo-captured').innerHTML = capturedBy(panel.dataset.color);
      });
      return;
    }
    // hàng dưới hiển thị quân mà bên ở dưới đã ăn được
    const bottom = play.flipped ? 'b' : 'w', top = bottom === 'w' ? 'b' : 'w';
    $('captured-bottom').innerHTML = capturedBy(bottom);
    $('captured-top').innerHTML = capturedBy(top);
  }

  function sideName(c) {
    if (play.mode === 'ai') return c === play.color ? 'Em' : 'Máy';
    return c === 'w' ? 'Đội Trắng' : 'Đội Đen';
  }

  function resultText() {
    const g = play.game;
    if (g.isCheckmate()) return null;
    if (g.isStalemate()) return 'Hết nước đi mà không bị chiếu: hòa cờ!';
    if (g.insufficientMaterial()) return 'Không đủ quân để chiếu hết: hòa cờ!';
    if (g.halfmove >= 100) return '50 nước không ăn quân, không đi Tốt: hòa cờ!';
    return '';
  }

  function updateStatus() {
    const g = play.game;
    if (play.mode === 'duo') return updateDuoStatus();
    let msg, mood;
    const draw = resultText();
    if (g.isCheckmate()) { msg = `Chiếu hết! ${sideName(g.turn === 'w' ? 'b' : 'w')} thắng!`; mood = 'cheer'; }
    else if (draw) msg = draw;
    else if (play.thinking) { msg = 'Máy đang nghĩ... 🤔'; mood = 'think'; }
    else if (play.note) msg = play.note;
    else {
      const who = play.mode === 'ai' ? (g.turn === play.color ? 'Đến lượt em! 👆' : 'Đến lượt máy') : `Đến lượt ${sideName(g.turn)} 👆`;
      msg = (g.inCheck() ? '⚠️ Chiếu! Vua chạy mau! ' : '') + who;
    }
    say('play-status', msg, 'play-owl', mood);
    $('btn-undo').disabled = !g.history.length || play.thinking;
  }

  function updateDuoStatus() {
    const g = play.game;
    const draw = resultText();
    const mate = g.isCheckmate();
    document.querySelectorAll('#screen-duo .duo-panel').forEach(panel => {
      const c = panel.dataset.color;
      const myTurn = g.turn === c;
      let msg;
      panel.classList.remove('turn', 'wait', 'winner');
      if (mate) {
        const won = !myTurn;
        msg = won ? '🏆 Em thắng rồi!' : 'Ván sau sẽ thắng! 💪';
        if (won) panel.classList.add('winner');
      } else if (draw) msg = '🤝 Hòa rồi!';
      else if (myTurn) {
        panel.classList.add('turn');
        msg = play.note || (g.inCheck() ? '⚠️ Chiếu! Vua chạy mau!' : 'Đến lượt em! 👆');
      } else {
        panel.classList.add('wait');
        msg = 'Chờ bạn đi nhé…';
      }
      panel.querySelector('.duo-msg').textContent = msg;
      panel.querySelector('[data-act="undo"]').disabled = !g.history.length;
    });
  }

  function checkGameOver() {
    const g = play.game;
    if (!g.isGameOver()) return false;
    play.over = true;
    updateStatus();
    const mate = g.isCheckmate();
    const winner = g.turn === 'w' ? 'b' : 'w';
    if (play.mode === 'duo') {
      giveBadge('duo');
      if (mate) { Sfx.win(); confetti(); } else Sfx.start();
      return true;
    }
    if (play.mode === 'friend') giveBadge('duo');
    if (mate && play.mode === 'ai' && winner === play.color) {
      progress.wins++;
      const b1 = giveBadge('win1');
      const b2 = play.level === 3 && giveBadge('winHard');
      save(); updateStarCount(true);
      const badge = b2 ? EXTRA_BADGES.find(b => b.id === 'winHard') : b1 ? EXTRA_BADGES.find(b => b.id === 'win1') : null;
      Sfx.win(); confetti(badge ? 110 : 70);
      if (badge) setTimeout(Sfx.badge, 700);
      modal({ emoji: badge ? '' : '🏆', title: 'Em thắng rồi!', badge, text: 'Chiếu hết! Em được thưởng 5 sao ⭐', buttons: endButtons() });
      speak('Em thắng rồi! Giỏi quá!');
    } else if (mate && play.mode === 'ai') {
      Sfx.lose();
      modal({ emoji: '🤖', title: 'Máy thắng ván này', text: 'Thua cũng là học! Mình chơi lại nhé?', mood: 'sad', buttons: endButtons() });
    } else if (mate) {
      Sfx.win(); confetti();
      modal({ emoji: '🏆', title: `${sideName(winner)} thắng!`, text: 'Chiếu hết! Ván cờ thật hay!', buttons: endButtons() });
    } else {
      Sfx.start();
      modal({ emoji: '🤝', title: 'Hòa cờ!', text: resultText(), mood: 'think', buttons: endButtons() });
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
    play.note = m.promotion ? 'Tốt phong cấp thành Hậu! 👑' : null;
    if (m.captured) Sfx.capture(); else Sfx.move();
    if (play.game.inCheck() && !play.game.isCheckmate()) setTimeout(Sfx.check, 120);
    renderPlay();
    updateStatus();
    return !checkGameOver();
  }

  function aiMove() {
    play.thinking = true;
    updateStatus();
    setTimeout(() => {
      const g = play.game;
      if (g.turn === play.color || play.over || play.mode !== 'ai') { play.thinking = false; updateStatus(); return; }
      const m = bestMove(g, play.level);
      play.thinking = false;
      if (m) doMove(m);
    }, 500);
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
        if (continues && play.mode === 'ai') aiMove();
        return;
      }
      if (piece && piece.color === g.turn) {
        play.selected = sq === play.selected ? null : sq;
        if (play.selected !== null) Sfx.select();
        renderPlay();
        return;
      }
      Sfx.wrong();
      flashSq(boardEl(), sq, 'wrong');
      return;
    }
    if (piece && piece.color === g.turn) {
      play.selected = sq;
      Sfx.select();
      if (!g.moves({ square: sq }).length) { play.note = `${NAME[piece.type]} này chưa đi được. Chọn quân khác nhé!`; updateStatus(); play.note = null; }
      renderPlay();
    } else if (piece && play.mode === 'duo') {
      Sfx.wrong();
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
    play.note = null;
    Sfx.whoosh();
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
    say('play-status', `💡 Thử đi ${NAME[m.piece]} từ <b>${sqName(m.from)}</b> đến <b>${sqName(m.to)}</b> xem!`, 'play-owl', 'think');
  }

  /* ================= HAI BẠN NGỒI ĐỐI DIỆN ================= */
  let wakeLock = null;
  function enterDuo() {
    document.body.classList.add('duo-mode');
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) { try { const r = req.call(el); if (r && r.catch) r.catch(() => {}); } catch (e) { /* bỏ qua */ } }
    try { const so = window.screen.orientation; if (so && so.lock) so.lock('portrait').catch(() => {}); } catch (e) { /* bỏ qua */ }
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { wakeLock = l; }).catch(() => {}); } catch (e) { /* bỏ qua */ }
    show('duo');
    startGame('duo');
  }
  function leaveDuo() {
    document.body.classList.remove('duo-mode');
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (fs && exit) { try { const r = exit.call(document); if (r && r.catch) r.catch(() => {}); } catch (e) { /* bỏ qua */ } }
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  }

  /* ================= TỦ QUÀ & GIẤY KHEN ================= */
  function renderRewards() {
    const grid = $('badge-grid');
    grid.innerHTML = '';
    const items = LESSONS.map((l, i) => ({ emoji: l.badge.emoji, name: l.badge.name, from: `Học xong bài ${i + 1}`, got: lessonDone(i) }))
      .concat(EXTRA_BADGES.map(b => ({ emoji: b.emoji, name: b.name, from: b.from, got: hasBadge(b.id) })));
    let got = 0;
    items.forEach(b => {
      if (b.got) got++;
      grid.insertAdjacentHTML('beforeend', `<div class="badge-item${b.got ? '' : ' locked'}">${medalHTML(b.got ? b.emoji : '❔')}
        <div class="bname" style="margin-top:26px">${b.name}</div><div class="bfrom">${b.from}</div></div>`);
    });
    say('rewards-bubble', got ? `Em có ${got}/${items.length} huy hiệu và ⭐ ${totalStars()} sao. Giỏi quá!` : 'Học bài và thắng ván cờ để nhận huy hiệu nhé!', document.querySelector('#screen-rewards .owl'));
    const n = lessonsDoneCount();
    const t = $('cert-teaser');
    if (allDone()) {
      t.innerHTML = '📜 Em đã có <b>Giấy khen</b> của Giáo sư Cú!<button class="big-btn orange" id="btn-open-cert"><span class="emoji">📜</span>Xem Giấy khen</button>';
      $('btn-open-cert').onclick = openCertificate;
    } else {
      t.innerHTML = `📜 Học xong <b>${LESSONS.length} bài</b> để nhận <b>Giấy khen</b>!<div class="meter"><div style="width:${n / LESSONS.length * 100}%"></div></div>Em đã xong ${n}/${LESSONS.length} bài.`;
    }
  }

  function openCertificate() {
    if (!allDone()) { renderRewards(); show('rewards'); return; }
    $('cert-name').value = progress.name || '';
    const d = progress.gradDate ? new Date(progress.gradDate + 'T12:00:00') : new Date();
    $('cert-date').textContent = `Ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`;
    $('cert-stars').textContent = `⭐ ${totalStars()} ngôi sao`;
    $('cert-badges').textContent = LESSONS.map(l => l.badge.emoji).join(' ');
    show('certificate');
    Sfx.badge();
    confetti(90);
  }

  /* ================= GẮN SỰ KIỆN ================= */
  function bindBoard(el, handler) {
    el.addEventListener('click', (e) => {
      const cell = e.target.closest('.sq');
      if (cell) handler(parseInt(cell.dataset.sq, 10));
    });
  }

  function init() {
    Owl.mountAll();
    bindBoard($('puzzle-board'), onPuzzleClick);
    bindBoard($('play-board'), onPlayClick);
    bindBoard($('duo-board'), onPlayClick);

    // mở khoá âm thanh ở lần chạm đầu tiên (iPhone/iPad cần vậy)
    document.addEventListener('pointerdown', () => Sfx.unlock(), { once: true });
    // tiếng "bóp" khi bấm nút
    document.addEventListener('click', (e) => { if (e.target.closest('button')) Sfx.tap(); }, true);
    // bấm vào Giáo sư Cú
    document.addEventListener('click', (e) => {
      const owl = e.target.closest('.owl');
      if (!owl) return;
      Sfx.hoot();
      Owl.mood(owl, 'cheer', 1400);
      if (owl.id === 'home-owl') say('home-bubble', pick(TIPS));
    });

    $('btn-home').onclick = () => show('home');
    $('total-stars').onclick = () => { renderRewards(); show('rewards'); };
    $('btn-sound').onclick = () => {
      progress.sound = !progress.sound; Sfx.enabled = progress.sound; save(); refreshSoundBtn();
      if (progress.sound) Sfx.hoot(); else if ('speechSynthesis' in window) speechSynthesis.cancel();
    };
    document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
      const go = b.dataset.go;
      if (go === 'lessons') openMap();
      else if (go === 'rewards') { renderRewards(); show('rewards'); }
      else show(go);
    });
    $('btn-unlock-all').onclick = () => { progress.unlockAll = true; save(); renderMap(); };

    $('btn-intro-prev').onclick = () => { if (cur.slide > 0) { cur.slide--; Sfx.whoosh(); renderSlide(); } };
    $('btn-intro-next').onclick = () => {
      if (cur.slide < LESSONS[cur.lesson].intro.length - 1) { cur.slide++; Sfx.whoosh(); renderSlide(); }
      else startLessonFromIntro();
    };
    $('btn-intro-speak').onclick = () => { cur.autoRead = true; speak(LESSONS[cur.lesson].intro[cur.slide]); Owl.mood($('intro-owl'), 'talk', 1800); };
    $('btn-puzzle-speak').onclick = () => speak($('puzzle-text').textContent + '. ' + $('puzzle-progress').textContent);
    $('btn-puzzle-reset').onclick = () => startLevel(cur.level);
    $('btn-puzzle-back').onclick = openMap;

    document.querySelectorAll('.choice').forEach(group => {
      group.querySelectorAll('.choice-btn').forEach(btn => btn.onclick = () => {
        group.querySelectorAll('.choice-btn').forEach(x => x.classList.remove('selected'));
        btn.classList.add('selected');
        if (group.dataset.name === 'color') play.color = btn.dataset.value;
        else play.level = parseInt(btn.dataset.value, 10);
      });
    });
    $('btn-play-start').onclick = () => startGame('ai');
    $('btn-duo').onclick = enterDuo;
    $('btn-side').onclick = () => startGame('friend');
    $('btn-new').onclick = () => startGame(play.mode);
    $('btn-undo').onclick = undo;
    $('btn-hint').onclick = hint;
    $('btn-flip').onclick = () => { play.flipped = !play.flipped; renderPlay(); };
    $('chk-hints').onchange = renderPlay;

    document.querySelectorAll('#screen-duo .duo-btn').forEach(b => b.onclick = () => {
      const act = b.dataset.act;
      if (act === 'undo') undo();
      else if (act === 'new') startGame('duo');
      else if (act === 'exit') show('friend-setup');
    });

    $('cert-name').oninput = (e) => { progress.name = e.target.value.trim(); save(); };
    $('btn-print').onclick = () => window.print();
    $('btn-cert-back').onclick = () => { renderRewards(); show('rewards'); };

    refreshSoundBtn();
    updateStarCount();
    if (progress.name) say('home-bubble', `Chào <b>${progress.name.replace(/[<>&]/g, '')}</b>! Thầy là <b>Giáo sư Cú</b>. Mình học cờ tiếp nhé!`);
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
  }

  init();
})();
