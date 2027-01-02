---
name: playtest
description: Mở game thật trong trình duyệt để thử và chụp màn hình. Dùng sau khi sửa src/ hoặc bản đồ, khi người dùng báo lỗi hiển thị hay điều khiển, hoặc khi cần đo độ mượt.
---

# Chơi thử

Test tự động không nhìn thấy màn hình. Chỉ nói "đã chạy tốt" sau khi đã mở game và xem ảnh chụp.

## Mở game

- Nếu cổng 5173 đã có server của người dùng: mở thẳng http://localhost:5173 và không tắt server đó.
- Có trình duyệt trong app: `preview_start` với tên `game` (cấu hình ở `.claude/launch.json`).
- Không có: chạy `npm run dev` ở nền, rồi nhờ người dùng mở http://localhost:5173.

Bản dev có biến `window.game` gồm `{ app, sounds, mood, camera, map, mapView, chunks, exploration, player, sense, me, combat, dummy, elder, wilds, dens, roads, peers, garden, market, bazaar, boards, stations, fixtures, bout, sects, hub, tourney, arena, stage }` để đọc trạng thái. Toạ độ ở đây là pixel thế giới, bằng 16 lần số trong `data/`; lấy địa danh từ `game.map.sites`.

## Danh sách thử

Luôn thử phần vừa sửa. Nếu sửa điều khiển hoặc khung nhìn, thử hết:

1. Mở trang: thấy bản đồ, console không có lỗi.
2. Nhấp chỗ trống: vòng vàng hiện đúng chỗ, nhân vật đi tới rồi dừng, khung nhìn bám theo. Nhấp địa danh: thêm thẻ mô tả. Nhấp đảo: có câu báo, dừng ở bờ.
3. Cuộn chuột tại một điểm: điểm đó đứng yên khi zoom.
4. Kéo: bản đồ đi theo chuột, nhân vật không đi, khung nhìn thôi bám, không ra ngoài mép. Nút "Về nhân vật" hiện ra, bấm thì đưa về và bám lại.
5. Phím mũi tên, `+`, `-`; bản đồ nhỏ; nút "Hướng dẫn" mở và đóng (Escape cũng đóng).
6. Khung điện thoại 375×812: các bảng không đè nhau. Xong thì trả về khung thường.

7. Mặt đất chi tiết: đi xa hoặc kéo xa, ô mới phải hiện đủ, không hở viền; zoom qua mốc 0.4 không bị giật hình.
8. Sương mù: đi tới đâu mở tới đó, địa danh chưa tới không có tên, không mở thẻ khi nhấp.
9. Thần thức: đổi tu vi bằng nút Dev cuối bảng nhân vật (có cả linh thạch, đan dược) thì tầm nhìn đổi theo. Từ Luyện Khí tầng 1 ấn E: một vòng sáng lan ra xa gấp 2,5 lần tầm nhìn rồi tan, đang đi vẫn đi tiếp. Yêu thú, tu sĩ, linh thảo bị quét trúng có viền màu (xanh lá yếu hơn, vàng ngang sức, đỏ mạnh hơn, xanh ngọc linh thảo) trong 20 giây, kể cả ngoài bóng tối, có chấm trên bản đồ nhỏ và mũi tên nếu ở ngoài màn hình. Thiếu 25 thần thức thì có câu báo.
10. Nhân vật: phím C hoặc nhấp thẻ góc trái mở bảng; đổi tên mà gõ số, dấu cách, chữ c không kích hoạt kỹ năng. Phím Z thiền định (tuổi và tu vi tăng, có đốm linh khí), phím X liễm tức (nhân vật mờ, nhìn gần một nửa). Bình thường 1 phút thật là 1 ngày, thiền thì 1 giây là 8 ngày. Để thử chết già, đặt `game.me.ageDays = game.me.lifespan * 365 - 0.05` rồi chờ vài giây; trừ thêm 10 năm thì thử được lời báo sắp hết thọ nguyên.
    Điểm thuộc tính: chọn bậc trong bảng Dev thì có thêm điểm, thẻ nhân vật hiện dấu vàng `+N`; bấm + trong bảng nhân vật thì số ở mục Thể trạng đổi ngay, tải lại trang vẫn còn. Hạ bậc bằng bảng Dev không lấy lại điểm.
    Thú hồn: bảng Dev có ô nhập số viên từng loại. Từ Trúc Cơ, chọn một pháp bảo trong túi đồ thì hiện các ổ khảm; bảng luyện đan có phần ghép khi túi có thú hồn. Khoá một con yêu thú thì thấy hệ cạnh tên, đánh trúng hệ mình khắc thì số màu vàng có dấu !.
