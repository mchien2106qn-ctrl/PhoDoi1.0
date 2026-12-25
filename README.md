# City of Life: game giả lập cuộc sống 2D

## Chạy
Cần Node.js 22.13 trở lên (dùng SQLite có sẵn, không cần `npm install`).

    ADMIN_PASS=MatKhauManh123 node server.js

Windows PowerShell: `$env:ADMIN_PASS="MatKhauManh123"; node server.js`

Mở http://localhost:3000. Tài khoản quản trị là `admin`. Nếu không đặt `ADMIN_PASS`, mật khẩu ngẫu nhiên được in ra ở lần chạy đầu.
Dữ liệu nằm trong `game.db`. Xóa các file `game.db*` để làm lại từ đầu.

## Cách chơi
1. Đăng ký (giải captcha), đặt tên, mở Fanpage, chờ 10 giây, nhận quà.
2. Đi bằng phím mũi tên, WASD hoặc chạm vào bản đồ. Đứng trước cửa nhà nào thì mở mục đó. Cũng có thể dùng các nút phía trên.
3. Trung tâm nhiệm vụ để nhận nghề. Dân văn phòng sau đó vào Công ty Sao Mai ngồi máy tính.
4. Mỗi nghề cần đồ nghề mua ở Chợ Đồ Nghề. Mỗi công đoạn trừ 1 độ bền; về 0 thì vỡ, phải mua mới, ca dở được giữ lại.
5. Túi đồ chứa đồ đã mua. Người chơi chỉ đăng bán đồ trong túi, không đăng được hàng ngoài túi.
6. Chợ Kín (góc đông bắc bản đồ) bán ảnh, video, âm thanh bằng link, có mô tả.

## Quản trị
Vào "Quản trị", mở từng bảng:
- `users`: sửa tên, số dư, xóa tài khoản.
- `settings`: `fee_moto`, `fee_car`, `fee_short`, `fanpage` (hãy đổi thành link Fanpage thật).
- `jobs`, `vehicles`: sửa, xóa. Đặt `active=0` để ngừng bán xe mà người đã mua vẫn giữ; "Xóa" sẽ thu hồi xe.
- `stocks`: sửa giá.
- `listings` (Chợ Kín): thêm, sửa, xóa; đặt `status=removed` để gỡ tin.
- `products` (Chợ Đồ Nghề): sửa, xóa sản phẩm, đặt giá, độ bền và nghề dùng.

## File
`server.js` (máy chủ), `index.html` (trang, kiểu), `app.js` (giao diện, bản đồ), `art.js` (đồ hoạ), `work.js` (hoạt ảnh làm việc). Để tất cả cùng một thư mục.

## Cơ chế chống lỗi
- Mỗi hành động chạy trong một transaction, lỗi giữa chừng thì hoàn tác.
- Mọi thao tác ghi có idempotency key, gửi lại không bị trừ tiền hai lần.
- Ràng buộc số dư không âm; số tiền phải là số nguyên trong giới hạn.
- Mua xe, mua tin, mở STK ngắn bị từ chối nếu giá vừa đổi.
- Captcha dùng một lần, hết hạn sau 120 giây. Đăng nhập và đăng ký giới hạn 15 lần mỗi phút theo IP.
- Mật khẩu băm bằng scrypt, quyền admin được kiểm tra ở backend.
- Worker chạy mỗi 3 giây: hết hạn tin, trả lương, đổi giá cổ phiếu.

## Quy ước và giới hạn
- Mỗi người có một ví VND; STK là địa chỉ nhận tiền.
- Thời hạn tin đăng từ 60 đến 86400 giây.
- Game không thể kiểm chứng việc follow Facebook thật, chỉ kiểm tra thời gian chờ.
- Lương trả một lần mỗi chu kỳ, không cộng dồn thời gian server tắt.
- Khi đưa lên mạng, cần đặt sau reverse proxy có HTTPS (lúc đó giới hạn theo IP cần cấu hình ở proxy).
