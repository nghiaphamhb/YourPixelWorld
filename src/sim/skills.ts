/** Các ô trên thanh kỹ năng, theo thứ tự: tên, phím, và điều kiện mở khoá. */
import type { Cultivator } from './cultivator.ts';
import type { Art } from './techniques.ts';
import { PRESS, type PressMove } from './pressure.ts';
import { BLINK, type BlinkMove } from './soul.ts';
import { ALOFT_COST, TREASURES, type Grade, type Strike } from './treasures.ts';

export type SkillId = 'attack' | 'guard' | 'jump' | 'meditate' | 'hide' | 'art1' | 'art2' | 'art3' | 'scan' | 'fly' | 'strike' | 'blink' | 'soul' | 'press';

export interface Skill {
  id: SkillId;
  name: string;
  /** Mã phím theo KeyboardEvent.code và chữ hiện trên ô. */
  code: string;
  key: string;
  description: string;
  /** Giữ để dùng thay vì bấm một lần. */
  hold?: boolean;
}

export const SKILLS: Skill[] = [
  { id: 'attack', name: 'Đánh', code: 'KeyQ', key: 'Q', description: 'Khoá kẻ địch gần nhất, bước tới rồi chém một nhát. Quanh đây không có ai thì chém vào không khí.' },
  { id: 'guard', name: 'Phòng thủ', code: 'KeyW', key: 'W', hold: true, description: 'Giữ để đỡ: chỉ chịu 30% sát thương, nhưng phải đứng yên và không đánh được.' },
  { id: 'scan', name: 'Quét thần thức', code: 'KeyE', key: 'E', description: 'Phóng một làn sóng ra xa gấp 2,5 lần tầm nhìn, tốn 25 thần thức. Yêu thú, tu sĩ, linh thảo bị quét trúng giữ dấu 20 giây: xanh lá là yếu hơn mình, vàng là ngang sức, đỏ là mạnh hơn. Đang đi hay bay đều dùng được.' },
  { id: 'fly', name: 'Phi hành', code: 'KeyF', key: 'F', description: 'Bay lên, đi thẳng qua sông biển, nhà cửa và yêu thú. Bay thì tốn linh lực, không chém hay thiền được. Trúc Cơ phải nhờ pháp bảo, Kim Đan thì tự ngự không và vẫn ra đòn pháp bảo được. Bấm lần nữa để đáp.' },
  { id: 'jump', name: 'Nhảy', code: 'Space', key: 'Space', description: 'Bật lên khỏi mặt đất. Đang trên không thì đòn đánh quét trượt. Chạm đất phải nghỉ một chút mới nhảy tiếp.' },
  { id: 'meditate', name: 'Thiền định', code: 'KeyZ', key: 'Z', description: 'Ngồi xuống hấp thu linh khí để tăng tu vi. Thời gian trôi nhanh, thần thức thu hẹp. Bước đi là ngừng.' },
  { id: 'hide', name: 'Liễm tức', code: 'KeyX', key: 'X', description: 'Giấu khí tức: đi chậm một nửa, thần thức thu hẹp, tốn linh lực. Ra đòn là lộ.' },
  { id: 'art1', name: 'Tầng 1', code: 'Digit1', key: '1', description: 'Kỹ năng công pháp.' },
  { id: 'art2', name: 'Tầng 4', code: 'Digit2', key: '2', description: 'Kỹ năng công pháp.' },
  { id: 'art3', name: 'Tầng 7', code: 'Digit3', key: '3', description: 'Kỹ năng công pháp.' },
  { id: 'strike', name: 'Pháp bảo', code: 'Digit4', key: '4', description: 'Đòn riêng của pháp bảo đang dùng.' },
  { id: 'soul', name: 'Xuất khiếu', code: 'KeyV', key: 'V', description: 'Nguyên anh rời xác bay đi do thám, xuyên qua mọi thứ, không ai thấy. Tốn thần thức, và thân xác ngồi lại không tự vệ được. Bấm lần nữa để về ngay.' },
  { id: 'blink', name: BLINK.name, code: 'KeyD', key: 'D', description: BLINK.description },
  { id: 'press', name: PRESS.name, code: 'KeyA', key: 'A', description: PRESS.description },
];

const QI_LEVEL = 1;
export const FOUNDATION_LEVEL = 11;
export const CORE_LEVEL = 20;
export const SOUL_LEVEL = 34;
/** Mức cần có để dùng pháp bảo từng bậc. */
export const GRADE_LEVELS: Record<Grade, number> = { 1: FOUNDATION_LEVEL, 2: CORE_LEVEL, 3: SOUL_LEVEL };
/** Tên cảnh giới cần có, để ghi lên các bảng. */
export const GRADE_REALMS: Record<Grade, string> = { 1: 'Trúc Cơ', 2: 'Kim Đan', 3: 'Nguyên Anh' };

