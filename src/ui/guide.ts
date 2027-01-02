/**
 * Cẩm nang cho người chơi. Thêm hay đổi cơ chế thì sửa GUIDE theo; mục yêu thú, công pháp và
 * vật phẩm tự lấy từ dữ liệu trong src/sim/ nên không phải sửa ở đây.
 */
import { HAS_ACCOUNTS } from '../storage/cloudConfig.ts';
import { beastSprite, bossSprite } from '../render/beastSprites.ts';
import { HERB_SPRITES } from '../render/herbSprites.ts';
import { TREASURE_SPRITES } from '../render/treasureSprites.ts';
import { ABODES, CLAIM_PRICE, GATHERING, MOVE_PRICE } from '../sim/abode.ts';
import { RECIPES } from '../sim/alchemy.ts';
import { beatenBy, CYCLE, describeSoul, elementById, ELEMENTS, MERGE_COUNT, OVERCOME, readSoul, soulId, TOP_SOUL } from '../sim/beastSouls.ts';
import { BOSS_RESPAWN_DAYS, BOSSES } from '../sim/bosses.ts';
import { AUCTIONEER, KNOCKS } from '../sim/auction.ts';
import { WALK_SPEED } from '../sim/character.ts';
import { GEAR } from '../sim/gear.ts';
import { HERBS } from '../sim/herbs.ts';
import { LORE } from '../sim/cultivation.ts';
import { itemById, ITEMS } from '../sim/items.ts';
import { MOST_TOMBS } from '../sim/legacy.ts';
import { PEER_COUNT, WARD_ODDS } from '../sim/peers.ts';
import { FODDER, PET_STAGES, PET_TOP, PETS, TAMER } from '../sim/pet.ts';
import { SPAR_YIELD } from '../sim/spar.ts';
import { WAIT_SECONDS, WAVE_COUNT } from '../sim/vigil.ts';
import { EYE_SECONDS, REALM_LEVEL, REALM_YEARS, TRIP_SECONDS } from '../sim/secretRealm.ts';
import { HAIL_SECONDS, SEARCH_SECONDS } from '../sim/rover.ts';
import { HUNTED_FROM, SIN, SIN_FADE } from '../sim/rovers.ts';
import { GRADE_REALMS } from '../sim/skills.ts';
import { SIDE_FLOOR, SIDE_NATAL, SIDE_RELICS } from '../sim/sideRelics.ts';
import { MATCH_SECONDS, RING_OUT } from '../sim/match.ts';
import { ENTRY_YEARS, INSIGHTS, PRIZES, REGISTRAR, STARS, TOURNEY_EVERY, WIN_MERIT } from '../sim/tourney.ts';
import { FOUND_PRICE, HALLS, INTERREGNUM, REVIVE_PRICE, WAGE } from '../sim/ownSect.ts';
import { ABSENT_MERIT, DUTY_MERIT, GIFT_MOST, MANUAL_MERIT, OUTRAGE_HUNTERS, PARDON_STONES, RANKS, SECTS, stageName, WAR_MERIT, WAR_PATIENCE, WARD_MERIT } from '../sim/sects.ts';
import { SEIZE_SIN, SEIZE_SLIP } from '../sim/soul.ts';
import { SPECIES } from '../sim/species.ts';
import { LEASH, LEFT_SECONDS } from '../sim/escort.ts';
import { MERCHANTS } from '../sim/market.ts';
import { TREASURES } from '../sim/treasures.ts';
import { SCRIPTURES, SPECIALS, TECHNIQUES } from '../sim/techniques.ts';
import { element } from './hud.ts';
import { pixelCanvas } from './skillIcons.ts';

interface GuideEntry {
  title: string;
  text: string;
  /** Đã chốt trong thiết kế nhưng chưa làm trong game. */
  planned?: boolean;
}

