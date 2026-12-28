# YourPixelWorld

Game nhập vai tu tiên, góc nhìn pixel từ trên xuống kiểu WorldBox, trên **một bản đồ cố định duy nhất**. Người chơi là một phàm nhân, mặc định linh căn kém, sống sót nhờ thận trọng.

Trả lời người dùng bằng tiếng Việt. Chữ trong game và chú thích trong code là tiếng Việt; tên biến, hàm, file là tiếng Anh.

## Hiện có gì

Xem bản đồ (kéo, zoom, thẻ địa danh, bản đồ nhỏ), một nhân vật đi bộ tới chỗ được nhấp, sương mù che nơi chưa thấy, và thần thức quyết định nhìn xa tới đâu (từ Trúc Cơ mới giữ E để dồn thành cánh quạt được). Có thẻ và bảng nhân vật (phím C), túi đồ (phím B), thanh kỹ năng, thiền định để tăng tu vi và tuổi, liễm tức, chết khi hết thọ nguyên. Thế giới có ngày đêm (cửa sổ và đèn sáng lên lúc tối), nước chảy, cây lay, linh khí bay ở linh địa; chỉ để nhìn, không ảnh hưởng luật chơi. Bản dev có nút Dev ở cuối bảng nhân vật để chỉnh tu vi, linh thạch, đan dược (`src/ui/devPanel.ts`). Game tự lưu vào trình duyệt; đăng nhập Google (cuối bảng nhân vật, hoặc màn hình tạo nhân vật) thì lưu thêm lên máy chủ để chơi tiếp trên máy khác. Người đăng nhập có thể tự bật tên mình trên bảng xếp hạng (nút Xếp hạng, mười người đứng đầu). Bản đăng chỉ hiện phần này khi `.env.production` đã điền.

Ván mới mở bằng màn hình tạo nhân vật: tên, kiểu người (Tóc xoã, Đuôi ngựa, Nữ tu), màu áo, linh căn, chia điểm chỉ số, xuất thân. Linh căn đủ năm hệ là Tạp linh căn (kém, độ khó gốc); chỉ một nguyên tố là Thiên linh căn, tu nhanh gấp rưỡi, mỗi hệ có điểm mạnh riêng. Nút Tạo nhân vật mới ở cuối bảng nhân vật bỏ người đang chơi.

Người chơi khởi đầu là phàm nhân, gặp Lão Khương trong làng để nhận sách và chọn một trong ba công pháp mở đầu, rồi dẫn khí nhập thể vào Luyện Khí. Chiến đấu thời gian thực: nhấp vào kẻ địch hoặc ấn Q là **khoá mục tiêu**, nhân vật tự quay mặt, bước tới rồi chém một nhát mỗi lần ấn; đòn bay thẳng nên vẫn có thể trượt; giữ W để đỡ, Space nhảy để né; tập với cọc gỗ trong làng. Mỗi công pháp có ba kỹ năng, mở ở tầng 1, 4 và 7.

Ra khỏi làng có 13 loài yêu thú, mỗi loài một vùng đất. Sói rừng, rắn độc, gấu núi, Ma Viêm Thú, Băng Giao đánh cận chiến hoặc phun; tám loài kia có cách đánh riêng: Thiết Nha Trư húc thẳng, Độc Chu phun tơ trói, Thiết Giáp Giải có mai cứng, Huyết Bức đi cả đàn và hút máu, Sa Hạt chui dưới cát, Phong Ưng bổ nhào, Huyễn Hồ phân thân, Lôi Báo chớp ra sau lưng. Loài nào thỉnh thoảng cũng có con đầu đàn, to khoẻ hơn và rơi đồ tốt hơn. Chúng lảng vảng, đuổi, ra đòn có báo trước, bị liễm tức qua mặt, và giết được người chơi. Hạ chúng thì nhặt được yêu đan (luyện hoá thành tu vi) và da thú (bán lấy linh thạch) vào túi đồ. Nút Hướng dẫn mở cẩm nang.

Trên các con đường lớn có tu sĩ khác đi lại, ở linh địa có người ngồi thiền; nhấp vào thì thấy tên, cảnh giới và nghe họ nói một câu. Tán tu bị đánh thì đánh trả, yếu máu thì chạy. Kiếp tu thấy mình hơn bậc người chơi thì chặn đường, hô rồi 5 giây sau mới ra tay: nộp linh thạch (phím G), chạy, liễm tức hoặc đánh. Cao nhân lờ đi, ai đánh thì giáng trả một đòn rất nặng, lần đầu tha mạng. Thương nhân đi cùng hai hộ vệ, bị đánh thì chạy, hộ vệ đánh thay; mang nhiều đồ. Giết người vô tội thì tăng sát nghiệp (xem ở bảng nhân vật): từ 20 thì người truy sát lần tới, kiếp tu tới nhiều hơn; mỗi năm tan bớt 2. Họ chém, đỡ, lướt, phóng kiếm; rơi linh thạch, đan dược, linh thảo.

Boss đầu tiên là Huyết Nguyệt Lang Vương, nằm ở bãi trống phía nam Cấm địa Huyết Nguyệt, vừa sức Luyện Khí tầng 10: cắn, lao thẳng, tru gọi sói; còn nửa máu thì trăng máu lên, nó lao ba lần liền và mảnh trăng rơi xuống chỗ người đứng. Có thanh máu lớn ở đầu màn hình. Chạy xa thì nó thôi đuổi và hồi đầy máu. Hạ lần đầu được đi nhanh hơn 5%, mười năm sau nó sống lại và chỉ rơi nguyên liệu.