11. Lưu: tải lại trang thì tên, tu vi, tuổi, vị trí và nơi đã khám phá còn nguyên. "Tạo nhân vật mới" phải bấm hai lần. Bản lưu nằm ở `localStorage["your-pixel-world.save"]` của trình duyệt đang thử; **chép lại trước khi thử và trả về sau đó** nếu người dùng có chơi trong trình duyệt này. Nhân vật chết là game xoá bản lưu, nên muốn giữ thì phải chặn cả `Storage.prototype.setItem` lẫn `removeItem`.
12. Mở đầu: ván mới hiện màn hình tạo nhân vật, `window.game` chỉ có sau khi bấm "Vào đời" (`#creation-start`); còn điểm chưa chia thì nút này mờ. Vào rồi là phàm nhân, chỉ có Đánh, Phòng thủ và Nhảy. Nhấp ông lão có dấu "!", nghe hết thì sách mở; chọn một thiên, xác nhận, ngồi 20 giây là vào Luyện Khí.
13. Đánh: nhấp cọc gỗ thì khoá (vòng vàng, tên trên đầu) và đi tới đứng cạnh, nhấp lại thì bỏ khoá; mỗi lần bấm Q là một nhát, đứng xa thì tự bước tới rồi chém. Nhấp xuống đất thì đi mà vẫn giữ khoá. `game.combat.lock` là trạng thái khoá. Vài đòn trúng thì cọc đánh trả: vòng đỏ khép lại thì giữ W để đỡ, hoặc nhảy bằng Space đúng lúc để né (hiện chữ "Né"). Phím 1, 2, 3 là kỹ năng công pháp.
14. Yêu thú: `game.wilds.beasts` là những con quanh đây; đặt `game.player.x/y` cạnh một con rồi xem nó đuổi (dấu "!" đỏ), báo đòn (vòng đỏ khép lại), và rơi đồ khi bị hạ. Túi đồ (phím L) có nút Luyện hoá khi chọn yêu đan. Tổ của từng loài thì tìm bằng `game.wilds.beasts.filter((b) => b.species.id === 'fox')` khi đã đứng trong vùng đất của nó; xem đủ vệt đỏ trên đất, choáng, tơ trói, ảo ảnh tan khi quét E, và con đầu đàn (`b.chief`). Để máu thấp cho nó đánh thì hiện bảng "Bỏ mạng" và mất bản lưu.
    Đồng đạo: `game.peers.living` là 24 người. Cho một người hiện ra cạnh mình bằng `game.roads.bring(game.peers.passerby(3, game.roads.peers, Math.random), [{ x, y }])`, nhấp vào thì xưng tên và vào mục Người quen (phím C); cộng `game.me.ageDays += 365 * 5` thì họ sống thêm năm năm và có tin đồn.
15. Linh thảo: `game.garden.herbs` là những cây quanh đây; đứng gần rồi nhấp vào cây thì đi tới hái. Thêm nguyên liệu nhanh bằng `game.me.take('blood-herb')`. Phím L mở túi đồ, nút Luyện đan trong đó mở bảng luyện đan; nhấp bản đồ thì đóng bảng mà không đi. Space thêm lửa (không được nhảy, trúng thì lửa bùng lên); đang luyện mà nhấp bản đồ, bấm L, B hay Z thì mẻ vẫn còn, bấm × mới hỏng. R uống Hồi Huyết Đan.
16. Đột phá: chọn tầng 3, 6, 9 hoặc 10 trong bảng Dev, đặt `game.me.progress = game.me.stage.need` rồi bấm phím Z. Bấm Z hay L giữa chừng không được làm hỏng. Đổi bậc bằng ô `#pick-stage`, đừng `import()` `cultivation.ts` rồi gọi `setStage`: vite có thể nạp bản khác và lên tầng sẽ sai.
17. Phường thị: tâm chợ là `game.bazaar`, hai người bán đứng cách tâm 112 pixel về hai bên. Thêm tiền bằng `game.me.stones = 1000`.
18. Phi hành: cần Trúc Cơ và `game.me.take('flying-sword'); game.me.equip('flying-sword')`, rồi phím F. Thử bay ra biển, đáp giữa biển, và cạn linh lực (`game.me.mana = 0.01`).
19. Đòn pháp bảo: phím 4 với từng món, thử lên cọc gỗ và yêu thú. `game.combat.blade` và `game.combat.gourd` là kiếm và hồ lô đang ra đòn.
    Món Kim Đan: bậc Kim Đan rồi thêm món bằng bảng Dev; `game.combat.seal`, `array`, `shell` là ấn, trận cờ, chuông đang ra đòn. Dung luyện: có `me.natal` là món Trúc Cơ, rồi mở bảng luyện đan.
    Món Nguyên Anh: `game.combat.casket`, `painting`, `beam`. Kiếm Hạp thì chém liền tay cho đủ bảy kiếm; tranh thì khoá một con ở trong rồi ấn Q từ xa; gương thì rê chuột quanh người, thử cả bước đi cho tắt và kéo bằng ngón tay ở cỡ `mobile`.
