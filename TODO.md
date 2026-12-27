# Việc còn lại

Ghi ngày 2026-12-28. Làm xong mục nào thì xoá mục đó, và sửa phần "Chưa có" trong `CLAUDE.md`.

## 1. Tu sĩ qua đường (ý tưởng đã duyệt, nên làm trước)

Tu sĩ đi theo đường lớn giữa các địa danh, thỉnh thoảng dừng nghỉ hoặc ngồi thiền ở linh địa. Chỉ thấy họ trong tầm thần thức, như yêu thú.

| Loại | Khi gặp người chơi | Khi bị đánh | Đợt |
|---|---|---|---|
| Tán tu | Đi ngang, có thể nói một câu | Đánh trả, yếu máu thì chạy | 1 |
| Kiếp tu | Thấy mình mạnh hơn thì chặn đường cướp | Đánh tới cùng | 1 |
| Cao nhân | Lờ đi | Phản đòn rất nặng | 1 |
| Thương nhân | Không gây sự, mang nhiều đồ | Bỏ chạy, hộ vệ đánh thay | 2 |

- Kiếp tu hô một câu rồi mới ra tay: kịp chạy, liễm tức, đánh, hoặc nộp linh thạch để được tha.
- Họ đánh giống người chơi: chém, đỡ, né, phóng kiếm.
- Nhấp vào thấy tên và cảnh giới; ai cao hơn nhiều thì chỉ hiện "không nhìn thấu".
- Rơi linh thạch, đan dược, linh thảo.
- Gần làng và phường thị không ai ra tay.
- Đợt 2 thêm sát nghiệp: giết người vô tội thì tăng, kéo kiếp tu và người truy sát tới. Giết kiếp tu thì không tăng.

## 2. Bốn boss còn lại

Luật chung: đòn nào cũng báo vùng trên đất, đổi cách đánh ở nửa máu, chạy được nhưng nó hồi đầy máu, hạ lần đầu có thưởng vĩnh viễn nhỏ, không bắt buộc để đột phá. Cách thêm boss ở `CLAUDE.md`.

| Boss | Ở đâu | Cảnh giới | Điểm riêng |
|---|---|---|---|
| Ma Uyên Cự Viên | Ma Uyên | Kim Đan sơ kỳ | Dậm đất tạo vòng lửa, phải nhảy qua |
| Trấn Thành Thạch Khôi | Cổ thành Lâu Sa | Kim Đan trung kỳ | Phải phá các trụ trận mới gây được sát thương |
| Hư Không Thú | Cổ trận truyền tống | Kim Đan hậu kỳ | Dịch chuyển, mở khe nứt trên sân |
| Vạn Thú Yêu Hoàng | Đảo Vạn Thú | Nguyên Anh | Ba giai đoạn, trận khó nhất bản này |

Hình mẫu đã duyệt nằm ở `.preview/yeu-thu/boss.ts` (ảnh `canh-*.png` cùng thư mục). Thư mục này không đưa vào git, chỉ có trên máy đã vẽ.

Đã xem trước cho Ma Uyên Cự Viên, chưa viết code:

- Ma thổ phía tây cổng Ma Uyên đi nhanh như đất bằng và rộng, không cần lót đất. Chỗ nằm lệch (-340, -140) so với tâm địa danh thì chỉ mất một tổ Ma Viêm Thú.
- Vòng lửa: vòng rỗng lan ra từ chỗ dậm, nhanh hơn người đi bộ, nhảy đúng lúc thì qua. `Omen` hiện chưa có vòng rỗng. Nhảy kéo dài 0,5 giây rồi phải nghỉ 0,4 giây, nên các vòng phải cách nhau đủ xa.
- Người ở Kim Đan bay được; bay thì boss thôi đuổi và hồi máu, giống hai boss đang có.

## 3. Cảnh vật cho bản đồ bớt trống (chưa duyệt chi tiết)

- Ven đường: cột chỉ đường, miếu nhỏ, đình nghỉ chân, cầu gỗ, xe hàng hỏng, lửa trại.
- Ngoài hoang dã: phế tích, bia đá cổ, mộ tu sĩ, hang động, cây cổ thụ. Bước đầu chỉ để nhìn.
- Làng và phường thị: thêm ruộng, hàng rào, sào phơi, sạp hàng, dân làng đi lại.
- Giữ nguyên địa hình và tổ yêu thú, để bản lưu cũ không bị lệch.

## 4. NPC tự tu luyện

Phần còn thiếu của MVP. Chưa có thiết kế, cần đề xuất trước.

## 5. Cần người chơi thử

- Độ khó của Huyết Nguyệt Lang Vương và Bách Độc Thiềm Vương mới chỉ đo bằng máy (`npm run balance -- boss`).

## Để sau MVP

Gia nhập tông môn, đoạt xá, đường tu luyện sau Nguyên Anh.
