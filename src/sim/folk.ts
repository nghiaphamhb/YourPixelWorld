/**
 * Người ở những nơi quan trọng: đứng gác, đi dạo, luyện kiếm, ngồi thiền, và nói chuyện khi được hỏi.
 * Vị trí tính lệch so với tâm địa danh, bằng pixel thế giới. Lời thoại phải đúng với luật chơi hiện có.
 */
import { Character } from './character.ts';
import type { Cultivator } from './cultivator.ts';
import type { Navigator, Point } from './navigator.ts';
import { CORE_LEVEL, FOUNDATION_LEVEL, SOUL_LEVEL } from './skills.ts';
import { treasureById } from './treasures.ts';

export interface FolkDesign {
  /** Mã địa danh. */
  site: string;
  /** Tên, cũng là mã tra hình ở `src/render/people.ts`. */
  name: string;
  /** Làm gì, hiện khi trỏ vào. */
  role: string;
  at: [number, number];
  /** Đi dạo qua lại giữa chỗ đứng và các điểm này, theo đường thẳng. */
  stroll?: [number, number][];
  /** Hệ số tốc độ khi đi dạo. */
  pace?: number;
  /** Ngồi thiền, hoặc luyện kiếm tại chỗ. */
  habit?: 'sit' | 'train';
  facingLeft?: boolean;
  /** Các chuyện để kể, mỗi lần hỏi kể một chuyện rồi quay vòng. */
  talk(me: Cultivator): string[][];
}

const VILLAGE = 'lang-thanh-thach';
const SECT = 'van-an-tong';
const MARKET = 'phuong-thi-ben-da';
const CAPITAL = 'thien-do';
const SWORDS = 'thai-hu-kiem-phai';
const PALACE = 'han-nguyet-cung';
const PILLARS = 'thien-tru-son';

