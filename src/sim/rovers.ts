/** Các hạng tu sĩ gặp ngoài đường: tên, dáng vẻ, sức mạnh, lời nói, đồ mang theo. Cách cư xử ở `rover.ts`. */
import { STAGES } from './cultivation.ts';
import type { ItemId } from './items.ts';
import { traitFactor } from './traits.ts';

/**
 * Tán tu đi ngang, kiếp tu chặn đường cướp, cao nhân chẳng để ý tới ai, thương nhân đi cùng hộ vệ, người truy sát tìm kẻ mang sát nghiệp, đồng đạo bị người chơi đánh nay tìm tới trả thù.
 * Của các tông môn thì có đệ tử (disciple), giáo đồ Hắc Uyên Giáo (cultist) và người đi bắt kẻ phản môn (enforcer).
 */
export type RoverKind = 'drifter' | 'robber' | 'elder' | 'merchant' | 'guard' | 'hunter' | 'avenger' | 'disciple' | 'cultist' | 'enforcer';

export interface RoverDesign {
  kind: RoverKind;
  name: string;
  /** Mã kiểu người và màu áo, tra ở `src/render/people.ts`. */
  look: string;
  robe: number;
  /** Thứ tự trong STAGES; cao nhân thì vượt ra ngoài bảng. */
  rank: number;
  /** Thước đo sức mạnh, cùng thang với `level` của bậc tu vi. */
  level: number;
  /** Đồng đạo (`peers.ts`): mã người, và những câu sẽ nói theo thứ tự thay cho lời chung; grudging là đang mang thù với người chơi. */
  peer?: { id: number; lines: readonly string[]; grudging?: boolean };
  /** Đệ tử trong tông môn của người chơi: mã người ở `ownSect.ts`, và những câu sẽ nói. */
  pupil?: { id: number; lines: readonly string[] };
}

const FAMILIES = ['Cao', 'Bùi', 'Thôi', 'Khúc', 'Ngụy', 'Ứng', 'Giản', 'Đàm', 'Hứa', 'Nhan', 'Tất', 'La'];
const MEN = ['Thừa Phong', 'Tử Mặc', 'Kính Đình', 'Viễn Sơn', 'Đại Ngưu', 'Thiết Sinh', 'Thanh Tùng', 'Bách Xuyên', 'Trọng Nghĩa', 'Khải'];
const WOMEN = ['Tố Tâm', 'Ngọc Trâm', 'Thu Thuỷ', 'Tiểu Mạn', 'Tịnh Hương', 'Bích Đào', 'Vân Khê', 'Lan Chi'];