const GUIDE: { heading: string; entries: GuideEntry[] }[] = [
  {
    heading: 'Bắt đầu',
    entries: [
      { title: 'Linh căn', text: 'Đủ năm nguyên tố là Tạp linh căn: tu chậm, bù lại mỗi lần đột phá +5% cơ hội. Chỉ một nguyên tố là Thiên linh căn: tu nhanh gấp rưỡi. Kim mạnh về pháp bảo, Mộc hồi máu nhanh, Thuỷ nhiều linh lực, Hoả đánh mạnh, Thổ nhiều khí huyết; trừ Kim, hệ nào cũng có vùng đất hợp riêng, linh khí +25%. Tạp linh căn yếu hơn lúc đầu, nhưng khảm được thú hồn nhiều hệ nên tới Nguyên Anh thì ngang hoặc hơn.' },
      { title: 'Tạo nhân vật mới', text: 'Nút ở cuối bảng nhân vật (C), phải bấm hai lần. Người cũ, túi đồ và bản đồ đã khám phá mất hẳn, không để lại mộ. Kiểu người và màu áo chỉ chọn được lúc này.' },
      { title: 'Gặp Lão Khương', text: 'Bạn khởi đầu là phàm nhân. Nhấp vào ông lão có dấu "!" trong làng để nhận cuốn sách, rồi chọn một trong ba công pháp. Chọn rồi không đổi được. Lên Trúc Cơ, Kim Đan, Nguyên Anh thì sách lại hiện thêm chữ.' },
      { title: 'Dẫn khí nhập thể', text: 'Học công pháp xong, bấm ô Dẫn khí và ngồi yên chừng 20 giây là vào Luyện Khí tầng 1.' },
    ],
  },
  {
    heading: 'Tu luyện',
    entries: [
      { title: 'Tốc độ tu luyện', text: 'Thẻ nhân vật luôn báo linh khí nơi đang đứng, càng nhiều viên ngọc sáng càng dày. Linh khí nơi ngồi × linh căn × ngộ tính × công pháp. Linh địa dồi dào gấp 4 lần đồng cỏ; mỗi công pháp và mỗi hệ linh căn lại hợp một loại đất riêng, trùng nhau thì nhân cả hai.' },
      { title: 'Cảnh giới', text: 'Phàm nhân, rồi Luyện Khí, Trúc Cơ, Kim Đan và Nguyên Anh, cảnh giới nào cũng 10 tầng: sơ kỳ 1–3, trung kỳ 4–6, hậu kỳ 7–9, tầng 10 là đại viên mãn. Lên tầng thì khí huyết, linh lực, sức đánh và thần thức đều tăng.' },
      { title: 'Điểm thuộc tính', text: 'Mỗi tầng tu vi lần đầu đạt tới được 1 điểm, từ phàm nhân tới Nguyên Anh tầng 10 là 40 điểm. Mở bảng nhân vật (C) để cộng vào Căn cốt (khí huyết), Lực đạo (sức đánh), Thần hồn (thần thức, linh lực) hoặc Thân pháp (tốc độ đi), mỗi thứ tối đa 20 điểm. Cộng rồi không rút lại được. Đột phá hỏng không mất điểm, nhưng leo lại tầng cũ cũng không được thêm.' },
      { title: 'Phần chữ ẩn', text: 'Lên Trúc Cơ, Kim Đan, rồi Nguyên Anh, mỗi lần cuốn sách hiện thêm ba thiên, đọc được một, không đổi lại được. Công pháp mở đầu vẫn còn nguyên, thiên mới cho thêm một nội công luôn có tác dụng, một kỹ năng và một cái giá. Bỏ qua lúc đó thì mở bảng nhân vật (C), bấm thẻ Kỹ năng công pháp để đọc sau; còn thiên chưa đọc thì thẻ đó có chấm vàng. Mất thân xác mà rơi xuống dưới cảnh giới của thiên nào thì thiên ấy tạm khoá.' },
      { title: 'Chọn kỹ năng mang theo', text: 'Mở bảng nhân vật (C), bấm thẻ Kỹ năng công pháp: mang được ba kỹ năng, bấm số để gắn vào phím 1, 2, 3. Đổi bao nhiêu lần cũng được, nhưng phải yên 5 giây không đánh nhau và kỹ năng ở phím đó đã hồi xong.' },
      { title: 'Công pháp đặc biệt', text: 'Ngoài ba bộ mở đầu còn bốn bộ hiếm. Hai bộ nằm ở tông môn: hỏi Tống Minh ở Thái Hư Kiếm Phái và Lãnh Thư ở Hàn Nguyệt Cung, đủ điều kiện thì được chép; người trong tông môn thì đổi bằng cống hiến cũng được. Hai bộ giấu ngoài hoang dã, trong một phế tích và một mộ cổ, mỗi nhân vật một nơi khác, chỗ đó ánh lên màu tím; thầy bói Mù Thất ở Phường thị Bến Đá gieo quẻ cho biết hướng. Biết bao nhiêu bộ cũng được nhưng mỗi lúc chỉ vận một bộ: đổi trong bảng Kỹ năng công pháp, lúc không đánh nhau; đổi xong thì linh lực cạn sạch. Tầng tu vi và các thiên đã đọc giữ nguyên.' },
      { title: 'Thọ nguyên', text: 'Khi thiền, mỗi giây là 8 ngày. Còn 10 năm và còn 1 năm thì được báo, đang thiền sẽ tự đứng dậy. Hết thọ nguyên hoặc hết khí huyết là chết, phải tạo nhân vật mới, và để lại một ngôi mộ cho người đó. Chỉ Nguyên Anh mới có cơ hội thoát xác khi bị giết.' },
      { title: 'Truyền thừa', text: `Nhân vật chết thì để lại ngôi mộ gần chỗ ngã xuống. Nhân vật sau hỏi Lão Khương là biết mộ ở hướng nào; tới nơi, nhấp vào mộ thì nhận 30% linh thạch của người trước và chọn một trong ba: pháp bảo người đó đang cầm (kèm thú hồn đã khảm), hòm đan ba viên quý nhất, hoặc tâm đắc. Tâm đắc giúp tu nhanh hơn ${LORE.speed * 100}% và phá bình cảnh nhỏ dễ hơn ${LORE.odds}%, chỉ tới bậc cao nhất người trước từng đạt. Bản đồ giữ ${MOST_TOMBS} ngôi mộ mới nhất. Tự bấm Tạo nhân vật mới thì không có mộ.` },
      { title: 'Rời màn hình', text: 'Chuyển sang tab khác khi đang thiền thì nhân vật vẫn ngồi tiếp, cho tới khi chạm bình cảnh, sắp hết thọ nguyên hoặc bị yêu thú phát hiện. Làm việc khác thì game tạm dừng chờ bạn. Điện thoại khoá màn hình hay máy ngủ thì không tính.' },
      { title: 'Động phủ', text: `Ngoài hoang dã có ${ABODES.length} động phủ bỏ hoang. Từ Trúc Cơ, nhấp vào cửa động rồi trả ${CLAIM_PRICE} linh thạch là thành nhà mình; mỗi người giữ một nơi, dọn nhà mất ${MOVE_PRICE}. Ngồi giữa tụ linh trận thì linh khí dày như linh địa, nâng trận ở Kim Đan (${GATHERING[1].price} linh thạch) thì hơn 20%, ở Nguyên Anh (${GATHERING[2].price}) thì hơn 40%. Ở trong nhà thì không ai nhận ra bạn, trừ khi bạn vừa ra đòn, và động tĩnh lúc đột phá còn một nửa. Bốn luống đất trồng được linh thảo: gieo một cây, vài năm sau hái nhiều cây. Mọi trạm truyền tống đều đưa về nhà, không mất phí.` },
      { title: 'Hoá Thần', text: 'Có thể lĩnh ngộ đại đạo.', planned: true },
    ],
  },
  {
    heading: 'Đột phá',
    entries: [
      { title: 'Bình cảnh', text: 'Đầy tu vi ở tầng 3, 6, 9 của mọi cảnh giới thì ngồi thiền không lên được nữa. Đầy tầng 10 thì tới cửa ải lên cảnh giới sau. Ô Thiền định đổi thành Đột phá, bấm vào để xem cơ hội và cái giá. Khí huyết hay linh lực chưa đầy thì bấm lần đầu là ngồi xuống hồi, bấm lần nữa mới mở bảng đột phá.' },
      { title: 'Tăng cơ hội', text: 'Chọn nơi linh khí dồi dào, hạ yêu thú hay kiếp tu để có thực chiến, dùng Phá Chướng Đan. Mỗi lần thất bại cũng cho 10% cảm ngộ, tối đa 30%. Cảnh giới càng cao thì bình cảnh càng khó và Phá Chướng Đan càng ít tác dụng: +25% ở Luyện Khí, 18% ở Trúc Cơ, 12% ở Kim Đan, 8% ở Nguyên Anh. Cao nhất là 90%.' },
      { title: 'Xung quan', text: 'Vận khí một lúc rồi bấm Space khi vạch trắng nằm trong vùng vàng, ba lần như vậy. Mỗi lần trúng cộng thêm cơ hội.' },
      { title: 'Động tĩnh', text: 'Đang đột phá thì yêu thú nhận ra từ rất xa. Bị đánh trúng, bước đi đóng bảng hay tải lại trang là thất bại, nên dọn sạch xung quanh trước.' },
      { title: 'Thất bại', text: 'Lùi một tầng và tu vi về 0, phải ngồi tích lại từ đó; bình cảnh đã qua thì không phải phá lại. Phá bình cảnh hỏng còn mất nửa khí huyết. Đột phá Trúc Cơ hỏng thì chỉ còn 10% khí huyết và già đi 3 tuổi; kết Kim Đan hỏng thì già đi 10 tuổi, kết anh hỏng thì già đi 30 tuổi. Phải có 80% khí huyết mới thử lại được.' },
      { title: 'Đột phá Trúc Cơ', text: 'Đầy tu vi ở Luyện Khí tầng 10 thì thử được, nhưng không có Trúc Cơ Đan thì chưa tới một nửa cơ hội. Thành công thì sống tới 200 năm, ngự được pháp bảo để phi hành và đánh.' },
      { title: 'Kết Kim Đan', text: 'Đầy tu vi ở Trúc Cơ tầng 10 thì thử được. Ngưng Đan Hoàn cộng nhiều cơ hội nhất, muốn luyện phải có yêu đan thượng phẩm, chắc nhất là ở Ma Viêm Thú. Thành công thì sống tới 400 năm, tự ngự không mà bay và luyện được pháp bảo bản mệnh.' },
      { title: 'Kết Nguyên Anh', text: 'Đầy tu vi ở Kim Đan tầng 10, và pháp bảo bản mệnh phải đạt cấp 3. Tu vi đầy rồi vẫn ngồi thiền để ôn dưỡng tiếp được. Kết Anh Đan cộng nhiều cơ hội nhất, muốn luyện phải có yêu đan cực phẩm của Băng Giao trên vùng băng tuyết phía bắc. Thành công thì sống tới 800 năm.' },
    ],
  },
  {
    heading: 'Thần thức',
    entries: [
      { title: 'Tầm nhìn', text: 'Chỉ thấy được trong phạm vi thần thức; tu vi và thần hồn càng cao càng xa. Bản đồ nhỏ nhớ những nơi đã đi qua.' },
      { title: 'Tìm đường', text: 'Cuộn chuột (hoặc chụm hai ngón) để thu nhỏ: mỗi địa danh đã biết có biểu tượng và tên. Nhấp vào đó là nhân vật tự đi tới. Trên bản đồ nhỏ, địa danh là chấm trắng viền sẫm.' },
      { title: 'Cột chỉ đường', text: 'Đứng gần cột bên đường lớn thì hiện hai tấm biển ghi nơi mỗi ngả dẫn tới và còn bao nhiêu mét. Nơi bạn chưa biết thì chữ trên biển đã mờ, chỉ đọc được quãng đường.' },
      { title: 'Trạm truyền tống', text: 'Ở phường thị, thành trấn, cảng, Thái Hư Kiếm Phái và Hàn Nguyệt Cung có viên đá khắc trận. Từ Luyện Khí, nhấp vào đá để chọn nơi tới: chỉ tới được viên bạn đã từng thấy, phí từ 20 linh thạch, càng xa càng đắt. Đang đánh nhau hay đang hộ tống thì không đi được.' },
      { title: 'Ngày và đêm', text: 'Một ngày đêm dài 8 phút, ngồi thiền thì trôi nhanh hơn. Đêm chỉ tối trời, không làm thần thức hẹp lại hay yêu thú mạnh lên.' },
      { title: 'Thu hẹp', text: 'Thiền định và liễm tức làm thần thức hẹp lại, nên hãy chọn chỗ an toàn để ngồi.' },
      { title: 'Quét thần thức', text: 'Mở khi vào Luyện Khí: ấn E là một làn sóng toả ra xa gấp 2,5 lần tầm nhìn, đang đi, bay hay ngồi thiền đều dùng được. Mỗi lần tốn 25 thần thức. Yêu thú, tu sĩ, linh thảo bị quét trúng giữ dấu 20 giây, hiện cả trên bản đồ nhỏ; ở ngoài màn hình thì có mũi tên chỉ về.' },
      { title: 'Màu của dấu', text: 'Xanh lá là yếu hơn bạn, vàng là ngang sức, đỏ là mạnh hơn, xanh ngọc là linh thảo. Người và yêu thú hơn kém chưa tới ba bậc thì tính là ngang sức.' },
      { title: 'Sóng làm lộ', text: 'Sa Hạt đang chui dưới cát bị quét trúng thì phải trồi lên, ảo ảnh của Huyễn Hồ thì tan. Từ Kim Đan, yêu thú kém bạn một cảnh giới còn choáng 1 giây; boss và tu sĩ thì không.' },
    ],
  },
  {
    heading: 'Chiến đấu',
    entries: [
      { title: 'Đánh', text: 'Mỗi lần ấn là một nhát chém. Còn xa kẻ đang khoá thì nhân vật tự bước tới rồi mới chém; chưa khoá ai thì tự khoá kẻ gần nhất trong vòng 10 mét. Nên tập với cọc gỗ trong làng trước khi ra ngoài.' },
      { title: 'Khoá mục tiêu', text: 'Nhấp vào yêu thú để khoá và đi tới gần; dưới chân nó có vòng vàng. Nhấp con khác để đổi, nhấp lại chính nó để bỏ. Nhấp xuống đất thì đi chỗ khác mà vẫn giữ khoá. Đòn đánh tự hướng về kẻ đang khoá nhưng pháp thuật bay thẳng, nó chạy thì vẫn trượt. Đỡ và nhảy né phải tự canh. Khuất khỏi thần thức là mất khoá.' },
      { title: 'Phòng thủ', text: 'Vòng đỏ khép lại là sắp bị đánh. Giữ phòng thủ thì chỉ chịu 30% sát thương. Tung pháp thuật tấn công là hạ thế đỡ, phải giữ lại từ đầu.' },
      { title: 'Vệt đỏ trên đất', text: 'Có loài báo đòn bằng đường đỏ hoặc vòng đỏ trên mặt đất: nó sắp húc, bổ xuống hay trồi lên đúng chỗ đó. Bước ra khỏi vệt đỏ là né được. Húc hụt thì nó choáng, đầu có sao, đó là lúc chém.' },
      { title: 'Tơ trói', text: 'Dính tơ của Độc Chu thì không đi, không nhảy được chừng 2 giây, nhưng vẫn đỡ và đánh được. Giữ phòng thủ lúc nó phun thì không dính.' },
      { title: 'Nhảy', text: 'Nhảy đúng lúc vòng đỏ khép hết thì né được hoàn toàn. Đang đi vẫn nhảy được, nhưng chạm đất phải nghỉ một chút.' },
      { title: 'Hồi phục', text: 'Khí huyết tự hồi chậm, linh lực cũng vậy; thiền định thì cả hai hồi nhanh hơn nhiều, đầy tu vi rồi vẫn ngồi được để hồi. Trúng độc thì mất máu dần trong vài giây.' },
      { title: 'Bỏ mạng', text: 'Yêu thú giết được người, và chết là mất nhân vật. Máu còn một nửa mà chưa thắng thì nên rút.' },
    ],
  },
  {
    heading: 'Ra ngoài làng',
    entries: [
      { title: 'Nơi an toàn', text: 'Quanh làng, tông môn và thành thị không có yêu thú. Ngoài đó thì chỗ nào cũng có thể gặp, kể cả linh địa.' },
      { title: 'Hỏi chuyện', text: 'Ở Làng Thanh Thạch, các tông môn, Phường thị Bến Đá và Thiên Đô có người để hỏi chuyện: nhấp vào họ, người đang đi sẽ đứng lại chờ. Mỗi người có vài chuyện, hỏi lại thì kể chuyện khác, và lời họ đổi theo cảnh giới của bạn.' },
      { title: 'Bị phát hiện', text: 'Dấu "!" đỏ trên đầu yêu thú là nó đã thấy bạn. Chạy đủ xa thì nó bỏ cuộc và về tổ.' },
      { title: 'Con đầu đàn', text: 'Loài nào thỉnh thoảng cũng có một con to hơn, khác màu, tên có chữ đầu đàn. Máu hơn gấp đôi, đánh đau hơn, nhưng rơi thêm một viên yêu đan tốt, và chắc chắn rơi thú hồn nếu loài đó có hệ. Quanh làng khởi đầu không có.' },
      { title: 'Ảo ảnh', text: 'Huyễn Hồ hiện thành ba con giống hệt nhau, chỉ một con là thật. Chém vào ảo ảnh thì nó tan; quét thần thức (E) trúng ảo ảnh thì nó tan và con thật choáng.' },
      { title: 'Lẻn qua', text: 'Liễm tức thì yêu thú chỉ nhận ra bạn khi ở rất gần, khoảng một phần ba bình thường.' },
      { title: 'Dọn chỗ ngồi thiền', text: 'Đang thiền thì nhìn rất gần, dễ bị đánh bất ngờ. Hãy hạ yêu thú quanh đó trước: tổ bị dọn thì khoảng 2 năm mới có con khác, và không con nào tới khi bạn còn ở ngay đó.' },
      { title: 'Yêu đan', text: 'Mở Túi đồ (L), chọn yêu đan, bấm Luyện hoá để đổi thành tu vi. Mỗi viên làm mất 15% khí huyết. Trong một tầng, viên thứ hai cùng phẩm chỉ được 75% tu vi, viên thứ ba 50%, từ viên thứ tư là 25%; lên tầng mới thì lại đủ.' },
    ],
  },
  {
    heading: 'Cơ duyên',
    entries: [
      { title: 'Tìm ở đâu', text: 'Hang động, phế tích, bia cổ, cổ thụ và mộ cổ ngoài hoang dã, nơi nào chưa hưởng thì có viền sáng và tên. Trên bản đồ nhỏ, chấm vàng là nơi đã thấy mà chưa hưởng, chấm xám là đã hưởng. Thỉnh thoảng có tin đồn chỉ hướng, xem lại ở cuối bảng nhân vật (C). Mỗi nhân vật hưởng mỗi nơi một lần; càng xa Làng Thanh Thạch thì càng quý và càng nguy hiểm.' },
      { title: 'Hang động', text: 'Bên trong có một con đầu đàn. Đứng ngoài ấn E quét thần thức thì biết nó mạnh hay yếu hơn mình. Vào thì nó lao ra; hạ được thì lấy linh thạch và một thú hồn, chạy đủ xa thì nó về hang và hồi đầy máu.' },
      { title: 'Phế tích', text: 'Bấm Space khi vạch trắng nằm trong vùng vàng, trúng 2 trong 3 lần là mở, được linh thạch và đan dược hoặc linh thảo quý. Hỏng hay bị ngắt thì mất 30% khí huyết, một năm sau mới thử lại được.' },
      { title: 'Bia cổ', text: 'Từ Luyện Khí, ngồi yên 20 giây trước bia thì từ đó mọi lần đột phá +2% cơ hội, nhiều bia thì cộng dồn. Bị đánh trúng thì ngồi lại từ đầu.' },
      { title: 'Cổ thụ', text: 'Linh quả trên cây ăn tại chỗ, được nửa tầng tu vi đang tu, nên để dành tới tầng cao thì lợi hơn. Tu vi đang đầy thì chưa ăn được, quả vẫn còn đó.' },
      { title: 'Mộ cổ', text: 'Chọn một trong hai. Viếng thì sát nghiệp −5 và lần đột phá tới +5% cơ hội, không cộng dồn. Đào thì được linh thạch và một viên đan, nhưng sát nghiệp +10; từ 20 là có người truy sát.' },
    ],
  },
  {
    heading: 'Bí cảnh',
    entries: [
      { title: 'Cửa bí cảnh', text: `Từ Luyện Khí tầng ${REALM_LEVEL}, cứ ${REALM_YEARS} năm có một cửa vòm sáng màu ngọc mở ra gần chỗ bạn, có mũi tên và chấm trên bản đồ nhỏ chỉ tới. Cửa chờ tới khi bạn vào, đi xa quá thì nó tan rồi lại hiện gần bạn. Bỏ lỡ nhiều năm cũng chỉ được một lượt, nên vào sớm thì lượt sau tới sớm.` },
      { title: 'Linh nhãn', text: `Bên kia cửa là hòn đảo có ba linh nhãn, mỗi nơi một đàn yêu thú giữ, đàn sau dữ hơn đàn trước và đàn cuối có con đầu đàn. Hạ hết đàn rồi tới giữa nền đá ngồi thiền (Z): linh khí dày gấp ba linh địa, được ${EYE_SECONDS} giây thì cạn. Đứng dậy thì phần còn lại vẫn để dành. Tu vi vẫn dừng ở bình cảnh, nên gần đầy thì đột phá trước khi vào.` },
      { title: 'Giờ giấc', text: `Mỗi chuyến ${TRIP_SECONDS / 60} phút, hết giờ thì bị đẩy về chỗ đã vào. Muốn về sớm thì bấm Rời đi hoặc nhấp vào lối ra. Cạn cả ba linh nhãn thì được thêm một viên đan hợp cảnh giới. Đóng game giữa chừng là mất chuyến đó.` },
      { title: 'Nguy hiểm', text: 'Trong đảo không bay hay xuất khiếu được, yêu thú không rơi gì, và ngã xuống là chết thật; mộ nằm ở ngoài, gần chỗ cửa. Đánh không nổi thì cứ rời đi, những linh nhãn đã hưởng vẫn là của bạn.' },
    ],
  },
  {
    heading: 'Tu sĩ qua đường',
    entries: [
      { title: 'Gặp trên đường', text: 'Đi dọc các con đường lớn thì gặp tu sĩ khác, ở linh địa thì có người ngồi thiền. Nhấp vào họ để xem tên, cảnh giới và bắt chuyện. Ai hơn bạn từ 6 bậc trở lên thì không nhìn thấu.' },
      { title: 'Tán tu', text: 'Áo nhạt màu, không gây sự với ai. Bị đánh thì họ đánh trả, yếu máu thì bỏ chạy.' },
      { title: 'Đồng đạo', text: `Cùng thời với bạn có ${PEER_COUNT} tán tu cũng đang tu luyện. Tuổi bạn thêm một năm thì họ cũng sống một năm: lên tầng, đột phá, có người hỏng, có người chết. Bắt chuyện rồi thì thành người quen, ghi ở cuối bảng nhân vật (C) với cảnh giới lần cuối bạn gặp hoặc nghe nói. Người quen dễ gặp lại hơn, và tên hiện dưới chân. Giết hay đoạt xá họ là mất hẳn người đó.` },
      { title: 'Luận bàn', text: `Bắt chuyện với người quen không thù bạn thì có nút Luận bàn, mỗi người mỗi năm một trận. Đánh thật, nhưng ai còn ${SPAR_YIELD * 100}% khí huyết thì hai bên thu tay, không ai chết, xong thì khí huyết trở lại như trước trận. Thắng thì được cảm ngộ bằng 3 tới 30% tu vi một tầng, đối thủ càng hơn bậc càng nhiều; thua cũng được 5%. Thắng ai lần đầu thì người đó tặng một viên đan. Chạy xa hay bay lên là bỏ dở.` },
      { title: 'Ơn', text: 'Bắt chuyện mà người đó sắp tới cửa ải, hoặc vừa đột phá hỏng, thì hiện bảng nói họ cần đan gì. Có đúng viên đó thì ấn G để tặng: họ dễ qua cửa ải hơn và mang ơn bạn. Dùng đan rồi mà gặp lại, họ trả ơn bằng linh thạch và một viên đan, cho viên đan càng quý thì trả càng nhiều. Người mang ơn dễ gặp lại hơn.' },
      { title: 'Hộ pháp', text: `Đang đi ngoài hoang dã mà chân trời loé sáng, có mũi tên tím và chấm nhấp nháy trên bản đồ nhỏ, là có đồng đạo sắp qua cửa ải lớn. Họ chờ ${WAIT_SECONDS} giây; tới gần thì họ bắt đầu xung quan ${WAVE_COUNT} lần, mỗi lần một đợt yêu thú kéo tới cắn họ. Đánh con nào thì con đó quay sang bạn một lúc. Giữ trọn một đợt thì họ thêm ${Math.round(WARD_ODDS * 100)}% cơ hội, họ bị cắn kiệt sức thì hỏng ngay. Tặng đúng viên đan họ cần (G) thì vẫn được cộng thêm. Yêu thú này không rơi gì.` },
      { title: 'Đáp lễ', text: 'Giữ được ít nhất một đợt thì qua hay hỏng họ cũng mang ơn: gặp lại thì trả linh thạch, và lần tới bạn qua cửa ải lớn, họ tới ngồi canh, động tĩnh chỉ còn một nửa. Người đang thù bạn mà được hộ pháp thì thôi thù. Bỏ đi thì không sao. Ra tay lúc họ xung quan thì họ gãy ngay và ghi thù.' },
      { title: 'Thù', text: 'Đánh đồng đạo mà người đó còn sống thì họ ghi thù, và ôm hận mà tu nhanh hơn. Khi đã hơn bậc bạn, họ lần theo tìm tới, hô một câu rồi mới đánh; gần làng và chợ thì họ không ra tay. Muốn xoá thù thì ấn G đền linh thạch trước khi đánh trả, đánh họ yếu máu rồi để họ chạy, hoặc tặng viên đan họ cần. Giết họ thì vẫn mang sát nghiệp.' },
      { title: 'Tin đồn', text: 'Mỗi năm có thể nghe một tin: ai đó kết đan, kết anh, toạ hoá hay bỏ mạng. Tin về người quen được kể trước. Vài tin gần nhất nằm cuối bảng nhân vật (C).' },
      { title: 'Kiếp tu', text: `Áo đen, đai đỏ. Thấy mình hơn bậc bạn thì chặn đường, hô một câu rồi ${HAIL_SECONDS} giây sau mới ra tay. Ấn G để nộp chừng ba phần mười linh thạch cho yên chuyện, hoặc chạy (bạn nhanh hơn một chút), liễm tức, đánh. Đã đánh nó rồi thì nó không nhận tiền nữa. Bạn mạnh hơn, ngang bậc, hoặc chưa tới Luyện Khí tầng 3 thì nó để yên.` },
      { title: 'Cao nhân', text: 'Tóc bạc, đi một mình, không để ý tới ai. Đánh họ thì bị giáng trả một đòn rất nặng vào chỗ có vòng đỏ. Lần đầu họ tha mạng, lần sau thì không.' },
      { title: 'Thương nhân', text: 'Áo tím hoặc hồng, có hai hộ vệ mặc giáp đi kèm. Đụng vào một người là cả nhóm biết: thương nhân bỏ chạy, hai hộ vệ cùng xông vào, khó hơn một kiếp tu nhiều. Hàng họ mang thì đáng giá.' },
      { title: 'Sát nghiệp', text: `Giết người vô tội thì mang sát nghiệp: tán tu, hộ vệ ${SIN.drifter}, thương nhân ${SIN.merchant}, cao nhân ${SIN.elder}. Giết kiếp tu hay người truy sát thì không. Xem ở bảng nhân vật (C). Mỗi năm tuổi tan bớt ${SIN_FADE}, ngồi thiền thì năm tháng trôi nhanh.` },
      { title: 'Người truy sát', text: `Áo xanh viền trắng. Sát nghiệp từ ${HUNTED_FROM} trở lên thì cứ một lúc lại có người lần theo bạn, dù bạn không ở trên đường; càng nặng càng dày, và kiếp tu cũng tới nhiều hơn. Họ không nhận linh thạch. Liễm tức (X) thì họ mất dấu: chỉ lùng quanh một vùng gần đó chừng ${SEARCH_SECONDS} giây rồi bỏ về, và trong lúc bạn còn liễm tức thì không ai mới lần tới. Đừng để họ đi sát bên cạnh. Vào gần làng hay tông môn thì họ chờ bên ngoài.` },
      { title: 'Họ đánh ra sao', text: 'Giống bạn: chém, đỡ, lướt ra xa, và phóng kiếm theo đường đỏ. Ăn hai nhát liền thì họ giơ kiếm đỡ một lúc, chờ họ hạ kiếm rồi hãy đánh tiếp.' },
      { title: 'Lỡ tay', text: 'Đòn của bạn bỏ qua người không gây sự. Muốn đánh họ thì phải khoá rồi ấn đánh hai lần. Hạ được thì có linh thạch, có khi thêm đan dược, linh thảo.' },
      { title: 'Chỗ yên ổn', text: 'Gần làng, tông môn, phường thị và thành thị thì kiếp tu và người truy sát không ra tay; chạy về đó thì họ bỏ cuộc, trừ khi bạn đã đánh trả.' },
    ],
  },
  {
    heading: 'Tông môn',
    entries: [
      { title: 'Gia nhập', text: `Nhấp vào người đứng đầu rồi bấm Bàn chuyện tông môn. ${SECTS.map((s) => `${s.name} (${s.master}) nhận từ ${stageName(s.needs)}: ${s.trial}`).join('. ')}. Mỗi lúc chỉ ở được một nơi; làm tán tu cũng đi hết được con đường tu luyện. Nút Tông môn trong bảng nhân vật (C) cho xem thế lực các phe.` },
      { title: 'Được gì', text: `Từ nội môn trở lên, chức càng cao càng nhiều: ${SECTS.map((s) => `${s.short} thì ${s.perkText} ${s.amounts[1] * 100} tới ${Math.round(s.amounts[3] * 100)}%`).join(', ')}. Mười năm được lĩnh bổng lộc một lần.` },
      { title: 'Việc tông môn', text: `Mỗi năm mỗi việc nhận được một lần: tuần sơn (+${DUTY_MERIT.patrol} cống hiến) đi xem ba nơi quanh sơn môn, hộ tống đồng môn (+${DUTY_MERIT.escort}) tới linh mạch, giữ linh mạch (+${DUTY_MERIT.vein}) qua ba đợt giáo đồ. Mũi tên màu lam chỉ chỗ. Góp linh thảo, yêu đan, da thú vào kho cũng được tới ${GIFT_MOST} cống hiến mỗi năm.` },
      { title: 'Chức vị', text: `${RANKS.slice(1, 4).map((r) => `${r.name} cần ${stageName(r.needs)} và ${r.earned} cống hiến`).join('; ')}. Tính tổng đã lập, tiêu đi rồi vẫn được tính.` },
      { title: 'Kho công đức', text: `Cống hiến đổi được đan dược, tới nội môn thì có Phá Chướng Đan và Trúc Cơ Đan, chân truyền thì có Ngưng Đan Hoàn. Thái Hư Kiếm Phái và Hàn Nguyệt Cung cho chép công pháp của mình, giá ${MANUAL_MERIT}. ${WARD_MERIT} cống hiến thì mời được trưởng lão tới ngồi canh lần đột phá cửa ải lớn kế tiếp, động tĩnh còn một nửa.` },
      { title: 'Cái giá', text: `Từ nội môn trở lên, chừng một nửa kiếp tu bạn gặp sẽ là giáo đồ Hắc Uyên Giáo: áo tím sẫm, không nhận linh thạch. Tông môn gọi ra trận mà vắng mặt thì mất ${ABSENT_MERIT} cống hiến. Ngoại môn thì đi lúc nào cũng được, chân truyền trở lên thì được tiễn đi khi tự lập tông môn, còn lại bỏ đi là phản môn: ${OUTRAGE_HUNTERS} lượt người đi bắt, hoặc về nộp ${PARDON_STONES} linh thạch tạ tội.` },
      { title: 'Đại chiến', text: `Chừng 30 năm một lần, Hắc Uyên Giáo đánh lên một tông môn, hoặc tông môn kéo quân tới chỗ chúng, tuỳ bên nào đang mạnh. Từ Luyện Khí tầng 4, ở tông môn nào thì được tông môn đó gọi, chờ tối đa ${WAR_PATIENCE} năm; tán tu thì tới gặp người đứng đầu để nhận đánh thuê. Thắng được ${WAR_MERIT} cống hiến, tán tu thì 80 tới 1.000 linh thạch theo cảnh giới. Thua thì kho công đức đóng cửa 8 năm.` },
      { title: 'Ba chặng', text: 'Trước hết giữ ba trụ hộ sơn, hoặc phá ba trụ của chúng. Rồi giáp lá cà. Cuối cùng kẻ cầm đầu bước ra, chỉ mình bạn đấu với nó, còn nửa máu thì nó gọi thêm người. Qua mỗi chặng được hồi ba phần khí huyết. Đánh gần đồng môn và giữ phòng thủ lúc vòng đỏ khép; lao vào một mình thì chết rất nhanh. Ngã xuống là chết thật, người quen ra trận cũng vậy. Bấm Rút lui hai lần là về, tính là thua.' },
      { title: 'Lập tông môn', text: `Từ Kim Đan, tới Di chỉ Lạc Hà Môn, trả ${FOUND_PRICE} linh thạch là dựng lại sơn môn: tự đặt tên, chọn màu áo, hai đệ tử đầu tiên theo vào ngay. Đang ở tông môn khác thì phải là chân truyền mới được tiễn đi. ${HALLS.map((h) => `${h.name} (${h.price}): ${h.text}`).join('. ')}.` },
      { title: 'Đệ tử', text: `Vài năm lại có người tới xin. Nhấp vào họ trong sân, hoặc mở mục Đệ tử trước đại điện: cắt đặt việc, mỗi năm chỉ điểm một lần, thưởng đan. Họ lên tầng, đột phá, già đi, và cùng bạn ra trận. Mỗi người ăn ${WAGE} linh thạch một năm lấy từ kho; kho cạn thì lòng người lung lay, có ngày bỏ sang Hắc Uyên Giáo, và bạn sẽ gặp lại họ ngoài chiến trường. Nên có người đi săn hay giữ linh mạch, hoặc tự bỏ thêm linh thạch vào kho.` },
      { title: 'Qua nhiều đời', text: `Bạn không còn thì tông môn vẫn còn: đệ tử mạnh nhất đứng ra lo liệu. Nhân vật sau ra đời khi nơi đó đã qua ${INTERREGNUM} năm, hỏi Lão Khương là biết hướng, vào được ngay không phải thử, và thấy tượng của người lập ra. Lên chân truyền và đạt Trúc Cơ thì được thách đấu để lấy lại chức chưởng môn, mỗi năm một lần. Nơi không còn ai thì từ Trúc Cơ, ${REVIVE_PRICE} linh thạch là gọi được người về. Tự bỏ nhân vật thì tông môn cũng vẫn còn.` },
    ],
  },
  {
    heading: 'Đại hội tỷ thí',
    entries: [
      { title: 'Ghi danh', text: `Cứ ${TOURNEY_EVERY} năm một kỳ, trên lôi đài ngoài cổng nam Thiên Đô. Tới kỳ thì có thiệp mời, nhận thì có mũi tên chỉ đường; nhấp vào ${REGISTRAR} cạnh đài để ghi danh, mở trong ${ENTRY_YEARS} năm. Phải từ Luyện Khí và sát nghiệp dưới ${HUNTED_FROM}. Không dự thì không mất gì, kỳ đó vẫn có người vô địch.` },
      { title: 'Luật trên đài', text: `Tám người cùng cảnh giới, thắng ba trận là vô địch. Ai còn ${SPAR_YIELD * 100}% khí huyết thì thua, không ai chết. Ra khỏi đài quá ${RING_OUT} giây cũng thua; hết ${MATCH_SECONDS} giây thì ai còn nhiều phần khí huyết hơn là thắng. Kỹ năng, pháp bảo dùng được; cấm đan dược, linh thú, phụ bảo, bay, thuấn di, xuất khiếu. Giữa hai trận được hồi đầy, chờ bao lâu cũng được. Tải lại trang giữa giải là xử thua.` },
      { title: 'Bốn thiên kiêu', text: `Kỳ nào cũng có họ, và họ nhớ lần trước ai thắng. ${STARS.map((s) => `${s.name} (${s.sect}): ${s.manner}`).join(' ')}` },
      { title: 'Người khác', text: 'Nhiều nhất ba đồng đạo ngang bậc bạn cũng dự, còn lại là tán tu; người quen thấp bậc hơn thì ngồi xem. Gặp người đang thù bạn trên đài thì đấu xong là hết thù, thắng hay thua cũng vậy. Đối thủ vòng đầu yếu hơn bạn một chút, tới chung kết thì hơn bạn một hai tầng.' },
      { title: 'Phần thưởng', text: `Thắng trận nào cũng được cảm ngộ, lần lượt ${INSIGHTS.map((i) => `${Math.round(i * 100)}%`).join(', ')} tu vi một tầng; người trong tông môn thêm ${WIN_MERIT} cống hiến mỗi trận. Từ Luyện Khí tới Nguyên Anh, vô địch được ${PRIZES.champion.join(', ')} linh thạch, á quân được ${PRIZES.second.join(', ')}. Vô địch còn chọn một viên đan cho cửa ải sắp tới (Nguyên Anh thì Diên Thọ Đan) hoặc một thú hồn hệ tuỳ ý.` },
      { title: 'Khôi thủ', text: 'Vô địch thì có hai chữ Khôi thủ cạnh tên tới kỳ sau, và kiếp tu chặn đường ít đi một nửa.' },
    ],
  },
  {
    heading: 'Boss',
    entries: [
      { title: 'Vùng đỏ', text: 'Đòn nào của boss cũng hiện vùng đỏ trên mặt đất, chỉ đứng trong đó mới trúng. Bước ra, nhảy đúng lúc, hoặc giữ phòng thủ để chịu 30%.' },
      { title: 'Vòng lửa', text: 'Có boss dậm đất làm vòng lửa lan ra, nhanh gấp đôi người đi bộ nên chạy không thoát. Nhảy (Space) đúng lúc lửa tới chân thì qua, hoặc giữ phòng thủ để chịu 30%. Nhảy xong phải nghỉ chân một chút, nên đừng nhảy sớm khi còn vòng sau.' },
      { title: 'Trụ trận', text: 'Có boss dựng trụ trận để che cho mình: còn trụ nào đứng thì đánh nó chỉ hiện chữ Trận che. Nhấp vào trụ, hoặc lại gần rồi ấn Q, để phá từng trụ. Trụ sáng lên là sắp bắn tia theo đường đỏ, phá kịp thì tia tắt.' },
      { title: 'Biến mất', text: 'Có boss chui vào hư không: lúc đó không ai đánh trúng nó, và vòng đỏ hiện ngay chỗ bạn đang đứng là chỗ nó sắp hiện ra. Bước đi ngay. Vòng đỏ rộng mà rỗng ở giữa thì ngược lại, chạy vào sát nó mới yên.' },
      { title: 'Khe nứt', text: 'Khe nứt mở theo cặp, cùng cặp thì cùng màu. Bước vào khe này thì ra ở khe kia, nhảy qua thì không lọt. Khe hẹp dần là sắp khép: khép lại thì nổ một vòng quanh nó, cả hai đầu.' },
      { title: 'Vũng độc', text: 'Có boss để lại vũng độc trên đất. Đứng trong đó thì mất máu liên tục, phòng thủ cũng không đứng lì được, nên phải đổi chỗ. Vũng tự khô sau một lúc, và khô hết khi boss gục hay bỏ cuộc.' },
      { title: 'Bóng thú', text: 'Có boss gọi bóng thú chạy ngang sân thành nhiều hàng khít nhau, chỉ chừa một hàng trống ngay cạnh chỗ bạn đứng. Bước sang hàng đó, đừng chạy dọc theo đường.' },
      { title: 'Yêu đan', text: 'Có boss nhả yêu đan ra sân. Nhấp vào đan để đánh: vỡ thì boss choáng lâu, để quá chừng 14 giây thì nó nuốt lại và hồi máu.' },
      { title: 'Đổi giai đoạn', text: 'Thanh máu lớn ở đầu màn hình có vạch chia, thường là một vạch giữa, con cuối cùng có hai. Xuống tới vạch thì boss nổi giận: lùi xa ra ngay, rồi nó đổi cách đánh.' },
      { title: 'Rút lui', text: 'Chạy ra xa hang chừng 55 mét thì boss thôi đuổi và về chỗ nằm, nhưng cũng hồi đầy máu. Nó không bị hất văng, không bị hút hay thu vào hồ lô, và không với tới người đang bay.' },
      { title: 'Phần thưởng', text: `Lần đầu hạ một boss thì được một chiến tích vĩnh viễn, xem ở bảng nhân vật (C). Khoảng ${BOSS_RESPAWN_DAYS / 365} năm sau nó sống lại, từ đó chỉ rơi đồ chứ không có thêm chiến tích. Không hạ boss vẫn đột phá được.` },
    ],
  },
  {
    heading: 'Luyện đan',
    entries: [
      { title: 'Nhờn thuốc', text: 'Uống liền nhiều viên cùng loại thì viên sau yếu hơn viên trước. Hồi Huyết Đan hồi 50, 40, 30, 20 rồi 10% khí huyết, cứ một phút không uống thì bớt một nấc. Dưỡng Thần Đan thêm 25, 20, 15 rồi 10% thần thức, hết tác dụng rồi cứ ba phút bớt một nấc. Tụ Khí Đan thêm 50, 40, 30, 20 rồi 10% tốc độ, mỗi cảnh giới chỉ 5 viên. Hồi Linh Đan hồi 40, 30, 20 rồi 10% linh lực, mỗi phút bớt một nấc. Cuồng Huyết Đan thêm 25, 20, 15 rồi 10% sức đánh, Kim Cương Đan bớt 20, 15, 10 rồi 5% sát thương, hết tác dụng rồi cứ hai phút bớt một nấc. Túi đồ (L) ghi viên tới còn được bao nhiêu.' },
      { title: 'Hái linh thảo', text: 'Linh thảo có viền sáng nhạt, mọc rải rác ngoài đồng, mỗi loại đất một loài. Nhấp vào cây là nhân vật tự đi tới hái. Hái rồi vài năm sau mới mọc lại.' },
      { title: 'Nhóm lò', text: 'Từ Luyện Khí tầng 1, ở bất cứ đâu cũng mở Túi đồ (L) rồi bấm Luyện đan để chọn đan phương. Bấm ra ngoài bảng để cất lò. Nguyên liệu và linh lực mất ngay khi nhóm lò.' },
      { title: 'Thêm lửa', text: 'Mỗi mẻ thêm lửa 3 lần. Bấm khi vạch trắng nằm trong vùng vàng, trúng mấy lần được mấy viên. Ngộ tính càng cao thì vùng vàng càng rộng.' },
      { title: 'Hỏng đan', text: 'Trượt cả 3 lần, đóng bảng hay bị đánh giữa chừng là mất cả mẻ. Lửa đang cháy thì nhấp xuống đất không bước đi, để khỏi lỡ tay. Hãy chọn chỗ không có yêu thú.' },
      { title: 'Đan khi đánh nhau', text: 'Cuồng Huyết Đan thêm sức đánh, Kim Cương Đan bớt sát thương phải chịu, mỗi viên có tác dụng 1 phút. Hai loại khắc nhau, viên này tan hết mới uống được viên kia. Cuồng Huyết Đan cũng không đi cùng Nhiên Huyết của Huyết Luyện Công. Hồi Linh Đan hồi ngay linh lực. Kim Cương Đan luyện bằng da thú.' },
      { title: 'Uống đan', text: 'Mở Túi đồ (L), chọn viên đan, bấm Uống. Đang đánh nhau thì ấn R để uống nhanh Hồi Huyết Đan, T để uống nhanh Hồi Linh Đan.' },
    ],
  },
  {
    heading: 'Phường thị',
    entries: [
      { title: 'Bảng treo thưởng', text: `Tấm bảng mái ngói ở Phường thị Bến Đá, Vương trướng Thương Lang, Thành Toái Tinh và Thiên Đô, nhấp vào để xem. Mỗi nơi có việc riêng, mỗi năm có ba tờ: hái thuốc, săn ác thú và hộ tống; cảnh giới càng cao thì tiền công càng nhiều. Mỗi lúc chỉ nhận được một việc, thẻ nhỏ dưới thẻ nhân vật nhắc bạn đang làm gì. Việc đã nhận không có hạn, bỏ dở không bị phạt nhưng tờ đó năm ấy không dán lại. Phàm nhân chỉ nhận được việc hái thuốc.` },
      { title: 'Săn ác thú', text: 'Mũi tên và chấm màu cam chỉ tới nó. Nó to khoẻ như con đầu đàn, sức theo cảnh giới của bạn lúc nhận việc, và không rơi gì: hạ xong thì tới bảng nào cũng lĩnh được linh thạch và một thú hồn. Chạy thoát cũng được, quay lại thì nó đã hồi đầy máu.' },
      { title: 'Hộ tống', text: `Nhận là lên đường ngay. Từ Bến Đá thì đi Cảng Vọng Hải, từ Thiên Đô thì đi Thiên Trụ Sơn, từ Thương Lang thì đi Bến Đá: đường này dài nhất, bị chặn ba lần, trả công gần gấp đôi. Toái Tinh ở ngoài đảo nên không có việc này. Tụt lại thì họ dừng chờ; cách quá ${LEASH / 8} mét trong ${LEFT_SECONDS} giây là hỏng việc. Dọc đường bị chặn ít nhất hai lần: yêu thú nhắm vào thương nhân, đánh con nào thì con đó quay sang bạn; rồi một kiếp tu hơn bạn một bậc nhắm vào bạn, hạ hắn hoặc ấn G nộp linh thạch cho qua. Để thương nhân bị cắn kiệt sức, để mất dấu kiếp tu, hay tải lại trang giữa đường đều là hỏng. Tới nơi thì trả công tại chỗ.` },
      { title: 'Tìm chợ', text: 'Phường thị Bến Đá nằm phía đông nam Làng Thanh Thạch. Nhấp vào người đứng trước sạp để mua bán.' },
      { title: 'Chợ ở nơi khác', text: 'Vương trướng Thương Lang trên thảo nguyên, Thành Toái Tinh ngoài đảo và Thiên Đô ở phía đông cũng có một quầy đan dược và một quầy pháp bảo Trúc Cơ. Cùng giá với Bến Đá, mỗi nơi một kho riêng, và nơi nào cũng thu mua như nhau.' },
      { title: 'Trang bị', text: `Giáp, ngọc bội và nhẫn, mỗi loại mặc một món. Ấn K mở khung Trang bị: chọn một ô rồi chọn món trong túi, khung cho thấy chỉ số nào lên, chỉ số nào xuống trước khi thay. Mặc từ Túi đồ (L) cũng được. Bến Đá, Thương Lang, Toái Tinh và Thiên Đô mỗi nơi bán vài món, mua rồi thì không bán lại được. Mặc vào hay cởi ra lúc nào cũng được, nhưng phải đủ cảnh giới.` },
      { title: 'Thần khí', text: `Boss nào cũng giữ một món thần khí, hạ nó là có. Ngoài chỉ số, mỗi món có một linh tính riêng: ${GEAR.filter((g) => g.boss).map((g) => `${itemById(g.id).name} của ${BOSSES.find((b) => b.id === g.boss)!.name}`).join(', ')}.` },
      { title: 'Lạc Chuỳ Lâu', text: `Lầu treo biển búa vàng ở quảng trường Thiên Đô, nơi duy nhất bán pháp bảo Kim Đan và Nguyên Anh. Mỗi năm một phiên ba món: pháp bảo bạn dùng được mà còn thiếu, và đan dược, nguyên liệu hiếm. Nhấp vào ${AUCTIONEER.name} để vào.` },
      { title: 'Đấu giá', text: `Giá mở ở sáu phần mười giá trị. Ấn Space để trả thêm; ${KNOCKS[2]} giây không ai trả nữa thì búa chốt. Mỗi vị khách có một mức cao nhất, sắp tới thì ngập ngừng, quá thì bỏ. Trả hụt không mất gì, pháp bảo đó năm sau bày lại. Đi khỏi hay đóng bảng là nhường.` },
      { title: 'Linh thạch', text: 'Tiền của người tu tiên. Bán da thú, yêu đan, linh thảo, đan dược để có linh thạch; số đang có hiện ở thẻ nhân vật và đầu Túi đồ.' },
      { title: 'Chuyến hàng', text: 'Mỗi món chỉ có vài cái, bán hết thì phải chờ chuyến hàng năm sau.' },
      { title: 'Buôn có lời', text: 'Mua nguyên liệu ở chợ về luyện rồi bán lại thì không lời. Tự hái linh thảo rồi luyện thành đan thì bán được giá hơn bán cây.' },
    ],
  },
  {
    heading: 'Linh thú',
    entries: [
      { title: 'Nhận nuôi', text: `${TAMER.name} ở Vương trướng Thương Lang bán thú non, từ Luyện Khí mới nuôi được, mỗi người một con. Muốn đổi con khác thì phải thả con đang nuôi, mà thả là nó đi hẳn. ${PETS.map((p) => `${p.name} (${p.price} linh thạch): ${p.text}`).join('. ')}.` },
      { title: 'Đi cùng', text: 'Nó chỉ cắn kẻ bạn đang đánh, không tự gây sự và không ai đánh nó. Bạn bay lên hay vào trận luận bàn thì nó đứng ngoài. Cất đi hay gọi ra ở thẻ Linh thú: mở bảng nhân vật (C) là thấy cột thẻ.' },
      { title: 'Nuôi lớn', text: `Có ${PET_TOP} bậc: ${PET_STAGES.join(', ')}. Mỗi năm nó lớn thêm một chút, cho ăn yêu đan thì nhanh hơn: hạ phẩm bằng ${FODDER['core-low']} năm, trung phẩm ${FODDER['core-high']}, thượng phẩm ${FODDER['core-top']}, cực phẩm ${FODDER['core-prime']}. Nó không lên quá cảnh giới của bạn: Trúc Cơ thì tới bậc hai, Kim Đan bậc ba, Nguyên Anh bậc bốn.` },
    ],
  },
  {
    heading: 'Kim Đan',
    entries: [
      { title: 'Ngự không', text: 'Ấn F là bay, không cần pháp bảo. Tay rảnh nên vẫn ra được đòn pháp bảo (phím 4) khi đang bay, nhưng tốn linh lực gấp rưỡi. Cầm một món Kim Đan hay Nguyên Anh thì cách bay đổi theo món đó. Chém, đỡ, nhảy và kỹ năng công pháp thì phải đáp xuống.' },
      { title: 'Lộ mình trên không', text: 'Ra đòn khi đang bay thì lộ mình 15 giây. Yêu thú thường không với tới, bị đánh thì chạy về tổ dưỡng thương; Phong Ưng thì bổ tới, Ma Viêm Thú và Băng Giao thì phun lên tận nơi. Trên không không đỡ, không nhảy được, chỉ có thể bay ra khỏi tầm.' },
      { title: 'Luyện bản mệnh', text: 'Mở Túi đồ (L), bấm Luyện đan, rồi chọn một pháp bảo đang có làm phôi. Cần 2 yêu đan thượng phẩm, 3 ma giác, 100 linh lực, 40% khí huyết và 5 năm tuổi thọ. Trúng lửa ít nhất 2 trên 3 lần là thành; hỏng hay bị ngắt thì mất hết, chỉ giữ được phôi.' },
      { title: 'Pháp bảo Kim Đan', text: 'Trấn Sơn Ấn, Lôi Trận Kỳ, Thanh Đồng Chung chỉ người kết đan mới dùng được. Mua ở Lạc Chuỳ Lâu trong Thiên Đô, phải đấu giá, thường quanh 900 tới 1100 linh thạch. Hạ ba boss Kim Đan cũng có một phần ba cơ hội nhặt được: Ma Uyên Cự Viên rơi Ấn, Trấn Thành Thạch Khôi rơi Chuông, Hư Không Thú rơi Kỳ.' },
      { title: 'Mỗi lúc một món', text: 'Luyện thành rồi thì không đổi được sang món cùng bậc. Đòn riêng của món đó đổi thành đòn bản mệnh mạnh hơn hẳn. Vẫn cầm món khác để dùng đòn thường được.' },
      { title: 'Dung luyện', text: 'Bản mệnh là món Trúc Cơ thì cũng trong bảng Luyện đan, hoà được nó vào một món Kim Đan; lên Nguyên Anh lại hoà được vào một món Nguyên Anh. Giá bằng một lần luyện bản mệnh. Thành thì món mới là bản mệnh, giữ nguyên cấp ôn dưỡng, món cũ tan mất. Hỏng thì chỉ mất nguyên liệu, bản mệnh cũ vẫn còn.' },
      { title: 'Ôn dưỡng', text: 'Ngồi thiền thì bản mệnh lớn dần, từ cấp 1 lên cấp 3; linh khí nơi ngồi càng dày càng nhanh. Cấp 2 đánh mạnh hơn 25%, cấp 3 mạnh hơn 50%, Kiếm Vũ còn thêm một bóng kiếm mỗi cấp.' },
    ],
  },
  {
    heading: 'Nguyên Anh',
    entries: [
      { title: 'Xuất khiếu', text: 'Ấn V thì nguyên anh rời xác, nhấp chỗ nào nó bay tới đó, rất nhanh, xuyên qua mọi thứ và không ai thấy. Đi xa thân xác nhất là 300 mét. Tốn thần thức suốt lúc ở ngoài, đầy thì được chừng nửa phút. Ấn V lần nữa là về ngay.' },
      { title: 'Thân xác bỏ lại', text: 'Thân xác ngồi yên, yêu thú vẫn thấy và đánh được. Bị đánh là nguyên anh về ngay. Hãy giấu xác ở chỗ vắng.' },
      { title: 'Thuấn di', text: 'Ấn D là hiện ra ở phía con trỏ, cách tối đa 60 mét, xuyên qua yêu thú, tường và sông hẹp. Tốn 60 linh lực, chờ 12 giây. Đang ngự không cũng dùng được.' },
      { title: 'Thoát xác', text: 'Bị giết thì nguyên anh bay ra, có 14 giây để tới linh địa. Mũi tên xanh chỉ linh địa gần nhất. Tới kịp thì dựng lại thân xác, tu vi lùi về Kim Đan tầng 8, hao 60 năm tuổi thọ. Không kịp là chết hẳn. Hết thọ nguyên thì không thoát được.' },
      { title: 'Đoạt xá', text: `Đang thoát xác thì nhấp vào một tu sĩ qua đường: nguyên anh đuổi theo, chạm được là chiếm thân xác người đó. Bạn mang tu vi và dáng vẻ của họ, không già thêm; tên, linh căn, công pháp, túi đồ và bản mệnh giữ nguyên. Kẻ mạnh hơn bạn (chữ đỏ) thì chống cự: bấm Space đúng lúc vạch vào vùng vàng, trượt thì mất ${SEIZE_SLIP} giây. Cao nhân thì không nhập được.` },
      { title: 'Cái giá của đoạt xá', text: `Cả đời chỉ một lần, và từ đó bị giết là chết hẳn, không thoát xác được nữa. Chiếm xác người vô tội thì sát nghiệp nặng hơn cả giết họ: tán tu, hộ vệ ${SIN.drifter + SEIZE_SIN}, thương nhân ${SIN.merchant + SEIZE_SIN}, đủ để bị truy sát ngay. Kiếp tu và người truy sát thì không tính. Chiếm phải thân xác Kim Đan thì phải kết anh lại.` },
      { title: 'Liều ở đâu', text: 'Nguyên anh bay được chừng 500 mét trước khi tan. Phần lớn thế giới có linh địa trong tầm đó, nhưng ở Ma Uyên hay Đảo Vạn Thú thì rất sát, chậm một nhịp là không kịp.' },
      { title: 'Pháp bảo Nguyên Anh', text: 'Thất Tinh Kiếm Hạp, Giang Sơn Đồ, Minh Nguyệt Kính chỉ người có nguyên anh mới dùng được. Mua ở Lạc Chuỳ Lâu trong Thiên Đô, phải đấu giá, thường quanh 2700 tới 3300 linh thạch. Mỗi lần hạ Vạn Thú Yêu Hoàng có một phần ba cơ hội nhặt được một món còn thiếu.' },
      { title: 'Dùng Kiếm Hạp', text: 'Tung hộp rồi phải chém liền tay: mỗi nhát phóng một thanh kiếm vào kẻ địch cách chừng 24 mét trở lại. Hết 12 giây mà chưa phóng đủ thì kiếm tan, không có đòn kết.' },
      { title: 'Dùng Giang Sơn Đồ', text: 'Trải tranh lên chỗ kẻ địch đang đứng và đánh trong tranh. Kẻ trong tranh chậm đi hơn một nửa, boss chỉ chậm một phần năm. Khoá một kẻ trong tranh rồi ấn Q thì bạn hiện ra ngay cạnh nó.' },
      { title: 'Dùng Minh Nguyệt Kính', text: 'Đứng yên, đưa con trỏ tới đâu chùm sáng rọi tới đó; trên màn hình cảm ứng thì chạm và kéo ngón tay. Chùm sáng xuyên qua cả hàng. Bước đi, đỡ, nhảy, chém hay thuấn di là gương tắt. Linh lực không được trả lại, nhưng chiếu càng ít thì hồi càng nhanh, nên cứ mạnh dạn tắt mà né.' },
    ],
  },
  {
    heading: 'Pháp bảo và phi hành',
    entries: [
      { title: 'Ngự pháp bảo', text: 'Mở khi đạt Trúc Cơ và có pháp bảo. Mua ở Khí phường trong Phường thị Bến Đá hoặc quầy pháp bảo ở ba thành khác, mua trước Trúc Cơ cũng được. Có nhiều món thì mở Trang bị (K) để so rồi đổi.' },
      { title: 'Đòn pháp bảo', text: 'Ấn 4 để ra đòn riêng của món đang dùng. Đòn nào cần ngắm thì hướng về kẻ đang khoá, không khoá ai thì theo con trỏ; ấn đá, trận cờ và tranh đặt được cách người tối đa 20 mét. Đổi pháp bảo thì vẫn phải chờ hồi xong đòn cũ. Ngự pháp bảo bay lên thì nó quay về dưới chân ngay.' },
      { title: 'Phi hành', text: 'Ấn F để bay lên, rồi nhấp chỗ muốn tới. Bay thẳng qua sông biển, núi non, nhà cửa; yêu thú không thấy bạn, trừ khi bạn ra đòn từ trên không.' },
      { title: 'Linh lực', text: 'Ở trên không thì linh lực cạn dần, kể cả khi đứng yên. Cạn hết thì phải bay tới chỗ đứng được gần nhất để đáp.' },
      { title: 'Đáp xuống', text: 'Ấn F lần nữa. Đang ở trên nước hay mái nhà thì tự bay tới chỗ trống gần nhất. Phải đáp rồi mới đánh, thiền, luyện đan hay mua bán được; Kim Đan thì ra được đòn pháp bảo từ trên không.' },
    ],
  },
  {
    heading: 'Phụ bảo',
    entries: [
      { title: 'Mang thêm pháp bảo', text: 'Món đang cầm là chủ bảo: phím 4, phi hành và thú hồn đều theo nó. Từ Kim Đan mang thêm được một phụ bảo, Nguyên Anh thì hai. Mở Trang bị (K), nhấp ô Phụ bảo rồi chọn món trong túi. Đang đánh nhau thì không đổi được.' },
      { title: 'Tự ra tay', text: `Phụ bảo bay quanh người và ra tay theo việc bạn làm, không có phím riêng: chém, nhảy né, giơ đỡ, ra kỹ năng, mỗi món chờ một việc khác. Mỗi lần ra tay tốn một ít linh lực; linh lực xuống dưới ${SIDE_FLOOR * 100}% thì chúng nghỉ, để phần còn lại cho bạn. Món đang nghỉ thì tối màu đi.` },
      { title: 'Chọn món nào', text: 'Hay đỡ thì mang Trấn Sơn Ấn, hay nhảy né thì Phong Phiến, hay quên đỡ thì Thanh Đồng Chung. Ra kỹ năng liên tục thì Lôi Trận Kỳ, hay cạn linh lực thì Vân Hồ Lô.' },
      { title: 'Bản mệnh và thú hồn', text: `Bản mệnh làm phụ bảo cũng được, ở cấp 2 và cấp 3 thì mạnh gấp ${SIDE_NATAL.slice(1).map((n) => n.toLocaleString('vi-VN')).join(' và ')}. Thú hồn khảm trong món phụ không có tác dụng; đòn của nó mang hệ của chủ bảo.` },
      { title: 'Khi nào không có', text: 'Liễm tức thì phụ bảo thu lại khỏi tầm mắt. Trên lôi đài đại hội thì bị cấm.' },
      ...TREASURES.map(({ id }) => {
        const { when, deed, mana, rest } = SIDE_RELICS[id];
        return { title: itemById(id).name, text: `${when}: ${deed}${mana ? ` Tốn ${mana} linh lực${rest ? `, nghỉ ${rest} giây` : ''}.` : ''}` };
      }),
    ],
  },
  {
    heading: 'Thú hồn và ngũ hành',
    entries: [
      { title: 'Nhặt thú hồn', text: 'Yêu thú mang hệ nào thì thỉnh thoảng rơi thú hồn hệ đó, con đầu đàn và boss thì chắc chắn rơi. Loài mạnh rơi viên cấp cao hơn. Sói rừng không có hệ nên không rơi. Khoá một con thì thấy hệ của nó cạnh tên.' },
      { title: 'Ghép', text: `Mở Túi đồ (L), bấm Luyện đan: ${MERGE_COUNT} viên cùng hệ cùng cấp ghép thành một viên cấp cao hơn, tối đa cấp ${TOP_SOUL}. Từ Luyện Khí là ghép được, lần nào cũng thành. Viên không dùng tới thì bán ở quầy pháp bảo.` },
      { title: 'Khảm', text: 'Từ Trúc Cơ, mở Trang bị (K), chọn ổ thú hồn của pháp bảo đang cầm; món khác thì chọn trong Túi đồ (L). Mỗi pháp bảo có bộ thú hồn riêng, mỗi hệ một viên, và chỉ món đang cầm có tác dụng. Tháo ra lúc nào cũng được, không mất. Dung luyện thì thú hồn đi theo sang món mới.' },
      { title: 'Tác dụng', text: `Viên cấp ${TOP_SOUL}: ${ELEMENTS.map((e) => `${e.name} ${describeSoul(e.id, TOP_SOUL)}`).join(', ')}.` },
      { title: 'Theo linh căn', text: 'Thiên linh căn chỉ khảm được một viên đúng hệ mình, nhưng sức viên đó gấp đôi. Tạp linh căn khảm hệ nào cũng được: 2 viên ở Trúc Cơ, 3 ở Kim Đan, 5 ở Nguyên Anh.' },
      { title: 'Tương khắc', text: `Đánh trúng kẻ thuộc hệ mình khắc thì sát thương +${Math.round(OVERCOME * 100)}%, số hiện màu vàng có dấu chấm than; bị khắc thì không phải chịu gì thêm. ${ELEMENTS.map((e) => `${e.name} khắc ${elementById(e.beats).name}`).join(', ')}.` },
      { title: 'Viên làm chủ', text: 'Đòn của Thiên linh căn luôn mang hệ của mình. Đòn của Tạp linh căn mang hệ của viên làm chủ, đổi trong Trang bị (K) lúc nào cũng được, nên gặp ai cũng chọn được hệ khắc.' },
      { title: 'Ngũ Hành Luân Chuyển', text: `Tạp linh căn khảm đủ năm hệ vào món đang cầm thì sức đánh +${Math.round(CYCLE.attack * 100)}% và sát thương phải chịu −${Math.round(CYCLE.armor * 100)}%.` },
    ],
  },
  {
    heading: 'Phím tắt',
    entries: [
      { title: 'Kỹ năng', text: 'Q đánh, giữ W phòng thủ, E quét thần thức, Space nhảy, 1, 2, 3 kỹ năng công pháp, 4 đòn pháp bảo, F phi hành, D thuấn di, Z thiền định và đột phá, X liễm tức, V xuất khiếu. Thuấn di, Hoả Đạn, Phong Bộ, Ngự Kiếm, Cuồng Phong, Trấn Áp, Lôi Trận, Khai Đồ, Chiếu Nguyệt và các đòn bản mệnh của chúng hướng theo con trỏ, còn bấm nút thì hướng ra trước mặt. Đang khoá mục tiêu thì đòn đánh hướng về nó; bấm nút Phong Bộ hay Thuấn di lúc đứng yên thì lùi xa nó.' },
      { title: 'Khác', text: 'C mở bảng nhân vật, K mở trang bị, L (hoặc B) mở túi đồ. Cạnh các bảng đó có cột thẻ để chuyển qua lại, thêm Kỹ năng công pháp và Linh thú khi đã có. Trong túi đồ có nút Luyện đan để luyện đan, ghép thú hồn và luyện bản mệnh, R uống Hồi Huyết Đan, T uống Hồi Linh Đan, M tắt hay bật tiếng, Escape đóng bảng, cuộn chuột hoặc + − để phóng to thu nhỏ, phím mũi tên để dời khung nhìn.' },
    ],
  },
  {
    heading: 'Âm thanh',
    entries: [
      { title: 'Tắt tiếng', text: 'Ấn M, hoặc nút loa ở góc trên bên phải rồi bấm Tắt tiếng. Bảng đó còn chỉnh riêng tiếng động, tiếng nền và nhạc ngồi thiền. Trình duyệt này nhớ mức đã chọn.' },
      { title: 'Nghe thấy gì', text: 'Chỉ nghe được thứ nằm trong thần thức, càng xa càng nhỏ, lệch trái hay phải theo phía nó đứng. Yêu thú vừa phát hiện ra bạn thì gầm lên một tiếng. Tiếng nền đổi theo vùng đất, gần nước thì nghe nước chảy, đêm xuống rừng có côn trùng.' },
    ],
  },
  {
    heading: 'Lưu game',
    entries: [{ title: 'Tự lưu', text: HAS_ACCOUNTS ? 'Game tự lưu mỗi 5 giây vào trình duyệt này. Muốn chơi tiếp trên máy khác thì đăng nhập ở cuối bảng nhân vật (phím C): khi đó game còn lưu lên mạng chừng 2 phút một lần, lúc đột phá và lúc rời trang. Mỗi lúc chỉ chơi trên một máy.' : 'Game tự lưu mỗi 5 giây vào trình duyệt này. Đổi máy hoặc xoá dữ liệu trình duyệt là mất.' }, ...(HAS_ACCOUNTS ? [{ title: 'Thiên Khung Bảng', text: 'Nút Xếp hạng ở góc phải mở bảng năm mươi người tu vi cao nhất; bằng nhau thì ai trẻ hơn đứng trên. Ai cũng xem được. Đăng nhập rồi thì khắc tên nhân vật lên bảng được: tên tự chọn và sửa được, tu vi thì tự ghi theo mỗi lần lưu lên mạng, chỉ lên chứ không xuống. Nhân vật chết hay bạn tạo người mới thì tên vẫn còn trên bảng, muốn bỏ thì bấm × ở dòng của mình. Người có nhãn NPC là của game, mạnh dần theo ngày, nhưng không ai vượt Nguyên Anh tầng 8.' }] : [])],
  },
];

