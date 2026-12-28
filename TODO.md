# Việc còn lại

Ghi ngày 2026-12-29. Làm xong mục nào thì xoá mục đó, và sửa phần "Chưa có" trong `CLAUDE.md`.

## 1. Ý tưởng cảnh vật chưa duyệt

Đứng gần cột chỉ đường thì thấy tên hai nơi nó chỉ (chỉ nơi đã khám phá). Hang, bia, mộ mới chỉ để nhìn.

## 2. NPC tự tu luyện

Phần còn thiếu của MVP. Chưa có thiết kế, cần đề xuất trước.

## 3. Công pháp theo cảnh giới

Pháp bảo đã có ba lựa chọn cho mỗi cảnh giới Trúc Cơ, Kim Đan, Nguyên Anh. Công pháp cũng chia như vậy, chưa thiết kế.

## 4. Thú hồn, khảm vào pháp bảo

Đã duyệt, làm sau điểm thuộc tính. Yêu thú có hệ và rơi thú hồn hệ đó, đầu đàn chắc chắn rơi. Mỗi hệ một loài dễ và một loài khó: Kim (Thiết Nha Trư, Lôi Báo), Mộc (Rắn độc, Phong Ưng), Thuỷ (Thiết Giáp Giải, Băng Giao), Hoả (Huyết Bức, Ma Viêm Thú), Thổ (Gấu núi, Sa Hạt).

- Ba viên cùng hệ cùng cấp luyện thành một viên cấp cao hơn, tối đa cấp 3, ở bảng phím L.
- Mỗi pháp bảo có bộ thú hồn riêng, mỗi hệ một viên, chỉ món đang cầm có tác dụng. Tháo ra không mất, dung luyện thì đi theo.
- Cấp 3: Kim đòn pháp bảo +8%, Mộc hồi khí huyết +20%, Thuỷ linh lực +10%, Hoả sức đánh +8%, Thổ khí huyết +8%.
- Thiên linh căn khảm một viên đúng hệ, sức gấp đôi, đòn đánh mang hệ của mình. Tạp linh căn khảm 2, 3, 5 viên theo Trúc Cơ, Kim Đan, Nguyên Anh, đòn đánh theo viên làm chủ; đủ năm hệ thì sức đánh +10%, sát thương phải chịu −5%. Mục tiêu: Tạp linh căn yếu lúc đầu, tới Nguyên Anh thì hơn.
- Đánh trúng hệ mình khắc thì +15% sát thương.
- Đổi tên "hồn thú" của Vạn Thú Yêu Hoàng thành "bóng thú" cho khỏi lẫn.

Các con số mới tính trên giấy, phải đo lại.

## 5. Cần người chơi thử

- Điểm thuộc tính: có thứ nào ai cũng dồn vào không, Thân pháp 20 điểm (nhanh hơn 15%) có làm né boss quá dễ không. Boss từ Ma Uyên Cự Viên trở lên và tu sĩ qua đường đã tăng sức theo, mới chỉ đo bằng máy.
- Độ khó của Huyết Nguyệt Lang Vương, Bách Độc Thiềm Vương, Ma Uyên Cự Viên, Trấn Thành Thạch Khôi, Hư Không Thú và Vạn Thú Yêu Hoàng mới chỉ đo bằng máy (`npm run balance -- boss`).
- Ba pháp bảo Kim Đan: sức đòn, giá 900 linh thạch, cơ hội boss rơi một phần ba. Mới chỉ đo bằng máy (`npm run balance -- phap-bao`).
- Ba pháp bảo Nguyên Anh: sức đòn, giá 2700 linh thạch, lái chùm sáng bằng chuột và bằng ngón tay, mức chậm trong tranh.
- Đột phá hỏng lùi một tầng, và mức nhờn thuốc: có quá đau không. Cơ hội mới chỉ tính theo công thức.
- Đoạt xá: 14 giây có đủ để đuổi kịp một người không, bậc lợi nhất (hơn 3 bậc) có quá hời không.
- Đấu giá: giá thắng thường quanh 1,1 lần giá trị, thử xem có quá đắt hay quá dễ không.
- Thuấn di 60 mét có làm Vạn Thú Yêu Hoàng quá dễ né không.
- Thiên Khung Bảng: NPC lên tầng có quá nhanh so với người chơi không (`server/src/npcs.ts`).
- Sóng thần thức: ở Kim Đan làm choáng cả đàn 1 giây có quá mạnh không, dấu có rối mắt lúc zoom xa không.
- Cuồng Huyết Đan, Kim Cương Đan có làm boss quá dễ không. Chưa đo bằng máy.
- Tu sĩ qua đường: kiếp tu, hộ vệ, người truy sát có quá mạnh không, sát nghiệp tan có quá nhanh hay quá chậm không. Sức đấu mới chỉ đo bằng máy (`npm run balance -- tu-si`).

## Để sau MVP

Gia nhập tông môn, đường tu luyện sau Nguyên Anh.
