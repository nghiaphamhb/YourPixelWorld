---
name: balance
description: Đo và chỉnh cân bằng của game. Dùng khi đổi hoặc thêm yêu thú, công pháp, kỹ năng, tu vi cần, linh khí, thọ nguyên, giá cả, cơ hội đột phá; hoặc khi người dùng thấy game quá dễ, quá khó, phải chờ lâu.
---

# Cân bằng

Không đoán: đo trước khi sửa, sửa xong đo lại, rồi đưa người dùng xem hai bảng số.

## Đo

`npm run balance` in ra trong vài giây:

- **Ngồi thiền**: số phút thật từ tầng 1 tới đại viên mãn, riêng hậu kỳ, và tuổi lúc tới nơi, với từng công pháp ở đồng cỏ và linh địa. Các cảnh giới sau thì đo cả mười tầng.
- **Đấu một con**: máu còn lại và số giây, với từng yêu thú, bậc tu vi và công pháp, khi lao vào chém và khi biết đỡ.
- **Boss** (`npm run balance -- boss`): bốn kiểu chơi, chỉ dùng đòn thường. Mốc ở bậc nên đến: lao vào chém thì chết, chỉ biết đỡ thì ngang ngửa, né mọi vùng đỏ thì thắng. Riêng Bách Độc Thiềm Vương thì đứng lì mà đỡ phải thua, vì vũng độc dồn dưới chân. Trấn Thành Thạch Khôi phải phá trụ nên trận dài hơn, né hết mất chừng 1–2 phút. Hư Không Thú cho đánh nhiều hơn vì hụt là choáng, né hết mất chừng một phút. Vạn Thú Yêu Hoàng là trận khó nhất, đo ở Nguyên Anh tầng 8: chỉ biết đỡ thì ngang ngửa hoặc thua, né được hai phần ba vẫn thua, né hết mất chừng 1,5–3 phút.