Boss thứ hai là Bách Độc Thiềm Vương, nằm ở bãi bùn khô phía nam Vạn Độc Trạch, vừa sức Trúc Cơ tầng 5: phóng lưỡi kéo người lại rồi dậm đất, nhảy lên đè xuống, phun độc. Độc đọng thành vũng nên chỗ đứng hẹp dần; còn nửa máu thì độc bắn ra cả một vòng, nó nhảy ba cú liền và vũng lâu khô hơn. Hạ lần đầu thì trúng độc chỉ còn nửa thời gian.

Boss thứ ba là Ma Uyên Cự Viên, nằm ở ma thổ phía tây cổng Ma Uyên, vừa sức Kim Đan tầng 2: đấm trước mặt, nứt đất phun lửa theo đường thẳng, ném đá, và dậm đất cho vòng lửa lan ra, phải nhảy qua hoặc đỡ. Không dính cả chuỗi dậm thì nó hụt hơi, đứng yên một lúc; còn nửa máu thì nó dậm ba cú liền. Hạ lần đầu được thêm 5% khí huyết tối đa.

Boss thứ tư là Trấn Thành Thạch Khôi, nằm ở bãi cát phía nam Cổ thành Lâu Sa, vừa sức Kim Đan tầng 5: dựng ba trụ trận quanh bãi, còn trụ nào đứng thì đánh nó không mất máu, và trụ bắn tia vào người. Phá hết trụ thì nó choáng, rồi chừng 20 giây sau mới dựng trận mới. Nó đấm trước mặt, dậm đất, gọi cột đá trồi lên thành hàng; cú nện trúng trụ thì trụ của nó cũng nứt. Còn nửa máu thì bốn trụ, hai trụ bắn cùng lúc, cột đá xoè ba hàng. Hạ lần đầu thì mọi đòn đánh trúng nhẹ đi 5%.

Bốn loài linh thảo mọc theo loại đất, nhấp để đi tới hái. Phím L mở bảng luyện đan: thêm lửa ba lần đúng lúc, trúng mấy lần được mấy viên; bị ngắt giữa chừng là mất mẻ. Có Hồi Huyết Đan (phím R uống nhanh), Tụ Khí Đan, Dưỡng Thần Đan, Diên Thọ Đan, và ba loại chỉ dùng khi đột phá: Phá Chướng Đan, Trúc Cơ Đan, Ngưng Đan Hoàn.

Cảnh giới nào cũng 10 tầng: đầy tu vi ở tầng 3, 6, 9 là gặp bình cảnh, đầy tầng 10 là tới cửa ải lên cảnh giới sau. Lúc đó ô Thiền định thành Đột phá. Bảng đột phá cho thấy từng phần của cơ hội; bắt đầu thì vận khí rồi xung quan ba lần đúng lúc, yêu thú ở xa cũng nhận ra, bị ngắt là thất bại. Thất bại không chết, chỉ bị thương, mất tu vi hoặc tuổi thọ, và được thêm cảm ngộ. Lên Trúc Cơ thì hào quang vàng toả 5 giây; kết đan thì mây kiếp giáng ba đạo sét rồi linh lực tụ thành đan; kết anh thì tâm ma vây quanh, xong pháp tướng hiện ra rồi thu lại thành nguyên anh. Kết anh còn đòi bản mệnh cấp 3. Nguyên Anh tầng 10 là đích của bản này.

Phường thị Bến Đá có hai quầy: Bà Lục (linh thảo, đan dược) và Thạch Tam (yêu đan, da thú, pháp bảo). Tiền là linh thạch; hàng có hạn, mỗi năm một chuyến.

Các tông môn (Vân Ẩn Tông, Thái Hư Kiếm Phái, Hàn Nguyệt Cung, Thiên Trụ Sơn), Phường thị Bến Đá và Thiên Đô có người đứng gác, đi dạo, luyện kiếm; nhấp vào thì họ kể chuyện, lời đổi theo cảnh giới. Họ không đánh nhau và không tự tu luyện.

Trúc Cơ mở khoá pháp bảo: Phi Kiếm, Phong Phiến, Vân Hồ Lô, món nào cũng phi hành được (phím F), khác nhau ở tốc độ và linh lực. Bay thì đi thẳng qua mọi thứ, yêu thú không thấy, nhưng không đánh hay thiền được; cạn linh lực thì tự bay tới chỗ đáp gần nhất. Mỗi món có một đòn riêng (phím 4): Ngự Kiếm phóng kiếm xuyên hàng rồi quay về, Cuồng Phong hất văng, Thu Yêu hút yêu thú lại một chỗ.

Kim Đan thì ngự không: phím F bay không cần pháp bảo, và vẫn ra đòn pháp bảo được khi đang bay, tốn linh lực gấp rưỡi và lộ mình một lúc. Phím L có thêm phần luyện một pháp bảo thành bản mệnh, cả đời một món, đòn phím 4 đổi thành Kiếm Vũ, Long Quyển hoặc Thôn Yêu. Ngồi thiền thì ôn dưỡng nó từ cấp 1 lên cấp 3.