20. Kim Đan: chọn bậc trong bảng Dev, F bay không cần pháp bảo, phím 4 ra đòn được khi đang bay. Luyện bản mệnh: thêm yêu đan thượng phẩm và ma giác trong bảng Dev, rồi mở bảng luyện đan. Ôn dưỡng nhanh bằng `game.me.natal.nurture = 3990` rồi ngồi thiền. Ma Viêm Thú ở quanh địa danh `ma-uyen`.
21. Nguyên Anh: chọn bậc trong bảng Dev. Phím V xuất khiếu, nhấp để nguyên anh bay, phím V lần nữa thì về. Phím D thuấn di, thử cả khi đang bay. Thoát xác: `game.me.takeHit(1e9)`, rồi bay theo mũi tên, hoặc nhấp vào một tu sĩ để đoạt xá (đặt người bằng `game.roads.place`); tải lại trang giữa chừng thì đồng hồ phải chạy tiếp. Để hết giờ là chết và mất bản lưu. Kết anh: chọn Kim Đan tầng 10, đặt `game.me.progress = game.me.stage.need` và `game.me.natal = { id: 'flying-sword', nurture: 12000 }`. Băng Giao ở quanh (16277, 3162) và (15495, 1087). Đặt thẳng `game.player.x/y` thì đặt thêm `game.me.eyeMoved = true` để mở sương.
22. Thế giới động: `game.mapView.sky.time` là giờ trong ngày (0,3 trưa, 0,63 hoàng hôn, 0,8 đêm); xem đèn ở `van-an-tong`, nước ở `cang-vong-hai`, cổng đá ở `ma-uyen`.
23. Tài khoản: `preview_start` với `server` và `two-devices`, rồi mở `http://localhost:5174` và `http://127.0.0.1:5174` như hai máy; nút Đăng nhập thử ở cuối bảng nhân vật. Chơi máy này, mở máy kia phải thấy đúng nhân vật; máy cũ báo thôi lưu; chết thì máy kia cũng mất.
24. Boss: Huyết Nguyệt Lang Vương nằm ở (9120, 12360), `game.dens.bosses[0]`. Phải hiện ra từ xa: đặt người ở (9120, 12900) một khung hình rồi mới lại gần, vì nó không xuất hiện trong vòng 260 pixel. `hurt(520)` là sang giai đoạn hai. Xem thanh máu lớn, vùng đỏ, trăng máu, chạy ra xa thì nó về chỗ, và bảng Trảm yêu khi hạ lần đầu. Bách Độc Thiềm Vương nằm ở (3888, 15116), đi vào từ (3343, 15116): xem thêm lưỡi, cú nhảy, vũng độc (`pools`) và trời xanh rêu ở giai đoạn hai. Ma Uyên Cự Viên nằm ở (2316, 6084), đi vào từ (2256, 6684): xem thêm vòng lửa (`zones` loại `wave`), nhảy qua vòng cuối bằng Space thì nó phải choáng, và `hurt(1600)` là sang giai đoạn hai. Trấn Thành Thạch Khôi nằm ở (18020, 8100), đi vào từ (18020, 8700): xem thêm trụ trận (`pillars`), màn che và thanh máu xám khi còn trụ, tia từ trụ, cột đá; phá hết trụ thì nó phải choáng, rồi `hurt(1200)` mới ăn và sang giai đoạn hai với bốn trụ. Hư Không Thú nằm ở (21300, 17710), đi vào từ (21300, 18310): xem thêm lúc nó biến mất (`hidden`) rồi hiện ra chỗ người đứng, khe nứt (`rifts`) đưa người sang khe kia, vòng rộng rỗng giữa (`zones` loại `band`); bước đi kịp thì nó phải choáng, `hurt(2000)` là sang giai đoạn hai. Vạn Thú Yêu Hoàng nằm ở (28482, 18365), đi vào từ (27880, 18365): xem thêm bóng thú (`zones` có `falls: 'herd'`) chừa một hàng trống, bốn đuôi quất lần lượt, yêu đan (`pillars`) nhấp vào đánh được, uy áp hai nhịp; `stage` là giai đoạn, đặt `health` còn 0,6 rồi 0,3 lần `maxHealth` để xem giai đoạn hai và ba.
25. Tu sĩ qua đường: `game.roads.place('robber', 5, [{ x: game.player.x + 80, y: game.player.y }])` đặt một kiếp tu cạnh người chơi (`'drifter'` là tán tu, `'elder'` là cao nhân; số là bậc người chơi). Kiếp tu chỉ cướp khi `design.rank` lớn hơn bậc người chơi và không ở gần nơi có người. Xem câu nói trên đầu, bảng đòi linh thạch, phím G, đường kiếm đỏ; tán tu thì nhấp để bắt chuyện, ấn Q một lần chỉ được hỏi lại. Thương nhân: `game.roads.placeCaravan(5, [{ x, y }])`. Người truy sát: đặt `game.me.sin = 40`, đứng ngoài hoang chừng 45 giây; `game.roads.isCalm(game.player)` là true thì họ không tới (giữa đường 1 là khuôn viên Vân Ẩn Tông). Muốn xem họ tự đến thì đi dọc `game.map.routes[1]`, chừng 20 giây gặp một người.
26. Thiên Khung Bảng: `preview_start` với `server` và `two-devices`, đăng nhập thử, nút Xếp hạng. Khắc một tên được, một tên bị từ chối (`abc.com`), sửa, xoá (bấm × hai lần). Xem ở 1280×720, 375×812 và 812×375; đổi bậc bằng bảng Dev rồi khắc lại thì vị trí đổi theo; dòng ngoài năm mươi phải ghim ở đáy. Mất máu thì bảng tự đóng.
27. Truyền thừa: cho chết bằng `game.me.takeHit(1e9)` (Nguyên Anh thì phải hết giờ thoát xác), xem `localStorage["your-pixel-world.tombs"]`, rồi tạo nhân vật mới: khoá đó phải mất đi và `game.tombs` có ngôi mộ. Lão Khương kể hướng, đặt người cạnh mộ rồi nhấp vào. Viền sáng mất sau khi nhận. Giữ cho yêu thú ở xa lúc đọc bia, phàm nhân chết rất nhanh.
28. Cơ duyên: `game.places` là 34 nơi (`kind`, `rank`, `x`, `y`). Đặt người cách một nơi chừng 50 pixel về phía nam rồi nhấp vào hình của nó. Xem viền sáng và tên trên nóc, bảng, chấm trên bản đồ nhỏ. Hang: E trước cửa thì bảng nói nó mạnh hay yếu hơn, `game.keepers.beasts` là con đã lao ra, `hurt(1e5)` là hạ. Phế tích: Space canh lúc, tải lại trang giữa chừng thì phải chờ một năm. Tin đồn: cộng `game.me.ageDays += 365` vài lần. Nhớ giữ yêu thú khác ở xa.
29. Bí cảnh: từ Luyện Khí tầng 4, đứng yên chừng 5 giây là `game.realm.gate` hiện, có mũi tên ngọc. Nhấp vào cửa thì hiện bảng, bấm Bước vào. `game.realm.trip.eyes` là ba linh nhãn; `b.hurt(1e9)` từng con trong `beasts` để mở nhanh, đứng giữa rồi ấn Z, đặt `left` nhỏ để nó cạn. Đặt `trip.left = 1` thì bị đẩy ra. Cho cửa mở lại bằng `game.peers.clock += 20`. Bay tới sát màn sương thì bị chặn, đáp xuống phải về đất liền chứ không vào đảo.
30. Treo thưởng: đặt người tới một bảng trong `game.boards` (bốn nơi), nhấp vào bảng thì hiện ba tờ. Nhận Săn ác thú: `game.bounties.job` có toạ độ, có mũi tên cam; tới gần 1.200 pixel thì `game.bounties.beasts` có nó, `hurt(1e9)` để hạ rồi về bảng lĩnh. Nhận Hộ tống: `game.escort` là chuyến đi (`progress`, `ambushed`, `beasts`, `robber`, `ending`). Sang năm mới bằng `game.peers.clock += 1`.
31. Đi lại và động phủ: đứng cách một viên đá trong `game.stations` chừng 34 pixel rồi nhấp, chỉ thấy tên nơi đã tới, đi thì trừ linh thạch. Cột chỉ đường: lại gần thì hiện tên và số mét. Động phủ ở (12576, 8000), (8480, 11008), (23328, 10048): nhấp cửa để nhận, trồng cây, cộng `game.me.ageDays += 365 * 2` để hái; ngồi giữa trận thì linh khí "dồi dào".
32. Linh thú, trang bị: Ba Đồ ở Vương trướng Thương Lang, đứng lệch tâm (84, −24) rồi nhấp. Thẻ Linh thú trong cột thẻ cạnh bảng nhân vật. Trang bị thêm bằng `game.me.take('vine-armour')`, mặc trong túi đồ hoặc khung Trang bị (phím K); món quá cảnh giới thì nút mờ. Khung Trang bị: chọn từng ô, chọn món khác trong túi thì số lên xuống phải đúng bằng số sau khi thay; bị đánh hay bấm đi nơi khác thì khung tự đóng. Thử cả với phàm nhân mới tạo, chưa có công pháp, pháp bảo hay linh thú: L, K, C đều phải mở. Xem ở 1280×720, 375×812 (cột thẻ nằm ngang trên đầu) và 812×375. Thẻ trình duyệt chạy nền chỉ vẽ vài lần mỗi giây, nên script phải chờ chừng 700 mili giây sau mỗi cú bấm.
33. Luận bàn: cho đồng đạo hiện ra như mục 14, nhấp để bắt chuyện thì hiện nút Luận bàn; `game.bout` là trận đang đánh.
34. Công pháp đặc biệt: lấy bộ từ `SPECIALS` (`techniques.ts`) rồi `game.me.acquire(t)`, đổi ở bảng Kỹ năng công pháp. Tống Minh và Lãnh Thư: nghe hết lời thì hiện nút Mở sách.
35. Tông môn: `game.sects` là luật, `game.hub` là phần nối (`duty`, `battle`, `bout`, `standing`). Đứng cạnh người đứng đầu một tông môn rồi nhấp, nghe hết lời thì hiện nút Bàn chuyện tông môn. Thêm cống hiến bằng `game.sects.credit(200)`. Nhận từng việc và làm trọn: mũi tên lam, thẻ nhắc việc, bấm Bỏ hai lần.
36. Đại chiến: `game.sects.record.next = game.peers.clock + 1; game.peers.clock += 1` rồi chờ chừng năm giây là bảng gọi ra trận tự mở (người trong tông môn). `game.hub.battle` có `stage`, `standing('ours')`, `standing('theirs')`, `pillars`, `chief`. Thử cả thắng, Rút lui, Từ chối, và tải lại trang giữa trận (phải tính là rút lui).
37. Tông môn của mình: Kim Đan, 500 linh thạch, tới trước đại điện Di chỉ Lạc Hà Môn. `game.sects.own` là `OwnSect`; cộng `game.peers.clock` từng năm một để đệ tử sống tiếp. Truyền đời: cho chết, xem `localStorage["your-pixel-world.sect"]`, tạo nhân vật mới thì khoá đó mất đi, Lão Khương chỉ hướng, nhập môn, xem tượng, lên chân truyền rồi thách đấu. Không còn đệ tử nào thì bảng đổi thành Gọi người về.
38. Đại hội tỷ thí: cộng `game.me.ageDays += 365` tới khi `game.peers.clock` chia hết cho 12 thì có thiệp mời. Đặt người cạnh `game.arena.desk` rồi nhấp Ngô Bá Khánh để ghi danh, bấm Lên đài. `game.arena.match` là trận đang đấu (`rival`, `left`, `fighting`), `game.tourney.contest` là nhánh đấu; muốn gặp thiên kiêu nào ở vòng đầu thì đổi `contest.rounds[0][1]`. Xem đủ: lửa đọng lại, vệt kiếm khí, vòng băng và chữ "Rét cóng!", "Thế thủ!" rồi "Hở!", bước ra khỏi đài, Nhận thua hai lần, vô địch rồi chọn thưởng, chữ Khôi thủ cạnh tên, tải lại trang giữa giải (xử thua). F, D, V, Z, R, T trên đài chỉ hiện câu báo cấm.
39. Âm thanh: thử thì đặt `localStorage["your-pixel-world.sound"] = '{"on":true,"effects":0,"places":0,"music":0}'` trước để khỏi kêu ra loa người dùng. Loa chỉ mở sau một cú bấm thật (bấm bằng `javascript_tool` không tính). `game.sounds` có `running`, `audio.state`, `buffers`, `place`, `tune`; bọc `game.sounds.play` lại để ghi tiếng nào kêu lúc nào. `game.mood.place` là tiếng nền đang chọn. Xem: chém, đỡ, nhảy, quét, yêu thú phát hiện ra mình, bay lên, uống đan, canh lúc luyện đan, ngồi thiền hơn 2 giây; M rồi tải lại trang vẫn tắt; năm nút góc phải ở 375, 421 và 830 pixel không đè lên thẻ nhân vật.
40. Phụ bảo: bậc Kim Đan trở lên, thêm pháp bảo bằng `game.me.take(...)`, phím K, nhấp ô Phụ bảo. `game.combat.side` có `shown`, `rests`, `errands`, `trail`, `light`; gọi thẳng `onBlock`, `onDodge`, `shelter` với một con yêu thú để xem hình. Hiệu ứng rất nhanh, muốn chụp thì `game.app.ticker.stop()` sau chừng 200 mili giây. Món ra trước không được che mặt nhân vật, đang đánh nhau thì không đổi được.

