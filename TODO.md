# Việc còn lại

Ghi ngày 2026-12-31. Làm xong mục nào thì xoá mục đó, và sửa phần "Chưa có" trong `CLAUDE.md`.

## 1. Ý tưởng cảnh vật chưa duyệt

Đứng gần cột chỉ đường thì thấy tên hai nơi nó chỉ (chỉ nơi đã khám phá). Hang, bia, mộ mới chỉ để nhìn.

## 2. Ân oán với đồng đạo

Đã duyệt ý, để làm sau khi chơi thử phần đồng đạo: cho đan lúc họ kẹt bình cảnh thì họ nhớ ơn; đánh mà để họ chạy thoát thì họ ghi thù, mạnh hơn mình thì tìm tới.

## 3. Công pháp theo cảnh giới

Khung và ba thiên Trúc Cơ đã xong. Còn sáu thiên dưới đây, hướng đã duyệt, số chưa đo. Cùng luật: mỗi cảnh giới đọc một thiên, không đổi tốc độ tu luyện, mỗi thiên mạnh thêm chừng 15%. Làm xong thì đo lại boss từ Ma Uyên Cự Viên trở lên.

Kim Đan:
- Kiếm Ấn Quyết: mỗi đòn trúng để lại một kiếm ấn, đủ 5 thì nổ; Dẫn Bạo nổ mọi ấn ngay. Sức chém −10%.
- Huyết Luyện Công: hút 6% sát thương thành khí huyết; Nhiên Huyết đốt 25% khí huyết, sức đánh +40% trong 10 giây, không dùng cùng Cuồng Huyết Đan. Tự hồi khí huyết chậm một nửa.
- Khôi Lỗi Thuật: linh lực hồi nhanh hơn 20%; Triệu Khôi gọi khôi lỗi 15 giây, vừa đánh vừa dụ địch. Khí huyết −10%.

Nguyên Anh:
- Pháp Tướng Công: sức đánh +8%; Pháp Tướng hiện 12 giây, chém lại mỗi nhát trên vùng rộng. Kỹ năng khác tốn thêm 20% linh lực.
- Bất Diệt Thể: đòn chí mạng chừa lại 1 khí huyết, 3 phút một lần, xét trước thoát xác; Niết Bàn đứng yên 3 giây không mất máu, hồi 40%. Sức đánh −10%.
- Thần Niệm Quyết: thần thức hồi nhanh hơn 50%; Thần Niệm Trảm chém mọi kẻ còn dấu quét, không trượt, tốn thêm thần thức. Linh lực tối đa −15%.

## 4. Cần người chơi thử

- Ba thiên Trúc Cơ: thiên nào cũng đáng chọn không, đỡ chuẩn (0,3 giây) có dễ quá không, Vân Tung có dễ đáp vào vùng đỏ không. Đo bằng máy (`npm run balance -- cong-phap`) thì Bàn Thạch Công lợi nhất với người hay đỡ, Liệt Phong Kiếm Quyết đánh nhanh nhất nhưng chịu đòn kém, Du Vân Bộ chỉ hơn khi né giỏi.
- Điểm thuộc tính: có thứ nào ai cũng dồn vào không, Thân pháp 20 điểm (nhanh hơn 15%) có làm né boss quá dễ không. Boss từ Ma Uyên Cự Viên trở lên và tu sĩ qua đường đã tăng sức theo, mới chỉ đo bằng máy.
- Thú hồn: săn đủ viên có quá lâu không (một viên cấp 3 bằng 9 viên cấp 1), khảm đủ rồi thì boss có thành quá dễ không, vì sức boss đo với người chưa khảm. Đổi viên làm chủ giữa trận có tiện không.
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
- Đồng đạo: có đủ hay gặp lại người quen không (một phần tư tán tu, `PEER_SHARE`), tin đồn có quá thưa hay quá dày không, họ lên tầng có quá nhanh không. Mới chỉ đo bằng máy (`npm run balance -- dong-dao`).
- Tu sĩ qua đường: kiếp tu, hộ vệ, người truy sát có quá mạnh không, sát nghiệp tan có quá nhanh hay quá chậm không. Sức đấu mới chỉ đo bằng máy (`npm run balance -- tu-si`).

## Để sau MVP

Gia nhập tông môn, đường tu luyện sau Nguyên Anh.