const DRIFTERS = [
  { look: 'hiker', names: MEN }, { look: 'swordsman', names: MEN }, { look: 'scholar', names: MEN }, { look: 'uncle', names: MEN },
  { look: 'herbalist', names: WOMEN }, { look: 'swordswoman', names: WOMEN }, { look: 'veiled', names: WOMEN },
];
/** Số màu áo của tán tu. Các màu sau đó là áo tông môn: ba tông môn theo thứ tự ở `SECTS`, rồi sáu màu chọn được khi tự lập tông. */
export const ROVER_ROBES = 5;
export const SECT_ROBE = ROVER_ROBES;
export const OWN_ROBE = SECT_ROBE + 3;
const ROBBERS = [
  { look: 'hooded', names: ['Đoạn Đao Lục', 'Quỷ Ảnh Tam'] },
  { look: 'scarred', names: ['Sẹo Cửu', 'Hắc Hổ'] },
  { look: 'masked', names: ['Vô Diện Khách', 'Dạ Lang'] },
  { look: 'brute', names: ['Thiết Quyền Tào', 'Mã Diện'] },
];
const ELDERS = [
  { look: 'greybeard', names: ['Lão nhân áo xám'] },
  { look: 'whitelady', names: ['Đạo cô áo trắng'] },
  { look: 'drunkard', names: ['Gã say đội nón lá'] },
];
const MERCHANTS = [
  { look: 'trader', names: ['Tiền Đại Phú', 'Kim Mãn Đường'] },
  { look: 'tradeswoman', names: ['Hoa Tam Nương', 'Bạch Phu Nhân'] },
];
const GUARDS = [
  { look: 'escort', names: ['Hộ vệ Lôi', 'Hộ vệ Trương', 'Hộ vệ Đỗ'] },
  { look: 'spearman', names: ['Hộ vệ Phan', 'Hộ vệ Mạc', 'Hộ vệ Lữ'] },
];
const HUNTERS = [
  { look: 'justiciar', names: ['Thiết Diện Sứ', 'Truy Phong Khách'] },
  { look: 'avenger', names: ['Ngọc Diện Nữ Hiệp', 'Lãnh Nguyệt Kiếm'] },
];
const DISCIPLES = [
  { look: 'novice', names: MEN }, { look: 'acolyte', names: WOMEN }, { look: 'swordling', names: MEN },
];
/** Giáo đồ Hắc Uyên Giáo: áo tím than, khác áo đen đai đỏ của kiếp tu. */
const CULTISTS = [
  { look: 'zealot', names: ['Giáo đồ Hắc Uyên', 'Huyết Thủ giáo đồ'] },
  { look: 'witch', names: ['U Cơ', 'Mị Ảnh giáo đồ'] },
  { look: 'hexer', names: ['Hồn Phan giáo đồ', 'Cốt Địch giáo đồ'] },
];
const ENFORCERS = [{ look: 'swordling', names: ['Chấp pháp đệ tử'] }, { look: 'acolyte', names: ['Chấp pháp nữ đệ tử'] }];
const CASTS = {
  drifter: DRIFTERS, robber: ROBBERS, elder: ELDERS, merchant: MERCHANTS, guard: GUARDS, hunter: HUNTERS, avenger: DRIFTERS,
  disciple: DISCIPLES, cultist: CULTISTS, enforcer: ENFORCERS,
};
/** Hạng người có họ tên đầy đủ. */
const NAMED: readonly RoverKind[] = ['drifter', 'avenger', 'disciple'];
/** Người cầm đầu phe Hắc Uyên khi ra trận. */
export const CHIEFS = [{ look: 'warlock', name: 'Hắc Uyên Tả Sứ' }, { look: 'bloodrobe', name: 'Huyết Y Hữu Sứ' }] as const;

/** Mọi kiểu người, để kiểm tra kiểu nào cũng có hình. */
export const ROVER_LOOKS: string[] = [...new Set([...Object.values(CASTS).flat(), ...CHIEFS].map((c) => c.look))];

/** Cảnh giới so với người chơi: thấp nhất, và số bậc có thể rơi vào. Kiếp tu không hơn quá 3 bậc, để biết đỡ thì còn thắng được. */
const SPREAD = { drifter: [-5, 8], robber: [-1, 5], merchant: [-4, 5], guard: [-1, 3], hunter: [0, 2], avenger: [1, 3], disciple: [-2, 3], cultist: [-2, 4], enforcer: [0, 2] } as const;
/** Cao nhân hơn người chơi ít nhất chừng này `level`, và không dưới ELDER_LEAST. */
const ELDER_GAP = 15;
const ELDER_LEAST = 45;
/** Hơn từ chừng này bậc trở lên thì không nhìn ra cảnh giới. */
const VEILED_GAP = 6;
/** Sát nghiệp thêm vào khi giết một người vô tội; kiếp tu và người truy sát thì không. Kẻ tới trả thù vốn là người mình đánh trước. */
export const SIN: Record<RoverKind, number> = { drifter: 10, merchant: 15, guard: 10, elder: 30, robber: 0, hunter: 0, avenger: 10, disciple: 15, cultist: 0, enforcer: 0 };
export const MOST_SIN = 100;
/** Từ chừng này sát nghiệp thì có người truy sát; từ HEAVY_SIN thì họ mạnh hơn một bậc nữa. */
export const HUNTED_FROM = 20;
const HEAVY_SIN = 60;
/** Mỗi năm sát nghiệp tự tan bớt chừng này. */
export const SIN_FADE = 2;

