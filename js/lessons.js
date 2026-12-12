/* Giáo trình Cờ Vua Nhí – Giáo sư Cú hướng dẫn.
 *
 * Dựa trên cách dạy của các giáo trình cờ vua cho trẻ đã được kiểm chứng
 * (Steps Method của Hà Lan, Chess in Schools của Anh, ChessKid):
 *   - bước nhỏ, mỗi bài một ý;
 *   - nhiều bài tập cho mỗi ý (luyện tập 8–12 bài);
 *   - chơi mini-game có đối thủ ngay từ bài học quân cờ;
 *   - kiểm tra 5 câu, đúng 4/5 mới qua bài;
 *   - ôn tập hằng ngày và thử thách cuối chặng.
 *
 * Mỗi bài: intro (lời thầy, có thể kèm bàn cờ minh hoạ), practice (bài luyện tập),
 * quiz (bài kiểm tra), game (mini-game đấu với máy, có thể không có), badge (huy hiệu).
 * Bài tập được sinh từ js/gen.js với hạt giống cố định nên lần nào mở cũng giống nhau.
 */
(function (global) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const G = node ? require('./gen.js') : global.Gen;

  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));

  const CHAPTERS = [
    { title: 'Chặng 1: Làm quen', color: '#4caf50', emoji: '🌱', cup: 'Cúp Mầm non' },
    { title: 'Chặng 2: Các quân cờ', color: '#ff9800', emoji: '♞', cup: 'Cúp Quân cờ' },
    { title: 'Chặng 3: Ăn quân và giữ quân', color: '#e53935', emoji: '🛡️', cup: 'Cúp Hiệp sĩ' },
    { title: 'Chặng 4: Chiếu và chiếu hết', color: '#2196f3', emoji: '⚡', cup: 'Cúp Tia chớp' },
    { title: 'Chặng 5: Kỹ thuật chiếu hết', color: '#8e5bd8', emoji: '🏆', cup: 'Cúp Cao thủ' },
    { title: 'Chặng 6: Khai cuộc và đòn chiến thuật', color: '#00897b', emoji: '🧠', cup: 'Cúp Chiến lược gia' }
  ];

  /* Chiếu hết 2 nước (đã kiểm tra bằng máy, xem tests/lessons.test.js) */
  const MATE2_Q = [
    'k7/3K4/8/4Q3/8/8/8/8 w - - 0 1', '4k3/8/8/3K4/3Q4/8/8/8 w - - 0 1', '8/8/8/6K1/8/7k/Q7/8 w - - 0 1',
    '8/1Q6/8/8/3K4/8/8/k7 w - - 0 1', '8/8/8/8/8/7Q/k2K4/8 w - - 0 1', '8/8/6Q1/k7/8/1K6/8/8 w - - 0 1',
    '4Q3/7k/8/5K2/8/8/8/8 w - - 0 1', '8/8/5Q2/8/8/7K/8/6k1 w - - 0 1', 'k7/8/8/K7/8/8/3Q4/8 w - - 0 1',
    '1Q6/8/8/8/8/5K2/8/6k1 w - - 0 1', 'k7/8/8/3K4/1Q6/8/8/8 w - - 0 1', '4k3/8/8/4K3/3Q4/8/8/8 w - - 0 1'
  ];
  const MATE2_RR = [
    '1k6/8/8/4R3/K7/8/2R5/8 w - - 0 1', '8/4R3/8/8/1K6/7k/5R2/8 w - - 0 1', '6K1/8/8/R5R1/8/8/8/1k6 w - - 0 1',
    '7k/8/8/8/8/3R4/6K1/1R6 w - - 0 1', '2k5/8/1R6/8/8/1K6/8/5R2 w - - 0 1', '7k/3R4/8/8/8/3R4/8/3K4 w - - 0 1',
    '8/6R1/8/2R5/k6K/8/8/8 w - - 0 1', '8/k7/4K3/8/8/8/5R2/3R4 w - - 0 1', '5k2/8/6R1/1R6/8/7K/8/8 w - - 0 1',
    '3R4/k7/8/8/5K2/8/8/2R5 w - - 0 1'
  ];

  /* Bài học quân cờ: cùng một khuôn cho Xe, Tượng, Hậu, Mã */
  function pieceLesson(p, extra) {
    const startFilter = p === 'q' ? (s => s % 8 === 0 || s % 8 === 7 || s < 8 || s > 55) : null;
    return {
      practice: (R) => [
        G.stars(R, { piece: p, n: 1, maxPar: p === 'n' ? 2 : 1, text: `Bấm ${G.NAME[p]}, rồi bấm ô có ngôi sao nhé!` }),
        G.reach(R, { piece: p, startFilter, max: 22, text: `Bấm hết các ô ${G.NAME[p]} đi tới được!` }),
        G.reach(R, { piece: p, friends: 1, enemies: 1, startFilter, max: p === 'q' ? 18 : 12 }),
        G.stars(R, { piece: p, n: 2, maxPar: p === 'n' ? 4 : 3 }),
        G.stars(R, { piece: p, n: 3, maxPar: p === 'n' ? 6 : 4 }),
        G.stars(R, { piece: p, n: 2, friends: 2, maxPar: p === 'n' ? 5 : 4, text: 'Tốt Trắng chắn đường. Tìm đường vòng lấy sao nhé!' }),
        G.stars(R, { piece: p, n: 2, enemies: 1, maxPar: 5 }),
        G.stars(R, { piece: p, n: 2, enemies: 2, maxPar: 6 }),
        G.captureAll(R, { piece: p, n: 3 }),
        G.stars(R, { piece: p, n: 3, enemies: 2, maxPar: 7 })
      ].concat(extra ? extra(R) : []),
      quiz: (R) => [
        G.reach(R, { piece: p, enemies: 2, startFilter, max: p === 'q' ? 18 : 12 }),
        G.stars(R, { piece: p, n: 2, maxPar: p === 'n' ? 4 : 3, minPar: 2 }),
        G.stars(R, { piece: p, n: 2, enemies: 1, maxPar: 5 }),
        G.captureAll(R, { piece: p, n: 3 }),
        G.stars(R, { piece: p, n: 2, enemies: 2, maxPar: 6 })
      ]
    };
  }

  const LESSONS = [
    /* ===== Chặng 1: Làm quen ===== */
    {
      id: 'board', chapter: 0, icon: '🗺️', title: 'Bàn cờ',
      badge: { emoji: '🗺️', name: 'Nhà thám hiểm' },
      intro: [
        { t: 'Chào em! Thầy là Giáo sư Cú. 🦉 Hôm nay mình làm quen bàn cờ nhé!' },
        { t: 'Bàn cờ có 64 ô, ô sáng xen ô tối.', fen: '8/8/8/8/8/8/8/8 w - - 0 1' },
        { t: 'Cột có chữ a, b, c... đến h. Hàng có số 1, 2, 3... đến 8.', fen: '8/8/8/8/8/8/8/8 w - - 0 1', marks: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1', 'h1'] },
        { t: 'Ghép chữ với số là tên ô. Ô đang sáng tên là e4!', fen: '8/8/8/8/8/8/8/8 w - - 0 1', marks: ['e4'] }
      ],
      practice: (R) => [
        G.tapSquares(R, { n: 3, show: true }),
        G.tapLine(R, 'file'),
        G.tapLine(R, 'rank'),
        G.tapSquares(R, { n: 3 }),
        G.squareQuestion(R),
        G.tapLine(R, 'diag'),
        G.tapSquares(R, { n: 4 }),
        G.squareQuestion(R)
      ],
      quiz: (R) => [G.tapSquares(R, { n: 1 }), G.squareQuestion(R), G.tapSquares(R, { n: 1 }), G.squareQuestion(R), G.tapSquares(R, { n: 1 })]
    },
    {
      id: 'army', chapter: 0, icon: '🛡️', title: 'Đội quân cờ',
      badge: { emoji: '🛡️', name: 'Chỉ huy nhí' },
      intro: [
        { t: 'Cờ vua có hai đội: đội Trắng và đội Đen. Trắng luôn đi trước.', fen: START },
        { t: 'Mỗi đội có 1 Vua, 1 Hậu, 2 Xe, 2 Tượng, 2 Mã và 8 Tốt.', fen: START, marks: ['e1', 'd1', 'a1', 'h1', 'c1', 'f1', 'b1', 'g1'] },
        { t: 'Hậu đứng ô cùng màu với mình: Hậu Trắng ở ô trắng d1, Hậu Đen ở ô đen d8.', fen: START, marks: ['d1', 'd8'] }
      ],
      practice: (R) => [
        G.findPieces(R, 'w'), G.findPieces(R, 'b'), G.pieceQuestion(R), G.homeSquare(R),
        G.pieceQuestion(R), G.homeSquare(R), G.findPieces(R, 'w'), G.pieceQuestion(R)
      ],
      quiz: (R) => [G.pieceQuestion(R), G.homeSquare(R), G.pieceQuestion(R), G.homeSquare(R), G.pieceQuestion(R)]
    },

    /* ===== Chặng 2: Các quân cờ ===== */
    Object.assign({
      id: 'rook', chapter: 1, icon: '♜', piece: 'r', title: 'Quân Xe',
      badge: { emoji: '🏰', name: 'Xe thần tốc' },
      intro: [
        { t: 'Xe đi thẳng: lên, xuống, sang trái, sang phải, xa bao nhiêu cũng được.', fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', dots: 'd4' },
        { t: 'Có quân chắn đường thì Xe phải dừng. Gặp quân Đen thì Xe ăn được.', fen: '8/3p4/8/8/3R1P2/8/8/8 w - - 0 1', dots: 'd4' },
        { t: 'Nhớ nhé: đừng đứng vào ô quân Đen ăn được!' }
      ],
      game: { type: 'hunt', fen: '8/pppp4/8/8/8/8/8/7R w - - 0 1', ai: 1, title: 'Xe săn Tốt', rules: 'Ăn hết 4 Tốt Đen trước khi chúng xuống tới hàng 1. Cẩn thận, Tốt ăn chéo được Xe đấy!' }
    }, pieceLesson('r')),
    Object.assign({
      id: 'bishop', chapter: 1, icon: '♝', piece: 'b', title: 'Quân Tượng',
      badge: { emoji: '🌈', name: 'Tượng đường chéo' },
      intro: [
        { t: 'Tượng đi chéo, xa bao nhiêu cũng được.', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', dots: 'd4' },
        { t: 'Tượng ở ô màu nào thì mãi mãi chỉ đi ô màu đó.', fen: '8/8/8/8/8/8/8/2B2B2 w - - 0 1', dots: 'c1' },
        { t: 'Mỗi đội có 2 Tượng: một Tượng ô trắng, một Tượng ô đen.' }
      ],
      game: { type: 'hunt', fen: '8/5ppp/8/8/8/8/8/2B2B2 w - - 0 1', ai: 1, title: 'Hai Tượng săn Tốt', rules: 'Dùng 2 Tượng ăn hết 3 Tốt Đen. Không để Tốt xuống tới hàng 1, không để mất Tượng!' }
    }, pieceLesson('b')),
    Object.assign({
      id: 'queen', chapter: 1, icon: '♛', piece: 'q', title: 'Quân Hậu',
      badge: { emoji: '👑', name: 'Hậu quyền năng' },
      intro: [
        { t: 'Hậu là quân mạnh nhất! 💪 Hậu đi thẳng như Xe và đi chéo như Tượng.', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', dots: 'd4' },
        { t: 'Hậu mạnh nên phải giữ cẩn thận. Mất Hậu là thiệt lắm!' }
      ],
      game: { type: 'hunt', fen: '8/pppppppp/8/8/8/8/8/3Q4 w - - 0 1', ai: 1, title: 'Hậu đấu 8 Tốt', rules: 'Một mình Hậu ăn hết 8 Tốt Đen! Không để Tốt xuống hàng 1, không để Hậu bị ăn.' }
    }, pieceLesson('q')),
    Object.assign({
      id: 'knight', chapter: 1, icon: '♞', piece: 'n', title: 'Quân Mã',
      badge: { emoji: '🐴', name: 'Mã nhảy giỏi' },
      intro: [
        { t: 'Mã nhảy hình chữ L: đi 2 ô thẳng rồi rẽ 1 ô.', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', dots: 'd4' },
        { t: 'Mã nhảy qua đầu quân khác được! 🦘', fen: '8/8/8/2PPP3/2PNP3/2PPP3/8/8 w - - 0 1', dots: 'd4' },
        { t: 'Mã nhảy một lần là đổi màu ô: ô trắng sang ô đen, ô đen sang ô trắng.' }
      ],
      game: { type: 'hunt', fen: '8/2ppp3/8/8/8/2N2N2/8/8 w - - 0 1', ai: 1, title: 'Hai Mã săn Tốt', rules: 'Dùng 2 Mã ăn hết 3 Tốt Đen. Không để Tốt xuống hàng 1, không để mất Mã!' }
    }, pieceLesson('n')),
    {
      id: 'pawn', chapter: 1, icon: '♟', piece: 'p', title: 'Quân Tốt',
      badge: { emoji: '🌱', name: 'Tốt chăm chỉ' },
      intro: [
        { t: 'Tốt đi thẳng lên, mỗi lần một ô. Tốt không bao giờ đi lùi.', fen: '8/8/8/8/3P4/8/8/8 w - - 0 1', dots: 'd4' },
        { t: 'Lần đầu tiên, Tốt được đi 1 hoặc 2 ô.', fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', dots: 'e2' },
        { t: 'Tốt ăn quân theo đường chéo. Có quân đứng ngay trước mặt thì Tốt bị chặn.', fen: '8/8/8/2n1b3/3P4/8/8/8 w - - 0 1', dots: 'd4' },
        { t: 'Tốt lên tới hàng cuối thì được phong cấp thành Hậu! 👑' }
      ],
      practice: (R) => [
        G.stars(R, { piece: 'p', n: 1, maxPar: 2, text: 'Tốt đi lấy sao nào! Lần đầu được đi 2 ô.' }),
        G.reach(R, { piece: 'p', enemies: 2, max: 4 }),
        G.pawnQuestion(R),
        G.stars(R, { piece: 'p', n: 2, maxPar: 4 }),
        G.captureAll(R, { piece: 'p', n: 2, text: 'Tốt ăn chéo! Ăn hết quân Đen nhé.' }),
        G.reach(R, { piece: 'p', enemies: 2, friends: 1, max: 4 }),
        G.pawnQuestion(R),
        G.captureAll(R, { piece: 'p', n: 3, text: 'Tốt ăn chéo liên tục 3 quân nào!' }),
        G.promote(R),
        G.pawnQuestion(R)
      ],
      quiz: (R) => [G.reach(R, { piece: 'p', enemies: 2, max: 4 }), G.pawnQuestion(R), G.captureAll(R, { piece: 'p', n: 3 }), G.pawnQuestion(R), G.reach(R, { piece: 'p', enemies: 3, max: 4 })],
      game: { type: 'race', fen: '8/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1', ai: 2, title: 'Cướp cờ', rules: 'Mỗi bên 8 Tốt. Ai đưa được Tốt lên tới cuối bàn trước thì thắng! Ăn hết Tốt của bạn cũng thắng.' }
    },
    {
      id: 'king', chapter: 1, icon: '♚', piece: 'k', title: 'Quân Vua',
      badge: { emoji: '🤴', name: 'Vua dũng cảm' },
      intro: [
        { t: 'Vua quan trọng nhất. Mất Vua là thua!' },
        { t: 'Vua đi chậm: mỗi lần một ô, hướng nào cũng được.', fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', dots: 'd4' },
        { t: 'Vua không bao giờ được đi vào ô quân Đen ăn được.', fen: '8/8/8/5r2/3K4/8/8/8 w - - 0 1', marks: ['f4', 'f5', 'd5', 'e5', 'c5', 'e3', 'e4', 'f3', 'f6'] }
      ],
      practice: (R) => [
        G.stars(R, { piece: 'k', n: 1, maxPar: 2, text: 'Vua đi từng bước một. Lấy sao nhé!' }),
        G.stars(R, { piece: 'k', n: 2, maxPar: 4 }),
        G.reach(R, { piece: 'k', enemies: 1, enemyTypes: ['r', 'b', 'n'], max: 8, text: 'Bấm hết các ô Vua đi được an toàn (không bị quân Đen ăn)!' }),
        G.stars(R, { piece: 'k', n: 2, enemies: 1, enemyTypes: ['r', 'b', 'n'], maxPar: 5, text: 'Vua lấy sao, nhưng không được đi vào ô bị quân Đen đánh!' }),
        G.reach(R, { piece: 'k', enemies: 2, enemyTypes: ['r', 'b', 'n', 'p'], max: 8, text: 'Bấm hết các ô Vua đi được an toàn!' }),
        G.stars(R, { piece: 'k', n: 2, enemies: 2, enemyTypes: ['r', 'b', 'n', 'p'], maxPar: 6 }),
        G.stars(R, { piece: 'k', n: 3, enemies: 1, enemyTypes: ['r', 'b', 'n'], maxPar: 7 }),
        G.stars(R, { piece: 'k', n: 3, enemies: 2, enemyTypes: ['r', 'b', 'n', 'p'], maxPar: 8 })
      ],
      quiz: (R) => [
        G.reach(R, { piece: 'k', enemies: 2, enemyTypes: ['r', 'b', 'n', 'p'], max: 8, text: 'Bấm hết các ô Vua đi được an toàn!' }),
        G.stars(R, { piece: 'k', n: 2, enemies: 1, enemyTypes: ['r', 'b', 'n'], maxPar: 5 }),
        G.reach(R, { piece: 'k', enemies: 2, enemyTypes: ['r', 'b', 'q'], max: 8, text: 'Bấm hết các ô Vua đi được an toàn!' }),
        G.stars(R, { piece: 'k', n: 2, enemies: 2, enemyTypes: ['r', 'b', 'n', 'p'], maxPar: 6 }),
        G.stars(R, { piece: 'k', n: 1, enemies: 2, enemyTypes: ['r', 'b', 'n'], minPar: 2, maxPar: 4 })
      ],
      game: { type: 'promote', fen: '8/8/3k4/8/2PKP3/8/8/8 w - - 0 1', ai: 3, maxMoves: 25, title: 'Vua dẫn Tốt', rules: 'Vua Trắng dẫn 2 Tốt lên phong cấp trong 25 nước. Vua Đen sẽ tìm cách ăn Tốt. Không để hòa nhé!' }
    },

    /* ===== Chặng 3: Ăn quân và giữ quân ===== */
    {
      id: 'capture', chapter: 2, icon: '🍪', title: 'Ăn quân',
      badge: { emoji: '🍪', name: 'Thợ săn quân' },
      intro: [
        { t: 'Đi vào ô có quân đối phương là ăn quân đó!' },
        { t: 'Quân Đen có bạn đứng bảo vệ thì ăn vào sẽ bị ăn lại.', fen: '8/8/2p5/3n4/8/8/8/3R4 w - - 0 1', marks: ['d5', 'c6'] },
        { t: 'Hãy tìm quân Đen đứng một mình, không ai bảo vệ. Ăn nó là lời to!' }
      ],
      practice: (R) => [
        G.captureAll(R, { piece: 'r', n: 3 }), G.captureAll(R, { piece: 'q', n: 4 }),
        G.chooseCapture(R, { mode: 'free', white: ['R'] }), G.chooseCapture(R, { mode: 'free', white: ['Q'] }),
        G.chooseCapture(R, { mode: 'free', white: ['N'] }), G.chooseCapture(R, { mode: 'free', white: ['B'] }),
        G.captureAll(R, { piece: 'n', n: 3 }), G.chooseCapture(R, { mode: 'free' }),
        G.chooseCapture(R, { mode: 'free', white: ['R', 'B'] }), G.chooseCapture(R, { mode: 'free', white: ['Q', 'N'] })
      ],
      quiz: (R) => rep(5, (i) => G.chooseCapture(R, { mode: 'free', white: i < 3 ? undefined : ['R', 'N'] }))
    },
    {
      id: 'value', chapter: 2, icon: '💰', title: 'Điểm của quân cờ',
      badge: { emoji: '💰', name: 'Nhà kế toán' },
      intro: [
        { t: 'Mỗi quân cờ có điểm. Tốt 1 điểm. Mã 3 điểm. Tượng 3 điểm.' },
        { t: 'Xe 5 điểm. Hậu 9 điểm! Vua thì vô giá, không bao giờ được mất.' },
        { t: 'Được chọn thì ăn quân nhiều điểm hơn nhé!' }
      ],
      practice: (R) => [
        G.valueQuestion(R, 0), G.valueQuestion(R, 1), G.chooseCapture(R, { mode: 'bigger', white: ['Q'] }), G.valueQuestion(R, 2),
        G.chooseCapture(R, { mode: 'bigger', white: ['R'] }), G.chooseCapture(R, { mode: 'bigger', white: ['N'] }), G.valueQuestion(R, 3),
        G.chooseCapture(R, { mode: 'bigger' }), G.chooseCapture(R, { mode: 'bigger', white: ['B', 'N'] }), G.valueQuestion(R, 5)
      ],
      quiz: (R) => [G.valueQuestion(R, 4), G.chooseCapture(R, { mode: 'bigger' }), G.valueQuestion(R, 6), G.chooseCapture(R, { mode: 'bigger', white: ['Q'] }), G.chooseCapture(R, { mode: 'bigger', white: ['R', 'N'] })]
    },
    {
      id: 'attacked', chapter: 2, icon: '👀', title: 'Quân đang bị đánh',
      badge: { emoji: '👀', name: 'Mắt cú mèo' },
      intro: [
        { t: 'Trước mỗi nước đi, cao thủ luôn tự hỏi hai câu.' },
        { t: 'Câu 1: Quân nào của mình đang bị đánh?', fen: '8/8/8/3n4/8/2R5/8/8 w - - 0 1', marks: ['c3'] },
        { t: 'Câu 2: Quân Đen nào không có ai bảo vệ?', fen: '8/8/2p5/3b4/8/6n1/8/8 w - - 0 1', marks: ['g3'] }
      ],
      practice: (R) => [
        G.tapPieces(R, { mode: 'attacked', nw: 2, nb: 2 }), G.tapPieces(R, { mode: 'attacked' }),
        G.tapPieces(R, { mode: 'loose', nw: 2, nb: 3 }), G.tapPieces(R, { mode: 'loose' }),
        G.tapPieces(R, { mode: 'attacked', nw: 3, nb: 3 }), G.tapPieces(R, { mode: 'loose', nw: 3, nb: 4 }),
        G.tapPieces(R, { mode: 'attacked', nw: 4, nb: 3 }), G.tapPieces(R, { mode: 'loose', nw: 3, nb: 4 })
      ],
      quiz: (R) => [G.tapPieces(R, { mode: 'attacked' }), G.tapPieces(R, { mode: 'loose' }), G.tapPieces(R, { mode: 'attacked', nw: 4 }), G.tapPieces(R, { mode: 'loose', nb: 4 }), G.tapPieces(R, { mode: 'attacked', nw: 3, nb: 4 })]
    },
    {
      id: 'defend', chapter: 2, icon: '🛡️', title: 'Bảo vệ quân',
      badge: { emoji: '🦺', name: 'Người bảo vệ' },
      intro: [
        { t: 'Quân mình bị đánh thì phải cứu ngay!' },
        { t: 'Cách 1: chạy tới ô an toàn.' },
        { t: 'Cách 2: đưa quân khác tới bảo vệ. Cách 3: chặn đường quân Đen.' }
      ],
      practice: (R) => rep(10, (i) => G.defend(R, { needDefend: i % 3 === 2 })),
      quiz: (R) => rep(5, () => G.defend(R, {}))
    },
    {
      id: 'safe', chapter: 2, icon: '⚖️', title: 'Ăn có lời không?',
      badge: { emoji: '⚖️', name: 'Cân thông minh' },
      intro: [
        { t: 'Không phải quân nào ăn được cũng nên ăn!' },
        { t: 'Hậu (9 điểm) ăn Tốt có bảo vệ (1 điểm) thì bị ăn lại, thiệt 8 điểm!', fen: '8/8/2p5/3p4/8/8/8/3Q4 w - - 0 1', marks: ['d5', 'c6'] },
        { t: 'Chỉ ăn khi được lời: quân không ai bảo vệ, hoặc quân to hơn quân mình.' }
      ],
      practice: (R) => rep(10, (i) => G.chooseCapture(R, { mode: 'gain', white: i < 4 ? undefined : [['Q', 'N'], ['R', 'B'], ['Q', 'R'], ['N', 'B'], ['R', 'N'], ['Q', 'B']][i - 4] })),
      quiz: (R) => rep(5, () => G.chooseCapture(R, { mode: 'gain', white: ['Q', 'N'] })),
      game: { type: 'score', fen: 'rnb2bnr/ppp2ppp/8/3pp3/3PP3/8/PPP2PPP/RNB2BNR w - - 0 1', ai: 2, maxMoves: 12, need: 2, title: 'Đội quân đói bụng', rules: 'Chơi 12 nước. Ăn quân có lời, đừng để bị ăn không! Hết 12 nước em phải hơn máy ít nhất 2 điểm.' }
    },

    /* ===== Chặng 4: Chiếu và chiếu hết ===== */
    {
      id: 'check', chapter: 3, icon: '⚡', title: 'Chiếu',
      badge: { emoji: '⚡', name: 'Tia chớp' },
      intro: [
        { t: 'Tấn công Vua đối phương gọi là "Chiếu!" ⚡', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1' },
        { t: 'Xe chiếu Vua Đen như thế này.', fen: 'R3k3/8/8/8/8/8/8/4K3 w - - 0 1', marks: ['a8', 'e8'] }
      ],
      practice: (R) => [
        G.check(R, { piece: 'R' }), G.check(R, { piece: 'B' }), G.check(R, { piece: 'Q', max: 6 }), G.check(R, { piece: 'N' }),
        G.inCheckQuestion(R), G.check(R, { piece: 'P' }), G.check(R, { piece: 'N' }), G.inCheckQuestion(R),
        G.check(R, { piece: 'B', max: 2 }), G.check(R, { piece: 'R', max: 2 })
      ],
      quiz: (R) => [G.check(R, { piece: 'N' }), G.inCheckQuestion(R), G.check(R, { piece: 'B', max: 2 }), G.check(R, { piece: 'P' }), G.inCheckQuestion(R)]
    },
    {
      id: 'escape', chapter: 3, icon: '🏃', title: 'Thoát chiếu',
      badge: { emoji: '🏃', name: 'Thoát hiểm tài ba' },
      intro: [
        { t: 'Vua bị chiếu thì phải thoát ngay. Có 3 cách!' },
        { t: 'Cách 1: Chạy Vua tới ô an toàn.', fen: '8/8/8/8/8/8/8/r3K3 w - - 0 1', dots: 'e1' },
        { t: 'Cách 2: Chặn đường chiếu. Cách 3: Ăn quân đang chiếu.', fen: '8/8/8/8/8/8/2R5/r3K3 w - - 0 1', marks: ['c2', 'a1'] }
      ],
      practice: (R) => [
        G.escape(R, { way: 'run' }), G.escape(R, { way: 'run' }), G.escape(R, { way: 'block' }), G.escape(R, { way: 'block' }),
        G.escape(R, { way: 'capture' }), G.escape(R, { way: 'capture' }), G.escape(R, { way: 'any' }), G.escape(R, { way: 'block' }),
        G.escape(R, { way: 'any', checkers: ['n', 'q'] }), G.escape(R, { way: 'capture', checkers: ['q', 'r'] })
      ],
      quiz: (R) => [G.escape(R, { way: 'run' }), G.escape(R, { way: 'block' }), G.escape(R, { way: 'capture' }), G.escape(R, { way: 'any' }), G.escape(R, { way: 'any' })]
    },
    {
      id: 'ismate', chapter: 3, icon: '🔍', title: 'Chiếu hết chưa?',
      badge: { emoji: '🔍', name: 'Thám tử nhí' },
      intro: [
        { t: 'Chiếu hết là Vua bị chiếu mà không còn cách thoát nào.' },
        { t: 'Kiểm tra 3 cách: Vua chạy được không? Chặn được không? Ăn được quân chiếu không?' },
        { t: 'Cả 3 cách đều không được: Chiếu hết! Ai chiếu hết là thắng! 🏆', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1' }
      ],
      practice: (R) => rep(8, () => G.mateQuestion(R, { kind: 'mate' })),
      quiz: (R) => rep(5, () => G.mateQuestion(R, { kind: 'mate' }))
    },
    {
      id: 'mate1', chapter: 3, icon: '🏆', title: 'Chiếu hết 1 nước',
      badge: { emoji: '🏆', name: 'Nhà vô địch' },
      intro: [
        { t: 'Giờ em tự chiếu hết nhé!' },
        { t: 'Mẹo 1: Vua Đen bị Tốt của mình chắn ở hàng cuối. Xe hoặc Hậu chiếu hàng cuối!', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', marks: ['a1', 'a8'] },
        { t: 'Mẹo 2: Hậu đứng sát Vua Đen, có Vua Trắng bảo vệ.', fen: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1', marks: ['b7'] }
      ],
      practice: (R) => [
        G.mate1(R, { families: ['back'] }), G.mate1(R, { families: ['back'] }), G.mate1(R, { families: ['queen'] }),
        G.mate1(R, { families: ['queen'] }), G.mate1(R, { families: ['rook'] }), G.mate1(R, { families: ['tworooks'] }),
        G.mate1(R, { families: ['back'] }), G.mate1(R, { families: ['mixed'] }), G.mate1(R, { families: ['queen'] }),
        G.mate1(R, { families: ['rook'] }), G.mate1(R, { families: ['mixed'] }), G.mate1(R, { families: ['tworooks'] })
      ],
      quiz: (R) => [G.mate1(R, { families: ['back'] }), G.mate1(R, { families: ['queen'] }), G.mate1(R, { families: ['rook'] }), G.mate1(R, { families: ['mixed'] }), G.mate1(R, {})]
    },
    {
      id: 'draw', chapter: 3, icon: '🤝', title: 'Hòa cờ',
      badge: { emoji: '🤝', name: 'Không để hòa' },
      intro: [
        { t: 'Đến lượt mà không có nước nào đi được, Vua lại không bị chiếu: đó là hòa!', fen: 'k7/8/1Q6/8/8/8/8/7K b - - 0 1', marks: ['a8'] },
        { t: 'Chỉ còn hai Vua trên bàn cũng là hòa.' },
        { t: 'Đang thắng mà để hòa thì tiếc lắm! Nhớ để Vua Đen còn đường đi, rồi mới chiếu hết.' }
      ],
      practice: (R) => [
        G.mateQuestion(R, { kind: 'stale', families: ['queen'] }), G.mate1(R, { families: ['queen'], stalemateTrap: true, text: 'Chiếu hết, nhưng cẩn thận đừng để hòa!' }),
        G.mateQuestion(R, { kind: 'stale', families: ['queen', 'rook'] }), G.mate1(R, { families: ['queen'], stalemateTrap: true, text: 'Chiếu hết, nhưng cẩn thận đừng để hòa!' }),
        G.mateQuestion(R, { kind: 'stale' }), G.mate1(R, { families: ['rook', 'mixed'], stalemateTrap: true, text: 'Chiếu hết, đừng để hòa!' }),
        G.mateQuestion(R, { kind: 'stale', families: ['queen'] }), G.mate1(R, { stalemateTrap: true, text: 'Chiếu hết, đừng để hòa!' })
      ],
      quiz: (R) => [G.mateQuestion(R, { kind: 'stale', families: ['queen'] }), G.mate1(R, { families: ['queen'], stalemateTrap: true }), G.mateQuestion(R, { kind: 'stale' }), G.mate1(R, { stalemateTrap: true }), G.mateQuestion(R, { kind: 'stale', families: ['rook', 'queen'] })]
    },

    /* ===== Chặng 5: Kỹ thuật chiếu hết ===== */
    {
      id: 'ladder', chapter: 4, icon: '🪜', title: 'Hai Xe chiếu hết',
      badge: { emoji: '🪜', name: 'Leo thang' },
      intro: [
        { t: 'Hai Xe chiếu hết như leo cầu thang!' },
        { t: 'Một Xe chặn một hàng, Xe kia chiếu hàng tiếp theo. Cứ thế đẩy Vua Đen ra mép bàn.', fen: '8/8/8/3k4/8/R7/1R6/8 w - - 0 1', marks: ['a3', 'b2'] },
        { t: 'Xe đứng xa Vua Đen kẻo bị ăn nhé!' }
      ],
      practice: (R) => [
        G.mate1(R, { families: ['tworooks'] }), G.mate1(R, { families: ['tworooks'] }), G.mate1(R, { families: ['tworooks'] })
      ].concat(MATE2_RR.slice(0, 6).map(f => G.mate2(f))),
      quiz: (R) => [G.mate1(R, { families: ['tworooks'] }), G.mate1(R, { families: ['tworooks'] })].concat(MATE2_RR.slice(6, 9).map(f => G.mate2(f))),
      game: { type: 'mate', fen: '8/8/8/4k3/8/8/8/R6R w - - 0 1', ai: 3, maxMoves: 20, title: 'Leo thang', rules: 'Dùng 2 Xe chiếu hết Vua Đen trong 20 nước. Không để Vua Đen ăn Xe, không để hòa!' }
    },
    {
      id: 'qmate', chapter: 4, icon: '👑', title: 'Hậu chiếu hết',
      badge: { emoji: '👸', name: 'Nữ hoàng chiến thắng' },
      intro: [
        { t: 'Hậu và Vua cùng nhau chiếu hết Vua Đen.' },
        { t: 'Bước 1: Hậu đi nước Mã cách Vua Đen để nhốt nó lại, dồn dần vào góc.', fen: '8/8/8/3k4/8/4Q3/8/4K3 w - - 0 1', marks: ['e3', 'd5'] },
        { t: 'Bước 2: Vua Trắng tiến lên giúp. Bước 3: Hậu chiếu hết sát Vua Đen.' },
        { t: 'Nhớ: luôn để Vua Đen còn ít nhất 1 ô đi, kẻo hòa!' }
      ],
      practice: (R) => [
        G.mate1(R, { families: ['queen'] }), G.mate1(R, { families: ['queen'], stalemateTrap: true }), G.mate1(R, { families: ['queen'] })
      ].concat(MATE2_Q.slice(0, 6).map(f => G.mate2(f))),
      quiz: (R) => [G.mate1(R, { families: ['queen'] }), G.mate1(R, { families: ['queen'], stalemateTrap: true })].concat(MATE2_Q.slice(6, 9).map(f => G.mate2(f))),
      game: { type: 'mate', fen: '8/8/8/3k4/8/8/8/3QK3 w - - 0 1', ai: 3, maxMoves: 25, title: 'Hậu săn Vua', rules: 'Hậu và Vua chiếu hết Vua Đen trong 25 nước. Không để Vua Đen ăn Hậu, không để hòa!' }
    },
    {
      id: 'special', chapter: 4, icon: '✨', title: 'Nước đặc biệt',
      badge: { emoji: '🧙', name: 'Phù thủy cờ' },
      intro: [
        { t: 'Phong cấp: Tốt lên hàng cuối biến thành Hậu! 👑', fen: '8/4P3/8/8/8/8/8/8 w - - 0 1', dots: 'e7' },
        { t: 'Nhập thành: Vua đi 2 ô về phía Xe, Xe nhảy qua đứng cạnh Vua. 🏰', fen: '8/8/8/8/8/8/8/R3K2R w KQ - 0 1', dots: 'e1' },
        { t: 'Không được nhập thành khi: Vua đang bị chiếu, có quân đứng giữa, hoặc Vua đi qua ô bị đánh.' },
        { t: 'Bắt tốt qua đường: Tốt Đen vừa đi 2 ô, đứng cạnh Tốt Trắng, thì Tốt Trắng ăn chéo được.', fen: '8/8/8/3pP3/8/8/8/8 w - d6 0 1', dots: 'e5' }
      ],
      practice: (R) => [G.promote(R), G.promote(R), G.castle(R), G.castle(R), G.canCastleQuestion(R), G.canCastleQuestion(R), G.enPassant(R), G.enPassant(R), G.canCastleQuestion(R), G.castle(R)],
      quiz: (R) => [G.promote(R), G.castle(R), G.canCastleQuestion(R), G.enPassant(R), G.canCastleQuestion(R)]
    },

    /* ===== Chặng 6: Khai cuộc và đòn chiến thuật ===== */
    {
      id: 'opening', chapter: 5, icon: '🚀', title: 'Bắt đầu ván cờ',
      badge: { emoji: '🚀', name: 'Khởi đầu hay' },
      intro: [
        { t: 'Đầu ván cờ, nhớ 3 điều thầy dạy nhé!' },
        { t: 'Điều 1: Đưa Tốt chiếm trung tâm (4 ô giữa bàn).', fen: START, marks: ['d4', 'e4', 'd5', 'e5'] },
        { t: 'Điều 2: Ra quân: đưa Mã và Tượng ra trận. Đừng đi một quân nhiều lần.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1', marks: ['c4', 'f3'] },
        { t: 'Điều 3: Nhập thành để giữ Vua an toàn. Và đừng đưa Hậu ra quá sớm!' }
      ],
      practice: () => [
        G.opening([], 'centre'),
        G.opening(['e2e4', 'e7e5'], 'develop'),
        G.opening(['e2e4', 'e7e5', 'g1f3', 'b8c6'], 'develop'),
        G.opening(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'], 'castle'),
        G.opening(['e2e4', 'c7c5'], 'centre'),
        G.opening(['d2d4', 'd7d5'], 'develop'),
        G.opening(['d2d4', 'g8f6', 'c2c4', 'e7e6'], 'develop'),
        G.opening(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'b1c3', 'g8f6'], 'castle'),
        G.opening(['e2e4', 'e7e6'], 'centre'),
        G.opening(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'g8f6'], 'develop')
      ],
      quiz: () => [
        G.opening(['d2d4', 'e7e6'], 'centre'),
        G.opening(['d2d4', 'd7d5', 'c2c4', 'e7e6'], 'develop'),
        G.opening(['e2e4', 'e7e5', 'g1f3', 'g8f6'], 'develop'),
        G.opening(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'g8f6'], 'castle'),
        G.opening(['c2c4', 'e7e5'], 'develop')
      ],
      game: { type: 'opening', fen: START, ai: 1, maxMoves: 8, title: 'Khai cuộc đẹp', rules: 'Chơi 8 nước đầu. Làm đúng ít nhất 3 trong 4 điều: chiếm trung tâm, ra 3 quân nhẹ, nhập thành, không mất quân.' }
    },
    {
      id: 'fork', chapter: 5, icon: '🍴', title: 'Đòn đánh đôi',
      badge: { emoji: '🍴', name: 'Đòn đôi thần sầu' },
      intro: [
        { t: 'Đánh đôi là một quân tấn công hai quân cùng lúc.' },
        { t: 'Đối phương chỉ cứu được một quân, em ăn quân còn lại!', fen: '2r3k1/8/8/4N3/8/8/8/4K3 w - - 0 1', marks: ['e5', 'f7', 'c8', 'g8'] },
        { t: 'Mã là vua đánh đôi! Hậu và Tốt cũng đánh đôi rất giỏi.' }
      ],
      practice: (R) => [
        G.fork(R, { piece: 'n' }), G.fork(R, { piece: 'n' }), G.fork(R, { piece: 'n' }), G.fork(R, { piece: 'p' }),
        G.fork(R, { piece: 'q' }), G.fork(R, { piece: 'n' }), G.fork(R, { piece: 'p' }), G.fork(R, { piece: 'q' }),
        G.fork(R, { piece: 'n' }), G.fork(R, { piece: 'q' })
      ],
      quiz: (R) => [G.fork(R, { piece: 'n' }), G.fork(R, { piece: 'p' }), G.fork(R, { piece: 'q' }), G.fork(R, { piece: 'n' }), G.fork(R, { piece: 'n' })]
    },
    {
      id: 'pin', chapter: 5, icon: '📌', title: 'Ghim quân',
      badge: { emoji: '📌', name: 'Bậc thầy ghim' },
      intro: [
        { t: 'Ghim là khi quân Đen không dám chạy, vì sau lưng nó là Vua hoặc Hậu.' },
        { t: 'Mã Đen bị Tượng ghim. Mã chạy thì Vua bị chiếu, nên Mã không được chạy!', fen: '4k3/8/2n5/8/B7/8/8/4K3 w - - 0 1', marks: ['a4', 'c6', 'e8'] },
        { t: 'Tượng, Xe và Hậu ghim được quân. Ghim xong thì tấn công thêm quân bị ghim!' }
      ],
      practice: (R) => [
        G.pinnedTap(R), G.pin(R, { piece: 'b' }), G.pin(R, { piece: 'r' }), G.pinnedTap(R), G.pin(R, { piece: 'b' }),
        G.pin(R, { piece: 'q' }), G.pin(R, { piece: 'b', toQueen: true }), G.pinnedTap(R), G.pin(R, { piece: 'r' }), G.pin(R, { piece: 'q' })
      ],
      quiz: (R) => [G.pinnedTap(R), G.pin(R, { piece: 'b' }), G.pin(R, { piece: 'r' }), G.pin(R, { piece: 'q' }), G.pinnedTap(R)]
    }
  ];

  // Sinh bài tập khi cần (lần đầu mở bài) rồi giữ lại
  for (const l of LESSONS) {
    const makePractice = l.practice, makeQuiz = l.quiz;
    let p = null, q = null;
    Object.defineProperty(l, 'levels', { get() { return p || (p = makePractice(G.rng(G.hash(l.id + ':p')))); }, enumerable: true });
    Object.defineProperty(l, 'quiz', { get() { return q || (q = makeQuiz(G.rng(G.hash(l.id + ':q')))); }, enumerable: true });
    delete l.practice;
  }

  LESSONS.chapters = CHAPTERS;
  LESSONS.START = START;

  if (node) module.exports = LESSONS;
  else global.LESSONS = LESSONS;
})(this);
