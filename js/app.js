/* Giao diện game Cờ Vua Nhí – học cờ cùng Giáo sư Cú */
(function () {
  'use strict';
  const { Chess, sqName, sqIndex, bestMove } = window.ChessLib;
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
    { id: 'graduate', emoji: '🎓', name: 'Tốt nghiệp', from: 'Xong 24 bài, 6 thử thách, thắng máy' },
    { id: 'streak3', emoji: '🔥', name: 'Chăm chỉ', from: 'Ôn tập 3 ngày liền' },
    { id: 'streak7', emoji: '🌟', name: 'Siêu chăm chỉ', from: 'Ôn tập 7 ngày liền' },
    { id: 'win1', emoji: '🤖', name: 'Thắng máy', from: 'Thắng máy 1 ván' },
    { id: 'winHard', emoji: '🦅', name: 'Hạ máy Khó', from: 'Thắng máy mức Khó' },
    { id: 'duo', emoji: '🤝', name: 'Bạn cờ thân', from: 'Chơi hết 1 ván với bạn' }
  ];

  /* ---------- Lưu tiến độ ---------- */
  const STORE_KEY = 'chess4kid-progress-v2';
  let progress = { lessons: {}, chapters: {}, review: {}, streak: { last: '', days: 0 }, daily: '', reviewStars: 0, wins: 0, sound: true, badges: [], unlockAll: false, name: '', gradDate: '' };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (saved) Object.assign(progress, saved);
    else {
      // giữ lại tên, âm thanh, số ván thắng và huy hiệu đặc biệt từ phiên bản cũ
      const old = JSON.parse(localStorage.getItem('chess4kid-progress-v1'));
      if (old) {
        ['sound', 'name', 'wins'].forEach(k => { if (old[k] !== undefined) progress[k] = old[k]; });
        progress.badges = (old.badges || []).filter(b => ['win1', 'winHard', 'duo'].includes(b));
      }
    }
  } catch (e) { /* bỏ qua */ }
  if (!Array.isArray(progress.badges)) progress.badges = [];
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* bỏ qua */ } }

  const PASS = 4; // đúng 4/5 câu kiểm tra mới qua bài
  const CH_PASS = 8; // đúng 8/10 câu thử thách mới qua chặng
  function ls(i) {
    const id = LESSONS[i].id;
    if (!progress.lessons[id]) progress.lessons[id] = { p: [], g: 0, gl: 0, q: 0 };
    return progress.lessons[id];
  }
  const lessonStars = (i) => ls(i).p.reduce((a, b) => a + (b || 0), 0);
  const practiceCount = (i) => LESSONS[i].levels.filter((_, k) => ls(i).p[k] > 0).length;
  const practiceDone = (i) => practiceCount(i) === LESSONS[i].levels.length;
  const gameDone = (i) => !LESSONS[i].game || ls(i).g > 0;
  const quizPassed = (i) => ls(i).q >= PASS;
  const lessonDone = (i) => practiceDone(i) && gameDone(i) && quizPassed(i);
  const chapterLessons = (c) => LESSONS.map((l, i) => l.chapter === c ? i : -1).filter(i => i >= 0);
  const chapterReady = (c) => chapterLessons(c).every(lessonDone);
  const chapterPassed = (c) => (progress.chapters[c] || 0) >= CH_PASS;
  const lessonsDoneCount = () => LESSONS.filter((_, i) => lessonDone(i)).length;
  const chaptersPassedCount = () => LESSONS.chapters.filter((_, c) => chapterPassed(c)).length;
  const allDone = () => lessonsDoneCount() === LESSONS.length && chaptersPassedCount() === LESSONS.chapters.length;
  function unlocked(i) {
    if (progress.unlockAll || i === 0) return true;
    const prev = LESSONS[i - 1];
    if (!lessonDone(i - 1)) return false;
    return prev.chapter === LESSONS[i].chapter || chapterPassed(prev.chapter);
  }
  const challengeOpen = (c) => progress.unlockAll || chapterReady(c);
  function totalStars() {
    return LESSONS.reduce((s, _, i) => s + lessonStars(i) + ls(i).q, 0) + progress.wins * 5 + progress.reviewStars +
      LESSONS.chapters.reduce((s, _, c) => s + (chapterPassed(c) ? 5 : 0), 0);
  }
  function hasBadge(id) { return progress.badges.includes(id); }
  function giveBadge(id) { if (hasBadge(id)) return false; progress.badges.push(id); save(); return true; }
  /* Tốt nghiệp: học xong 24 bài, qua 6 thử thách và thắng máy ít nhất 1 ván */
  function checkGraduate() {
    if (hasBadge('graduate') || !allDone() || !hasBadge('win1')) return false;
    giveBadge('graduate');
    progress.gradDate = new Date().toISOString().slice(0, 10);
    save();
    return true;
  }
  function updateStarCount(bump) {
    const el = $('total-stars');
    el.textContent = '⭐ ' + totalStars();
    if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }

  /* Khoá ôn tập: "rook:p:3" = bài Xe, luyện tập số 3; "rook:q:0" = kiểm tra số 0 */
  const lessonIndex = {};
  LESSONS.forEach((l, i) => { lessonIndex[l.id] = i; });
  function levelByKey(key) {
    const [id, kind, n] = key.split(':');
    const i = lessonIndex[id];
    if (i === undefined) return null;
    const list = kind === 'q' ? LESSONS[i].quiz : LESSONS[i].levels;
    return list[+n] ? { lesson: i, level: list[+n], key } : null;
  }
  const validKey = (k) => !!levelByKey(k);
  function remember(key, correct) { Review.record(progress.review, key, correct); }
  const reviewDue = () => Review.dueCount(progress.review, null, validKey);
  const reviewDoneToday = () => progress.daily === Review.today();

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
    if (name === 'home') refreshHome();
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
      if (!o.noCoords && d % 8 === 0) cell.insertAdjacentHTML('beforeend', `<span class="coord rank">${name[1]}</span>`);
      if (!o.noCoords && d >= 56) cell.insertAdjacentHTML('beforeend', `<span class="coord file">${name[0]}</span>`);
      if (o.marks && o.marks.includes(name)) cell.classList.add('mark');
      if (o.good && o.good.includes(name)) cell.classList.add('good');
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
  function mapNodes() {
    const nodes = [];
    LESSONS.chapters.forEach((_, c) => {
      chapterLessons(c).forEach(i => nodes.push({ kind: 'lesson', i, chapter: c }));
      nodes.push({ kind: 'challenge', chapter: c });
    });
    return nodes;
  }
  const nodeOpen = (n) => n.kind === 'lesson' ? unlocked(n.i) : challengeOpen(n.chapter);
  const nodeDone = (n) => n.kind === 'lesson' ? lessonDone(n.i) : chapterPassed(n.chapter);

  function renderMap() {
    const map = $('lesson-map');
    map.innerHTML = '';
    const nodes = mapNodes();
    const current = nodes.findIndex(n => nodeOpen(n) && !nodeDone(n));
    let lastChapter = -1;
    nodes.forEach((n, k) => {
      const ch = LESSONS.chapters[n.chapter];
      if (n.chapter !== lastChapter) {
        lastChapter = n.chapter;
        map.insertAdjacentHTML('beforeend', `<div class="chapter" style="background:${ch.color}"><span>${ch.emoji}</span>${ch.title}</div>`);
      }
      const pos = ZIGZAG[k % ZIGZAG.length];
      const open = nodeOpen(n), done = nodeDone(n);
      const row = document.createElement('div');
      row.className = 'node-row';
      row.style.paddingLeft = `calc(${pos}% - 70px)`;
      const node = document.createElement('button');
      node.className = 'node' + (done ? ' done' : '') + (open ? '' : ' locked') + (k === current ? ' current' : '') + (n.kind === 'challenge' ? ' challenge' : '');
      node.style.setProperty('--c', ch.color);
      if (n.kind === 'lesson') {
        const l = LESSONS[n.i];
        const icon = l.piece ? pieceHTML(l.piece, 'w') : l.icon;
        const parts = l.game ? [practiceDone(n.i), ls(n.i).g > 0, quizPassed(n.i)] : [practiceDone(n.i), quizPassed(n.i)];
        const steps = parts.filter(Boolean).length;
        node.innerHTML = `<div class="disc">${open ? icon : ''}</div>
          ${open ? '' : '<div class="nlock">🔒</div>'}
          ${done ? `<div class="nbadge">${l.badge.emoji}</div>` : ''}
          <div class="nname">${n.i + 1}. ${l.title}</div>
          <div class="nstars">${done ? '✅ Đã qua' : open ? `${'●'.repeat(steps)}${'○'.repeat(parts.length - steps)} ⭐ ${lessonStars(n.i)}` : ''}</div>`;
      } else {
        const best = progress.chapters[n.chapter] || 0;
        node.innerHTML = `<div class="disc">${open ? '🏆' : ''}</div>
          ${open ? '' : '<div class="nlock">🔒</div>'}
          ${done ? '<div class="nbadge">🥇</div>' : ''}
          <div class="nname">Thử thách</div>
          <div class="nstars">${done ? ch.cup : best ? `Tốt nhất ${best}/10` : '10 câu'}</div>`;
      }
      if (k === current) {
        const here = document.createElement('div');
        here.className = 'here';
        if (pos < 50) { here.style.left = 'auto'; here.style.right = '-64px'; }
        here.innerHTML = '<div class="owl owl-s"></div>';
        node.appendChild(here);
        Owl.mountAll(here);
      }
      node.onclick = () => {
        const owl = document.querySelector('#screen-lessons .owl');
        if (!open) {
          Sfx.wrong();
          say('map-bubble', n.kind === 'lesson' ? 'Bài này đang khoá 🔒. Học xong bài trước (cả luyện tập, mini-game và kiểm tra) nhé!' : 'Học xong hết các bài trong chặng thì mới mở thử thách nhé!', owl, 'think');
          return;
        }
        if (n.kind === 'lesson') openLesson(n.i); else askChallenge(n.chapter);
      };
      row.appendChild(node);
      map.appendChild(row);
      if (k === current) setTimeout(() => node.scrollIntoView({ block: 'center', behavior: 'smooth' }), 200);
    });
    const n = lessonsDoneCount();
    const msg = n === 0 && !practiceCount(0) ? 'Mình bắt đầu từ bài 1 nhé! Bấm vào chỗ thầy đứng.' :
      !allDone() ? `Em đã qua ${n}/${LESSONS.length} bài. Mỗi bài có 3 bước: luyện tập, mini-game và kiểm tra. Cố lên! 💪` :
        'Em đã học xong cả khoá! Vào Tủ quà xem Giấy khen nhé! 📜';
    say('map-bubble', msg, document.querySelector('#screen-lessons .owl'));
    $('btn-unlock-all').hidden = progress.unlockAll;
  }

  function openMap() { renderMap(); show('lessons'); }

  /* ================= GIỚI THIỆU BÀI ================= */
  let cur = { lesson: 0, slide: 0, autoRead: false };
  const slideOf = (l, k) => (typeof l.intro[k] === 'string' ? { t: l.intro[k] } : l.intro[k]);

  function openLesson(i) {
    const st = ls(i);
    if (!st.p.some(x => x > 0) && !st.q) openIntro(i);
    else openHub(i);
  }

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
    const l = LESSONS[cur.lesson], n = l.intro.length, s = slideOf(l, cur.slide);
    say('intro-text', s.t, 'intro-owl');
    const box = $('intro-board');
    if (s.fen) {
      box.hidden = false;
      const g = new Chess(s.fen);
      const moves = s.dots ? g.pseudoMoves(g.get(sqIndex(s.dots)).color, sqIndex(s.dots)) : [];
      renderBoard(box, g, { marks: s.marks, moves, selected: s.dots ? sqIndex(s.dots) : null });
    } else box.hidden = true;
    $('intro-dots').innerHTML = l.intro.map((_, k) => `<span class="${k === cur.slide ? 'on' : ''}"></span>`).join('');
    $('btn-intro-prev').disabled = cur.slide === 0;
    $('btn-intro-next').textContent = cur.slide === n - 1 ? 'Học thôi! ▶' : 'Tiếp ▶';
    if (cur.autoRead) speak(s.t);
  }

  function startLessonFromIntro() {
    const i = cur.lesson;
    if (!practiceDone(i) && !ls(i).p.some(x => x > 0)) startPractice(i);
    else openHub(i);
  }

  /* ================= TRANG BÀI HỌC: 3 BƯỚC ================= */
  function openHub(i) {
    cur.lesson = i;
    const l = LESSONS[i], st = ls(i);
    $('hub-icon').innerHTML = l.piece ? pieceHTML(l.piece, 'w') : l.icon;
    $('hub-title').textContent = `Bài ${i + 1}: ${l.title}`;
    const pDone = practiceDone(i), open2 = pDone || progress.unlockAll;
    const steps = [
      {
        emoji: '📝', title: 'Luyện tập', done: pDone, open: true,
        status: `${practiceCount(i)}/${l.levels.length} bài · ⭐ ${lessonStars(i)}/${l.levels.length * 3}`,
        go: () => startPractice(i, pDone ? 0 : undefined)
      }
    ];
    if (l.game) steps.push({
      emoji: '🎮', title: `Mini-game: ${l.game.title}`, done: gameDone(i), open: open2,
      status: st.g === 1 ? '✅ Đã thắng' : st.g === 2 ? '⏭ Đã bỏ qua' : 'Đấu với máy',
      go: () => openMini(i)
    });
    steps.push({
      emoji: '✅', title: 'Kiểm tra 5 câu', done: quizPassed(i), open: open2,
      status: st.q ? `Tốt nhất ${st.q}/5 (cần ${PASS})` : `Đúng ${PASS}/5 là qua bài`,
      go: () => startQuiz(i)
    });
    const box = $('hub-steps');
    box.innerHTML = '';
    let next = -1;
    steps.forEach((s, k) => { if (next < 0 && s.open && !s.done) next = k; });
    steps.forEach((s, k) => {
      const b = document.createElement('button');
      b.className = 'step-card' + (s.done ? ' done' : '') + (s.open ? '' : ' locked') + (k === next ? ' next' : '');
      b.innerHTML = `<span class="step-emoji">${s.open ? s.emoji : '🔒'}</span><span class="step-body"><b>Bước ${k + 1}: ${s.title}</b><small>${s.status}</small></span><span class="step-mark">${s.done ? '✔️' : '▶'}</span>`;
      b.onclick = () => {
        if (!s.open) { Sfx.wrong(); say('hub-bubble', 'Làm xong phần luyện tập trước nhé!', 'hub-owl', 'think'); return; }
        s.go();
      };
      box.appendChild(b);
    });
    const msg = lessonDone(i) ? `Em đã qua bài này! Huy hiệu "${l.badge.name}" ${l.badge.emoji}. Có thể luyện lại cho nhớ lâu.` :
      next === 0 ? 'Mình luyện tập trước nhé! Làm nhiều mới giỏi.' :
        steps[next] && steps[next].emoji === '🎮' ? 'Giỏi lắm! Giờ đấu mini-game với máy nào!' : 'Sẵn sàng kiểm tra chưa? Đúng 4/5 câu là qua bài!';
    show('lesson');
    say('hub-bubble', msg, 'hub-owl');
  }

  /* ================= BÀI TẬP: LUYỆN TẬP, KIỂM TRA, ÔN TẬP, THỬ THÁCH ================= */
  let sess = null;
  const pz = { puzzle: null, selected: null, last: null, busy: false, good: null, hint: null, timer: null };
  const parseMove = (u) => (u ? { from: sqIndex(u.slice(0, 2)), to: sqIndex(u.slice(2, 4)) } : null);

  function itemsOf(i, kind) {
    const l = LESSONS[i];
    return (kind === 'q' ? l.quiz : l.levels).map((level, n) => ({ key: `${l.id}:${kind}:${n}`, level, lesson: i }));
  }

  function startPractice(i, at) {
    const items = itemsOf(i, 'p');
    if (at === undefined) { at = items.findIndex((_, k) => !(ls(i).p[k] > 0)); if (at < 0) at = 0; }
    startSession('practice', items, i, at);
  }

  function startQuiz(i) {
    const st = ls(i);
    let items = itemsOf(i, 'q');
    // làm lại thì đổi câu hỏi, để bé không học thuộc đáp án
    if (st.qTries) items = shuffle(items.concat(itemsOf(i, 'p'))).slice(0, 5);
    st.qTries = (st.qTries || 0) + 1;
    save();
    startSession('quiz', items, i, 0);
  }

  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function startReview() {
    const keys = Review.pick(progress.review, 5, null, validKey);
    if (!keys.length) {
      modal({ emoji: '📚', title: 'Chưa có bài để ôn', text: 'Em học bài trước đã nhé. Bài nào học rồi, thầy sẽ cho ôn lại!', mood: 'think', buttons: [{ label: '📚 Học cờ', primary: true, action: openMap }] });
      return;
    }
    startSession('review', keys.map(levelByKey), -1, 0);
  }

  function askChallenge(c) {
    const ch = LESSONS.chapters[c];
    modal({
      emoji: '🏆', title: `Thử thách ${ch.title.split(':')[0]}`,
      text: `10 câu trộn tất cả các bài trong chặng. Đúng ${CH_PASS}/10 câu là nhận ${ch.cup} và mở chặng sau!`,
      buttons: [{ label: '🗺️ Để sau' }, { label: 'Bắt đầu ▶', primary: true, action: () => startChallenge(c) }]
    });
  }

  function startChallenge(c) {
    const ids = chapterLessons(c);
    const items = [];
    ids.forEach((i, k) => {
      const want = Math.floor(10 / ids.length) + (k < 10 % ids.length ? 1 : 0);
      shuffle(itemsOf(i, 'q').concat(itemsOf(i, 'p'))).slice(0, want).forEach(x => items.push(x));
    });
    startSession('challenge', shuffle(items), -1, 0, { chapter: c });
  }

  function startSession(kind, items, lesson, at, extra) {
    sess = Object.assign({ kind, items, lesson, i: at || 0, correct: 0, results: [] }, extra);
    show('puzzle');
    loadItem();
  }

  function sessionLabel() {
    const n = sess.items.length, k = sess.i + 1;
    if (sess.kind === 'practice') return `Bài ${sess.lesson + 1}: ${LESSONS[sess.lesson].title} · 📝 Luyện tập ${k}/${n}`;
    if (sess.kind === 'quiz') return `Bài ${sess.lesson + 1}: ${LESSONS[sess.lesson].title} · ✅ Kiểm tra câu ${k}/${n}`;
    if (sess.kind === 'review') return `🔁 Ôn tập hôm nay · ${k}/${n}`;
    return `🏆 Thử thách ${LESSONS.chapters[sess.chapter].title.split(':')[0]} · Câu ${k}/${n}`;
  }

  function renderDots() {
    const box = $('puzzle-dots');
    if (sess.kind === 'practice') {
      const st = ls(sess.lesson);
      box.innerHTML = sess.items.map((_, k) => `<span class="${k === sess.i ? 'on' : ''} ${st.p[k] > 0 ? 'ok' : ''}"></span>`).join('');
    } else {
      box.innerHTML = sess.items.map((_, k) => {
        const r = sess.results[k];
        return `<span class="${k === sess.i ? 'on' : ''} ${r === true ? 'ok' : r === false ? 'bad' : ''}"></span>`;
      }).join('');
    }
  }

  function loadItem() {
    clearTimeout(pz.timer);
    const it = sess.items[sess.i];
    pz.puzzle = new Puzzle(it.level, sess.kind !== 'practice');
    pz.selected = null;
    pz.last = parseMove(it.level.last);
    pz.busy = false;
    pz.good = null;
    pz.hint = null;
    $('puzzle-level').textContent = sessionLabel();
    $('btn-puzzle-next').hidden = true;
    $('btn-puzzle-reset').hidden = sess.kind !== 'practice';
    renderDots();
    setPuzzleText(it.level.text);
    renderPuzzle();
    renderAnswers();
    Sfx.start();
    if (cur.autoRead) speak(it.level.text);
  }

  function setPuzzleText(t, mood) { say('puzzle-text', t, 'puzzle-owl', mood); }

  function findName(code) {
    const color = code === code.toUpperCase() ? 'w' : 'b';
    return `${pieceHTML(code.toLowerCase(), color)} ${NAME[code.toLowerCase()]} ${color === 'w' ? 'Trắng' : 'Đen'}`;
  }

  function goalLine() {
    const p = pz.puzzle, lv = p.level;
    switch (lv.goal) {
      case 'tap': return p.targets.length ? (lv.hideTarget ? `👉 Bấm ô: <b>${p.targets[0]}</b>` : '👉 Bấm ô đang nhấp nháy') : '';
      case 'find': return p.targets.length ? `👉 Tìm: ${findName(p.targets[0])}` : '';
      case 'tapall': return `👉 Còn ${p.remaining} ô cần bấm`;
      case 'stars': return `⭐ Còn ${p.stars.size} sao · 👣 ${p.moveCount}/${lv.par} nước`;
      case 'capture': return `🎯 Còn ${p.blackPiecesLeft()} quân Đen · 👣 ${p.moveCount}/${lv.par}`;
      case 'check': return '🎯 Chiếu Vua Đen';
      case 'mate': return lv.n > 1 ? `🎯 Chiếu hết trong ${lv.n} nước · còn ${lv.n - p.whiteMoves}` : '🎯 Chiếu hết trong 1 nước';
      case 'promote': return '🎯 Phong cấp cho Tốt';
      case 'castle': return '🎯 Nhập thành';
      case 'move': return '🎯 Tìm nước đúng';
    }
    return '';
  }

  function renderPuzzle() {
    const p = pz.puzzle, lv = p.level;
    const moves = pz.selected !== null ? p.legalMoves(pz.selected) : [];
    const g = p.game;
    renderBoard($('puzzle-board'), g, {
      moves, selected: pz.selected, last: pz.last, stars: p.stars, marks: lv.marks, noCoords: lv.noCoords,
      good: pz.good, hint: pz.hint,
      target: lv.goal === 'tap' && !lv.hideTarget ? p.targets[0] : null,
      checkSq: g.kingSquare('b') >= 0 && g.inCheck('b') ? g.kingSquare('b') : (g.kingSquare('w') >= 0 && g.inCheck('w') ? g.kingSquare('w') : -1)
    });
    $('puzzle-progress').innerHTML = goalLine();
  }

  function renderAnswers() {
    const box = $('puzzle-answers'), lv = pz.puzzle.level;
    box.innerHTML = '';
    box.hidden = lv.goal !== 'ask';
    if (lv.goal !== 'ask') return;
    lv.options.forEach((label, k) => {
      const b = document.createElement('button');
      b.className = 'answer-btn';
      b.textContent = label;
      b.onclick = () => onAnswer(k, b);
      box.appendChild(b);
    });
  }

  const WRONG_TEXT = {
    illegal: 'Không được! Đi như vậy Vua Trắng sẽ bị chiếu. 🚫',
    unsafe: 'Ối! Ô đó quân Đen ăn được. Chọn ô an toàn nhé! 😱',
    stalemate: 'Ối! Vua Đen hết nước đi mà không bị chiếu: hòa mất rồi! 🤝',
    toomany: 'Em đi nhiều nước quá rồi.'
  };

  function onAnswer(k, btn) {
    const p = pz.puzzle;
    if (pz.busy || p.done || p.failed) return;
    const ok = p.answer(k);
    if (ok) { btn.classList.add('right'); Sfx.star(); itemDone(); return; }
    btn.classList.add('wrong');
    Sfx.wrong();
    if (p.failed) itemFailed();
    else setPuzzleText('Chưa đúng rồi. Nhìn kỹ bàn cờ rồi chọn lại nhé! 🤔', 'think');
  }

  function onPuzzleClick(sq) {
    const p = pz.puzzle;
    if (!p || pz.busy || p.done || p.failed) return;
    const board = $('puzzle-board');
    const lv = p.level;
    if (p.isTapGoal) {
      const ok = p.tap(sqName(sq));
      if (ok === null) return;
      if (ok) {
        Sfx.star();
        renderPuzzle();
        flashSq(board, sq, 'right');
        if (p.done) itemDone();
        else if (lv.goal !== 'tapall') setPuzzleText(pick(SMALL_PRAISE), 'cheer');
        else Owl.mood($('puzzle-owl'), 'cheer', 700);
      } else {
        Sfx.wrong();
        flashSq(board, sq, 'wrong');
        if (p.failed) return itemFailed();
        if (lv.goal === 'tap') setPuzzleText(`Ô này là <b>${sqName(sq)}</b>. Tìm ô <b>${p.targets[0]}</b> nhé!`, 'think');
        else if (lv.goal === 'find') {
          const here = p.game.get(sq);
          setPuzzleText((here ? `Đây là ${findName(here.color === 'w' ? here.type.toUpperCase() : here.type)}.` : 'Ô này trống.') + ' Thử lại nhé!', 'think');
        } else setPuzzleText('Ô đó chưa đúng. Nhìn kỹ lại nhé! 🤔', 'think');
      }
      return;
    }
    if (lv.goal === 'ask') return;
    const piece = p.game.get(sq);
    if (pz.selected !== null) {
      const legal = p.legalMoves(pz.selected).some(m => m.to === sq);
      if (legal) {
        const res = p.play(pz.selected, sq);
        pz.selected = null;
        if (res.wrong && !(res.wrong === 'toomany')) {
          Sfx.wrong();
          renderPuzzle();
          flashSq(board, sq, 'wrong');
          if (p.failed) return itemFailed(WRONG_TEXT[res.wrong]);
          setPuzzleText(WRONG_TEXT[res.wrong] || lv.hint || 'Chưa đúng rồi, thử lại nhé!', 'think');
          Owl.mood($('puzzle-owl'), 'sad', 900);
          return;
        }
        pz.last = res.reply || res.move;
        if (res.move.captured) Sfx.capture(); else Sfx.move();
        if (res.star) { setTimeout(Sfx.star, 80); Owl.mood($('puzzle-owl'), 'cheer', 900); }
        if (res.check && !res.done) Sfx.check();
        if (res.reply) setPuzzleText('Máy đã chạy Vua. Tiếp tục nào!', 'think');
        else if (res.move.promotion && !res.done) setPuzzleText('Tốt biến thành Hậu rồi! 👑', 'cheer');
        renderPuzzle();
        if (res.done) { pz.busy = true; setTimeout(itemDone, 350); }
        else if (res.failed) setTimeout(() => itemFailed(WRONG_TEXT.toomany), 350);
        return;
      }
      if (piece && piece.color === 'w' && sq !== pz.selected) { pz.selected = sq; Sfx.select(); renderPuzzle(); return; }
      if (sq === pz.selected) { pz.selected = null; renderPuzzle(); return; }
      Sfx.wrong();
      flashSq(board, sq, 'wrong');
      setPuzzleText(`${NAME[p.game.get(pz.selected).type]} không tới ô đó được. Chọn chấm xanh nhé!`, 'think');
      return;
    }
    if (piece && piece.color === 'w') {
      pz.selected = sq;
      Sfx.select();
      renderPuzzle();
    } else if (piece && piece.color === 'b') {
      Sfx.wrong();
      setPuzzleText('Đó là quân Đen. Em cầm quân Trắng nhé!', 'think');
    }
  }

  function itemDone() {
    const p = pz.puzzle, it = sess.items[sess.i];
    pz.busy = true;
    Sfx.win();
    if (sess.kind === 'practice') {
      const r = p.rating();
      const st = ls(sess.lesson);
      st.p[sess.i] = Math.max(st.p[sess.i] || 0, r);
      remember(it.key, p.clean);
      save();
      updateStarCount(true);
      renderDots();
      $('puzzle-progress').innerHTML = '⭐'.repeat(r) + '<span class="off">' + '⭐'.repeat(3 - r) + '</span>';
      setPuzzleText(`${pick(PRAISE)} ${r === 3 ? 'Hoàn hảo luôn!' : 'Lần sau làm không sai để được 3 sao nhé!'}`, 'cheer');
      confetti(25);
    } else {
      sess.correct++;
      sess.results[sess.i] = true;
      remember(it.key, true);
      save();
      renderDots();
      setPuzzleText(pick(SMALL_PRAISE), 'cheer');
    }
    pz.timer = setTimeout(nextItem, sess.kind === 'practice' ? 1500 : 1100);
  }

  function itemFailed(why) {
    const p = pz.puzzle, it = sess.items[sess.i], lv = p.level;
    pz.busy = true;
    sess.results[sess.i] = false;
    remember(it.key, false);
    save();
    renderDots();
    const h = p.solutionHint();
    if (h && h.squares) pz.good = h.squares;
    if (h && h.move) pz.hint = { from: sqIndex(h.move.from), to: sqIndex(h.move.to) };
    if (h && h.answer !== undefined) {
      const b = $('puzzle-answers').children[h.answer];
      if (b) b.classList.add('right');
    }
    renderPuzzle();
    Owl.mood($('puzzle-owl'), 'sad', 900);
    const show = h && h.move ? ' Thầy tô xanh nước đúng rồi đó.' : h && h.squares ? ' Thầy tô xanh đáp án rồi đó.' : h && h.answer !== undefined ? ' Đáp án đúng có viền xanh.' : '';
    setPuzzleText(`Chưa đúng rồi. ${why ? why + ' ' : ''}${lv.explain || (lv.goal === 'stars' || lv.goal === 'capture' ? 'Lần sau thử đi ít nước hơn nhé.' : '')}${show}`, 'think');
    $('btn-puzzle-next').hidden = false;
  }

  function nextItem() {
    clearTimeout(pz.timer);
    if (sess.kind === 'practice') {
      const st = ls(sess.lesson);
      if (sess.i + 1 < sess.items.length) { sess.i++; return loadItem(); }
      const undone = sess.items.findIndex((_, k) => !(st.p[k] > 0));
      if (undone >= 0) { sess.i = undone; return loadItem(); }
      return finishSession();
    }
    if (sess.i + 1 < sess.items.length) { sess.i++; return loadItem(); }
    finishSession();
  }

  function lessonDoneModal(i, extraText) {
    const l = LESSONS[i];
    const graduated = checkGraduate();
    const c = l.chapter;
    const buttons = [{ label: '📋 Bài học', action: () => openHub(i) }];
    if (graduated) buttons.push({ label: '📜 Nhận Giấy khen', primary: true, action: openCertificate });
    else if (chapterReady(c) && !chapterPassed(c)) buttons.push({ label: '🏆 Thử thách chặng', primary: true, action: () => askChallenge(c) });
    else if (i + 1 < LESSONS.length && unlocked(i + 1)) buttons.push({ label: 'Bài tiếp ▶', primary: true, action: () => openLesson(i + 1) });
    else buttons.push({ label: '🗺️ Bản đồ', primary: true, action: openMap });
    Sfx.win();
    setTimeout(Sfx.badge, 700);
    confetti(110);
    modal({ title: pick(PRAISE), badge: l.badge, text: (extraText ? extraText + ' ' : '') + 'Em đã qua bài này! Thầy tặng em một huy hiệu!' + (chapterReady(c) && !chapterPassed(c) ? ' Giờ làm Thử thách chặng nhé!' : ''), buttons });
    speak(l.badge.name);
  }

  function finishSession() {
    const s = sess;
    updateStarCount(true);
    if (s.kind === 'practice') {
      const i = s.lesson, l = LESSONS[i];
      const buttons = [{ label: '📋 Bài học', action: () => openHub(i) }];
      if (l.game && !gameDone(i)) buttons.push({ label: '🎮 Mini-game', primary: true, action: () => openMini(i) });
      else if (!quizPassed(i)) buttons.push({ label: '✅ Kiểm tra', primary: true, action: () => startQuiz(i) });
      else buttons.push({ label: '🔄 Luyện lại', primary: true, action: () => startPractice(i, 0) });
      Sfx.win(); confetti();
      modal({ emoji: '📝', title: 'Luyện tập xong!', text: `Em được ⭐ ${lessonStars(i)}/${l.levels.length * 3} sao. ` + (l.game && !gameDone(i) ? 'Giờ đấu mini-game với máy nào!' : !quizPassed(i) ? `Giờ làm bài kiểm tra 5 câu nhé. Đúng ${PASS} câu là qua bài!` : 'Em luyện chăm quá!'), buttons });
      return;
    }
    if (s.kind === 'quiz') {
      const i = s.lesson, st = ls(i);
      const wasDone = lessonDone(i);
      st.q = Math.max(st.q || 0, s.correct);
      save();
      updateStarCount(true);
      if (s.correct >= PASS) {
        if (!wasDone && lessonDone(i)) return lessonDoneModal(i, `Em đúng ${s.correct}/5 câu.`);
        Sfx.win(); confetti();
        const buttons = [{ label: '📋 Bài học', action: () => openHub(i) }];
        if (!gameDone(i)) buttons.push({ label: '🎮 Mini-game', primary: true, action: () => openMini(i) });
        else buttons.push({ label: '🗺️ Bản đồ', primary: true, action: openMap });
        modal({ emoji: '✅', title: `Đúng ${s.correct}/5 câu!`, text: gameDone(i) ? 'Em làm bài kiểm tra rất tốt!' : 'Qua phần kiểm tra rồi! Còn mini-game nữa là xong bài.', buttons });
      } else {
        Sfx.lose();
        modal({
          emoji: '💪', title: `Đúng ${s.correct}/5 câu`, mood: 'think',
          text: `Cần đúng ${PASS} câu mới qua bài. Luyện thêm một chút rồi thử lại nhé, thầy tin em!`,
          buttons: [{ label: '📝 Luyện thêm', action: () => startPractice(i, 0) }, { label: '🔄 Làm lại', primary: true, action: () => startQuiz(i) }]
        });
      }
      return;
    }
    if (s.kind === 'review') {
      const first = !reviewDoneToday();
      progress.reviewStars += s.correct;
      if (first) {
        progress.daily = Review.today();
        progress.streak = Review.streak(progress.streak);
      }
      const days = progress.streak.days;
      let badge = null;
      if (days >= 7 && giveBadge('streak7')) badge = EXTRA_BADGES.find(b => b.id === 'streak7');
      else if (days >= 3 && giveBadge('streak3')) badge = EXTRA_BADGES.find(b => b.id === 'streak3');
      save();
      updateStarCount(true);
      Sfx.win(); confetti(badge ? 110 : 60);
      if (badge) setTimeout(Sfx.badge, 700);
      modal({
        emoji: badge ? '' : '🔁', badge, title: `Đúng ${s.correct}/${s.items.length} câu!`,
        text: `Em được thêm ⭐ ${s.correct} sao. 🔥 Em đã ôn ${days} ngày liền.` + (s.correct < s.items.length ? ' Câu nào sai, mai thầy hỏi lại nhé!' : ''),
        buttons: [{ label: '🏠 Trang chính', action: () => show('home') }, { label: '📚 Học tiếp', primary: true, action: openMap }]
      });
      return;
    }
    // thử thách chặng
    const c = s.chapter, ch = LESSONS.chapters[c];
    const was = chapterPassed(c);
    progress.chapters[c] = Math.max(progress.chapters[c] || 0, s.correct);
    save();
    updateStarCount(true);
    if (s.correct >= CH_PASS) {
      const graduated = checkGraduate();
      Sfx.win(); setTimeout(Sfx.badge, 700); confetti(130);
      const next = LESSONS.findIndex(l => l.chapter === c + 1);
      const buttons = [{ label: '🗺️ Bản đồ', action: openMap }];
      if (graduated) buttons.push({ label: '📜 Nhận Giấy khen', primary: true, action: openCertificate });
      else if (next >= 0) buttons.push({ label: 'Chặng mới ▶', primary: true, action: () => openLesson(next) });
      else if (allDone() && !hasBadge('win1')) buttons.push({ label: '🤖 Đấu với máy', primary: true, action: () => show('play-setup') });
      modal({
        badge: { emoji: '🏆', name: ch.cup }, title: `Đúng ${s.correct}/10!`,
        text: (was ? 'Em lại vượt thử thách!' : `Em nhận ${ch.cup}!`) + (next >= 0 ? ' Chặng mới đã mở!' : allDone() && !hasBadge('win1') ? ' Thắng máy 1 ván nữa là tốt nghiệp!' : ''),
        buttons
      });
    } else {
      Sfx.lose();
      modal({
        emoji: '💪', title: `Đúng ${s.correct}/10`, mood: 'think',
        text: `Cần đúng ${CH_PASS} câu. Ôn lại các bài trong chặng rồi thử lại nhé!`,
        buttons: [{ label: '🗺️ Bản đồ', action: openMap }, { label: '🔄 Thử lại', primary: true, action: () => startChallenge(c) }]
      });
    }
  }

  function leavePuzzle() {
    clearTimeout(pz.timer);
    if (sess && sess.lesson >= 0) openHub(sess.lesson); else if (sess && sess.kind === 'review') show('home'); else openMap();
  }

  /* ================= MINI-GAME ================= */
  const mini = { lesson: 0, g: null, selected: null, last: null, thinking: false };

  function openMini(i) {
    const l = LESSONS[i];
    mini.lesson = i;
    mini.g = new MiniGame(l.game);
    mini.selected = null;
    mini.last = null;
    mini.thinking = false;
    $('mini-title').textContent = `Bài ${i + 1} · 🎮 ${l.game.title}`;
    $('mini-rules').textContent = l.game.rules;
    $('btn-mini-skip').hidden = !(ls(i).gl >= 2) || gameDone(i);
    show('mini');
    say('mini-status', l.game.rules, 'mini-owl');
    renderMini();
    Sfx.start();
  }

  function miniInfo() {
    const g = mini.g, d = g.def, left = g.movesLeft();
    const cnt = (c, t) => g.game.board.filter(p => p && p.color === c && t.includes(p.type)).length;
    const leftTxt = left !== null ? ` · 👣 còn ${left} nước` : '';
    switch (d.type) {
      case 'hunt': return `🎯 Còn ${cnt('b', 'pnbrq')} quân Đen${leftTxt}`;
      case 'race': return `♟ Em ${cnt('w', 'p')} Tốt · Máy ${cnt('b', 'p')} Tốt`;
      case 'score': { const s = g.scoreGain(); return `⚖️ Em ${s > 0 ? '+' : ''}${s} điểm (cần +${d.need})${leftTxt}`; }
      default: return leftTxt ? leftTxt.slice(3) : '';
    }
  }

  function renderMini() {
    const g = mini.g.game;
    const moves = mini.selected !== null ? mini.g.legalMoves(mini.selected) : [];
    renderBoard($('mini-board'), g, { moves, selected: mini.selected, last: mini.last, checkSq: g.kingSquare(g.turn) >= 0 && g.inCheck() ? g.kingSquare(g.turn) : -1 });
    $('mini-info').innerHTML = miniInfo();
    const checks = $('mini-checks');
    if (mini.g.def.type === 'opening') {
      checks.hidden = false;
      checks.innerHTML = mini.g.openingChecks().map(c => `<li class="${c.ok ? 'ok' : ''}">${c.ok ? '✅' : '⬜'} ${c.label}</li>`).join('');
    } else checks.hidden = true;
  }

  function onMiniClick(sq) {
    const mg = mini.g, g = mg.game;
    if (mg.over || mini.thinking || g.turn !== 'w') return;
    const piece = g.get(sq);
    if (mini.selected !== null) {
      if (mg.legalMoves(mini.selected).some(m => m.to === sq)) {
        const m = mg.play(mini.selected, sq);
        mini.selected = null;
        mini.last = m;
        if (m.captured) Sfx.capture(); else Sfx.move();
        if (g.kingSquare('b') >= 0 && g.inCheck('b') && !mg.over) setTimeout(Sfx.check, 120);
        renderMini();
        if (mg.over) return setTimeout(miniEnd, 400);
        mini.thinking = true;
        say('mini-status', 'Máy đang nghĩ... 🤔', 'mini-owl', 'think');
        setTimeout(() => {
          const r = mg.aiMove();
          mini.thinking = false;
          if (r) { mini.last = r; if (r.captured) Sfx.capture(); else Sfx.move(); }
          renderMini();
          if (mg.over) return setTimeout(miniEnd, 400);
          say('mini-status', g.kingSquare('w') >= 0 && g.inCheck('w') ? '⚠️ Chiếu! Cứu Vua mau!' : 'Đến lượt em! 👆', 'mini-owl');
        }, 450);
        return;
      }
      if (piece && piece.color === 'w' && sq !== mini.selected) { mini.selected = sq; Sfx.select(); renderMini(); return; }
      mini.selected = null;
      renderMini();
      return;
    }
    if (piece && piece.color === 'w') { mini.selected = sq; Sfx.select(); renderMini(); }
  }

  function miniEnd() {
    const i = mini.lesson, st = ls(i), mg = mini.g;
    if (mg.status === 'won') {
      const was = lessonDone(i);
      st.g = 1;
      save();
      updateStarCount(true);
      if (!was && lessonDone(i)) return lessonDoneModal(i, mg.reason);
      Sfx.win(); confetti();
      const buttons = [{ label: '🔄 Chơi lại', action: () => openMini(i) }];
      buttons.push(quizPassed(i) ? { label: '📋 Bài học', primary: true, action: () => openHub(i) } : { label: '✅ Kiểm tra', primary: true, action: () => startQuiz(i) });
      modal({ emoji: '🏆', title: 'Em thắng rồi!', text: mg.reason + (quizPassed(i) ? '' : ' Giờ làm bài kiểm tra nhé!'), buttons });
      speak('Em thắng rồi!');
    } else {
      st.gl = (st.gl || 0) + 1;
      save();
      Sfx.lose();
      const buttons = [{ label: '📋 Bài học', action: () => openHub(i) }];
      if (st.gl >= 2 && !gameDone(i)) buttons.push({ label: '⏭ Bỏ qua', action: () => { st.g = 2; save(); openHub(i); } });
      buttons.push({ label: '🔄 Chơi lại', primary: true, action: () => openMini(i) });
      modal({ emoji: '🤖', title: 'Chưa thắng rồi!', mood: 'sad', text: mg.reason + ' Thua cũng là học, mình chơi lại nhé!' + (st.gl >= 2 && !gameDone(i) ? ' (Khó quá thì em có thể bỏ qua.)' : ''), buttons });
    }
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
      const graduated = checkGraduate();
      const btns = endButtons();
      if (graduated) btns.push({ label: '📜 Giấy khen', primary: true, action: openCertificate });
      modal({ emoji: badge ? '' : '🏆', title: 'Em thắng rồi!', badge, text: 'Chiếu hết! Em được thưởng 5 sao ⭐' + (graduated ? ' Em đã tốt nghiệp khoá học!' : ''), buttons: btns });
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
    const items = LESSONS.map((l, i) => ({ emoji: l.badge.emoji, name: l.badge.name, from: `Qua bài ${i + 1}`, got: lessonDone(i) }))
      .concat(LESSONS.chapters.map((ch, c) => ({ emoji: '🏆', name: ch.cup, from: `Thử thách chặng ${c + 1}`, got: chapterPassed(c) })))
      .concat(EXTRA_BADGES.map(b => ({ emoji: b.emoji, name: b.name, from: b.from, got: hasBadge(b.id) })));
    let got = 0;
    items.forEach(b => {
      if (b.got) got++;
      grid.insertAdjacentHTML('beforeend', `<div class="badge-item${b.got ? '' : ' locked'}">${medalHTML(b.got ? b.emoji : '❔')}
        <div class="bname" style="margin-top:26px">${b.name}</div><div class="bfrom">${b.from}</div></div>`);
    });
    say('rewards-bubble', got ? `Em có ${got}/${items.length} huy hiệu và ⭐ ${totalStars()} sao. Giỏi quá!` : 'Học bài và thắng ván cờ để nhận huy hiệu nhé!', document.querySelector('#screen-rewards .owl'));
    const n = lessonsDoneCount(), c = chaptersPassedCount();
    const t = $('cert-teaser');
    checkGraduate();
    if (hasBadge('graduate')) {
      t.innerHTML = '📜 Em đã có <b>Giấy khen</b> của Giáo sư Cú!<button class="big-btn orange" id="btn-open-cert"><span class="emoji">📜</span>Xem Giấy khen</button>';
      $('btn-open-cert').onclick = openCertificate;
    } else {
      const total = LESSONS.length + LESSONS.chapters.length + 1;
      const done = n + c + (hasBadge('win1') ? 1 : 0);
      t.innerHTML = `📜 Để nhận <b>Giấy khen</b>, em cần:<ul class="req">
        <li class="${n === LESSONS.length ? 'ok' : ''}">${n === LESSONS.length ? '✅' : '⬜'} Qua ${LESSONS.length} bài học (${n}/${LESSONS.length})</li>
        <li class="${c === LESSONS.chapters.length ? 'ok' : ''}">${c === LESSONS.chapters.length ? '✅' : '⬜'} Vượt ${LESSONS.chapters.length} thử thách chặng (${c}/${LESSONS.chapters.length})</li>
        <li class="${hasBadge('win1') ? 'ok' : ''}">${hasBadge('win1') ? '✅' : '⬜'} Thắng máy 1 ván cờ thật</li></ul>
        <div class="meter"><div style="width:${done / total * 100}%"></div></div>`;
    }
  }

  function openCertificate() {
    if (!hasBadge('graduate') && !checkGraduate()) { renderRewards(); show('rewards'); return; }
    $('cert-name').value = progress.name || '';
    const d = progress.gradDate ? new Date(progress.gradDate + 'T12:00:00') : new Date();
    $('cert-date').textContent = `Ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`;
    $('cert-stars').textContent = `⭐ ${totalStars()} ngôi sao`;
    $('cert-badges').textContent = LESSONS.map(l => l.badge.emoji).join(' ');
    show('certificate');
    Sfx.badge();
    confetti(90);
  }

  function refreshHome() {
    const due = reviewDue(), btn = $('btn-review');
    btn.querySelector('.count').textContent = reviewDoneToday() ? '✔' : due ? String(due) : '';
    btn.querySelector('.count').hidden = !reviewDoneToday() && !due;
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
    bindBoard($('mini-board'), onMiniClick);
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

    $('btn-home').onclick = () => { refreshHome(); show('home'); };
    $('total-stars').onclick = () => { renderRewards(); show('rewards'); };
    $('btn-sound').onclick = () => {
      progress.sound = !progress.sound; Sfx.enabled = progress.sound; save(); refreshSoundBtn();
      if (progress.sound) Sfx.hoot(); else if ('speechSynthesis' in window) speechSynthesis.cancel();
    };
    document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
      const go = b.dataset.go;
      if (go === 'lessons') openMap();
      else if (go === 'review') startReview();
      else if (go === 'rewards') { renderRewards(); show('rewards'); }
      else show(go);
    });
    $('btn-unlock-all').onclick = () => { progress.unlockAll = true; save(); renderMap(); };

    $('btn-intro-prev').onclick = () => { if (cur.slide > 0) { cur.slide--; Sfx.whoosh(); renderSlide(); } };
    $('btn-intro-next').onclick = () => {
      if (cur.slide < LESSONS[cur.lesson].intro.length - 1) { cur.slide++; Sfx.whoosh(); renderSlide(); }
      else startLessonFromIntro();
    };
    $('btn-intro-speak').onclick = () => { cur.autoRead = true; speak(slideOf(LESSONS[cur.lesson], cur.slide).t); Owl.mood($('intro-owl'), 'talk', 1800); };
    $('btn-puzzle-speak').onclick = () => { cur.autoRead = true; speak($('puzzle-text').textContent + '. ' + $('puzzle-progress').textContent); };
    $('btn-puzzle-reset').onclick = () => loadItem();
    $('btn-puzzle-back').onclick = leavePuzzle;
    $('btn-puzzle-next').onclick = nextItem;
    $('btn-hub-intro').onclick = () => openIntro(cur.lesson);
    $('btn-hub-map').onclick = openMap;
    $('btn-mini-again').onclick = () => openMini(mini.lesson);
    $('btn-mini-skip').onclick = () => { ls(mini.lesson).g = 2; save(); openHub(mini.lesson); };
    $('btn-mini-back').onclick = () => openHub(mini.lesson);
    $('btn-mini-speak').onclick = () => speak($('mini-rules').textContent);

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
    refreshHome();
    if (progress.name) say('home-bubble', `Chào <b>${progress.name.replace(/[<>&]/g, '')}</b>! Thầy là <b>Giáo sư Cú</b>. Mình học cờ tiếp nhé!`);
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
  }

  init();
})();