export const FOLK: FolkDesign[] = [
  // ---- Làng Thanh Thạch
  {
    site: VILLAGE, name: 'Lê Điền', role: 'nông dân', at: [-268, 47], stroll: [[-164, 47]], pace: 0.5,
    talk: ({ technique }) => [
      technique
        ? ['Đi ngang ruộng cứ tự nhiên, giẫm lên mạ ta cấy lại. Người trong làng tu được tiên, ta cũng nở mày nở mặt.']
        : ['Muốn học phép tiên thì tìm Lão Khương, căn nhà lớn phía bắc ấy. Ta thì chỉ biết cấy lúa.'],
      ['Lợn rừng nanh sắt mà mò tới thì khổ. Nó húc thẳng một mạch, bước sang bên là nó hụt.'],
      ['Con bù nhìn mặc áo cũ của ta đấy. Quạ chẳng sợ, chỉ có Cu Tí sợ.'],
    ],
  },
  {
    site: VILLAGE, name: 'Thím Hạnh', role: 'đang phơi áo quần', at: [210, 148],
    talk: () => [
      ['Cọc gỗ giữa làng ai cũng đánh được, đánh mãi chẳng hỏng. Ra đó tập cho quen tay rồi hẵng ra khỏi làng.'],
      ['Tối trời thì tìm chỗ có ánh lửa mà đi: lửa trại, miếu nhỏ, đình nghỉ chân, đêm nào cũng sáng đèn.'],
      ['Chợ Bến Đá ở phía đông nam, cứ theo đường mòn trước nhà mà đi. Vải tấm này ta mua của Ngô Quý ở đó.'],
    ],
  },
  {
    site: VILLAGE, name: 'Cu Tí', role: 'trẻ con trong làng', at: [6, 24], stroll: [[-4, 112], [28, 84]], pace: 1.1,
    talk: ({ technique }) => [
      technique ? ['Tí cũng có kiếm nè! Kiếm gỗ thôi. Mai mốt Tí lớn, mình đấu nhé?'] : ['Lớn lên Tí sẽ làm tiên nhân. Lão Khương bảo muốn vậy thì phải biết chữ đã.'],
      ['Mẹ dặn gặp sói thì nhìn cho kỹ, nó lấy đà rồi mới cắn. Tí chưa gặp con nào hết.'],
    ],
  },

  // ---- Vân Ẩn Tông
  {
    site: SECT, name: 'Tạ Cương', role: 'đệ tử gác sơn môn', at: [-44, 372],
    talk: ({ stage }) => [
      stage.level >= FOUNDATION_LEVEL
        ? ['Tiền bối giá lâm! Mời vào, điện chính ở cuối bậc đá.']
        : ['Đứng lại… à, khách thì cứ vào. Tông ta không cấm tán tu mượn linh địa, chỉ cấm gây sự.', 'Đi thẳng lên là quảng trường, rẽ trái có dược viên và lò đan, rẽ phải là tàng kinh các.'],
      ['Con đường trước cổng đi về phía đông là tới Phường thị Bến Đá. Trong chợ có tường thành, ngoài đường thì không.'],
    ],
  },
  {
    site: SECT, name: 'Đỗ Kha', role: 'đệ tử gác sơn môn', at: [44, 372], facingLeft: true,
    talk: () => [
      ['Yêu thú không dám bén mảng tới khuôn viên này. Bước ra khỏi rừng trúc thì ta không dám chắc.'],
      ['Thấy dấu chấm than đỏ trên đầu con thú là nó đã nhìn ra ngươi rồi. Sói thì đừng chạy, gấu thì cứ đi là thoát.'],
    ],
  },
  {
    site: SECT, name: 'Vân Hạc chân nhân', role: 'chưởng môn Vân Ẩn Tông', at: [-28, -222],
    talk: ({ stage: { level }, technique }) => [
      !technique
        ? ['Trên người ngươi chưa có chút công pháp nào. Về hỏi người già trong làng ngươi thử xem, duyên của ngươi không ở đây.']
        : level < FOUNDATION_LEVEL
          ? ['Linh căn tốt hay kém, tới bình cảnh đều phải tự mình bước qua. Tầng 3, tầng 6, tầng 9, chỗ nào cũng có người dừng lại cả đời.', 'Đừng vội. Dọn sạch yêu thú xung quanh, ngồi nơi linh khí dày, rồi hẵng xung quan.']
          : level < CORE_LEVEL
            ? ['Đã Trúc Cơ rồi, đáng mừng. Muốn kết đan thì tìm Ngưng Đan Hoàn; vị thuốc chính nằm trong bụng Ma Viêm Thú ở Ma Uyên.']
            : level < SOUL_LEVEL
              ? ['Đạo hữu kết đan khi nào mà ta không hay! Vân Ẩn Tông nhỏ bé, chỉ có chén trà nhạt mời khách.', 'Nghe các bậc tiền bối dặn: bản mệnh pháp bảo chưa tới cấp 3 thì chớ nghĩ chuyện kết anh.']
              : ['Nguyên Anh… Lão phu cả đời mới được thấy một lần. Tiền bối muốn dạo ở đâu trong tông cũng được.'],
      ['Tổ sư chọn nơi này vì mạch linh khí chảy dưới núi. Sân này, dược viên, rừng đào phía tây, chỗ nào ngồi cũng được.'],
    ],
  },
  {
    site: SECT, name: 'Hoắc Tùng', role: 'trưởng lão luyện đan', at: [-312, -44], facingLeft: true,
    talk: ({ stage: { level } }) => [
      ['Ba lần thêm lửa, trúng mấy lần được mấy viên. Kẻ nóng tay thì cháy lò, kẻ chậm tay thì nguội lửa.', 'Ngộ tính cao thì nhìn lửa rõ hơn, vùng vàng cũng rộng hơn.'],
      level < FOUNDATION_LEVEL
        ? ['Trúc Cơ Đan cần Huyền Băng Liên. Thứ ấy chỉ mọc trên núi cao, đỉnh tuyết và đất băng. Đi hái thì coi chừng gấu.']
        : ['Đan dược chỉ thêm phần chắc, không thay được bản lĩnh. Nhớ để dành khí huyết trước khi đột phá.'],
      ['Đừng nhóm lò ở chỗ có yêu thú. Bị đánh giữa chừng là mất cả mẻ, ta mất như thế không biết bao nhiêu lần rồi.'],
    ],
  },
  {
    site: SECT, name: 'Tiểu Cúc', role: 'dược đồng', at: [-454, 88], stroll: [[-360, 88], [-274, 88]], pace: 0.45,
    talk: () => [
      ['Mấy luống này là của tông môn, hái là bị phạt chép kinh đấy! Ngoài kia cây dại thiếu gì.'],
      ['Tụ Linh Hoa thích linh địa, Dạ Minh Hoa thì chỉ mọc ở đầm lầy, huyết lâm. Hái rồi phải vài năm mới mọc lại.'],
    ],
  },
  {
    site: SECT, name: 'Lục Thư', role: 'người giữ tàng kinh các', at: [356, -72], facingLeft: true,
    talk: () => [
      ['Mỗi công pháp hợp một loại đất. Ngồi đúng chỗ thì nhanh hơn hẳn, ngồi sai chỗ thì cũng chỉ như ngồi chơi.'],
      ['Sách chép rằng thần thức hẹp lại khi ngồi thiền. Người xưa chết vì sói nhiều hơn chết vì tẩu hoả nhập ma.'],
      ['Vào Luyện Khí là phóng được thần thức ra thành sóng. Yêu thú nấp sau cây, chui dưới cát cũng lộ ra.'],
    ],
  },
  {
    site: SECT, name: 'Trịnh Võ', role: 'đệ tử luyện kiếm', at: [372, 24], habit: 'train',
    talk: () => [
      ['Đánh thì ai cũng biết. Khó là lúc vòng đỏ khép lại mà vẫn giữ được thế đỡ.'],
      ['Khoá mục tiêu rồi thì đòn tự hướng về nó, nhưng nó né sang bên thì vẫn trượt. Áp sát mà chém cho chắc.'],
    ],
  },
  {
    site: SECT, name: 'Lâm Sương', role: 'đệ tử luyện kiếm', at: [372, 52], habit: 'train',
    talk: () => [
      ['Nhảy đúng lúc thì né được cả cú tát của gấu. Nhưng chạm đất phải nghỉ một nhịp, đừng nhảy bừa.'],
      ['Trịnh Võ sư huynh khoe từng hạ một con gấu. Con gấu ấy què chân, huynh ấy quên kể.'],
    ],
  },
  {
    site: SECT, name: 'Thẩm Tĩnh', role: 'đệ tử đang ngồi thiền', at: [-268, -166], habit: 'sit',
    talk: () => [['…', 'Suỵt. Ta đang ở bình cảnh.'], ['Cạnh ao này linh khí dày, lại yên tĩnh. Ngươi cũng ngồi đi, đừng nói nữa.']],
  },
  {
    site: SECT, name: 'Lão Bộc', role: 'người quét sân', at: [-170, 30], stroll: [[-170, -56], [-100, -56], [-100, 60]], pace: 0.35,
    talk: () => [
      ['Quét sân này sáu mươi năm rồi. Đệ tử năm xưa có người thành tiên, có người nằm sau núi.'],
      ['Người trẻ cứ nhìn tu vi. Lão thì nhìn tuổi: ngồi thiền một chốc là mấy năm trôi qua đấy.'],
    ],
  },
  {
    site: SECT, name: 'Chu Bình', role: 'đệ tử ngoại môn', at: [8, 310], stroll: [[8, 100]], pace: 0.6,
    talk: () => [
      ['Ta mới nhập môn, linh căn cũng năm hệ lẫn lộn như ai. Chưởng môn bảo tu chậm thì sống cẩn thận là được.'],
      ['Khi liễm tức thì yêu thú tới rất gần mới nhận ra. Ta về làng thăm nhà toàn đi kiểu đó.'],
    ],
  },
  {
    site: SECT, name: 'Ninh Chi', role: 'đệ tử nội môn', at: [-560, 0], stroll: [[-250, 0]], pace: 0.6,
    talk: () => [
      ['Nhà đệ tử ở phía nam lối này. Đông nhất là lúc trời tối, đèn lên trông vui lắm.'],
      ['Ra cổng tây rồi theo đường núi là về Làng Thanh Thạch. Đường ấy có gấu, sư tỷ ta dặn phải đi ban ngày, mà thật ra ngày hay đêm gấu cũng như nhau.'],
    ],
  },

  // ---- Phường thị Bến Đá
  {
    site: MARKET, name: 'Triệu Bân', role: 'lính gác cổng chợ', at: [-60, 234],
    talk: () => [
      ['Vào chợ thì cất kiếm đi. Đánh nhau trong này là bị cả phường thị đuổi.'],
      ['Khu rừng đỏ phía bắc là Cấm địa Huyết Nguyệt. Người vào thì ta thấy nhiều, người ra thì ít.', 'Đêm nghe tru, đám sói quanh đó đều đáp lời. Trong ấy có con đầu to bằng cái nhà nhỏ. Chưa tới Luyện Khí tầng 10 thì đừng bén mảng.'],
    ],
  },
  {
    site: MARKET, name: 'Phạm Thất Nương', role: 'bà chủ quán trà', at: [72, -38], facingLeft: true,
    talk: ({ stones }) => [
      ['Khách ngồi đâu cũng được, trà không lấy tiền. Tin tức thì phải tự nghe lấy.', 'Bà Lục bên kia thu mua đủ loại linh thảo, đan dược. Thạch Tam thì chỉ mê yêu đan với da thú.'],
      stones < 50
        ? ['Túi nhẹ hả? Hái linh thảo rồi luyện thành đan mà bán, được giá hơn bán cây nhiều.']
        : ['Túi nặng thì đừng để lộ. À mà hàng trong chợ mỗi năm một chuyến, thích món nào thì mua sớm.'],
    ],
  },
  {
    site: MARKET, name: 'Quách Lãng', role: 'tán tu', at: [-58, -34],
    talk: ({ stage: { level } }) => [
      level < 4
        ? ['Mới vào nghề hả? Gặp gấu thì đi chỗ khác. Ta nói thật đấy, vết sẹo này là vì không chịu đi.']
        : ['Gấu núi con nào cũng có yêu đan trung phẩm. Đỡ được cú tát đầu là thắng một nửa.'],
      ['Vạn Độc Trạch ở phía tây nam nhiều rắn. Đỡ được cú cắn thì không trúng độc.'],
      ['Phía nam Vạn Độc Trạch có bãi bùn khô, nằm giữa bãi là một con cóc to bằng căn nhà. Chưa tới Trúc Cơ trung kỳ thì đừng bén mảng.'],
      ['Bị thương thì ngồi thiền một lúc, máu hồi nhanh hơn đứng không nhiều. Chẳng tốn viên đan nào.'],
    ],
  },
  {
    site: MARKET, name: 'Mù Thất', role: 'thầy bói', at: [182, -24], facingLeft: true,
    talk: ({ root, lifespan, age }) => [
      root.heavenly
        ? [`Để già sờ xương tay nào… Hệ ${root.element} thuần một mạch! Đừng nói với ai ngoài chợ này.`]
        : ['Để già sờ xương tay nào… Năm hệ chen chúc như cái chợ. Tu chậm, nhưng lúc xung quan lại vững hơn người ta một chút.'],
      [`Già tính rồi, nếu không ai giết thì ngươi còn sống được chừng ${Math.max(1, Math.floor(lifespan - age))} năm nữa. Quẻ này không lấy tiền.`],
    ],
  },
  {
    site: MARKET, name: 'Trương Phúc', role: 'lái buôn', at: [-140, -10], stroll: [[84, -10]], pace: 0.55,
    talk: () => [
      ['Hàng ta từ Cảng Vọng Hải chở lên, đường men núi phía đông nam. Chuyến nào cũng thiếu vài người.'],
      ['Kinh đô Thiên Đô ở tận miền đông, qua cả sa mạc. Thành ấy to gấp mấy lần chợ này.'],
    ],
  },
  {
    site: MARKET, name: 'Bé Na', role: 'trẻ con trong chợ', at: [18, 70], stroll: [[18, 180], [-18, 180], [-18, 70]], pace: 1.15,
    talk: ({ technique }) => [
      technique ? ['Tiên nhân! Tiên nhân biết bay không? Bay cho Na xem đi!'] : ['Bắt Na đi! Bắt được Na cho cái kẹo.'],
      ['Bà Lục bảo Na mà nghịch lò đan nữa là bà bán Na cho gấu.'],
    ],
  },
  {
    site: MARKET, name: 'Lý Mộc', role: 'tán tu đi chợ', at: [-6, 150], stroll: [[-6, -30]], pace: 0.6,
    talk: () => [
      ['Thạch Tam có bán phi kiếm. Chưa Trúc Cơ thì mua về cũng chỉ để ngắm, nhưng ta vẫn ngày nào cũng ra ngắm.'],
      ['Phá Chướng Đan ở quầy Bà Lục mỗi chuyến chỉ có một viên. Tới chậm là hết.'],
    ],
  },

  {
    site: MARKET, name: 'Ngô Quý', role: 'người bán vải', at: [-88, -104],
    talk: ({ stones }) => [
      ['Linh thảo, đan dược thì hỏi Bà Lục. Da thú, yêu đan, pháp bảo thì hỏi Thạch Tam. Mấy sạp còn lại chỉ bán đồ cho người phàm thôi.'],
      ['Sạp đèn lồng bên dưới phải đợi trời tối mới đẹp. Ai đi chợ đêm cũng đứng lại ngó.'],
      stones < 50
        ? ['Vải này bán bằng tiền đồng, chẳng ai lấy linh thạch. Có viên nào thì để dành mà mua đan.']
        : ['Túi rủng rỉnh thế kia thì coi chừng kiếp tu trên đường lớn. Chúng nó chặn người ta đòi linh thạch đấy.'],
    ],
  },

  // ---- Thiên Đô
  {
    site: CAPITAL, name: 'Cấm vệ Hạ Uy', role: 'lính gác cổng thành', at: [-56, 664],
    talk: () => [
      ['Thiên Đô của Đại Huyền. Đi giữa phố, đừng bay thấp qua nóc nhà người ta.'],
      ['Phía đông thành là Thiên Trụ Sơn, nơi các lão quái ẩn cư. Không có việc thì đừng lên đó.'],
    ],
  },
  {
    site: CAPITAL, name: 'Cấm vệ Hạ Vũ', role: 'lính gác cổng thành', at: [56, 664], facingLeft: true,
    talk: () => [
      ['Ra cửa đông rồi rẽ xuống phía nam là tới Thái Hư Kiếm Phái. Kiếm tu bên ấy nóng tính lắm.'],
      ['Huynh ta đứng cổng bên kia. Hai mươi năm rồi mà vẫn chưa được đổi chỗ.'],
    ],
  },
  {
    site: CAPITAL, name: 'Tư Mã Lễ', role: 'quan coi thành', at: [92, -212], facingLeft: true,
    talk: ({ stage: { level } }) => [
      level >= CORE_LEVEL
        ? ['Kim Đan chân nhân tới kinh đô, bản quan thất lễ không ra đón. Mời ngài cứ tự nhiên.']
        : ['Người phương xa? Trong thành không được động võ, bất kể tu vi cao thấp.'],
      ['Triều đình chỉ quản được phàm nhân. Tiên nhân mà nổi giận thì bản quan cũng chỉ biết đóng cổng.'],
    ],
  },
  {
    site: CAPITAL, name: 'Bạch công tử', role: 'con nhà thế gia', at: [-150, -56],
    talk: ({ root }) => [
      root.heavenly
        ? ['Thiên linh căn? Thảo nào khí độ khác người. Kết giao một phen chứ?']
        : ['Tạp linh căn mà đi được tới tận đây à? Bản công tử… thôi, coi như ngươi có bản lĩnh.'],
      ['Nhà ta mời cả trưởng lão về dạy, uống đan như ăn kẹo. Vậy mà vẫn kẹt ở bình cảnh. Bực thật.'],
    ],
  },
  {
    site: CAPITAL, name: 'Huyền Cơ đạo trưởng', role: 'cao nhân ẩn cư', at: [600, -224], facingLeft: true,
    talk: ({ stage: { level }, natal }) => [
      level < CORE_LEVEL
        ? ['Ngươi còn xa mới tới lúc hỏi ta. Nhớ một câu: kết đan rồi thì ngự không mà đi, trời đất rộng ra gấp bội.']
        : !natal
          ? ['Kết đan mà chưa có bản mệnh? Mỗi lúc chỉ giữ được một món, chọn cho kỹ rồi hẵng nhóm lò.']
          : level < SOUL_LEVEL
            ? treasureById(natal.id).grade < 2
              ? ['Bản mệnh của ngươi còn là món Trúc Cơ. Kiếm một món Kim Đan rồi dung luyện nó vào, công ôn dưỡng không mất đi đâu cả.']
              : ['Kết Anh Đan cần yêu đan của Băng Giao trên vùng băng phía bắc. Nó phun hàn khí lên tận trời, bay cũng không thoát.']
            : treasureById(natal.id).grade < 3
              ? ['Nguyên Anh rồi mà bản mệnh vẫn là món cũ? Kiếm hạp, tranh sơn hà, gương trăng, chọn lấy một rồi dung luyện vào. Nhớ là đã hoà rồi thì không đổi lại được.']
              : ['Có Nguyên Anh rồi thì luôn nhớ linh địa gần nhất ở đâu. Thân xác mất, ngươi chỉ có mười mấy nhịp thở.'],
      ['Tâm ma lúc kết anh không giết được ngươi. Hoảng hốt mới giết được ngươi.'],
    ],
  },
  {
    site: CAPITAL, name: 'Cố Văn', role: 'thư sinh', at: [150, -56],
    talk: () => [
      ['Sử chép rằng Cổ thành Lâu Sa xưa kia phồn hoa hơn cả Thiên Đô. Giờ chỉ còn cát, và trận pháp vẫn chạy.'],
      ['Ta không có linh căn, chỉ biết đọc sách. Nhưng chép chuyện tiên nhân thì phải có người còn ở lại mà chép chứ.'],
    ],
  },
  {
    site: CAPITAL, name: 'Tô Nương', role: 'bán vải', at: [-196, 104],
    talk: () => [
      ['Lụa này dệt ở Cảng Đông Lâm. Tiên nhân thì mặc gì chẳng đẹp, nhưng áo rách vì sói cắn thì cũng nên thay đi.'],
      ['Đan dược thì sang Bách Thảo đường của Tần dược sư, pháp bảo Trúc Cơ thì hỏi Nhạc Thiết, sạp ngay đầu đường. Pháp bảo quý thì vào Lạc Chuỳ Lâu, cái lầu treo biển búa vàng ấy.'],
    ],
  },
  {
    site: CAPITAL, name: 'Lỗ sư phó', role: 'thợ rèn', at: [196, 104], facingLeft: true,
    talk: () => [
      ['Ta rèn cuốc, rèn dao. Bản mệnh pháp bảo thì tiên nhân phải tự luyện, bằng lửa và máu của mình.'],
      ['Nghe nói luyện bản mệnh cần cả ma giác của Ma Viêm Thú. Sừng cứng như thế, búa của ta chịu.'],
    ],
  },
  {
    site: CAPITAL, name: 'Lính tuần Mã Đạt', role: 'lính tuần phố', at: [-720, 4], stroll: [[720, 4]], pace: 0.6,
    talk: () => [['Tuần từ cổng tây sang cổng đông, rồi lại quay về. Nhìn vậy chứ mỏi chân lắm.'], ['Đêm xuống đèn trong thành sáng hết. Ngoài kia tối, nhưng yêu thú đêm hay ngày cũng dữ như nhau.']],
  },
  {
    site: CAPITAL, name: 'Uyển Nhi', role: 'tiểu thư đi dạo', at: [14, 560], stroll: [[14, -180]], pace: 0.5,
    talk: () => [['Nghe kể có người cưỡi hồ lô bay ngang kinh thành. Ta đứng đợi cả buổi mà chẳng thấy.'], ['Bạch công tử lại khoe sắp thắng ở Lạc Chuỳ Lâu. Năm nào cũng thấy huynh ấy trả hớ.']],
  },
  {
    site: CAPITAL, name: 'Đinh Tam', role: 'phu khuân vác', at: [-16, 130], stroll: [[-16, 610]], pace: 0.75,
    talk: () => [['Nhường đường, nhường đường! Hàng của quan đấy!'], ['Vác một ngày được mấy đồng. Tiên nhân đánh rơi một viên linh thạch là nhà ta ăn cả năm.']],
  },

  // ---- Thái Hư Kiếm Phái
  {
    site: SWORDS, name: 'Kỷ Hàn', role: 'đệ tử gác sơn môn', at: [-28, 374],
    talk: ({ stage: { level } }) => [
      level >= CORE_LEVEL
        ? ['Chân nhân ghé chơi, kiếm phái rạng rỡ hẳn. Mời vào.']
        : ['Vào thì được. Kiếm trên sân là đồ thật, đừng thấy đẹp mà đứng gần.'],
      ['Đường tới cổng tây có cầu bắc qua sông. Qua cầu ấy là về được Thiên Đô.'],
    ],
  },
  {
    site: SWORDS, name: 'Kỷ Sương', role: 'đệ tử gác sơn môn', at: [28, 374], facingLeft: true,
    talk: () => [
      ['Trong khuôn viên không có yêu thú. Ra tới rừng thì có rắn, rắn cắn là trúng độc, nhớ mang Hồi Huyết Đan.'],
      ['Có kẻ cưỡi phi kiếm lao thẳng vào sân, cạn linh lực giữa đường, đáp xuống mái bếp. Chưởng môn phạt quét sân ba tháng.'],
    ],
  },
  {
    site: SWORDS, name: 'Nghiêm Trường Phong', role: 'chưởng môn Thái Hư Kiếm Phái', at: [-28, -250],
    talk: ({ stage: { level }, natal }) => [
      level < FOUNDATION_LEVEL
        ? ['Chưa Trúc Cơ thì chưa ngự được kiếm. Nhưng tay cầm kiếm vững hay không, giờ đã nhìn ra được rồi.']
        : level < CORE_LEVEL
          ? ['Phóng kiếm ra là một nhát, kiếm quay về là nhát thứ hai. Kẻ biết đứng đúng chỗ thì một đòn thành hai.']
          : natal?.id === 'flying-sword'
            ? ['Bản mệnh của đạo hữu là kiếm! Kiếm Vũ tung ra, mỗi bóng kiếm tự tìm một kẻ địch. Đánh cả bầy thì không gì bằng.']
            : ['Kết đan rồi thì ra đòn được cả khi đang bay. Nhưng tốn linh lực gấp rưỡi, lại lộ mình, đạo hữu nhớ lượng sức.'],
      ['Kiếm phái không giữ công pháp quý. Chỉ có một câu: khoá chặt mục tiêu, rồi hẵng rút kiếm.'],
    ],
  },
  {
    site: SWORDS, name: 'Kha Luật', role: 'đệ tử thủ kiếm trận', at: [-44, 24], habit: 'train',
    talk: () => [
      ['Kiếm trận này khắc từ thời tổ sư. Đứng giữa tâm mà luyện thì đường kiếm thẳng hơn hẳn, hay ít ra ta tin thế.'],
      ['Mỗi nhát chém đều phải tự mình ra tay. Trông vào kiếm tự đánh thì chỉ có nước ăn đòn.'],
    ],
  },
  {
    site: SWORDS, name: 'Mạc Thanh', role: 'đệ tử thủ kiếm trận', at: [44, 24], habit: 'train', facingLeft: true,
    talk: () => [
      ['Luyện với Kha Luật mười năm, hắn định đánh bên nào ta biết trước. Yêu thú cũng vậy thôi: con nào ra đòn cũng có báo trước.'],
      ['Vòng đỏ khép lại thì đỡ, hoặc nhảy. Do dự là thứ duy nhất chắc chắn sai.'],
    ],
  },
  {
    site: SWORDS, name: 'Phùng Kiệt', role: 'đệ tử luyện kiếm', at: [-304, -28], habit: 'train',
    talk: () => [['Một trăm nhát nữa mới được ăn cơm. Ngươi đừng hỏi, ta đếm lẫn bây giờ.'], ['Bia gỗ thì không đánh trả. Lần đầu gặp sói ta mới biết hai chuyện ấy khác nhau.']],
  },
  {
    site: SWORDS, name: 'Doãn Nhu', role: 'đệ tử luyện kiếm', at: [-304, 32], habit: 'train',
    talk: () => [['Sói hay đi đôi. Hạ được một con, con kia thấy yếu máu là bỏ chạy, đừng đuổi quá xa.'], ['Lôi giáo đầu ở ngay sau lưng, ngươi muốn nói chuyện thì nói nhỏ thôi.']],
  },
  {
    site: SWORDS, name: 'Lôi giáo đầu', role: 'người dạy kiếm', at: [-380, -30], stroll: [[-380, 70]], pace: 0.45,
    talk: ({ stage: { level } }) => [
      level < 4 ? ['Đứng tấn còn chưa vững mà đã đi xa thế này? Gan to thật. Gan to thì hay chết sớm.'] : ['Dáng đi được đấy. Đã thấy máu rồi phải không?'],
      ['Đỡ thì đòn nhẹ đi, né thì không dính gì cả. Nhưng né hụt là ăn trọn. Mới tập thì cứ đỡ.'],
    ],
  },
  {
    site: SWORDS, name: 'Cổ bà bà', role: 'người giữ kiếm trủng', at: [340, 108], facingLeft: true,
    talk: () => [
      ['Mỗi thanh kiếm ở đây có một người chủ. Người đi rồi, kiếm ở lại.', 'Già nhớ tên từng người. Chẳng ai chết vì tu chậm cả, toàn chết vì vội.'],
      ['Thanh lớn ở giữa là của tổ sư. Đừng rút thử, năm nào cũng có đứa thử.'],
    ],
  },
  {
    site: SWORDS, name: 'Tống Minh', role: 'người giữ kiếm các', at: [362, -212],
    talk: () => [
      ['Phi Kiếm bay nhanh nhất nhưng ngốn linh lực. Đi xa thì hồ lô chậm mà bền, sách nào cũng chép vậy.'],
      ['Người có Thiên linh căn hệ Kim thì đòn pháp bảo mạnh hơn người thường một phần tư. Trời cho, ghen cũng vô ích.'],
    ],
  },
  {
    site: SWORDS, name: 'Úc trưởng lão', role: 'trưởng lão đang ngồi thiền', at: [-440, -180], habit: 'sit',
    talk: ({ stage: { level } }) => [
      level >= CORE_LEVEL && level < SOUL_LEVEL
        ? ['Ôn dưỡng bản mệnh chỉ có một cách: ngồi. Ngồi tới khi nó lên cấp 3 rồi hãy nghĩ tới kết anh.']
        : ['Kiếm sắc nhờ mài, người sắc nhờ ngồi yên. Hai chuyện ấy như nhau.'],
      ['Ao này không có cá. Ta ngồi đây ba mươi năm mới chắc chắn được điều đó.'],
    ],
  },
  {
    site: SWORDS, name: 'Diệp Lam', role: 'đệ tử nội môn', at: [-470, 270], stroll: [[250, 270]], pace: 0.6,
    talk: () => [
      ['Đi về phía bắc là Thiên Trụ Sơn. Các lão quái ở đó tính khí thất thường, nhưng chưa thấy ai bị đuổi đánh.'],
      ['Phía nam có Cảng Đông Lâm. Nghe nói ra khơi xa nữa có hòn đảo yêu thú, chỉ người bay được mới tới.'],
    ],
  },

  // ---- Hàn Nguyệt Cung
  {
    site: PALACE, name: 'Thanh Loan', role: 'cung nữ gác cổng', at: [-28, 354],
    talk: ({ stage: { level } }) => [
      level < FOUNDATION_LEVEL
        ? ['Ngươi đi bộ lên tận đây? Ngoài kia có Băng Giao… Thôi vào sưởi đã, rồi kể ta nghe ngươi trốn kiểu gì.']
        : ['Khách từ phương nam. Cung chủ không cấm ai vào, chỉ xin đừng làm vỡ băng trụ.'],
      ['Tường cung không cao, nhưng yêu thú không vào. Bước ra ngoài thì phải tự lo lấy thân.'],
    ],
  },
  {
    site: PALACE, name: 'Thanh Loa', role: 'cung nữ gác cổng', at: [28, 354], facingLeft: true,
    talk: () => [
      ['Băng Giao trông xa như một dải tuyết. Thấy tuyết biết bò thì quay lại ngay.'],
      ['Liễm tức mà đi thì nó nhận ra ngươi muộn hơn. Muộn hơn thôi, không phải là không thấy.'],
    ],
  },
  {
    site: PALACE, name: 'Tuyết Vi cung chủ', role: 'cung chủ Hàn Nguyệt Cung', at: [28, -236],
    talk: ({ stage: { level }, root }) => [
      root.id === 'thuy'
        ? ['Thiên linh căn hệ Thuỷ… Đất băng này nuôi được ngươi. Ngồi giữa tuyết mà tu, ngươi nhanh hơn người khác nhiều.']
        : level >= SOUL_LEVEL
          ? ['Đạo hữu cũng đã thành anh. Đường phía trước ta chưa thấy ai đi, nên ta chỉ ngồi đây ngắm trăng.']
          : ['Nơi này lạnh, nhưng yên. Muốn ngồi thì cứ ngồi, linh khí không phải của riêng ai.'],
      level >= CORE_LEVEL && level < SOUL_LEVEL
        ? ['Ngươi tới vì yêu đan của Băng Giao. Ai kết anh cũng phải qua đây.', 'Nó phun hàn khí lên tận trời, bay không thoát. Giữ khí huyết thật đầy rồi hãy gọi nó ra.']
        : ['Băng Giao ở ngoài kia có trước cả cung này. Ta không giết nó, nó không vào đây. Vậy là hàng xóm tốt.'],
    ],
  },
  {
    site: PALACE, name: 'Nguyệt Ca', role: 'đệ tử múa kiếm', at: [-64, 60], habit: 'train',
    talk: () => [['Sân trăng này sáng nhất lúc nửa đêm. Khi ấy băng trụ cũng phát sáng, đẹp lắm.'], ['Múa mười năm mới được đứng lên vầng trăng này. Ngươi vừa giẫm lên nó đấy.']],
  },
  {
    site: PALACE, name: 'Nguyệt Dao', role: 'đệ tử múa kiếm', at: [64, 60], habit: 'train', facingLeft: true,
    talk: () => [['Sư tỷ chê ta vung kiếm thô. Thô mà trúng thì vẫn hơn đẹp mà trượt.'], ['Trúng hàn khí thì chân nặng như đeo đá. Đừng để trúng lần thứ hai.']],
  },
  {
    site: PALACE, name: 'Băng Tâm', role: 'đệ tử ngồi thiền giữa hồ', at: [-385, -38], habit: 'sit',
    talk: () => [['…', 'Băng dưới hồ dày ba thước. Tâm ta thì chưa được một nửa.'], ['Ngồi thiền thì thần thức hẹp lại. Trong cung thì không sao, ngoài kia thì chọn chỗ cho kỹ.']],
  },
  {
    site: PALACE, name: 'Tiểu Tuyết', role: 'cung nữ nhỏ', at: [-450, 30], stroll: [[-330, 30], [-385, 100]], pace: 1.1,
    talk: () => [['Trượt băng không? Ngã thì đừng khóc, nước mắt đông lại đau lắm!'], ['Băng Tâm sư tỷ bảo Tuyết trượt nhỏ tiếng thôi. Băng thì làm sao mà nhỏ tiếng được.']],
  },
  {
    site: PALACE, name: 'Lãnh Thư', role: 'người giữ hàn nguyệt tháp', at: [352, -140],
    talk: () => [
      ['Huyền Băng Liên mọc trên núi cao, đỉnh tuyết và đất băng quanh đây. Hiếm lắm, hái rồi phải năm năm mới có lại.'],
      ['Trúc Cơ Đan, Ngưng Đan Hoàn, Kết Anh Đan, đan nào cũng cần Huyền Băng Liên. Thế nên khách phương nam mới chịu lạnh mà lên.'],
    ],
  },
  {
    site: PALACE, name: 'Hạ Vân', role: 'cung nữ gánh nước', at: [454, 2], stroll: [[236, 2]], pace: 0.5,
    talk: () => [['Giếng này không bao giờ đóng băng. Cung chủ nói dưới đó là linh mạch.'], ['Ngày nào ta cũng gánh ba mươi gánh. Tu thể cũng chỉ đến thế thôi nhỉ?']],
  },
  {
    site: PALACE, name: 'Mai trưởng lão', role: 'trưởng lão Hàn Nguyệt Cung', at: [-390, -246],
    talk: ({ stage: { level } }) => [
      level < CORE_LEVEL
        ? ['Ngươi còn trẻ. Lão bằng tuổi ngươi còn chưa biết cầm kiếm bằng tay nào.']
        : ['Kết đan có ba đạo sét, kết anh có tâm ma. Sét thì nhìn thấy, tâm ma thì không.'],
      ['Đột phá mà hỏng thì chưa chết, chỉ mất tu vi hoặc tuổi thọ. Lần sau lại thêm được chút cảm ngộ. Lão hỏng hai lần rồi.'],
    ],
  },
  {
    site: PALACE, name: 'Kiều Lạc', role: 'đệ tử tuần cung', at: [-470, 250], stroll: [[470, 250]], pace: 0.6,
    talk: () => [['Từ đây về phương nam không có đường lát, chỉ có tuyết rồi núi. Bay được thì nên bay.'], ['Hai mươi nóc nhà mà chỉ có chừng này người. Tuyết phủ lâu, người ta cũng đi dần.']],
  },
  {
    site: PALACE, name: 'Hồ Bát', role: 'lái buôn lạc đường', at: [54, 440], facingLeft: true,
    talk: () => [
      ['Ta định tới Thiên Đô, rẽ nhầm một ngã. Một ngã thôi đấy!'],
      ['Hàng còn nguyên, chân thì không còn cảm giác. Các cô nương ở đây cho ta ở nhờ tới hết tuyết, mà tuyết ở đây có hết bao giờ.'],
    ],
  },

  // ---- Thiên Trụ Sơn
  {
    site: PILLARS, name: 'Mộc An', role: 'đồng tử giữ cổng', at: [-20, 344],
    talk: ({ stage: { level } }) => [
      level < CORE_LEVEL
        ? ['Các lão gia dặn: dưới Kim Đan thì cứ cho vào, đằng nào cũng chẳng làm hỏng được gì.']
        : ['Tiền bối tìm vị nào? Vị nào cũng đang bế quan cả. Vị nào cũng sẽ nói thế.'],
      ['Con ở đây tám năm rồi mà chưa cao thêm phân nào. Khô Tùng gia gia bảo tại linh khí dày quá.'],
    ],
  },
  {
    site: PILLARS, name: 'Khô Tùng lão nhân', role: 'lão quái trấn giữ trận pháp', at: [0, -6], habit: 'sit',
    talk: ({ stage: { level } }) => [
      level >= SOUL_LEVEL
        ? ['Lại một nguyên anh nữa. Ngồi xuống đi, tâm trận rộng, đủ chỗ cho hai người.', 'Thân xác có mất thì nguyên anh dựng lại được, chỉ lùi về Kim Đan và già đi sáu mươi năm. Lão từng trả cái giá ấy rồi.']
        : level >= CORE_LEVEL
          ? ['Kim Đan à. Muốn đi tiếp thì lo bản mệnh trước, lo Kết Anh Đan sau, lo tâm ma sau cùng.']
          : ['Hậu bối, ngươi đứng trong trận của ta mà không thấy nặng chân sao? Có chút thú vị.'],
      ['Linh khí ở đây dày nhất đại lục, mà cũng chỉ là linh địa như bao nơi khác. Người ngồi lâu mới là thứ hiếm.'],
    ],
  },
  {
    site: PILLARS, name: 'Xích Tu lão tổ', role: 'lão quái mê luyện đan', at: [-178, 248],
    talk: ({ stage: { level } }) => [
      level < SOUL_LEVEL && level >= CORE_LEVEL
        ? ['Kết Anh Đan? Mang yêu đan cực phẩm của Băng Giao tới rồi hẵng nói chuyện lửa củi.']
        : ['Nồi này ta canh bốn mươi năm. Đừng thổi, đừng ho, đừng thở mạnh.'],
      ['Luyện bản mệnh cũng là canh lửa, hỏng thì còn phôi, nguyên liệu với tuổi thọ thì mất trắng. Râu ta cháy đỏ từ hồi đó.'],
    ],
  },
  {
    site: PILLARS, name: 'Hồng Y phu nhân', role: 'ẩn sĩ bên ao', at: [292, 206],
    talk: () => [
      ['Ta tới đây tránh người, rồi phát hiện ra ai ở đây cũng tới để tránh người. Thành ra đông.'],
      ['Nguyên anh xuất khiếu đi được ba trăm mét. Ta thường để nó ra ngắm hoa đào, còn thân thì ngồi uống trà.'],
    ],
  },
  {
    site: PILLARS, name: 'Hắc Thạch tán nhân', role: 'ẩn sĩ ngồi trước động', at: [-450, -62], habit: 'sit',
    talk: () => [['Động của ta. Đứng xa ra một chút.', '… Xa nữa.'], ['Vô Ảnh Quyết hợp ngồi trên núi. Ta chọn cái động sát vách đá này không phải vì phong cảnh.']],
  },
  {
    site: PILLARS, name: 'Bạch Mi thượng nhân', role: 'ẩn sĩ Nguyên Anh', at: [392, -258], facingLeft: true,
    talk: ({ stage: { level } }) => [
      level >= SOUL_LEVEL
        ? ['Thuấn di được sáu mươi mét, nghe thì ngắn. Thoát chết thường chỉ cần có thế.']
        : ['Ngươi muốn hỏi đường lên Nguyên Anh? Đường nào cũng đi qua chỗ ngồi thiền.'],
      ['Có người hỏi ta sau Nguyên Anh là gì. Ta mà biết thì đã không ngồi ở cửa động này.'],
    ],
  },
  {
    site: PILLARS, name: 'Tuý Ông', role: 'lão say', at: [-380, 274], stroll: [[370, 274]], pace: 0.35,
    talk: () => [['Trụ đá kia… sao lại có hai cái? À, vốn có năm cái. Vậy là ta còn tỉnh.'], ['Ngươi cưỡi hồ lô tới à? Hồ lô của ta chỉ đựng rượu. Mà rượu cũng đưa người ta lên mây được đấy.']],
  },
  {
    site: PILLARS, name: 'Linh Nhi', role: 'dược đồng hái hoa', at: [150, -24], stroll: [[430, -24]], pace: 0.6,
    talk: () => [['Tụ Linh Hoa mọc ngoài kia nhiều lắm, trong này thì các lão gia lát đá hết rồi.'], ['Ra khỏi mấy trụ đá là có sói với gấu đấy. Thích linh địa đâu chỉ có người.']],
  },
];