/** Dưới bậc này thì kiếp tu chê không đáng cướp. */
export const WORTH_ROBBING = 3;

const pick = <T>(list: readonly T[], random: () => number) => list[Math.floor(random() * list.length)];

/** Nghĩ ra một người mới, hợp với cảnh giới và sát nghiệp của người chơi. */
export function meetRover(kind: RoverKind, myRank: number, random: () => number, sin = 0): RoverDesign {
  const { look, names } = pick(CASTS[kind], random);
  const name = NAMED.includes(kind) ? `${pick(FAMILIES, random)} ${pick(names, random)}` : pick(names, random);
  const robe = Math.floor(random() * ROVER_ROBES);
  if (kind === 'elder') return { kind, name, look, robe, rank: Infinity, level: Math.max(ELDER_LEAST, STAGES[myRank].level + ELDER_GAP) };
  const [lowest, count] = SPREAD[kind];
  const least = kind === 'hunter' && sin >= HEAVY_SIN ? lowest + 1 : lowest;
  const rank = Math.max(1, Math.min(STAGES.length - 1, myRank + least + Math.floor(random() * count)));
  return { kind, name, look, robe, rank, level: STAGES[rank].level };
}

/** Người ở bậc mine không nhìn thấu được cảnh giới này; phàm nhân thì không nhìn ra ai. */
export const isVeiled = (rank: number, mine: number): boolean => !mine || rank - mine >= VEILED_GAP;
/** Cảnh giới của một người trong mắt người ở bậc mine. */
export const realmOf = ({ rank }: RoverDesign, mine: number): string => (isVeiled(rank, mine) ? 'không nhìn thấu' : STAGES[rank].name);

/** Họ cũng lên tầng, cũng có điểm thuộc tính như người chơi: coi như chia đều cho bốn thứ. Sức đánh của người chơi thêm bao nhiêu thì họ dai thêm bấy nhiêu, và ngược lại. */
const grown = (rank: number, what: 'attack' | 'health') => {
  const each = Math.min(rank, STAGES.length - 1) / 4;
  return traitFactor({ bone: each, might: each, soul: each, agility: each }, what);
};

/** Đánh chừng 11 nhát thường của người cùng bậc thì gục; cao nhân thì dai hơn nhiều. */
export const roverHealth = ({ kind, level, rank }: RoverDesign) => Math.round((70 + 22 * level) * grown(rank, 'attack') * (kind === 'elder' ? 6 : 1));
export const roverDamage = ({ level, rank }: RoverDesign) => (14 + 2.2 * level) * grown(rank, 'health');

/** Kiếp tu đòi chừng này linh thạch: ba phần mười túi tiền, ít nhất là theo cảnh giới của nó. Nghèo hơn thế thì vét sạch, dưới LEAST_TOLL thì coi như không có. */
const LEAST_TOLL = 5;
export function tollOf({ level }: RoverDesign, stones: number): number | undefined {
  return stones < LEAST_TOLL ? undefined : Math.min(stones, Math.ceil(Math.max(8 + 2 * level, stones * 0.3)));
}

const SPOILS: { item: ItemId; chance: number }[] = [
  { item: 'mend-pill', chance: 0.35 }, { item: 'qi-pill', chance: 0.12 }, { item: 'gate-pill', chance: 0.05 },
  { item: 'blood-herb', chance: 0.35 }, { item: 'qi-flower', chance: 0.25 }, { item: 'night-flower', chance: 0.15 }, { item: 'ice-lotus', chance: 0.03 },
];
/** Kiếp tu cướp được của nhiều người nên mang nhiều hơn tán tu; thương nhân thì chở cả gánh hàng. */
const HOARD: Record<RoverKind, number> = { drifter: 1, guard: 1, robber: 1.5, elder: 1.5, hunter: 1.5, avenger: 1, merchant: 5, disciple: 1, cultist: 1.5, enforcer: 1 };