Người dùng có thể đang mở game ở `localhost`, và trang tự nạp lại khi code mới sửa được một nửa. `save` trong `main.ts` đã từ chối ghi bản lưu đọc không được; sửa xong vẫn nên xem trong localStorage có khoá `.broken` không.

Thử ván mới mà không đụng bản lưu: mở `http://[::1]:5173`, trình duyệt coi đó là nơi lưu khác với `localhost`. Muốn chụp đúng một khoảnh khắc thì gọi `game.app.ticker.stop()` rồi tự đẩy từng khung hình.

Chụp ít nhất một ảnh ở toàn cảnh và một ảnh khi zoom gần.

Để khỏi chờ nhân vật đi hết đường, gọi `game.player.update(60)` để tua 60 giây, rồi nhấp bản đồ để màn hình vẽ lại. Tua như vậy không mở sương dọc đường; muốn mở một chỗ thì gọi `game.exploration.reveal(x, y, game.sense)`. Khi khung trình duyệt bị che, vòng lặp game chạy rất chậm; tự đẩy nó bằng `game.app.ticker.update(game.app.ticker.lastTime + 16.7)` lặp nhiều lần (60 lần là 1 giây), cách này có mở sương dọc đường.

Muốn chơi cả đời nhân vật cho nhanh thì dừng ticker rồi viết hàm tự đi, tự đánh, tự ngồi bằng cách đẩy ticker: lúc đi và đánh thì bước 1/30 giây, lúc thiền thì bước 250 ms (mức lớn nhất game nhận mỗi khung). Mỗi lần gọi JavaScript không quá 45 giây. Chỉ cần số liệu thì dùng `npm run balance`, không cần mở game.

