# Secret Santa – HR + Snow Wolf

Trang bốc thăm Secret Santa chạy trên Cloudflare Workers.

Live: https://secret-santa.iecgames.workers.dev

## Tính năng

- **Tham gia bằng tên:** người chơi chỉ cần nhập tên, không cần danh sách trước. Máy sẽ ghi nhớ, nên lần sau mở trang là vào thẳng.
- **Đổi máy:** một tên chỉ dùng được trên một thiết bị. Người chơi đổi máy thì BTC bấm **Mở khoá** trong trang quản trị.
- **Đếm ngược** đến giờ mở bốc thăm.
- **Màn mở hộp quà** để xem người mình sẽ tặng quà và wishlist của họ.
- **Trang quản trị** (`/#admin`, có mật khẩu): quản lý người tham gia, tạo, đổi tên và xoá team, xếp người vào team bằng tay hoặc chia ngẫu nhiên, đặt giờ mở bốc thăm, tải mã QR.
- **Bốc thăm theo team:** mỗi team bốc thăm riêng và chỉ ghép những người đã gửi wishlist.
- **Thêm người sau khi đã ghép quà** (lệnh quản trị `latejoin`, gửi `name`, `wish`, `team` kèm mật khẩu và `version`): chèn người đó vào sau một người cùng team **chưa mở hộp quà**. A→B thành A→người mới→B, nên không ai đã xem kết quả bị đổi người nhận. Chạy bằng `node scripts/latejoin.mjs "<Họ tên>" "<wishlist>"` (script tự hỏi mật khẩu và team).

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `src/worker.js` | Worker: phục vụ trang tĩnh, API `/api/santa`, lưu dữ liệu trong Durable Object `SantaStore` (giữ mọi phiên bản) |
| `api/santa.js` | Xử lý yêu cầu, thử lại khi ghi trùng phiên bản |
| `lib/game.js` | Luật chơi: đăng ký, wishlist, team, bốc thăm, quản trị |
| `public/` | Giao diện (HTML/CSS/JS thuần) |
| `test.js` | Test bằng `node --test` |

## Chạy và deploy

Cần Node.js 22 trở lên.

```bash
npm install
npm test
echo "ADMIN_PASSWORD=demo" > .dev.vars   # mật khẩu quản trị khi chạy trên máy
npm run dev                              # http://localhost:8787
```

Deploy lên Cloudflare:

```bash
npx wrangler login
npx wrangler secret put ADMIN_PASSWORD
npm run deploy
```

## Giấy phép thư viện

`lib/QRCode` dựa trên QRCode for JavaScript của Kazuhiko Arase (MIT). Xem `lib/LICENSE`.
