---
name: pixel-art
description: Vẽ hoặc sửa hình pixel của game, gồm cây, nhà, địa danh, nhân vật, yêu thú, vật phẩm. Dùng khi thêm hình mới, đổi màu, hoặc khi hình trông lệch phong cách.
---

# Hình pixel

Hình được viết bằng code, không có file ảnh rời. Có hai bộ:

- **Xem gần** (thứ người chơi nhìn nhiều nhất): cây ở `src/render/detail/plants.ts`, nhà ở `src/render/detail/buildingStamps.ts`, cảnh ven đường ở `roadsideStamps.ts`, phế tích, bia, mộ, hang và cây cổ thụ ở `wildStamps.ts`, ruộng vườn, hàng rào, sạp hàng ở `townStamps.ts` (màu và mái ngói dùng chung ở `buildingParts.ts`), cỏ hoa sỏi và mặt đất ở `src/render/detail/painter.ts`, người ở `src/render/figure.ts` (khung) và `src/render/people.ts` (ai trông thế nào).
- **Toàn cảnh** (ảnh thu nhỏ khi zoom xa): `tools/build-map/sprites.ts`. Mỗi pixel ở đây bằng 16×16 pixel xem gần, nên chỉ cần gợi hình.

Thêm một loại cây hay nhà mới thì thêm vào cả hai bộ, cùng tông màu.

## Phong cách chung

- Một pixel hình bằng một pixel bản đồ. Không phóng to, không xoay, không làm mờ, không có pixel nửa trong suốt.
- Ánh sáng từ **trên bên trái**: phần sáng ở trên trái, phần tối ở dưới phải, bóng đổ sang phải ở hàng chân.
- Mỗi chất liệu 2 màu gốc, sáng và tối cùng tông; dùng `tint` để có thêm sắc độ. Nhà, cây, đồ vật không viền đen; riêng người có viền tối cùng tông, khung tự vẽ.
- Hình phải nổi trên nền. Màu nền nằm ở `data/biomes.json`.
- Toạ độ (x, y) của hình là **chân**, giữa hàng dưới cùng.

## Kích thước khi xem gần (pixel)

**Thước đo: 1 mét chừng 8 pixel.** Cột cuối so với một người thật cao 14 pixel. Người trong game vẽ đầu to nên cao 19–26 pixel, đừng lấy cỡ đó mà phóng nhà hay cây.

| Loại | Rộng × cao | So với người |
|---|---|---|
| Đá nhỏ, bụi | 15–25 × 10–15 | tới vai |
| Cửa ra vào | 18 × 21 | cao hơn đầu |
| Nhà một tầng | 82–110 × 62, chân rộng 56–84 | 4 lần |
| Tường thành | cao 34 | 2,5 lần |
| Cây thường | 49–69 × 62–96 | 4–7 lần |
| Thông, tre | 39–41 × 80 | 6 lần |
| Cổng, cửa cấm địa | 96–122 × 84–108 | 6–8 lần |
| Tháp tông môn | 118 × 168 | 12 lần |
| Lạc Chuỳ Lâu | 146 × 222 | 16 lần |
| Yêu thú đang có | rắn 37 × 19, sói 36 × 27, gấu 47 × 29, Ma Viêm Thú 59 × 43, Băng Giao 82 × 53 | loài yếu tới ngực hay tới vai, loài mạnh thì to hơn người |

## Màu đã dùng

Tường `ead9b2`, cửa và gỗ `4b3122`, thân cây `5c3e2a`, mái thường `8c4a35` `9c4a35` `5d6a78`, mái tông môn `2f6f6a`, tháp `c9513d`, vàng `ffd25e`, áo lam `5f7fd6` `3a4f9e`, da `f3c9a0` `d39c74`, linh khí tà `a04be0` `e6b8ff`, đá `5a5560`. Dùng lại trước khi thêm màu mới.

