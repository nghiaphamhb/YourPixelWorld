# YourPixelWorld

Game nhập vai tu tiên, góc nhìn pixel từ trên xuống kiểu WorldBox, trên **một bản đồ cố định duy nhất**. Người chơi là một phàm nhân linh căn kém, sống sót nhờ thận trọng.

Trả lời người dùng bằng tiếng Việt. Chữ trong game và chú thích trong code là tiếng Việt; tên biến, hàm, file là tiếng Anh.

## Hiện có gì

Xem bản đồ (kéo, zoom, chọn địa danh, bản đồ nhỏ), một nhân vật đi bộ tới chỗ được nhấp, và sương mù che nơi chưa đi tới. Tải lại trang là sương phủ lại từ đầu vì chưa lưu. Chưa có tu luyện, chiến đấu, NPC hay lưu game.

Dự định cho MVP: từ Luyện Khí tới Trúc Cơ, thọ nguyên có hạn, NPC tự tu luyện. Kiểu chiến đấu chưa chốt; hỏi người dùng trước khi làm.

## Lệnh

- `npm run dev`: chạy game ở http://localhost:5173
- `npm run check`: kiểm tra kiểu và chạy test. Chạy trước khi báo xong.
- `npm run build-map`: sinh lại `public/map/` từ `data/`
- `npm run view-map -- <mã địa danh | x,y> [rộng]`: xuất ảnh mặt đất chi tiết vào `.preview/`; không có tham số thì ra toàn cảnh
- `npm run view-sprites`: xuất ảnh mọi hình pixel vào `.preview/`

Node 24 chạy thẳng file `.ts`, nên import phải ghi đuôi `.ts` và không dùng `enum`, `namespace` hay parameter property.

## Cấu trúc

- `data/`: thiết kế thế giới (địa hình, địa danh, vùng, loại đất). Sửa bản đồ bắt đầu từ đây.
- `tools/build-map/`: biến `data/` thành ảnh và dữ liệu. Chỉ chạy lúc phát triển.
- `public/map/`: **file sinh ra, không sửa tay**. Có đưa vào git.
- `src/world/`: dữ liệu bản đồ lúc chạy, bố trí nhà cửa (`buildings.ts`)
- `src/sim/`: luật chơi; hiện có tìm đường (`navigator.ts`), đi bộ (`character.ts`), khám phá (`exploration.ts`)
- `src/render/`: vẽ bằng PixiJS và khung nhìn
- `src/render/detail/`: vẽ mặt đất chi tiết từng ô, chạy trong luồng nền; không import `pixi.js` hay dùng DOM
- `src/input/`: chuột, cảm ứng, bàn phím
- `src/ui/`: các bảng HTML
- `src/main.ts`: nơi duy nhất nối các phần lại

## Quy tắc

- Luật chơi đặt trong `src/sim/`. `src/sim/` và `src/world/` không import `render/`, `ui/`, `input/` hay `pixi.js`, để chạy được không cần màn hình.
- `src/` không import `tools/`.
- **Hai hệ toạ độ.** Bản thiết kế 2000×1250 ô dùng trong `data/` và `public/map/`. Thế giới 16000×10000 pixel (`DETAIL` = 8) dùng trong game. `WorldMap` là nơi duy nhất đổi giữa hai bên.
- **Mặt đất chi tiết không lưu thành file.** `ChunkLayer` xin luồng nền vẽ các ô 256×256 quanh khung nhìn, chỉ ở phần đã khám phá, và bỏ ô ở xa. Zoom dưới 0.5 chỉ dùng `overview.png`.
- **Tỉ lệ lấy người làm thước**: người cao 14 pixel, nên 1 mét chừng 8 pixel. Mọi hình mới phải theo thước này.
- Không để lộ thứ chưa khám phá: địa danh, danh sách "Xem", tên vùng đất đều phải qua `Exploration`. Riêng tên vùng lớn vẫn hiện trên sương để người chơi biết hướng.
- Hình một pixel chỉ được phụ thuộc vào bản đồ và toạ độ (dùng `hash2`, không dùng `random`), nếu không các ô ghép lại sẽ lệch. `tests/detail.test.ts` kiểm tra điều này.
- Nhân vật vẽ trên cùng, rồi tự làm mờ những pixel bị vật thể phía trước che, dựa vào `depth` của ô (`ChunkLayer.isCovered`). Không cần xếp lớp theo y.
- Đi bộ được ở đâu, nhanh hay chậm là do `moveCost` trong `data/biomes.json`; 0 là không đi được. Nhà, tường, giếng chặn đường (`solidParts`); cây thì không.
- Cảm hứng từ thể loại tu tiên, nhưng **không dùng tên riêng của Phàm nhân tu tiên hay truyện khác** (nhân vật, môn phái, địa danh, pháp bảo). Từ chung như Luyện Khí, Trúc Cơ, linh căn thì dùng được.
- Không chép code hay hình từ dự án không có giấy phép rõ ràng.
