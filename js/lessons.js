/* Dữ liệu bài học.
 * goal:
 *   tap      – bấm lần lượt vào các ô trong "targets"
 *   stars    – ăn hết các ngôi sao
 *   capture  – ăn hết quân Đen (trừ Vua)
 *   check    – chiếu Vua Đen
 *   mate     – chiếu hết Vua Đen
 *   promote  – phong cấp cho Tốt
 *   castle   – nhập thành
 * par: số nước tốt nhất (để tính sao). maxMoves: quá số nước này thì làm lại.
 * solution: lời giải mẫu (dùng để kiểm tra tự động).
 */
(function (global) {
  'use strict';

  const LESSONS = [
    {
      id: 'board', icon: '🏁', title: 'Bàn cờ',
      intro: [
        'Bàn cờ có 64 ô vuông, xen kẽ ô sáng và ô tối.',
        'Mỗi cột có một chữ cái từ a đến h. Mỗi hàng có một con số từ 1 đến 8.',
        'Tên của một ô là chữ của cột ghép với số của hàng, ví dụ: e4.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/8 w - - 0 1', goal: 'tap', targets: ['e4', 'a1', 'h8'], text: 'Hãy tìm và bấm vào ô được gọi tên nhé!' },
        { fen: '8/8/8/8/8/8/8/8 w - - 0 1', goal: 'tap', targets: ['d5', 'b2', 'g7', 'c6'], text: 'Giỏi lắm! Thêm vài ô nữa nào.' }
      ]
    },
    {
      id: 'rook', icon: '♜', piece: 'r', title: 'Quân Xe',
      intro: [
        'Xe đi thẳng: lên, xuống, sang trái, sang phải.',
        'Xe đi được bao nhiêu ô cũng được, miễn là không có quân nào chắn đường.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/R7 w - - 0 1', goal: 'stars', stars: ['a5', 'e5', 'e8'], par: 3, solution: ['a1a5', 'a5e5', 'e5e8'], text: 'Bấm vào Xe, rồi bấm vào ô muốn đi. Ăn hết ngôi sao nhé!' },
        { fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', goal: 'stars', stars: ['d8', 'h8', 'h2', 'b2'], par: 4, solution: ['d4d8', 'd8h8', 'h8h2', 'h2b2'], text: 'Xe chạy vòng quanh bàn cờ nào!' }
      ]
    },
    {
      id: 'bishop', icon: '♝', piece: 'b', title: 'Quân Tượng',
      intro: [
        'Tượng đi chéo, bao nhiêu ô cũng được.',
        'Tượng đứng ở ô màu nào thì mãi mãi chỉ đi trên ô màu đó.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', goal: 'stars', stars: ['f4', 'h6', 'f8'], par: 3, solution: ['c1f4', 'f4h6', 'h6f8'], text: 'Tượng đi đường chéo. Ăn hết ngôi sao nhé!' },
        { fen: '8/8/8/8/8/8/8/5B2 w - - 0 1', goal: 'stars', stars: ['b5', 'e8', 'h5'], par: 3, solution: ['f1b5', 'b5e8', 'e8h5'], text: 'Để ý nhé: các ngôi sao đều nằm trên ô cùng màu với Tượng.' }
      ]
    },
    {
      id: 'queen', icon: '♛', piece: 'q', title: 'Quân Hậu',
      intro: [
        'Hậu là quân mạnh nhất!',
        'Hậu đi thẳng như Xe và đi chéo như Tượng, bao nhiêu ô cũng được.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', goal: 'stars', stars: ['d7', 'a4', 'h4'], par: 3, solution: ['d1d7', 'd7a4', 'a4h4'], text: 'Hậu đi thẳng hay đi chéo đều được!' },
        { fen: '8/8/8/8/8/8/8/Q7 w - - 0 1', goal: 'stars', stars: ['g7', 'g2', 'b7'], par: 3, solution: ['a1g7', 'g7g2', 'g2b7'], text: 'Thử tìm đường ngắn nhất nhé.' }
      ]
    },
    {
      id: 'king', icon: '♚', piece: 'k', title: 'Quân Vua',
      intro: [
        'Vua là quân quan trọng nhất. Mất Vua là thua!',
        'Vua đi chậm: mỗi lần chỉ một ô, theo bất kỳ hướng nào.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', goal: 'stars', stars: ['e2', 'f3', 'g3'], par: 3, solution: ['e1e2', 'e2f3', 'f3g3'], text: 'Vua đi từng bước một nhé.' },
        { fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', goal: 'stars', stars: ['e6', 'f7', 'g6'], par: 4, solution: ['d4e5', 'e5e6', 'e6f7', 'f7g6'], text: 'Vua đi chéo cũng được đấy!' }
      ]
    },
    {
      id: 'knight', icon: '♞', piece: 'n', title: 'Quân Mã',
      intro: [
        'Mã đi hình chữ L: đi 2 ô thẳng rồi rẽ 1 ô.',
        'Mã là quân duy nhất nhảy qua được đầu các quân khác!'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/8/1N6 w - - 0 1', goal: 'stars', stars: ['c3', 'd5', 'f6'], par: 3, solution: ['b1c3', 'c3d5', 'd5f6'], text: 'Mã nhảy hình chữ L. Bấm vào Mã để xem các ô nó nhảy tới.' },
        { fen: '8/8/8/8/8/8/8/6N1 w - - 0 1', goal: 'stars', stars: ['f3', 'g5', 'e6', 'c7'], par: 4, solution: ['g1f3', 'f3g5', 'g5e6', 'e6c7'], text: 'Nhảy tiếp nào, chú Mã ơi!' },
        { fen: '8/8/8/8/8/2PPP3/2PNP3/2PPP3 w - - 0 1', goal: 'stars', stars: ['e4', 'f6'], par: 2, solution: ['d2e4', 'e4f6'], text: 'Mã bị vây quanh, nhưng Mã nhảy qua đầu được!' }
      ]
    },
    {
      id: 'pawn', icon: '♟', piece: 'p', title: 'Quân Tốt',
      intro: [
        'Tốt chỉ đi thẳng về phía trước, mỗi lần một ô, không bao giờ đi lùi.',
        'Lần đầu tiên, Tốt được đi 2 ô.',
        'Tốt ăn quân theo đường chéo, một ô về phía trước.'
      ],
      levels: [
        { fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', goal: 'stars', stars: ['e4', 'e5', 'e6'], par: 3, solution: ['e2e4', 'e4e5', 'e5e6'], text: 'Lần đầu Tốt có thể đi 2 ô đấy!' },
        { fen: '8/8/8/1n6/2b5/3n4/4P3/8 w - - 0 1', goal: 'capture', par: 3, maxMoves: 3, solution: ['e2d3', 'd3c4', 'c4b5'], text: 'Tốt ăn chéo! Hãy ăn hết quân Đen.' }
      ]
    },
    {
      id: 'capture', icon: '🍽️', title: 'Ăn quân',
      intro: [
        'Khi một quân đi vào ô có quân đối phương, quân đó bị ăn và ra khỏi bàn cờ.',
        'Không được ăn quân cùng màu với mình nhé.'
      ],
      levels: [
        { fen: '8/8/p4n2/8/8/8/5b2/R7 w - - 0 1', goal: 'capture', par: 3, solution: ['a1a6', 'a6f6', 'f6f2'], text: 'Xe ơi, ăn hết quân Đen nào!' },
        { fen: '4r3/8/8/7b/n7/8/8/3Q4 w - - 0 1', goal: 'capture', par: 3, solution: ['d1h5', 'h5e8', 'e8a4'], text: 'Hậu ra trận! Ăn hết quân Đen nhé.' },
        { fen: '8/7p/5b2/3r4/8/2N5/8/8 w - - 0 1', goal: 'capture', par: 3, solution: ['c3d5', 'd5f6', 'f6h7'], text: 'Mã nhảy đi ăn quân!' }
      ]
    },
    {
      id: 'check', icon: '⚠️', title: 'Chiếu tướng',
      intro: [
        'Khi một quân tấn công Vua đối phương, ta gọi là "Chiếu!".',
        'Vua bị chiếu thì phải thoát ngay. Vua cũng không được đi vào ô đang bị tấn công.'
      ],
      levels: [
        { fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', goal: 'check', par: 1, maxMoves: 1, solution: ['a1a8'], text: 'Dùng Xe chiếu Vua Đen trong một nước!' },
        { fen: '4k3/8/8/8/8/8/8/4KB2 w - - 0 1', goal: 'check', par: 1, maxMoves: 1, solution: ['f1b5'], text: 'Dùng Tượng chiếu Vua Đen!' },
        { fen: '4k3/8/8/8/4N3/8/8/4K3 w - - 0 1', goal: 'check', par: 1, maxMoves: 1, solution: ['e4f6'], text: 'Mã chiếu Vua thế nào nhỉ?' }
      ]
    },
    {
      id: 'mate', icon: '🏆', title: 'Chiếu hết',
      intro: [
        'Chiếu hết là khi Vua bị chiếu mà không còn cách nào thoát.',
        'Ai chiếu hết Vua đối phương thì thắng ván cờ!'
      ],
      levels: [
        { fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', goal: 'mate', par: 1, maxMoves: 1, solution: ['a1a8'], text: 'Vua Đen bị các Tốt của mình chắn đường. Chiếu hết đi!' },
        { fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1', goal: 'mate', par: 1, maxMoves: 1, solution: ['h1h8'], text: 'Vua Trắng giúp Xe. Chiếu hết trong một nước!' },
        { fen: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1', goal: 'mate', par: 1, maxMoves: 1, solution: ['h1b7'], text: 'Hậu chiếu hết Vua Đen ở góc bàn cờ!' }
      ]
    },
    {
      id: 'special', icon: '✨', title: 'Nước đi đặc biệt',
      intro: [
        'Phong cấp: Tốt đi đến hàng cuối cùng sẽ biến thành Hậu!',
        'Nhập thành: Vua đi 2 ô về phía Xe, Xe nhảy qua đứng cạnh Vua. Chỉ được làm khi cả hai chưa đi lần nào.',
        'Bắt tốt qua đường: Tốt đối phương vừa đi 2 ô và đứng ngay cạnh Tốt mình, Tốt mình được ăn chéo nó như thể nó chỉ đi 1 ô.'
      ],
      levels: [
        { fen: '8/4P3/8/8/8/8/8/8 w - - 0 1', goal: 'promote', par: 1, maxMoves: 1, solution: ['e7e8'], text: 'Đưa Tốt lên hàng cuối để biến thành Hậu!' },
        { fen: '4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1', goal: 'castle', par: 1, maxMoves: 1, solution: ['e1g1'], text: 'Bấm vào Vua, rồi bấm vào ô cách Vua 2 ô về phía Xe để nhập thành.' },
        { fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', goal: 'capture', par: 1, maxMoves: 1, solution: ['e5d6'], text: 'Tốt Đen vừa đi 2 ô từ d7 xuống d5. Bắt tốt qua đường đi!' }
      ]
    }
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = LESSONS;
  else global.LESSONS = LESSONS;
})(this);