- **Tu sĩ qua đường** (`npm run balance -- tu-si`): đấu kiếp tu hơn 1 và 3 bậc, đấu hai hộ vệ cùng lúc, và linh thạch rơi ra. Mốc: một kiếp tu thì biết đỡ là thắng, còn chừng 45% máu trở lên; hai hộ vệ thì lao vào là chết, biết đỡ thì sát nút. Sức đánh và máu ở `rovers.ts`.
- **Treo thưởng** (`npm run balance -- treo-thuong`): ác thú từng loài ở từng bậc, và chuyến hộ tống. Mốc: biết đỡ thì hạ ác thú trong 8–20 giây và còn trên một nửa khí huyết, lao vào thì nguy; hộ tống thì người biết đỡ luôn tới nơi. Sức ác thú ở `BEAST` (`bounties.ts`), bị chặn đường ra sao ở `escort.ts`, loài chặn đường lấy từ `RAIDERS` (`pack.ts`).
- **Đại hội tỷ thí** (`npm run balance -- dai-hoi`, thêm `lk`, `tc`, `kd`, `na` để đo một cảnh giới, bốn lệnh chạy song song được): mỗi kiểu chơi dự 24 kỳ. Mốc: đỡ và né thì vô địch chừng một phần ba, chỉ biết đỡ thì hiếm, lao vào chém thì không. Sức đối thủ ở `TOUGH`, `ROUND_TOUGH` (`tourney.ts`), đòn của thiên kiêu ở `STYLES` (`styles.ts`).
- **Bí cảnh** (`npm run balance -- bi-canh`): một chuyến lên được mấy tầng, mất bao lâu, máu thấp nhất. Mốc: người biết đỡ xong cả ba linh nhãn trong 3 phút và còn từ 35% khí huyết; Luyện Khí tầng 4 lên chừng 4 tầng, Kim Đan và Nguyên Anh chừng 2. Sức đàn giữ ở `GUARDS`, `CHIEF_HITS` (`secretRealm.ts`), loài lấy từ `RAIDERS` (`pack.ts`) dùng chung với trận hộ pháp và hộ tống, nên đổi bảng đó thì đo cả ba.
- **Việc tông môn** (`npm run balance -- tong-mon`): ba việc ở từng bậc. Mốc: người biết đỡ xong từ 9 trên 10 lượt, mỗi việc 40–85 giây. Sức đánh nhẹ tay ở `BITE`, các đợt ở `WAVES` (`duties.ts`).
- **Đại chiến** (`npm run balance -- dai-chien`): trận giữ sơn môn và trận đánh lên, không uống đan. Mốc: biết đỡ thì thắng từ 5 trên 8 trận ở mọi bậc, lao vào hay đứng nhìn thì thua hoặc chết. Số ở đầu `battle.ts`, số người ở `warband.ts`. Chạy `defend` và `assault` song song cho nhanh.
- **Con canh hang** (`npm run balance -- co-duyen`): máu còn lại khi đấu đầu đàn từng hạng. Mốc: người biết đỡ, đã đọc thiên của cảnh giới trước thì từ đầu cảnh giới hợp hạng đã thắng được (hạng 1 Luyện Khí, hạng 2 Trúc Cơ, hạng 3 Kim Đan). Loài ở `KEEPERS` trong `keepers.ts`.
- **Truyền thừa** (`npm run balance -- truyen-thua`): thời gian ngồi thiền từng cảnh giới khi không có và khi có tâm đắc. Mốc: ngắn đi chừng một phần sáu, bản mệnh vẫn kịp lên cấp 3. Số ở `LORE` trong `cultivation.ts`.
- **Đồng đạo** (`npm run balance -- dong-dao`): 400 ván, số người ở mỗi cảnh giới theo năm. Mốc: người đứng đầu thường chậm hơn một Tạp linh căn ngồi suốt ở linh địa (năm 17 đầy Luyện Khí, năm 45 đầy Trúc Cơ) nhưng vượt người ngồi lì ở đồng cỏ; tới năm 160 mới có chừng một Nguyên Anh. Tư chất, cơ hội đột phá, rủi ro ở đầu `peers.ts`.
- **Đòn pháp bảo** (`npm run balance -- phap-bao`): mỗi đòn bằng mấy nhát thường lên một và ba mục tiêu, và đấu ba boss Kim Đan cùng Vạn Thú Yêu Hoàng có dùng phím 4; thêm mã pháp bảo hay mã boss thì chỉ đo thứ đó, đo cả thì lâu nên chạy vài lệnh song song. Mốc: món Kim Đan lên một mục tiêu không hơn Kiếm Vũ cùng cấp bản mệnh quá ba phần mười mỗi phút; chuông thì đánh yếu nhưng còn nhiều máu hơn. Kiểu "né hai phần ba" dao động mạnh vì trận nào cũng khác nhịp, đừng chỉnh số theo một ô.
- **Thú hồn** (`npm run balance -- thu-hon`): sức đánh × sức chịu đòn của Tạp linh căn so với Thiên linh căn cùng bậc. Mốc so với hệ mạnh nhất: chừng 85 lúc chưa khảm, chừng 100 ở Nguyên Anh đủ năm viên cấp 3, chừng 115 nếu chọn đúng hệ khắc. Các phép đo khác đều tính người chưa khảm viên nào.

Người chơi trong phép đo chia đều điểm thuộc tính cho bốn thứ. Thêm `khong-diem` thì đo người chưa cộng điểm nào, `don-diem` thì dồn hết vào Lực đạo rồi Căn cốt, ví dụ `npm run balance -- boss don-diem`.

Phép đo này chỉ dùng đòn thường, đánh từng con (riêng loài có `flock` thì gặp cả đàn), trên đất bằng. Nó không biết bước ra khỏi vệt đỏ, không tính kỹ năng, pháp bảo, đan dược, con đầu đàn, đường đi hay lần đột phá hỏng. Muốn biết những thứ đó thì chơi thật (skill `playtest`).

