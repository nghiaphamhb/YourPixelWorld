# Máy chủ tài khoản

Chạy trên Cloudflare Workers, dữ liệu ở D1. Đăng nhập bằng Google, mỗi người giữ một bản lưu để chơi trên nhiều máy. Chỉ giữ mã Google của người chơi, không giữ email hay mật khẩu.

## Chạy thử trên máy

```
npm run server
npm run dev
```

Mở game, nút **Đăng nhập thử** vào thẳng một tài khoản giả, không cần Google. Nút và đường này chỉ có khi phát triển.

Thử hai máy: chạy `npm run dev -- --host 127.0.0.1 --port 5174` rồi mở `http://localhost:5174` và `http://127.0.0.1:5174`. Trình duyệt coi đó là hai nơi lưu khác nhau.

## Đưa lên mạng lần đầu

1. **Tạo tài khoản Cloudflare** (gói miễn phí), rồi `npx wrangler login`.
2. **Tạo cơ sở dữ liệu:** `npx wrangler d1 create your-pixel-world --location apac`. Chép `database_id` nó in ra vào `server/wrangler.jsonc`.
3. **Tạo mã đăng nhập Google:** ở [Google Cloud Console](https://console.cloud.google.com/auth/clients), tạo project, điền màn hình xin phép (tên game, email liên hệ, trang chủ, trang quyền riêng tư `public/privacy.html`), rồi tạo OAuth client loại *Web application*. Ở *Authorized JavaScript origins* thêm:
   - `https://nghiaphamhb.github.io`
   - `http://localhost` và `http://localhost:5173`, nếu muốn thử Google trên máy

   Không cần *redirect URI* và không dùng tới *client secret*. Chuyển ứng dụng sang trạng thái công khai, nếu không thì chỉ tài khoản thử mới vào được.
4. **Điền Client ID** vào `GOOGLE_CLIENT_ID` trong `server/wrangler.jsonc` và `VITE_GOOGLE_CLIENT_ID` trong `.env`.
5. **Đăng máy chủ:** `npm run server:deploy`. Chép địa chỉ `https://….workers.dev` nó in ra vào `VITE_API_URL` trong `.env.production`, không có dấu `/` ở cuối.
6. Đẩy lên `main` để đăng lại game.

`database_id`, Client ID và địa chỉ máy chủ không phải bí mật, đưa vào git được. Khi `.env.production` còn trống thì bản đăng không hiện phần đăng nhập.

Các lần sau chỉ cần `npm run server:deploy`; lệnh này tự chạy file mới trong `migrations/`. Đừng sửa file migration đã đăng, hãy thêm file mới.

## Bảng xếp hạng

Máy chủ dùng bảng tu vi trong `src/sim/cultivation.ts` để loại số liệu không thể có, nên **đổi `STAGES` thì phải đăng lại máy chủ**, nếu không người ở bậc mới không lên bảng được. Số liệu vẫn do trình duyệt gửi, người cố tình sửa bản lưu thì không chặn được. Gỡ một cái tên không phù hợp:

```
npx wrangler d1 execute DB --remote -c server/wrangler.jsonc --command "UPDATE users SET listed = 0 WHERE id IN (SELECT user_id FROM ranks WHERE name = 'TÊN'); DELETE FROM ranks WHERE name = 'TÊN'"
```

## Đường gọi

| Đường | Việc |
|---|---|
| `POST /login` | Nhận chứng nhận của Google, trả chìa khoá phiên (180 ngày) |
| `GET /save` | Đọc bản lưu và số thứ tự |
| `PUT /save?base=N` | Ghi; 409 nếu máy khác đã ghi sau bản N |
| `DELETE /save?base=N` | Nhân vật chết hoặc bị bỏ |
| `GET /ranks` | Mười người đứng đầu, ai cũng xem được; có chìa khoá thì thêm chỗ của mình |
| `PUT /rank` | Cập nhật tên, tu vi, tuổi; `join: true` là bật hiện tên |
| `DELETE /rank` | Tắt hiện tên |
| `POST /logout` | Huỷ phiên này |
