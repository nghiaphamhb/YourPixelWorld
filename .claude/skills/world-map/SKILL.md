---
name: world-map
description: Sửa bản đồ thế giới cố định của game. Dùng khi thêm, dời, đổi tên địa danh; đổi địa hình, núi, sông, khí hậu, đường, vùng; hoặc khi test báo public/map/ không khớp data/.
---

# Sửa bản đồ thế giới

Bản thiết kế rộng 2000×1250 ô, gốc (0,0) ở góc trên bên trái, y tăng xuống dưới. Mọi số trong `data/` tính theo ô này; vào game mỗi ô thành 16×16 pixel (khoảng 2 mét, thế giới rộng 4 × 2,5 km) và có thêm chi tiết. Không sửa tay `public/map/`.

## Sửa ở đâu

| Muốn đổi | File |
|---|---|
| Địa danh | `data/sites.json` |
| Tên vùng lớn | `data/regions.json` |
| Đất liền, đảo, núi, khí hậu, núi lửa, linh địa, rừng máu, đường | `data/map-design.json` |
| Tên, màu, độ cao, độ khó đi (`moveCost`), linh khí (`qi`) của loại đất | `data/biomes.json` |
| Nhà nào đứng đâu trong làng, thành, tông môn | `src/world/buildings.ts`; nơi có khuôn viên riêng thì `src/world/estates.ts` |
| Cảnh vật ven đường, phế tích, hang, mộ | `SPOTS` trong `src/world/scenery.ts`, cũng theo ô thiết kế |
| Hình cây, nhà | skill `pixel-art` |

- `land`: hình elip, bờ biển tự răng cưa. `mountains`: đường gấp khúc, `width` là độ dày dãy núi.
- `climate`: điểm khí hậu kéo vùng quanh nó. `temperature` dưới 0.17 là băng, trên 0.8 là nóng. `wetness` thấp là khô, cao là rừng rồi đầm lầy.
- Đường: `leave`, `arrive` là độ lệch so với tâm địa danh (ô thiết kế) để đường tới cổng, không xuyên qua sân; `bend` nhân vào độ cong, số âm là cong ngược lại.
- Địa danh cần bố cục riêng thì thêm vào `ESTATES` trong `src/world/estates.ts`, và thêm những chỗ phải tới được vào `SPOTS` trong `tests/walking.test.ts`. Nhà rơi xuống sông thì bị bỏ; đặt `"dry": true` cho địa danh trong `sites.json` thì sông chảy vòng quanh khuôn viên, sông ở vùng khác không đổi.
- `type` của địa danh: `village`, `sect`, `city`, `ruin`, `port`. `port` phải ở bãi cát có biển ngay phía nam.
- Làng, tông môn và thành cần khoảng đất trống không có sông; bản build tự dời tới chỗ hợp lệ gần nhất.
- Sông tự sinh theo địa hình, không đặt tay được, chỉ bắt tránh khuôn viên được bằng `dry`.
- Tường thành tự chừa lối ở chỗ có đường chạy qua.
- Biển và dung nham chặn đường đi bộ. Địa danh trên đất liền phải đi bộ tới được từ Làng Thanh Thạch; `tests/walking.test.ts` kiểm tra vài nơi chính.

## Lưu ý

- **Thêm mục mới vào cuối `sites.json` và `biomes.json`.** Thứ tự địa danh ảnh hưởng độ cong của đường; thứ tự loại đất là số hiệu trong `biomes.bin`.
- Đổi `land`, `mountains`, `climate` hay `seed` có thể làm sông và cây đổi trên cả bản đồ. Báo người dùng trước nếu họ chỉ muốn sửa một chỗ.
- Địa danh mới cần `id` không dấu, nối bằng gạch ngang, và tên tự đặt (quy tắc bản quyền trong CLAUDE.md).

- Đổi `qi` là đổi tốc độ tu luyện; đo lại theo skill `balance`.

## Các bước

1. Trước khi sửa, chạy `npm run view-map -- x,y` để xem chỗ định đặt.
2. Sửa `data/`.
3. Chạy `npm run build-map`. Đọc dòng "dời N px": trên khoảng 30 px nghĩa là toạ độ chọn chưa hợp, nên chọn lại.
4. Chạy `npm run view-map -- <id>` cho từng chỗ đã sửa, và `npm run view-map` nếu đổi địa hình. **Mở ảnh ra xem**: nhà có đè lên sông không, đường có hợp lý không, tên có đúng vùng không.
5. Chạy `npm run check`.
6. Báo đã đổi gì, kèm ảnh nếu thay đổi nhìn thấy được.