Chờ khoảng một giây cho các ô mặt đất vẽ xong rồi mới chụp.

## Đo độ mượt

Trình duyệt trong app tự giảm số hình mỗi giây, nên **đếm khung hình ở đó sẽ sai**. Đo thời gian vẽ thật bằng đoạn sau:

```js
const { app, camera, mapView } = game, gl = app.renderer.gl, px = new Uint8Array(4);
const run = (n) => {
  const t = performance.now();
  for (let i = 0; i < n; i++) {
    camera.zoomAt(i % 2 ? 1.3 : 1 / 1.3);
    mapView.update();
    mapView.breathe(0.016, false);
    app.render();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // chờ GPU vẽ xong
  }
  return (performance.now() - t) / n;
};
run(10); run(100); // mili giây mỗi khung hình
```

Đặt zoom trên 1.2 để đo cả mặt đất chi tiết. Mốc ngày 2026-12-26: 2,4 ms ở 1280×800, Intel Iris Xe; nhảy tới chỗ mới ở zoom 3 mất khoảng 60 ms để vẽ đủ ô. Ngày 2026-12-27, sau khi có nước chảy và ngày đêm: 6 ms ở 1600×1000, 8 ms khi zoom 0,45, 7 ms ở khung điện thoại 1125×2436 (vẫn trên máy này). Trên 10 ms thì tìm nguyên nhân; trên 16 ms là không đạt 60 hình mỗi giây.

## Báo kết quả

Nói rõ đã thử gì, chưa thử gì, và lỗi còn lại. Tắt server do mình mở khi xong.