/** Xa người chơi hơn chừng này thì đứng yên, khỏi tính. */
const NEAR = 1000;
const SWING_EVERY = 1.6;
const REST_SECONDS = 2.5;

export class Folk {
  readonly design: FolkDesign;
  readonly who: Character;
  /** Các điểm đi dạo, điểm đầu là chỗ đứng ban đầu. */
  private readonly stops: Point[];
  private next = 1;
  private way = 1;
  private rest: number;
  private told = 0;

  constructor(design: FolkDesign, site: Point, navigator: Navigator) {
    this.design = design;
    this.stops = [design.at, ...(design.stroll ?? [])].map(([dx, dy]) => ({ x: site.x + dx, y: site.y + dy }));
    this.who = new Character(this.stops[0], navigator, () => 1);
    this.who.facingLeft = design.facingLeft ?? false;
    this.who.pace = design.pace ?? 1;
    this.who.sitting = design.habit === 'sit';
    // Lệch nhịp nhau, để hai người luyện kiếm không vung cùng lúc.
    this.rest = (Math.abs(design.at[0] * 7 + design.at[1] * 13) % 10) / 4;
  }

  /** Đang cử động nên phải vẽ lại. */
  get moving(): boolean {
    return this.who.destination !== undefined || this.who.swinging > 0 || this.who.sitting;
  }