/** Tên những nơi có quầy hàng. */
const SITE_NAMES: Record<string, string> = { 'phuong-thi-ben-da': 'Phường thị Bến Đá', 'vuong-truong-thuong-lang': 'Vương trướng Thương Lang', 'thanh-toai-tinh': 'Thành Toái Tinh', 'thien-do': 'Thiên Đô' };

export class Guide {
  private readonly button = element<HTMLButtonElement>('#guide-open');
  private readonly panel = element('#guide');

  /** beforeOpen để đóng bảng nằm cùng chỗ. */
  constructor(beforeOpen: () => void) {
    for (const { heading, entries } of GUIDE) {
      this.addSection(heading, this.list(entries));
      if (heading === 'Ra ngoài làng') this.addSection('Yêu thú', ...this.bestiary());
      if (heading === 'Boss') this.addSection('Các boss', ...this.bosses());
      if (heading === 'Luyện đan') this.addSection('Linh thảo và đan phương', ...this.herbary(), this.list(this.recipes()));
      if (heading === 'Phường thị') this.addSection('Quầy hàng', this.list(MERCHANTS.map((m) => ({ title: `${m.shop} của ${m.name}, ${SITE_NAMES[m.site]}`, text: `Bán: ${m.sells.map((o) => `${itemById(o.item).name} (${o.price})`).join(', ')}. Thu mua: ${[...m.buys.filter((id) => !readSoul(id)).map((id) => itemById(id).name), ...(m.buys.some(readSoul) ? ['mọi loại thú hồn'] : [])].join(', ')}.` }))));
      if (heading === 'Pháp bảo và phi hành') this.addSection('Các pháp bảo', ...this.armoury());
      if (heading === 'Chiến đấu') this.addSection('Kỹ năng công pháp', this.list([...[...TECHNIQUES, ...SPECIALS].map((t) => ({ title: t.name, text: t.arts.map((a) => `Tầng ${a.level}, ${a.name}: ${a.description}`).join(' ') })), ...SCRIPTURES.map((s) => ({ title: `${s.name} (${GRADE_REALMS[s.grade]})`, text: `${[...s.gains, ...s.costs].join('. ')}. ${s.art.name}: ${s.art.description}` }))]));
    }
    this.addSection('Vật phẩm', this.list(ITEMS.filter((i) => !readSoul(i.id)).map((i) => ({ title: i.name, text: i.description }))));
    this.panel.querySelector('details')!.open = true;
    this.button.addEventListener('click', (e) => {
      if (this.panel.hidden) beforeOpen();
      this.toggle();
      // Bấm bằng chuột xong thì trả phím Space về cho bản đồ.
      if (e.detail) this.button.blur();
    });
    element('#guide-close').addEventListener('click', () => this.toggle(false));
  }