## Số nằm ở đâu

| Muốn đổi | Chỗ sửa |
|---|---|
| Sức thú hồn, tương khắc, số ổ khảm | `src/sim/beastSouls.ts`; cơ hội rơi ở `soul` trong `SPECIES` |
| Điểm thuộc tính mỗi điểm được bao nhiêu | `PERCENT` trong `src/sim/traits.ts` |
| Tu vi cần mỗi tầng, thọ nguyên, tầm thần thức | `src/sim/cultivation.ts` |
| Ngồi thiền một giây là mấy ngày | `MEDITATION_DAYS_PER_SECOND` trong `src/sim/cultivator.ts` |
| Linh khí từng loại đất | `data/biomes.json`, rồi `npm run build-map` |
| Máu, sát thương, tầm nhìn, đồ rơi của yêu thú | `SPECIES` trong `src/sim/species.ts` |
| Hệ số công pháp, giá và hồi chiêu kỹ năng | `src/sim/techniques.ts` |
| Xuất khiếu, thoát xác, thuấn di | `src/sim/soul.ts` |
| Đòn pháp bảo, tốc độ bay | `src/sim/treasures.ts`; sức đòn ở đầu `src/sim/combat.ts` |
| Cơ hội và cái giá đột phá | `GATES`, `MINOR_REALMS` trong `src/sim/breakthrough.ts` |
| Bậc vừa sức của từng yêu thú, để sóng thần thức tô màu | `stage` trong `src/sim/species.ts` |
| Sức từng viên đan, nhờn thuốc | `TOLERANCES` trong `src/sim/items.ts` |
| Giá mua, giá bán | `src/sim/market.ts` |

## Điều phải giữ

- Ở linh địa thì tới đại viên mãn khi còn trẻ; ngồi lì ở làng thì đã già hoặc chết trước.
- Mua nguyên liệu về luyện rồi bán lại không được có lời.
- Người biết đỡ phải thắng dễ hơn hẳn người lao vào chém.
- Phàm nhân lao vào gấu núi là chết. Yêu thú mới nên thua ở bậc nó nhắm tới, không phải ở mọi bậc.
- Đột phá hỏng thì đau (lùi một tầng, tu vi về 0) nhưng không chết. Chuẩn bị đủ và dùng đan thì bình cảnh nhỏ chừng 90% ở Luyện Khí, giảm dần tới 66% ở Nguyên Anh; không đan thì chừng 60%.
- Tu vi cần không giảm khi lên cảnh giới mới.

## Đã biết

Ngày 2026-12-28, người lao vào chém thắng được từ bậc nào: Thiết Nha Trư từ phàm nhân, Độc Chu tầng 1, Thiết Giáp Giải tầng 3, Phong Ưng tầng 7, Sa Hạt và đàn Huyết Bức đầu Trúc Cơ, Huyễn Hồ cuối Trúc Cơ, Ma Viêm Thú đầu Kim Đan, Lôi Báo đầu Nguyên Anh, Băng Giao cuối Nguyên Anh. Biết đỡ thì thắng sớm hơn chừng một cảnh giới; Sa Hạt và Huyễn Hồ lúc đó hơi dễ so với bậc nhắm tới. Con đầu đàn chưa đo bằng công cụ này.

## Các bước

1. Chạy `npm run balance`, giữ lại kết quả.
2. Mỗi lần chỉ đổi một nhóm số, rồi đo lại.
3. Sửa chữ viết tay đi kèm: `gains`, `costs` của công pháp, `src/ui/guide.ts`, `CLAUDE.md`.
4. Chạy `npm run check`. Test cân bằng báo đỏ thì hỏi người dùng có muốn đổi luật không, đừng lẳng lặng nới test.
5. Đổi lớn thì chơi thật một đoạn.
6. Báo bảng trước và sau, cùng cái giá của thay đổi.