/** Ba ô dành cho kỹ năng công pháp; gắn kỹ năng nào vào ô nào là do người chơi chọn. */
export const ART_SLOTS = ['art1', 'art2', 'art3'] as const satisfies SkillId[];

/** Kỹ năng công pháp đang gắn ở ô này; undefined nếu ô không phải của công pháp hoặc chưa học công pháp. */
export function artOf(id: SkillId, me: Cultivator): Art | undefined {
  return me.loadout[(ART_SLOTS as readonly SkillId[]).indexOf(id)];
}

/** Kỹ năng tốn linh lực và phải hồi ở ô này: của công pháp, của pháp bảo đang dùng, thuấn di, hoặc uy áp. */
export type Move = Art | Strike | BlinkMove | PressMove;
export const moveOf = (id: SkillId, me: Cultivator): Move | undefined => (id === 'strike' ? me.strike : id === 'blink' ? BLINK : id === 'press' ? PRESS : artOf(id, me));

/** Linh lực phải trả cho một đòn lúc này; ra đòn trên không thì tốn hơn. */
export const manaCost = (move: Move, me: Cultivator): number => move.mana * me.tollOf(move.id) * (!me.flying ? 1 : move === me.strike ? (me.treasure?.aloft ?? ALOFT_COST) : ALOFT_COST);

/** Đang bay nên không dùng được ô này. Ngự không thì tay rảnh, vẫn ra đòn pháp bảo, thuấn di và uy áp được. */
export const isGrounded = (id: SkillId, me: Cultivator): boolean => me.flying && id !== 'fly' && id !== 'scan' && !((id === 'strike' || id === 'blink' || id === 'press') && me.soaring);

/** Nguyên anh đang ở ngoài nên không dùng được ô này; chỉ còn gọi nó về. */
export const isAway = (id: SkillId, me: Cultivator): boolean => me.spirit !== undefined && id !== 'soul';

/** Ô Thiền định đang là ô Đột phá: đã chạm bình cảnh và đủ khoẻ. Khí huyết hay linh lực chưa đầy thì bấm lần đầu là ngồi xuống hồi, đang ngồi bấm nữa mới là đột phá. Còn phải ôn dưỡng bản mệnh thì vẫn là Thiền định. */
export const canBreak = (me: Cultivator): boolean => me.trial !== undefined || (me.gate !== undefined && (me.rested || me.meditating) && me.breakBlock !== 'weak' && !(me.breakBlock === 'natal' && me.nurturing));

/** Vì sao kỹ năng còn khoá; undefined là đã mở. */
export function lockReason(id: SkillId, me: Cultivator): string | undefined {
  const { level } = me.stage;
  switch (id) {
    case 'fly':
    case 'strike':
      if (id === 'fly' && level >= CORE_LEVEL) return undefined;
      if (level < FOUNDATION_LEVEL) return 'Mở khi đạt Trúc Cơ và có pháp bảo';
      if (!me.treasure) return TREASURES.some(({ id: held }) => me.bag[held]) ? 'Chưa cầm pháp bảo nào, mở Túi đồ mà chọn' : 'Chưa có pháp bảo, hãy tìm mua ở Phường thị Bến Đá hay các thành lớn';
      return level >= GRADE_LEVELS[me.treasure.grade] ? undefined : `Món này phải kết ${GRADE_REALMS[me.treasure.grade]} mới ngự nổi`;
    case 'attack':
    case 'guard':
    case 'jump':
      return undefined;
    case 'meditate':
      return me.technique ? undefined : 'Chưa có công pháp, không biết cách nạp linh khí';
    case 'hide':
      return level >= QI_LEVEL ? undefined : 'Mở khi vào Luyện Khí';
    case 'art1':
    case 'art2':
    case 'art3': {
      const art = artOf(id, me);
      if (!art) return 'Chưa có công pháp';
      if (level >= art.level) return undefined;
      if (art.level >= FOUNDATION_LEVEL) return `Phải đạt ${GRADE_REALMS[me.gradeOf(art.id)!]} mới vận nổi`;
      return art.level === QI_LEVEL ? 'Mở khi vào Luyện Khí' : `Mở khi đạt Luyện Khí tầng ${art.level}`;
    }
    case 'soul':
    case 'blink':
      return level >= SOUL_LEVEL ? undefined : 'Mở khi kết Nguyên Anh';
    case 'press':
      return level >= FOUNDATION_LEVEL ? undefined : 'Mở khi đạt Trúc Cơ';
    case 'scan':
      return level >= QI_LEVEL ? undefined : 'Mở khi vào Luyện Khí';
  }
}