  /** Chuyện kể lần này. */
  tell(me: Cultivator): string[] {
    const topics = this.design.talk(me);
    return topics[this.told++ % topics.length];
  }

  /** held là đang có người tìm tới hoặc đang nói chuyện: đứng lại mà tiếp. */
  update(seconds: number, held: boolean): void {
    const { who } = this;
    if (held) {
      who.stop();
      this.rest = REST_SECONDS / 2;
      return;
    }
    who.update(seconds);
    if (who.destination) return;
    this.rest -= seconds;
    if (this.rest > 0) return;
    if (this.design.habit === 'train') {
      who.facingLeft = this.design.facingLeft ?? false;
      who.swing();
      this.rest = SWING_EVERY;
    } else if (this.stops.length > 1) {
      // Dừng giữa chừng vì có người hỏi thì đi tiếp tới đúng điểm đang dở.
      const stop = this.stops[this.next];
      if (who.x === stop.x && who.y === stop.y) {
        if (!this.stops[this.next + this.way]) this.way = -this.way;
        this.next += this.way;
        this.rest = REST_SECONDS;
      } else who.stroll(stop);
    }
  }
}

export class Townsfolk {
  readonly all: Folk[];
  /** Những người quanh chỗ đang nhìn. */
  near: Folk[] = [];

  constructor(sites: (Point & { id: string })[], navigator: Navigator) {
    this.all = FOLK.map((design) => {
      const site = sites.find((s) => s.id === design.site);
      if (!site) throw new Error(`Không có địa danh "${design.site}" cho ${design.name}`);
      return new Folk(design, site, navigator);
    });
  }

  update(seconds: number, eye: Point, held: Character | undefined, reach = 0): void {
    const far = Math.max(NEAR, reach + 100);
    this.near = this.all.filter(({ who }) => Math.hypot(who.x - eye.x, who.y - eye.y) < far);
    for (const folk of this.near) folk.update(seconds, folk.who === held);
  }
}