Nguyên Anh có ba thứ mới. Xuất khiếu (phím V): nguyên anh rời xác bay đi do thám, tốn thần thức, thân xác ngồi lại vẫn bị đánh được. Thuấn di (phím T): hiện ra cách đó 20 mét. Thoát xác: bị giết thì có 14 giây đưa nguyên anh tới linh địa, kịp thì dựng lại thân xác ở Kim Đan tầng 8 và già đi 60 năm, không kịp là chết hẳn; chết già thì không cứu được. Kết Anh Đan cần yêu đan cực phẩm của Băng Giao ở vùng băng phía bắc.

Chưa có: hai boss còn lại, đường tu luyện sau Nguyên Anh, đoạt xá, NPC tự tu luyện, tông môn. Việc còn lại và ý tưởng đã duyệt ghi ở `TODO.md`.

Dự định cho MVP: từ Luyện Khí tới Nguyên Anh, thọ nguyên có hạn, NPC tự tu luyện.

## Lệnh

- `npm run dev`: chạy game ở http://localhost:5173
- `npm run check`: kiểm tra kiểu và chạy test. Chạy trước khi báo xong.
- `npm run server`: chạy máy chủ tài khoản ở http://localhost:8787, có đăng nhập thử
- `npm run server:deploy`: đăng máy chủ lên Cloudflare; chỉ chạy khi người dùng bảo. Các bước lần đầu ở `server/README.md`
- `npm run build-map`: sinh lại `public/map/` từ `data/`
- `npm run view-map -- <mã địa danh | x,y> [rộng]`: xuất ảnh mặt đất chi tiết vào `.preview/`; không có tham số thì ra toàn cảnh
- `npm run view-sprites`: xuất ảnh mọi hình pixel vào `.preview/`
- `npm run balance`: đo thời gian tu luyện và sức đấu với từng yêu thú (skill `balance`); thêm `-- tu-si` thì chỉ đo tu sĩ qua đường, `-- boss` thì chỉ đo boss, thêm mã boss nữa thì chỉ đo con đó

Node 24 chạy thẳng file `.ts`, nên import phải ghi đuôi `.ts` và không dùng `enum`, `namespace` hay parameter property.

**Đưa thay đổi lên `main` luôn qua pull request, không đẩy thẳng**, kể cả khi người dùng bảo "cập nhật lên main": làm trên nhánh riêng, đẩy nhánh, mở PR vào `main`, đợi kiểm tra qua. Chỉ gộp khi người dùng bảo.

Gộp vào `main` là GitHub tự kiểm tra rồi đăng game ở https://nghiaphamhb.github.io/YourPixelWorld/ (`.github/workflows/pages.yml`). Game nằm trong thư mục con, nên đường dẫn tới file trong `public/` phải bắt đầu bằng `import.meta.env.BASE_URL`. Bản lưu gắn với tên miền: đổi nơi đăng là người chơi mất tiến trình.

## Cấu trúc

- `data/`: thiết kế thế giới (địa hình, địa danh, vùng, loại đất). Sửa bản đồ bắt đầu từ đây.
- `tools/build-map/`: biến `data/` thành ảnh và dữ liệu. Chỉ chạy lúc phát triển.
- `public/map/`: **file sinh ra, không sửa tay**. Có đưa vào git.
- `src/world/`: dữ liệu bản đồ lúc chạy, bố trí nhà cửa (`buildings.ts`, nơi có bố cục riêng ở `estates.ts`)
- `src/sim/`: luật chơi; hiện có tìm đường (`navigator.ts`), đi bộ (`character.ts`), khám phá (`exploration.ts`), bậc tu vi và chỉ số (`cultivation.ts`), linh căn và xuất thân (`origins.ts`), tu sĩ (`cultivator.ts`), danh sách kỹ năng và điều kiện mở khoá (`skills.ts`), công pháp (`techniques.ts`), đánh nhau (`combat.ts`), khoá mục tiêu và áp sát (`targetLock.ts`), cọc gỗ (`trainingDummy.ts`), các loài yêu thú (`species.ts`), hành vi một con (`beast.ts`), tổ trên bản đồ (`wilds.ts`), các boss (`bosses.ts`), khung chung của chúng (`boss.ts`), cách đánh từng con (`wolfKing.ts`, `toadKing.ts`, `apeKing.ts`, `stoneKing.ts`), trụ trận (`pillar.ts`), chỗ nằm (`dens.ts`), vật phẩm (`items.ts`), linh thảo (`herbs.ts`), đan phương và mẻ đan (`alchemy.ts`), bình cảnh và đột phá (`breakthrough.ts`), thanh canh lúc dùng chung cho luyện đan và đột phá (`gauge.ts`), phường thị và giá cả (`market.ts`), pháp bảo (`treasures.ts`), số của xuất khiếu, thoát xác, thuấn di (`soul.ts`), ông lão và lời thoại (`village.ts`), người ở tông môn, chợ, kinh đô (`folk.ts`), tu sĩ qua đường: các hạng người, lời nói, đồ rơi (`rovers.ts`), cách cư xử và đánh (`rover.ts`), ai xuất hiện ở đâu (`roads.ts`), đóng gói bản lưu (`saveGame.ts`), thần thức (`spiritSense.ts`)
- `src/render/`: vẽ bằng PixiJS và khung nhìn
- `src/render/detail/`: vẽ mặt đất chi tiết từng ô, chạy trong luồng nền; không import `pixi.js` hay dùng DOM
- `src/render/chunkShader.ts`: làm mặt đất động đậy và tối sáng; ngày đêm ở `sky.ts`, quầng đèn ở `lampLight.ts`
- `src/input/`: chuột, cảm ứng, bàn phím
- `src/storage/`: cất bản lưu vào localStorage (`saveSlot.ts`), lên máy chủ (`cloud.ts`), chọn bản để chơi tiếp lúc mở game (`openSave.ts`)
- `server/`: máy chủ tài khoản trên Cloudflare Workers + D1; không hiểu nội dung bản lưu; bảng xếp hạng ở `server/src/ranks.ts`
- `src/ui/`: các bảng HTML; nội dung cẩm nang ở `guide.ts`, thêm hay đổi cơ chế thì sửa theo; mục yêu thú, kỹ năng công pháp và vật phẩm tự lấy từ `src/sim/`
- `src/main.ts`: nơi duy nhất nối các phần lại
- `README.md`: trang giới thiệu cho người chơi, ảnh ở `docs/`. Tính năng lớn thay đổi thì sửa theo; chỉ quảng cáo thứ đã có trong game

