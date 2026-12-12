# Cờ Vua Nhí (chess4kid)

Game học và chơi cờ vua cho trẻ em, chạy ngay trên trình duyệt (máy tính, máy tính bảng, điện thoại). Không cần cài đặt, không cần mạng sau khi tải.

## Có gì trong game

- **Giáo sư Cú**: nhân vật hướng dẫn vẽ bằng SVG (mũ tốt nghiệp, kính tròn, nơ đỏ), biết chớp mắt, vẫy cánh, nói chuyện. Bấm vào thầy để nghe "hu hu" và nhận mẹo.
- **Học cờ**: giáo trình 24 bài, 6 chặng, hơn 340 bài tập, dựa trên cách dạy của Steps Method (Hà Lan), Chess in Schools (Anh) và ChessKid: bước nhỏ, luyện nhiều, chơi mini-game sớm, ôn tập thường xuyên, kiểm tra trước khi qua bài.
  - Chặng 1 Làm quen: Bàn cờ, Đội quân cờ
  - Chặng 2 Các quân cờ: Xe, Tượng, Hậu, Mã, Tốt, Vua (lấy sao tránh ô bị đánh, bấm hết ô quân đi được, ăn hết quân)
  - Chặng 3 Ăn quân và giữ quân: Ăn quân, Điểm quân cờ, Quân đang bị đánh, Bảo vệ quân, Ăn có lời không?
  - Chặng 4 Chiếu và chiếu hết: Chiếu, Thoát chiếu (chạy, chặn, ăn), Chiếu hết chưa?, Chiếu hết 1 nước, Hòa cờ
  - Chặng 5 Kỹ thuật chiếu hết: Hai Xe chiếu hết, Hậu chiếu hết (có bài chiếu hết 2 nước, máy đáp trả), Nước đặc biệt
  - Chặng 6 Khai cuộc và đòn chiến thuật: 3 nguyên tắc khai cuộc, Đòn đánh đôi, Ghim quân
  - Mỗi bài có 3 bước: **Luyện tập** (8–12 bài, sai thì thầy gợi ý làm lại), **Mini-game** đấu với máy (Xe săn Tốt, Cướp cờ, Hậu đấu 8 Tốt, Đội quân đói bụng, Leo thang, Khai cuộc đẹp...; thua 2 lần thì được bỏ qua), **Kiểm tra** 5 câu (đúng 4/5 mới qua bài, làm lại thì đổi câu).
  - **Thử thách cuối chặng**: 10 câu trộn cả chặng, đúng 8/10 nhận cúp và mở chặng sau.
  - **Ôn tập hôm nay**: 5 câu mỗi ngày theo kiểu lặp lại ngắt quãng (câu sai mai hỏi lại, câu đúng giãn dần 1, 2, 4, 8, 16 ngày), có chuỗi ngày chăm chỉ.
  - Bài tập được sinh tự động bằng `js/gen.js` với hạt giống cố định, và đều được kiểm tra bằng máy (có đáp án, nước sai bị chấm sai).
  - **Giấy khen** khi qua 24 bài, 6 thử thách và thắng máy 1 ván cờ thật.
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
- `js/lessons.js` – giáo trình: 24 bài, 6 chặng (thêm bài mới ở đây)
- `js/gen.js` – bộ sinh bài tập theo hạt giống
- `js/tactics.js` – quân bị đánh, quân treo, đánh đôi, ghim
- `js/puzzle.js` – logic một bài tập (luyện tập / kiểm tra)
- `js/minigame.js` – mini-game đấu với máy
- `js/review.js` – ôn tập lặp lại ngắt quãng
- `js/owl.js` – Giáo sư Cú (SVG)
- `js/sound.js` – âm thanh Web Audio
- `js/app.js`, `css/style.css`, `index.html` – giao diện

## Kiểm tra

```
npm test
```

Chạy kiểm tra luật cờ (perft), kiểm tra mọi bài tập đều giải được và chấm đúng/sai chính xác, luật thắng thua của mini-game và sổ ôn tập.