export function rollSpoils({ kind, level }: RoverDesign, random: () => number): { stones: number; items: ItemId[] } {
  const rich = HOARD[kind];
  return { stones: Math.round((6 + 3 * level) * (0.7 + random() * 0.6) * rich), items: SPOILS.filter((s) => random() < s.chance * rich).map((s) => s.item) };
}

/** Lời nói phải đúng luật chơi hiện có. */
export const LINES = {
  drifter: [
    'Đạo hữu đi đường cẩn thận. Dạo này kiếp tu nhiều lắm.',
    'Kiếp tu chỉ chặn người yếu hơn chúng. Thấy áo đen thì liễm tức mà tránh từ xa.',
    'Gần làng, gần chợ thì không ai dám ra tay. Cùng lắm cứ chạy về đó.',
    'Ta tới Bến Đá mua đan. Mỗi năm mới có một chuyến hàng, đi trễ là hết.',
    'Tìm được linh địa thì ngồi nhanh gấp mấy lần ở làng. Ta cũng đang đi tìm đây.',
    'Gặp cao nhân thì cúi đầu mà đi. Họ không thèm để ý ta đâu, miễn là đừng chọc vào.',
    'Tán tu bọn ta không môn không phái, có đôi chân với cái túi rỗng thôi.',
    'Đừng nhìn ta như thế. Ta có gì đâu mà cướp.',
  ],
  elder: ['…', 'Mây hôm nay đẹp.', 'Ngươi chắn mất gió của ta rồi.', 'Đi đi. Đường còn dài.'],
  merchant: [
    'Đạo hữu xem hàng thì tới Bến Đá nhé. Dọc đường ta không mở gánh.',
    'Đường xa hàng nặng, không có hộ vệ thì ta chẳng dám đi.',
    'Buôn bán cốt ở chữ hoà. Ta không gây sự với ai bao giờ.',
  ],
  guard: ['Đứng xa gánh hàng ra một chút.', 'Đụng vào chủ nhân là đụng vào bọn ta.', 'Trông đạo hữu cũng tử tế. Mời đi.'],
  /** Kiếp tu gặp người mạnh hơn hoặc ngang mình. */
  robber: ['Tiền bối đi thong thả, tại hạ chỉ là người qua đường.', 'Nhìn gì? À không… mời đạo hữu đi trước.', 'Đường này rộng, ta với đạo hữu nước sông không phạm nước giếng.'],
  hail: ['Đứng lại! Đường này ta mở. Để linh thạch lại rồi đi.', 'Đạo hữu, túi đồ có vẻ nặng. Để ta xách giúp cho.', 'Muốn sống thì nộp linh thạch. Ta đếm tới năm.'],
  /** Người truy sát tìm được kẻ mang sát nghiệp. */
  hunter: ['Tay ngươi dính máu người vô tội. Đền mạng đi!', 'Tìm ngươi lâu rồi. Hôm nay tính sổ.', 'Sát khí nặng thế này thì trốn đi đâu?'],
  disciple: [
    'Sư phụ dặn không được la cà dưới núi.',
    'Gặp áo tím than thì cẩn thận, đó là người của Hắc Uyên Giáo.',
    'Ta còn phải gánh nước, quét sân, rồi mới được ngồi thiền.',
    'Nghe nói mấy chục năm một lần, Hắc Uyên Giáo lại kéo tới đánh.',
    'Trong tông, chức vị tính theo cống hiến. Ta còn thiếu nhiều lắm.',
  ],
  /** Đệ tử trong tông môn của người chơi. */
  pupil: ['Bái kiến chưởng môn!', 'Đệ tử đang luyện lại chiêu hôm trước.', 'Sơn môn dạo này yên ổn cả.'],
  /** Giáo đồ thấy người ngoài, hoặc thấy đệ tử tông môn. */
  cultist: ['Kẻ nào dám bước vào đất thánh giáo?', 'Lại một kẻ tự tới nộp hồn!', 'Giáo chủ muốn máu của ngươi.'],
  /** Người đi bắt kẻ phản môn. */
  enforcer: ['Phản môn mà còn dám đi giữa đường? Theo ta về chịu tội!', 'Môn quy như núi. Rút kiếm đi!', 'Tông môn nuôi dạy ngươi, ngươi trả ơn thế này sao?'],
  /** Trên lôi đài: dừng lại vận công; người ngồi xem. */
  mend: ['Hồi Xuân!', 'Để ta thở một hơi đã.'],
  cheer: ['Đánh hay lắm!', 'Cẩn thận dưới chân kìa!', 'Ôi, hụt mất rồi!', 'Giơ đỡ đi, đỡ đi!', 'Ta mà lên đài thì chắc rớt từ vòng đầu.', 'Trận này đáng công đi đường xa.'],
  applaud: ['Hay!', 'Hảo công phu!', 'Trận này kể lại được mười năm!'],
  /** Ra trận. */
  charge: ['Giết!', 'Giữ vững hàng ngũ!', 'Vì tông môn!'],
  curse: ['Máu! Máu!', 'Dâng hồn cho giáo chủ!', 'San phẳng nơi này!'],
  challenge: ['Lũ vô dụng. Để ta tự tay!', 'Ngươi là kẻ mạnh nhất ở đây sao? Lại đây!'],
  triumph: ['Thắng rồi! Chúng chạy rồi!', 'Hắc Uyên Giáo lui rồi!'],
  /** Trưởng lão tới canh cho đệ tử đột phá. */
  guardian: ['Cứ yên tâm xung quan, có ta ngồi đây.'],
  /** Việc tông môn: đồng môn lên đường, tới nơi. */
  errand: ['Sư huynh đi cùng thì đệ yên tâm rồi!', 'Đồ tiếp tế đủ cả. Đi thôi!'],
  arrived: ['Tới linh mạch rồi. Đa tạ đã đưa đường!'],
  /** Đồng đạo từng bị người chơi đánh, nay mạnh hơn. */
  avenger: ['Còn nhớ ta không? Món nợ năm đó, hôm nay trả.', 'Ta tu tới bậc này là để đợi ngày hôm nay. Đền tội, hoặc rút kiếm!', 'Năm đó ngươi đánh ta. Giờ thì sao?'],
  /** Được đền bù, thua mà được tha, hoặc thấy người chơi đã mạnh hơn mình. */
  appeased: ['Coi như ngươi biết điều. Chuyện cũ bỏ qua.', 'Được. Từ nay không ai nợ ai.'],
  humbled: ['Ngươi… không giết ta? Thôi, ân oán dừng ở đây.'],
  outgrown: ['Ngươi đã tới bậc này rồi sao… Để khi khác.'],
  /** Vừa được tặng đan; lúc đang có thù thì nói khác. */
  thanked: ['Cho ta ư? Ơn này ta ghi lòng!', 'Đúng thứ ta đang cần! Ngày sau gặp lại, ta nhất định báo đáp.'],
  disarmed: ['Ngươi… cho ta? Thôi được, chuyện cũ coi như xong.'],
  /** Bị nguyên anh nhập vào mà còn chống được. */
  seized: ['Cút ra khỏi đầu ta!', 'Nguyên… nguyên anh? Đừng hòng!'],
  help: ['Hộ vệ! Hộ vệ đâu!', 'Cứu ta! Có cướp!'],
  defend: ['Bảo vệ chủ nhân!', 'To gan!'],
  assault: ['Rượu mời không uống!', 'Vậy thì ta tự lấy!', 'Không biết điều.'],
  paid: ['Biết điều đấy. Đi đi.', 'Sảng khoái! Coi như chưa từng gặp.'],
  lost: ['Đâu rồi? Chạy nhanh thật.', 'Hừ, coi như ngươi gặp may.'],
  wronged: ['Ta với ngươi không thù không oán!', 'Hoá ra ngươi mới là kiếp tu!'],
  /** Đồng đạo sắp độ kiếp thấy người chơi tới gần; kẻ đang mang thù thì nói khác. */
  plead: ['Đạo hữu! Ta sắp phá cửa ải, động tĩnh lớn lắm. Hộ pháp giúp ta một lần!', 'Thiên tượng đã động, yêu thú sắp kéo tới. Xin đạo hữu canh giúp!'],
  wary: ['Là ngươi? Đúng lúc này sao… Muốn ra tay thì ra tay đi.'],
  /** Đang độ kiếp mà bị hỏi chuyện. */
  rapt: ['Đừng… để ta… phân tâm…', 'Chân khí… sắp thông rồi…'],
  /** Được hộ pháp, qua và hỏng; và tự qua, tự hỏng lúc không ai canh. */
  warded: ['Qua rồi! Không có đạo hữu canh thì ta đã xong đời. Ơn này ta ghi lòng!'],
  consoled: ['Hỏng rồi… Nhưng mạng này là đạo hữu giữ cho. Ta không quên đâu.'],
  outlived: ['Qua được rồi… một mình mà cũng qua được!'],
  foundered: ['Khụ… hỏng rồi. Âu cũng là số trời.'],
  reconciled: ['Ngươi… canh cho ta? Thôi được. Chuyện cũ coi như xong.'],
  /** Tới canh cho người chơi đột phá, và lúc xong việc. */
  sentinel: ['Ta nhớ lời hứa. Đạo hữu cứ yên tâm xung quan, động tĩnh để ta che cho.'],
  relieved: ['Chúc mừng đạo hữu! Ta đi trước đây.'],
  sorry: ['Đừng nản. Ta cũng từng hỏng rồi.'],
  /** Thương nhân thuê hộ tống: lúc lên đường, bị chặn, đi tiếp, chờ người tụt lại, tới nơi, và khi hỏng việc. */
  hired: ['Có đạo hữu đi cùng thì ta yên tâm rồi. Lên đường thôi!', 'Hàng đã chất xong. Đạo hữu đi sát ta nhé!'],
  beset: ['Yêu thú! Đạo hữu cứu ta!', 'Trời ơi, chúng nhắm vào ta!'],
  waylaid: ['Có cướp! Nhờ đạo hữu cả đấy!', 'Kiếp tu! Ta nấp đây, đạo hữu lo liệu đi!'],
  onward: ['Hú vía! Đi tiếp thôi.', 'Đạo hữu giỏi quá. Mau đi cho khuất chỗ này.'],
  lagging: ['Đạo hữu ơi, đợi ta với!', 'Đừng bỏ ta lại đây!'],
  delivered: ['Tới nơi rồi! Tiền công đây, đạo hữu cầm lấy.', 'Bình an vô sự! Lần sau ta lại nhờ.'],
  ruined: ['Thôi, ta về đây. Chuyến này coi như mất trắng.', 'Hết hàng rồi… Ta không đi nữa đâu.'],
  /** Luận bàn: nhận lời, thua, thắng, và khi người chơi bỏ giữa chừng. */
  spar: ['Mời! Điểm tới là dừng nhé.', 'Ta cũng đang ngứa tay. Xin chỉ giáo!'],
  bested: ['Bội phục! Chiêu cuối ấy ta không đỡ nổi.', 'Ta thua rồi. Về phải luyện thêm mới được.'],
  bettered: ['Đa tạ đã nhường. Chiêu thức của đạo hữu còn hở bên sườn.', 'Đạo hữu tiến bộ nhanh đấy. Lần sau lại đấu.'],
  parted: ['Thôi, để khi khác vậy.'],
  /** Đồng đạo lên tầng hoặc đột phá hỏng ngay trước mắt người chơi. */
  risen: ['Thông rồi! Lại lên một tầng.', 'Hà… cuối cùng cũng qua được.'],
  fallen: ['Khụ… hỏng rồi. Lùi mất một tầng.'],
  flee: ['Không đánh nữa! Ta đi!', 'Thù này ta nhớ!'],
  spare: ['Lần này tha. Đừng có lần sau.'],
  smite: ['Không biết sống chết.', 'Ta đã nói rồi.'],
} as const;