## Quy tắc

- Luật chơi đặt trong `src/sim/`. `src/sim/` và `src/world/` không import `render/`, `ui/`, `input/` hay `pixi.js`, để chạy được không cần màn hình.
- `src/` không import `tools/`.
- **Hai hệ toạ độ.** Bản thiết kế 2000×1250 ô dùng trong `data/` và `public/map/`. Thế giới 32000×20000 pixel (`DETAIL` = 16, mỗi ô chừng 2 mét) dùng trong game. `WorldMap` là nơi duy nhất đổi giữa hai bên. Đổi `DETAIL` là đổi cỡ cả thế giới mà người và nhà giữ nguyên cỡ: phải chuyển bản lưu (`stretchWorld` trong `saveGame.ts`), chỉnh tốc độ bay và thoát xác theo quãng đường mới, và sửa các số tính theo ô trong `data/map-design.json` (đường vào cổng, linh địa).
- **Mặt đất chi tiết không lưu thành file.** `ChunkLayer` xin luồng nền vẽ các ô 256×256 quanh khung nhìn, chỉ ở phần đã khám phá, và bỏ ô ở xa. Zoom dưới 0.4 chỉ dùng `overview.png`.
- **Chuyển động của mặt đất:** bộ vẽ ghi cho mỗi pixel một mã trong `live` (bảng mã ở `detail/live.ts`), luồng nền cất mã vào kênh alpha, shader đọc mã theo `MapView.breathe`. Vì vậy alpha của ảnh ô không phải độ trong suốt. Sóng và bọt nước chỉ có trong shader, `view-map` không thấy. Nhà cửa sáng đèn là theo màu trong `LIGHTS` (`buildingStamps.ts`), đừng dùng các màu đó cho thứ không phát sáng.
- Giờ trong ngày (`Sky`) chạy đồng hồ riêng, không theo `ageDays` và không lưu: ngồi thiền 1 giây là 5 ngày, theo tuổi thì trời nhấp nháy. Người chơi bật giảm chuyển động thì nước, cây và linh khí đứng yên.
- **Tỉ lệ**: 1 mét chừng 8 pixel; nhà, cây, yêu thú theo thước này. Riêng người vẽ đầu to cho rõ mặt nên cao 19–26 pixel, xấp xỉ cửa nhà; đừng phóng nhà hay cây theo người. Tầm đánh và chỗ đứng trong `src/sim/` không tính theo cỡ hình.
- **Hình người** ghép từ khung chung ở `src/render/figure.ts`; ai trông thế nào khai báo bằng `Spec` ở `src/render/people.ts`: ba kiểu người chơi trong `LOOKS`, màu áo trong `ROBES`, mọi người có tên trong `PEOPLE` (tra theo tên). Sửa khung là đổi mọi người cùng lúc, nên xem lại bằng `npm run view-sprites`. Mỗi người một ngoại hình, `tests/folk.test.ts` giữ điều này.
- **Ba mức nhìn:** chưa khám phá thì sương dày; đã khám phá nhưng ngoài thần thức thì tối kín, không thấy địa hình hay người (chỉ bản đồ nhỏ còn giữ hình nơi đã khám phá); trong thần thức thì rõ. Người, yêu thú, linh thảo sau này chỉ được hiện khi `SpiritSense.clarityAt` lớn hơn 0.
- Công thức vùng nhìn có ở hai nơi: `SpiritSense.clarityAt` và shader trong `src/render/fog.ts`. Sửa thì sửa cả hai.
- `Cultivator` gói cả `Character` và `SpiritSense`. Đi, thiền, tập trung, liễm tức đều gọi qua nó để không giẫm lên nhau; `main.ts` không gọi thẳng `player.walkTo` hay `sense.focus`.
- Kỹ năng mở hay khoá chỉ do `lockReason` trong `skills.ts` quyết định; `Cultivator` cũng hỏi nó, đừng kiểm tra bậc tu vi rải rác.
- Quét thần thức là phím E, trong code là `focus`. Thứ tác động được thì `ActorView` của nó phải có `shape` để hiện viền đỏ khi bị quét (`outline.ts`).
- Thứ đánh được thì cài `Target` trong `combat.ts` và đưa vào `Combat`. `Combat` không vẽ, chỉ ghi `effects` cho `CombatView`. Đòn mạnh phải báo trước để người chơi kịp đỡ.
- Khoá mục tiêu là `Combat.lock` (`TargetLock`). Người chơi bấm đánh thì gọi `Combat.press`, còn `attack` là chém ngay tại chỗ. Áp sát tự huỷ khi nơi đang đi tới khác nơi nó đã chọn, nên lệnh mới không cần báo cho nó. Khoá không tự đánh, đỡ hay né thay người chơi. Đòn đánh mới thì ngắm theo `chest` hoặc `foot` trong `perform`; kỹ năng thoát thân thì không lao vào kẻ đang khoá.
- Thêm yêu thú: khai báo trong `SPECIES`, vẽ hình trong `src/render/beasts/` rồi nối vào `beastSprites.ts`. Tổ do `hash2` quyết định nên cố định theo bản đồ; đổi `CELL`, `DENSITY`, `rarity` hay `habitats` là xê dịch tổ, và mã tổ trong bản lưu cũ sẽ lệch.
- Tổ xếp theo đợt (`WAVES` trong `wilds.ts`): năm loài đầu một đợt, tám loài sau là `wave: 2` có tổ riêng, mã bắt đầu bằng `b`. Loài mới thì mở đợt mới, đừng thêm vào đợt đang có. `remote` là khoảng cách tối thiểu tới làng khởi đầu, `flock` là số con một đàn.
- Cách đánh riêng khai báo ở `manner` trong `SPECIES`, chạy trong `beast.ts`. Đòn đánh vào một chỗ thì báo bằng `omen` (đường hoặc vòng trên đất) để `CombatView` vẽ. `hidden` là đang ở dưới đất, không khoá và không đánh trúng được; `dazed` là choáng. Ảo ảnh là `Beast` có `master`, không rơi đồ và không tính là đã hạ.
- Đầu đàn do `CHIEF` (`species.ts`) và `CHIEF_SHARE` (`wilds.ts`) quyết định, rơi thêm `prize`. Yêu đan cực phẩm chỉ Băng Giao có, vì Kết Anh Đan cần nó.
- Tu sĩ qua đường là `Rover` (`rover.ts`), một `Target` bọc quanh `Character` nên có đủ dáng của người chơi. Họ hiện ra ngoài tầm nhìn trên `map.routes` rồi đi xa thì mất, tối đa bảy người (`MOST`, `WAIT` trong `roads.ts`), **không cố định theo bản đồ và không lưu**. Tên, dáng, sức, lời nói và đồ rơi ở `rovers.ts`; hình ở `ROVERS` (`people.ts`), kiểu nào khai báo ở `rovers.ts` cũng phải có hình. Kiếp tu áo tối đai đỏ, đừng cho tán tu mặc giống. Sức của họ theo bậc người chơi, không theo vùng đất. Thêm hạng người thì sửa mọi bảng theo `RoverKind` (`SPREAD`, `HOARD`, `SIN`, `LINES`). Thương nhân và hộ vệ đặt bằng `Roads.placeCaravan`, một người bị đánh là cả nhóm biết (`mates`). Màu áo: hộ vệ giáp có viền vàng, người truy sát xanh viền trắng.
- Sát nghiệp là `Cultivator.sin` (0–100), chỉ tăng qua `stain`, có trong bản lưu. Người truy sát do `Roads.hunt` đưa tới, mỗi lúc một người, không tới khi người chơi ở nơi yên ổn, và phải có đường đi bộ tới. Giết kiếp tu hay người truy sát thì tính thực chiến, giết người vô tội thì không.
- `Target.peaceful` là không gây sự: `Q` không tự khoá, mọi đòn và vùng nổ bỏ qua, trừ khi người chơi khoá rồi ấn đánh hai lần (`TargetLock.confirm`). Đòn mới của người chơi phải lấy mục tiêu qua `Combat.prey`, đừng lọc thẳng `targets`. Nơi yên ổn là `Roads.isCalm`. Tiền chuộc tính ở `tollOf`, bảng ở `src/ui/tollPanel.ts`.
- Thêm boss: khai báo ở `BOSSES`, một lớp con của `Boss` viết bài đánh rồi nối vào `KINDS` (`dens.ts`), hình trong `beasts/` nối vào `BOSS_DRAWINGS`, bậc để đo ở `BOSS_STAGES` (`tools/balance.ts`). Lớp `Boss` lo máu, ngủ, đuổi, về chỗ, thứ rơi từ trên xuống (`drop`), vùng báo trước không có gì rơi (`plant`), vòng lửa lan ra (`send`) và vũng độc (`spill`); lớp con chỉ lo `aim`, `hunt`, `release`, `act`. Màu tàn lửa và màu trời lúc nổi giận là `aura`, `gloom`. `Dens` thêm bớt chúng theo chỗ đứng. Đòn nào của boss cũng phải có vùng trong `zones`, và chỉ trúng người đứng trong vùng đó (`covers`) hoặc trong `pools`; `tests/boss.test.ts` giữ điều này. Vòng lửa là `omen` loại `wave`, chỉ xét một lần lúc mép ngoài quét tới chân; hai vòng liền nhau phải cách hơn 0,9 giây, vì một cú nhảy kể cả nghỉ chân mất chừng đó. Trụ trận là `Pillar` trong `Boss.pillars`, một `Target` riêng, không rơi đồ và không tính là đã hạ; `ward` là những trụ còn đứng che cho boss, có thì `hurt` trả về 0, thanh máu xám đi và `TargetLock.seize` chọn trụ trước. `mighty` là không bị thu vào hồ lô; boss không có `shove` nên không bị hất hay hút. Quanh chỗ nằm (`DEN_CLEAR`) không có tổ yêu thú, bãi trống khai báo ở `ARENAS` (`buildings.ts`); đất đi chậm như đầm lầy thì né không kịp, phải lót mảng `mire` (`MIRES`). Sói nó gọi tới không rơi đồ, không tính là đã hạ.
- Phần thưởng hạ boss lần đầu ở `trophy` trong `BOSSES` (`trophyBonus` cộng lại), chữ `text` viết tay, sổ chiến tích là `Cultivator.trophies` (ngày hạ gần nhất). Boss không bắt buộc để đột phá, đừng đặt nguyên liệu bắt buộc vào đồ rơi của nó.
- Làm người chơi trúng độc thì gọi `Cultivator.poison`, đừng gán thẳng `venom`, để phần thưởng kháng độc có tác dụng.
- Hình yêu thú vẽ bằng hàm, có bảy dáng (`POSES`), chỉ vẽ khi cần rồi nhớ lại. Đầu đàn vẽ lại ở cỡ lớn hơn chứ không phóng hình.
- Vật phẩm nào cũng phải có hình trong `ITEM_SPRITES` (`src/render/itemSprites.ts`), túi đồ tự xếp nhóm theo loại.
- Giao diện gỗ sẫm viền đồng: màu và khung là các biến ở đầu `src/ui/style.css`, đừng viết mã màu nền, viền riêng trong từng bảng. Bảng mới chỉ cần lớp `panel`; tiêu đề `h2` là con trực tiếp thì tự canh giữa. Hình vật phẩm trong bảng lấy qua `itemIcon`.
- Phím của kỹ năng chỉ khai báo ở `SKILLS`; hai phím giữ (W, E) còn ghi trong `main.ts` và `focusControls.ts`. Bố trí cho tay trái: `Q W Space` đánh đỡ, `1 2 3 4` ra đòn, `F T` di chuyển, `Z X` tĩnh tu, `E V` thần thức. `G` chỉ để nộp linh thạch cho kiếp tu nên không có ô kỹ năng. Đổi phím thì sửa cả câu chữ trong `main.ts`, `guide.ts`, `README.md`, và tăng `LAYOUT` trong `src/storage/keyNotice.ts` để báo người chơi cũ.
- Kỹ năng mới phải có nhóm trong `GROUP_OF` (`skillBar.ts`). Thanh kỹ năng ở 1280 pixel chỉ còn cách bản đồ nhỏ 3 pixel, thêm ô là phải thu nhỏ lại.
- Thêm linh thảo hay đan dược: `HERBS`, `HERB_SPRITES`, `RECIPES`, `ITEMS`, và tác dụng trong `Cultivator.swallow` (đan chỉ dùng khi đột phá là `BreakPillId`, không uống được). Vị trí cây cũng cố định theo `hash2`, cùng lưu ý như tổ yêu thú.
- Hình đến rồi đi theo chỗ đứng (yêu thú, linh thảo) thì dùng `ActorPool`.
- Việc phải ngồi hay nằm (thiền, giả chết, luyện đan, luyện pháp bảo, đột phá) đều bị ngắt qua `rise()` trong `Cultivator`. Lên Nguyên Anh vẫn ngồi thiền được để dưỡng thương và hồi linh lực; đầy tu vi trước cửa kết anh vẫn ngồi được để ôn dưỡng bản mệnh. Phím L và Z không được ngắt mẻ đan hay lần đột phá đang dở.
- Tab bị ẩn hay cửa sổ bị che thì trình duyệt thôi vẽ, `catchUp` trong `main.ts` nhận ra và chạy bù; `src/sim/away.ts` quyết định lúc đó thời gian có trôi không: chỉ khi đang thiền, dừng khi bị yêu thú phát hiện hoặc còn dưới 1 năm thọ nguyên. Luật chơi mỗi bước nằm ở `advance` trong `main.ts`, phần vẽ và bảng ở ticker; thêm luật thì thêm vào `advance`.
- Nhấp ra bản đồ khi bảng luyện đan mở thì chỉ đóng bảng, không đi; đang giữ lửa thì cú nhấp bị bỏ qua để khỏi hỏng mẻ. Hình lò ở `src/ui/furnace.ts`.
- Nút canh lúc (thêm lửa, xung quan) phải có `data-hotkey` trong `index.html`, nếu không trình duyệt chờ nhả phím mới bấm.
- Yêu thú nhận ra người qua `Cultivator.stealth`; kỹ năng ẩn mình thì đổi ở đó, đừng xét riêng trong `beast.ts`.
- Cửa ải khai báo bằng `gate` trong `STAGES`; mọi con số về cơ hội, đan, động tĩnh và cái giá nằm ở `GATES` trong `breakthrough.ts`. Bảng đột phá tự lấy phần cơ hội từ đó, còn câu nói về thất bại trong `breakPanel.ts` và `guide.ts` viết tay.
- Hiệu ứng lên cảnh giới mới ở `src/render/ascentScene.ts`: chỉ để nhìn, không đổi cơ hội hay sát thương, không khoá điều khiển; bình cảnh nhỏ thì không có. Nó vẽ từng pixel lên hai mặt `PixelPaint` (sau và trước nhân vật), `AscentView` đưa lên bản đồ, `MapView.gloom` làm trời tối. Chiếu xong mới hiện bảng chúc mừng. Mờ dần thì dùng chấm (`mist`), đừng dùng alpha. Người chơi bật giảm chuyển động thì chỉ còn quầng sáng đứng yên.
- Hàng, giá mua ở `MERCHANTS`, giá bán ở `PAYS` trong `market.ts`. Mua nguyên liệu về luyện rồi bán lại không được có lời; `tests/market.test.ts` giữ điều này.
- Thêm pháp bảo: `TREASURES`, `TREASURE_SPRITES`, `ITEMS`, và một quầy bán nó. Pháp bảo nằm trong túi đồ, món đang dùng là `Cultivator.treasure`. Đòn riêng khai báo ở `strike` trong `TREASURES`, cách đánh ở `perform` trong `combat.ts`, hình ở `combatView.ts`, biểu tượng ở `skillIcons.ts`. Ô nào tốn linh lực và phải hồi thì lấy qua `moveOf`.
- Đang bay là khi `Character.flight` có giá trị; việc gì không làm được trên không thì chặn trong `Cultivator` bằng `flying`. Bản lưu ghi chỗ đáp được, không ghi chỗ đang bay.
- `level` trong `STAGES` là thước đo sức mạnh, ở Luyện Khí bằng tầng, sau đó có số lẻ và nhảy quãng (Trúc Cơ 11–15,5, Kim Đan 20–26,3, Nguyên Anh 34–43). Hỏi tầng trong cảnh giới thì dùng `tier`. So với mốc cảnh giới thì dùng `FOUNDATION_LEVEL`, `CORE_LEVEL`, `SOUL_LEVEL`, đừng cộng trừ `level` để tìm bậc kế mà dùng `nextStage`. Hết đường tu là `Cultivator.peaked`.
- Ngự không là `Cultivator.soaring`. Ô nào bị chặn khi bay hỏi `isGrounded`, giá linh lực hỏi `manaCost`, đều ở `skills.ts`. Loài đánh được người đang bay thì đặt `sky` trong `SPECIES`; các loài khác không để ý tới người trên không dù người đó đã lộ mình.
- Pháp bảo bản mệnh: trạng thái là `Cultivator.natal`, giá luyện ở `FORGE`, mốc ôn dưỡng và sức đòn theo cấp ở `treasures.ts`, đòn khai báo ở `natalStrike`. Món làm phôi vẫn nằm trong túi. Giá luyện trong `guide.ts` viết tay.
- **Chỗ nhìn là `Cultivator.eye`**: thân xác, hoặc nguyên anh khi nó ở ngoài. Sương mù, thần thức, khung nhìn, bản đồ nhỏ, linh thảo hỏi `eye`; đánh nhau, yêu thú đuổi, linh khí nơi ngồi hỏi `body`. Trong `main.ts` hai thứ đó là `eye` và `player`.
- Nguyên anh đang ở ngoài là khi `Cultivator.spirit` có giá trị; ô nào bị chặn thì hỏi `isAway` trong `skills.ts`. Về xác cũng đi qua `rise()`.
- Đang thoát xác thì `dead` và `fleeing` cùng đúng: thân xác chết rồi nên mọi việc của thân xác tự bị chặn, chỉ `walkTo` và việc lưu game là còn chạy. Đồng hồ thoát xác có trong bản lưu.
- Loài mạnh thì xem có tổ nào gần Làng Thanh Thạch không (cạnh làng có một đỉnh tuyết), gần quá thì đặt `remote`.
- Người đứng yên để nói chuyện hay mua bán thì thêm vào `locals` trong `main.ts`; người chỉ để trò chuyện thì khai báo trong `FOLK` (`folk.ts`), hình ở `PEOPLE` (`people.ts`). Họ đi dạo theo đường thẳng, không tìm đường, nên `tests/folk.test.ts` kiểm tra đường không vướng tường; đổi bố cục địa danh thì chạy lại test này. Lời thoại phải đúng luật chơi, sửa luật thì sửa cả lời; tên người và tên tiệm do `NamePlate` vẽ.
- Công pháp chỉ đổi số qua các trường trong `techniques.ts`. Chữ mô tả `gains`, `costs` viết tay, sửa số thì sửa cả chữ.
- Thêm linh căn hay xuất thân: `ROOTS`, `BACKGROUNDS` trong `origins.ts`; chữ `gains`, `gain` viết tay. Mọi linh căn một nguyên tố là Thiên linh căn (`heavenly`). Đòn do pháp bảo tung ra thì lấy `Cultivator.treasurePower`, không lấy `attackPower`. Kiểu người và màu áo (`LOOKS`, `ROBES` trong `people.ts`) chỉ để vẽ, không đổi chỉ số hay lời thoại. Bản lưu chỉ ghi mã linh căn, mã kiểu người và mã màu áo; xuất thân là quà trao một lần.
- Các mốc cân bằng dưới đây tính cho Tạp linh căn, Thiên linh căn mất chừng hai phần ba thời gian.
- Cảnh giới nào cũng 10 tầng, sinh ra từ `tiersOf`: sơ kỳ 1–3, trung kỳ 4–6, hậu kỳ 7–9, đại viên mãn 10. Tốc độ tu luyện = `qi` của vùng đất (`data/biomes.json`) × linh căn × ngộ tính × công pháp; `qi` nhân thêm ở vùng đất hợp công pháp. Cân bằng: ở linh địa thì linh căn kém tới đại viên mãn khi còn trẻ, ngồi lì ở làng thì tới nơi đã già (trên 75 tuổi) hoặc chết trước đó. Ở Luyện Khí tu vi cần tăng gấp rưỡi mỗi tầng tới tầng 6, từ đó mỗi tầng cần như nhau để bớt ngồi chờ; `tests/cultivator.test.ts` giữ điều này. Mười tầng Trúc Cơ ở linh địa mất chừng 15–20 phút thật, ít hơn cả chặng Luyện Khí; mười tầng Kim Đan chừng 19–26 phút, đủ để bản mệnh lên cấp 3; Nguyên Anh chừng 24–33 phút.
- **Bản lưu:** thêm thứ gì người chơi có thể mất thì thêm vào `src/sim/saveGame.ts`. Đổi cấu trúc thì tăng `VERSION` và viết bước chuyển từ bản cũ, đừng làm mất bản lưu của người chơi. Tư thế và việc đang làm thì không lưu. Chết là xoá bản lưu.
- **Lưu lên mạng:** bản trên máy là chính, bản trên mạng theo sau. Máy chủ chỉ nhận bản của phiên ghi lần cuối hoặc của máy đã đọc bản mới nhất; máy khác nhận 409 và thôi gửi. Chỉ hỏi người chơi khi hai bên đều có tiến trình riêng; bản không được chọn nằm ở khoá `.spare`. Việc lớn thì gọi `save(true)` để gửi ngay, còn lại 2 phút một lần vì gói miễn phí có hạn mức ghi. Nơi nào xoá bản lưu (`slot.clear`) cũng phải gọi `cloud.clear`, nếu không người chết sống lại từ mạng. `tests/account.test.ts` giữ các điều này.
- **Bảng xếp hạng:** tên chỉ công khai khi người chơi tự bật (`users.listed`), đừng bật sẵn. Số liệu đi theo mỗi lần gửi bản lưu (`CloudSave.entry`), chết là rời bảng. Máy chủ kiểm tra bằng `STAGES`, nên đổi `STAGES` thì phải đăng lại máy chủ. Thêm gì công khai thì sửa cả `public/privacy.html`.
- Máy chủ không giữ mật khẩu hay email. Đăng nhập thử (`/dev-login`) chỉ chạy khi có `DEV_LOGIN` và ở localhost, đừng nới điều kiện này.
- Chỉ thêm chỉ số khi nó có tác dụng thật trong game.
- Thuộc tính, công pháp, đan dược ảnh hưởng thần thức qua `SpiritSense.multiplier`, không sửa bảng tu vi.
- Không để lộ thứ chưa khám phá: địa danh, tên vùng đất đều phải qua `Exploration`. Riêng tên vùng lớn vẫn hiện trên sương để người chơi biết hướng.
- Hình một pixel chỉ được phụ thuộc vào bản đồ và toạ độ (dùng `hash2`, không dùng `random`), nếu không các ô ghép lại sẽ lệch. `tests/detail.test.ts` kiểm tra điều này.
- Nhân vật vẽ trên cùng, rồi tự làm mờ những pixel bị vật thể phía trước che, dựa vào `depth` của ô (`ChunkLayer.isCovered`). Không cần xếp lớp theo y.
- Địa danh có bố cục riêng thì khai báo trong `ESTATES` (`src/world/estates.ts`), hiện có Vân Ẩn Tông, Thiên Đô, Thái Hư Kiếm Phái, Hàn Nguyệt Cung, Thiên Trụ Sơn; còn lại dùng bố cục chung theo `type` trong `buildings.ts`. Mỗi nơi một tông màu: `roof` đổi cả màu mái lẫn cột, `tone` đổi màu đá lát. Nơi có `"dry": true` trong `sites.json` thì sông tự chảy vòng quanh. Sân lát và bậc thềm đi như đất bằng dù nằm trên núi (`floors` trong `map.ts`). Ảnh toàn cảnh tự vẽ theo bố cục đó (`layoutSprite`), khuôn viên không có tổ yêu thú (`WorldMap.havens`), nền lát không mọc linh thảo (`isPaved`). Đường đi vào cổng nhờ `leave`, `arrive`, `bend` trong `map-design.json`.
- Đi bộ được ở đâu, nhanh hay chậm là do `moveCost` trong `data/biomes.json`; 0 là không đi được. Nhà, tường, giếng chặn đường (`solidParts`); cây thì không.
- Cảm hứng từ thể loại tu tiên, nhưng **không dùng tên riêng của Phàm nhân tu tiên hay truyện khác** (nhân vật, môn phái, địa danh, pháp bảo). Từ chung như Luyện Khí, Trúc Cơ, linh căn thì dùng được.
- Không chép code hay hình từ dự án không có giấy phép rõ ràng.