Màu có nghĩa: xanh ngọc là tông môn, tím là nguy hiểm và cấm địa, vàng là quý. Giữ nhất quán.

## Cách thêm

- **Cây**: viết một hàm trong `plants.ts` trả về `Stamp` theo màu và seed (mỗi loại có 4 biến thể), thêm vào `SHAPES`, rồi khai báo tỉ lệ và mật độ theo vùng đất trong `FLORA`. Mật độ trên 0.5 thì che gần kín đất.
- **Nhà, đồ vật**: thêm loại vào `BuildingKind`, đặt vị trí trong `siteLayout` (`src/world/buildings.ts`), vẽ trong `buildingStamps.ts`. Chân nhà `w` × `d` là phần chặn đường; chừa khe ít nhất 32 pixel để người đi lọt. Giữa địa danh phải trống.
- **Cảnh vật ngoài địa danh**: cũng là một loại trong `BuildingKind`, nhưng đặt bằng `LAYOUTS` và `SPOTS` trong `src/world/scenery.ts`; chạy `tests/scenery.test.ts` để biết chỗ đặt có đè lên tổ hay linh thảo không.
- **Cỏ, hoa, sỏi**: thêm mảng chuỗi vào `DECALS`, mỗi ký tự một màu, `.` là trong suốt.
- **Pháp bảo**: `src/render/treasureSprites.ts`, nằm ngang, rộng 20–22; `deck` là hàng bàn chân chạm vào.
- **Trang bị**: trong `src/render/itemSprites.ts`, ghép từ ba khung `ARMOUR`, `JADE`, `RING` bằng `gear()`; thần khí có thêm bốn đốm vàng ở góc.
- **Linh thú**: không vẽ riêng, `petSprite` vẽ lại yêu thú ở cỡ `PET_SIZES` và nhuộm theo `PET_TINTS`.
- **Linh thảo**: `src/render/herbSprites.ts`, 7–9 × 8, game tự thêm viền sáng nhạt.
- **Người**: thêm một `Spec` vào `PEOPLE` (`people.ts`; tu sĩ qua đường thì vào `ROVERS`, để trống màu áo `c` nếu áo đổi theo người): kiểu tóc, mũ, áo, màu, đồ cầm tay, đồ đeo lưng. Cần kiểu tóc hay món đồ chưa có thì thêm vào `figure.ts`; thân người ở cột 7–19, đồ cầm tay từ cột 20. Đủ bảy dáng tự sinh ra. Nguyên anh và cọc gỗ ở `characterSprites.ts`. **Yêu thú**: vẽ bằng hàm trong `src/render/beasts/` (`brush.ts` là cọ, `rig.ts` là khung bốn chân, `furred.ts` loài có lông, `crawlers.ts` các loài còn lại), nối vào `src/render/beastSprites.ts`. Mỗi loài bảy dáng: đứng, ba dáng bước, lấy đà, ra đòn, ngã; quay sang phải, các dáng cùng kích thước. Đầu đàn vẽ lại ở cỡ 1,25 và nhuộm theo `CHIEF_TINTS`. Chúng nằm ở lớp giữa trong `mapView.ts`, không vẽ vào ảnh bản đồ.
- Cây rộng hơn 54 pixel mỗi bên (kể cả bóng) hoặc cao hơn 110 thì tăng `MAX_SIDE`, `MAX_TALL` trong `painter.ts`.
- Dùng `hash2` theo toạ độ thay cho số ngẫu nhiên, để các ô ghép khít nhau.

## Các bước

1. Sửa hình.
2. Chạy `npm run view-sprites` và **mở `.preview/sprites.png` ra xem**. Sửa đến khi nhận ra được hình mà không cần chú thích.
3. Chạy `npm run view-map -- <mã địa danh>` rồi mở ảnh để xem trên nền thật. Chỉ sửa bộ toàn cảnh hoặc `data/` mới cần `npm run build-map`.
4. Chạy `npm run check`, rồi cho người dùng xem ảnh.