  toggle(open = this.panel.hidden): void {
    this.panel.hidden = !open;
    this.button.setAttribute('aria-expanded', String(open));
  }

  private addSection(heading: string, ...content: HTMLElement[]): void {
    const section = document.createElement('details');
    const title = document.createElement('summary');
    title.textContent = heading;
    section.append(title, ...content);
    this.panel.append(section);
  }

  private list(entries: GuideEntry[]): HTMLElement {
    const list = document.createElement('dl');
    for (const entry of entries) list.append(...this.describe(entry));
    return list;
  }

  /** Một mục có hình bên trái, tên và vài dòng chữ bên phải. */
  private illustrated(rows: string[], colors: Record<string, string>, name: string, facts: string, tip: string): HTMLElement {
    const make = (tag: string, text: string, className = '') => {
      const el = document.createElement(tag);
      el.textContent = text;
      el.className = className;
      return el;
    };
    const text = document.createElement('div');
    text.append(make('h4', name), make('p', facts, 'facts'), make('p', tip));
    const entry = document.createElement('div');
    entry.className = 'entry';
    entry.append(pixelCanvas(rows, Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, `#${v}`]))), text);
    return entry;
  }

  private armoury(): HTMLElement[] {
    return TREASURES.map((t) => {
      const { rows, colors } = TREASURE_SPRITES[t.id];
      const { name } = itemById(t.id);
      return this.illustrated(rows, colors, name, `${t.grade > 1 ? `Cần ${GRADE_REALMS[t.grade]}. Ngự không nhanh` : 'Nhanh'} gấp ${(t.speed / WALK_SPEED).toLocaleString('vi', { maximumFractionDigits: 1 })} lần đi bộ, tốn ${t.drain.toLocaleString('vi')} linh lực mỗi giây.`, `Đòn ${t.strike.name}: ${t.strike.description} Tốn ${t.strike.mana} linh lực, hồi ${t.strike.cooldown} giây. Bản mệnh, đòn ${t.natalStrike.name}: ${t.natalStrike.description} Tốn ${t.natalStrike.mana} linh lực, hồi ${t.natalStrike.cooldown} giây.`);
    });
  }

  private herbary(): HTMLElement[] {
    return HERBS.map((h) => {
      const { rows, colors } = HERB_SPRITES[h.id];
      return this.illustrated(rows, colors, itemById(h.id).name, `Mọc ở ${h.home}. Mọc lại sau ${h.regrowYears} năm.`, itemById(h.id).description);
    });
  }

  private recipes(): GuideEntry[] {
    return RECIPES.map((r) => {
      const { name, description } = itemById(r.pill);
      return { title: name, text: `${r.needs.map((n) => `${n.count} ${itemById(n.item).name}`).join(' + ')}. ${description}` };
    });
  }

  private bestiary(): HTMLElement[] {
    // Từ yếu tới mạnh, để biết nên gặp con nào trước.
    return [...SPECIES].sort((a, b) => a.health * a.damage - b.health * b.damage).map((s) => {
      const sprite = beastSprite(s.id);
      const rows = sprite.rows('stand');
      const loot = s.loot.map((l) => `${itemById(l.item).name}${l.chance < 1 ? ` (${Math.round(l.chance * 100)}%)` : ''}`);
      if (s.soul) loot.push(`${itemById(soulId(s.soul.element, s.soul.grade)).name} (${Math.round(s.soul.chance * 100)}%)`);
      const facts = `Sống ở ${s.home}. ${s.soul ? `Hệ ${elementById(s.soul.element).name}, bị ${beatenBy(s.soul.element).name} khắc. ` : ''}Khí huyết ${s.health}, sát thương ${s.damage}${s.venom ? ', có độc' : ''}${s.sky ? ', đánh được người đang bay' : ''}. Rơi: ${loot.join(', ')}.`;
      return this.illustrated(rows, sprite.colors, s.name, facts, s.tip);
    });
  }

  private bosses(): HTMLElement[] {
    return BOSSES.map((b) => {
      const sprite = bossSprite(b.id);
      const facts = `Ở ${b.home}. Nên đến khi: ${b.level}. ${b.id === 'beast-emperor' ? 'Hệ Mộc, rồi Hoả, rồi Thổ theo ba giai đoạn' : `Hệ ${elementById(b.element).name}, bị ${beatenBy(b.element).name} khắc`}. Khí huyết ${b.health}. Rơi: ${b.loot.map((l) => `${l.count} ${itemById(l.item).name}`).join(', ')}. Hạ lần đầu được ${b.trophy.name}: ${b.trophy.text}.`;
      return this.illustrated(sprite.rows('stand'), sprite.colors, b.name, facts, b.guide);
    });
  }

  private describe({ title, text, planned }: GuideEntry): HTMLElement[] {
    const dt = document.createElement('dt');
    dt.textContent = title;
    if (planned) {
      const tag = document.createElement('small');
      tag.textContent = 'Sắp có';
      dt.append(' ', tag);
    }
    const dd = document.createElement('dd');
    dd.textContent = text;
    return [dt, dd];
  }
}
