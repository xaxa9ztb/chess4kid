/* Giáo trình Cờ Vua Nhí – Giáo sư Cú hướng dẫn.
 * Mỗi bài thuộc một chặng (chapter), có lời giới thiệu ngắn (intro: mỗi câu là một trang),
 * các màn chơi (levels) và một huy hiệu (badge) khi học xong.
 *
 * goal của màn:
 *   tap      – bấm lần lượt vào các ô trong "targets"
 *   find     – bấm vào quân được gọi tên trong "finds" (chữ hoa = Trắng, chữ thường = Đen)
 *   stars    – ăn hết các ngôi sao
 *   capture  – ăn hết quân Đen (trừ Vua)
 *   check    – chiếu Vua Đen
 *   escape   – đưa Vua Trắng thoát khỏi bị chiếu
 *   mate     – chiếu hết Vua Đen
 *   promote  – phong cấp cho Tốt
 *   castle   – nhập thành
 * par: số nước tốt nhất (để tính sao). maxMoves: quá số nước này thì làm lại.
 * solution: lời giải mẫu (dùng để kiểm tra tự động).
 */
(function (global) {
  'use strict';

  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const CHAPTERS = [
    { title: 'Chặng 1: Làm quen', color: '#4caf50', emoji: '🌱' },
    { title: 'Chặng 2: Các quân cờ', color: '#ff9800', emoji: '♞' },
    { title: 'Chặng 3: Ra trận', color: '#2196f3', emoji: '⚔️' },
    { title: 'Chặng 4: Bí kíp cao thủ', color: '#8e5bd8', emoji: '✨' }
  ];

  const LESSONS = [
    {
      id: 'army', chapter: 0, icon: '🛡️', title: 'Đội quân cờ',
      badge: { emoji: '🛡️', name: 'Chỉ huy nhí' },
      intro: [
        'Chào em! Thầy là Giáo sư Cú. 🦉',
        'Cờ vua có hai đội: đội Trắng và đội Đen.',
        'Mỗi đội có Vua, Hậu, Xe, Tượng, Mã và Tốt.',
        'Cùng thầy làm quen với đội quân nhé!'
      ],
      levels: [
        { fen: START, goal: 'find', finds: ['K', 'Q', 'R', 'B', 'N', 'P'], text: 'Tìm quân thầy gọi tên nhé!' },
        { fen: START, goal: 'find', finds: ['k', 'q', 'n', 'r', 'b', 'p'], text: 'Giờ tìm quân của đội Đen nào!' }
      ]
    },
    {
      id: 'board', chapter: 0, icon: '🗺️', title: 'Bàn cờ',
      badge: { emoji: '🗺️', name: 'Nhà thám hiểm' },
      intro: [
        'Bàn cờ có 64 ô, ô sáng xen ô tối.',
        'Cột có chữ: a, b, c... đến h.',
        'Hàng có số: 1, 2, 3... đến 8.',
        'Ghép chữ với số là tên ô. Ví dụ: e4!'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/8 w - - 0 1', goal: 'tap', targets: ['e4', 'a1', 'h8'], text: 'Bấm vào ô đang nhấp nháy nhé!' },
        { fen: '8/8/8/8/8/8/8/8 w - - 0 1', goal: 'tap', targets: ['d5', 'b2', 'g7', 'c6'], hideTarget: true, text: 'Không nhấp nháy nữa! Em tự tìm ô nhé.' }
      ]
    },
    {
      id: 'rook', chapter: 1, icon: '♜', piece: 'r', title: 'Quân Xe',
      badge: { emoji: '🏰', name: 'Xe thần tốc' },
      intro: [
        'Xe đi thẳng: lên, xuống, trái, phải.',
        'Xe đi xa bao nhiêu cũng được.',
        'Nhưng có quân chắn đường thì phải dừng.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/R7 w - - 0 1', goal: 'stars', stars: ['a5', 'e5', 'e8'], par: 3, solution: ['a1a5', 'a5e5', 'e5e8'], text: 'Bấm Xe, rồi bấm ô muốn đi. Lấy hết sao nhé!' },
        { fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', goal: 'stars', stars: ['d8', 'h8', 'h2', 'b2'], par: 4, solution: ['d4d8', 'd8h8', 'h8h2', 'h2b2'], text: 'Xe chạy vòng quanh bàn cờ nào!' }
      ]
    },
    {
      id: 'bishop', chapter: 1, icon: '♝', piece: 'b', title: 'Quân Tượng',
      badge: { emoji: '🌈', name: 'Tượng đường chéo' },
      intro: [
        'Tượng đi chéo, xa bao nhiêu cũng được.',
        'Tượng ở ô màu nào thì chỉ đi ô màu đó.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', goal: 'stars', stars: ['f4', 'h6', 'f8'], par: 3, solution: ['c1f4', 'f4h6', 'h6f8'], text: 'Tượng đi đường chéo. Lấy hết sao nhé!' },
        { fen: '8/8/8/8/8/8/8/5B2 w - - 0 1', goal: 'stars', stars: ['b5', 'e8', 'h5'], par: 3, solution: ['f1b5', 'b5e8', 'e8h5'], text: 'Sao nằm trên ô cùng màu với Tượng đấy!' }
      ]
    },
    {
      id: 'queen', chapter: 1, icon: '♛', piece: 'q', title: 'Quân Hậu',
      badge: { emoji: '👑', name: 'Hậu quyền năng' },
      intro: [
        'Hậu là quân mạnh nhất! 💪',
        'Hậu đi thẳng như Xe, đi chéo như Tượng.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', goal: 'stars', stars: ['d7', 'a4', 'h4'], par: 3, solution: ['d1d7', 'd7a4', 'a4h4'], text: 'Hậu đi thẳng hay đi chéo đều được!' },
        { fen: '8/8/8/8/8/8/8/Q7 w - - 0 1', goal: 'stars', stars: ['g7', 'g2', 'b7'], par: 3, solution: ['a1g7', 'g7g2', 'g2b7'], text: 'Tìm đường ngắn nhất nhé!' }
      ]
    },
    {
      id: 'king', chapter: 1, icon: '♚', piece: 'k', title: 'Quân Vua',
      badge: { emoji: '🤴', name: 'Vua dũng cảm' },
      intro: [
        'Vua quan trọng nhất. Mất Vua là thua!',
        'Vua đi chậm: mỗi lần một ô, hướng nào cũng được.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', goal: 'stars', stars: ['e2', 'f3', 'g3'], par: 3, solution: ['e1e2', 'e2f3', 'f3g3'], text: 'Vua đi từng bước một nhé.' },
        { fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', goal: 'stars', stars: ['e6', 'f7', 'g6'], par: 4, solution: ['d4e5', 'e5e6', 'e6f7', 'f7g6'], text: 'Vua đi chéo cũng được đấy!' }
      ]
    },
    {
      id: 'knight', chapter: 1, icon: '♞', piece: 'n', title: 'Quân Mã',
      badge: { emoji: '🐴', name: 'Mã nhảy giỏi' },
      intro: [
        'Mã nhảy hình chữ L: 2 ô thẳng, rẽ 1 ô.',
        'Mã nhảy qua đầu quân khác được! 🦘'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/1N6 w - - 0 1', goal: 'stars', stars: ['c3', 'd5', 'f6'], par: 3, solution: ['b1c3', 'c3d5', 'd5f6'], text: 'Bấm Mã để xem nó nhảy tới đâu.' },
        { fen: '8/8/8/8/8/8/8/6N1 w - - 0 1', goal: 'stars', stars: ['f3', 'g5', 'e6', 'c7'], par: 4, solution: ['g1f3', 'f3g5', 'g5e6', 'e6c7'], text: 'Nhảy tiếp nào, chú Mã ơi!' },
        { fen: '8/8/8/8/8/2PPP3/2PNP3/2PPP3 w - - 0 1', goal: 'stars', stars: ['e4', 'f6'], par: 2, solution: ['d2e4', 'e4f6'], text: 'Mã bị vây, nhưng nhảy qua được!' }
      ]
    },
    {
      id: 'pawn', chapter: 1, icon: '♟', piece: 'p', title: 'Quân Tốt',
      badge: { emoji: '🌱', name: 'Tốt chăm chỉ' },
      intro: [
        'Tốt đi thẳng lên, mỗi lần một ô.',
        'Tốt không bao giờ đi lùi.',
        'Lần đầu, Tốt được đi 2 ô.',
        'Tốt ăn quân theo đường chéo.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', goal: 'stars', stars: ['e4', 'e5', 'e6'], par: 3, solution: ['e2e4', 'e4e5', 'e5e6'], text: 'Lần đầu Tốt đi được 2 ô đấy!' },
        { fen: '8/8/8/1n6/2b5/3n4/4P3/8 w - - 0 1', goal: 'capture', par: 3, maxMoves: 3, solution: ['e2d3', 'd3c4', 'c4b5'], text: 'Tốt ăn chéo! Ăn hết quân Đen nhé.' }
      ]
    },
    {
      id: 'capture', chapter: 2, icon: '🍪', title: 'Ăn quân',
      badge: { emoji: '🍪', name: 'Thợ săn quân' },
      intro: [
        'Đi vào ô có quân đối phương là ăn quân đó!',
        'Không được ăn quân cùng đội nhé.'
      ],
      levels: [
        { fen: '8/8/p4n2/8/8/8/5b2/R7 w - - 0 1', goal: 'capture', par: 3, solution: ['a1a6', 'a6f6', 'f6f2'], text: 'Xe ơi, ăn hết quân Đen nào!' },
        { fen: '4r3/8/8/7b/n7/8/8/3Q4 w - - 0 1', goal: 'capture', par: 3, solution: ['d1h5', 'h5e8', 'e8a4'], text: 'Hậu ra trận! Ăn hết quân Đen nhé.' },
        { fen: '8/7p/5b2/3r4/8/2N5/8/8 w - - 0 1', goal: 'capture', par: 3, solution: ['c3d5', 'd5f6', 'f6h7'], text: 'Mã nhảy đi ăn quân!' }
      ]
    },
    {
      id: 'check', chapter: 2, icon: '⚡', title: 'Chiếu tướng',
      badge: { emoji: '⚡', name: 'Tia chớp' },
      intro: [
        'Tấn công Vua đối phương gọi là "Chiếu!" ⚡',
        'Vua bị chiếu thì phải chạy ngay.'
      ],
      levels: [
        { fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', goal: 'check', par: 1, maxMoves: 1, solution: ['a1a8'], text: 'Dùng Xe chiếu Vua Đen!' },
        { fen: '4k3/8/8/8/8/8/8/4KB2 w - - 0 1', goal: 'check', par: 1, maxMoves: 1, solution: ['f1b5'], text: 'Dùng Tượng chiếu Vua Đen!' },
        { fen: '4k3/8/8/8/4N3/8/8/4K3 w - - 0 1', goal: 'check', par: 1, maxMoves: 1, solution: ['e4f6'], text: 'Mã chiếu Vua thế nào nhỉ?' },
        { fen: '4r2k/8/8/8/8/8/8/4K3 w - - 0 1', goal: 'escape', par: 1, maxMoves: 1, solution: ['e1d1'], text: 'Ối! Vua Trắng bị chiếu. Chạy khỏi đường Xe đi!' }
      ]
    },
    {
      id: 'mate', chapter: 2, icon: '🏆', title: 'Chiếu hết',
      badge: { emoji: '🏆', name: 'Nhà vô địch' },
      intro: [
        'Chiếu hết là Vua bị chiếu mà hết đường chạy.',
        'Ai chiếu hết Vua đối phương là thắng! 🏆'
      ],
      levels: [
        { fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', goal: 'mate', par: 1, maxMoves: 1, solution: ['a1a8'], text: 'Vua Đen bị Tốt chắn đường. Chiếu hết đi!' },
        { fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1', goal: 'mate', par: 1, maxMoves: 1, solution: ['h1h8'], text: 'Vua Trắng giúp Xe. Chiếu hết nào!' },
        { fen: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1', goal: 'mate', par: 1, maxMoves: 1, solution: ['h1b7'], text: 'Hậu chiếu hết Vua ở góc bàn!' },
        { fen: '6k1/8/6K1/8/8/8/8/Q7 w - - 0 1', goal: 'mate', par: 1, maxMoves: 1, solution: ['a1a8'], text: 'Hậu chạy dài một mạch. Chiếu hết!' }
      ]
    },
    {
      id: 'special', chapter: 3, icon: '✨', title: 'Nước đặc biệt',
      badge: { emoji: '🧙', name: 'Phù thủy cờ' },
      intro: [
        'Phong cấp: Tốt lên hàng cuối biến thành Hậu! 👑',
        'Nhập thành: Vua đi 2 ô về phía Xe, Xe nhảy qua đứng cạnh Vua. 🏰',
        'Bắt tốt qua đường: Tốt địch vừa đi 2 ô, đứng cạnh Tốt mình, thì ăn chéo được.'
      ],
      levels: [
        { fen: '8/4P3/8/8/8/8/8/8 w - - 0 1', goal: 'promote', par: 1, maxMoves: 1, solution: ['e7e8'], text: 'Đưa Tốt lên hàng cuối để thành Hậu!' },
        { fen: '4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1', goal: 'castle', par: 1, maxMoves: 1, solution: ['e1g1'], text: 'Bấm Vua, rồi bấm ô cách 2 ô về phía Xe.' },
        { fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', goal: 'capture', par: 1, maxMoves: 1, solution: ['e5d6'], text: 'Tốt Đen vừa đi 2 ô. Bắt tốt qua đường đi!' }
      ]
    }
  ];

  LESSONS.chapters = CHAPTERS;

  if (typeof module !== 'undefined' && module.exports) module.exports = LESSONS;
  else global.LESSONS = LESSONS;
})(this);
