# Cờ Vua Nhí (chess4kid)

Game học và chơi cờ vua cho trẻ em, chạy ngay trên trình duyệt (máy tính, máy tính bảng, điện thoại). Không cần cài đặt, không cần mạng sau khi tải.

## Có gì trong game

- **Giáo sư Cú**: nhân vật hướng dẫn vẽ bằng SVG (mũ tốt nghiệp, kính tròn, nơ đỏ), biết chớp mắt, vẫy cánh, nói chuyện. Bấm vào thầy để nghe "hu hu" và nhận mẹo.
- **Học cờ**: 12 bài, 32 màn, chia 4 chặng trên một bản đồ học
  - Chặng 1 Làm quen: Đội quân cờ, Bàn cờ
  - Chặng 2 Các quân cờ: Xe, Tượng, Hậu, Vua, Mã, Tốt
  - Chặng 3 Ra trận: Ăn quân, Chiếu tướng (có màn cứu Vua), Chiếu hết
  - Chặng 4 Bí kíp cao thủ: phong cấp, nhập thành, bắt tốt qua đường
  - Lời giới thiệu từng câu ngắn, từng trang một. Học xong bài trước thì mở bài sau (phụ huynh có thể mở khoá tất cả).
  - Mỗi màn 1–3 sao, mỗi bài một huy hiệu. Học xong cả khoá nhận **Giấy khen** có tên bé, in được.
- **Tủ quà**: xem huy hiệu đã có, huy hiệu đặc biệt (thắng máy, thắng máy mức Khó, chơi với bạn, tốt nghiệp) và Giấy khen.
- **Chơi với máy**: chọn Trắng hoặc Đen, 3 mức Dễ / Vừa / Khó, có Gợi ý và Đi lại. Thắng máy được 5 sao.
- **Chơi với bạn**:
  - *Ngồi đối diện*: toàn màn hình trên điện thoại/máy tính bảng, nửa trên xoay ngược cho bạn bên kia, quân Đen quay mặt về phía bạn cầm Đen.
  - *Ngồi cạnh nhau*: cùng nhìn một màn hình.
- **Âm thanh vui** tự tạo bằng Web Audio (không dùng file âm thanh): tiếng gỗ khi đi quân, "boing" khi ăn quân, leng keng khi nhặt sao, kèn khi nhận huy hiệu, tiếng cú kêu.

Luật cờ đầy đủ: nhập thành, bắt tốt qua đường, phong cấp (tự động thành Hậu), chiếu hết, hòa cờ.

## Chạy game

Mở file `index.html` bằng trình duyệt là chơi được.

Muốn đưa lên mạng miễn phí: vào **Settings → Pages** của repo, chọn nhánh `main`, thư mục `/ (root)`, rồi mở `https://<tên-tài-khoản>.github.io/chess4kid/`.

## Cấu trúc

- `js/chess.js` – luật cờ vua và máy chơi cờ
- `js/lessons.js` – nội dung các bài học (thêm bài mới ở đây)
- `js/puzzle.js` – logic một màn chơi trong bài học
- `js/owl.js` – Giáo sư Cú (SVG)
- `js/sound.js` – âm thanh Web Audio
- `js/app.js`, `css/style.css`, `index.html` – giao diện

## Kiểm tra

```
npm test
```

Chạy kiểm tra luật cờ (perft) và kiểm tra mọi màn bài học đều giải được.
