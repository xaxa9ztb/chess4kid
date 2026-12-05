# Cờ Vua Nhí (chess4kid)

Game học và chơi cờ vua cho trẻ em, chạy ngay trên trình duyệt (máy tính, máy tính bảng, điện thoại). Không cần cài đặt, không cần mạng sau khi tải.

## Có gì trong game

- **Học cờ**: 11 bài, 27 màn chơi có linh vật Cú Bông hướng dẫn
  1. Bàn cờ (tên các ô) · 2. Xe · 3. Tượng · 4. Hậu · 5. Vua · 6. Mã · 7. Tốt
  8. Ăn quân · 9. Chiếu tướng · 10. Chiếu hết · 11. Nước đi đặc biệt (phong cấp, nhập thành, bắt tốt qua đường)
  - Bấm vào quân để thấy các chấm xanh chỉ ô đi được, ăn hết ngôi sao để qua màn.
  - Mỗi màn được 1–3 sao tùy số nước đi. Tiến độ được lưu trong trình duyệt.
  - Nút 🔊 đọc to lời hướng dẫn (dùng giọng tiếng Việt nếu máy có).
- **Chơi với máy**: chọn cầm Trắng hoặc Đen, 3 mức Dễ / Vừa / Khó, có nút Gợi ý và Đi lại. Thắng máy được thưởng 5 sao.
- **Chơi với bạn**: hai bạn chơi chung trên một máy.

Luật cờ đầy đủ: nhập thành, bắt tốt qua đường, phong cấp (tự động thành Hậu), chiếu hết, hòa cờ.

## Chạy game

Mở file `index.html` bằng trình duyệt là chơi được.

Muốn đưa lên mạng miễn phí: vào **Settings → Pages** của repo, chọn nhánh `main`, thư mục `/ (root)`, rồi mở `https://<tên-tài-khoản>.github.io/chess4kid/`.

## Cấu trúc

- `js/chess.js` – luật cờ vua và máy chơi cờ
- `js/lessons.js` – nội dung các bài học (thêm bài mới ở đây)
- `js/puzzle.js` – logic một màn chơi trong bài học
- `js/app.js`, `css/style.css`, `index.html` – giao diện

## Kiểm tra

```
npm test
```

Chạy kiểm tra luật cờ (perft) và kiểm tra mọi màn bài học đều giải được.
