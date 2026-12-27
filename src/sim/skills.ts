/** Các ô trên thanh kỹ năng, theo thứ tự: tên, phím, và điều kiện mở khoá. */
import type { Cultivator } from './cultivator.ts';
import type { Art } from './techniques.ts';
import { BLINK, type BlinkMove } from './soul.ts';
import { ALOFT_COST, type Strike } from './treasures.ts';

export type SkillId = 'attack' | 'guard' | 'jump' | 'meditate' | 'hide' | 'art1' | 'art2' | 'art3' | 'focus' | 'fly' | 'strike' | 'blink' | 'soul';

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
  { id: 'focus', name: 'Quét thần thức', code: 'KeyE', key: 'E', hold: true, description: 'Giữ để dồn thần thức về một phía, thấy rất xa nhưng quanh người chỉ còn sát thân. Yêu thú và người bị quét trúng hiện viền đỏ.' },
  { id: 'fly', name: 'Phi hành', code: 'KeyF', key: 'F', description: 'Bay lên, đi thẳng qua sông biển, nhà cửa và yêu thú. Bay thì tốn linh lực, không chém hay thiền được. Trúc Cơ phải nhờ pháp bảo, Kim Đan thì tự ngự không và vẫn ra đòn pháp bảo được. Bấm lần nữa để đáp.' },
  { id: 'jump', name: 'Nhảy', code: 'Space', key: 'Space', description: 'Bật lên khỏi mặt đất. Đang trên không thì đòn đánh quét trượt. Chạm đất phải nghỉ một chút mới nhảy tiếp.' },
  { id: 'meditate', name: 'Thiền định', code: 'Digit1', key: '1', description: 'Ngồi xuống hấp thu linh khí để tăng tu vi. Thời gian trôi nhanh, thần thức thu hẹp. Bước đi là ngừng.' },
  { id: 'hide', name: 'Liễm tức', code: 'Digit2', key: '2', description: 'Giấu khí tức: đi chậm một nửa, thần thức thu hẹp, tốn linh lực. Ra đòn là lộ.' },
  { id: 'art1', name: 'Tầng 1', code: 'Digit3', key: '3', description: 'Kỹ năng riêng của công pháp.' },
  { id: 'art2', name: 'Tầng 4', code: 'Digit4', key: '4', description: 'Kỹ năng tầng 4 của công pháp.' },
  { id: 'art3', name: 'Tầng 7', code: 'Digit5', key: '5', description: 'Kỹ năng tầng 7 của công pháp.' },
  { id: 'strike', name: 'Pháp bảo', code: 'Digit6', key: '6', description: 'Đòn riêng của pháp bảo đang dùng.' },
  { id: 'soul', name: 'Xuất khiếu', code: 'Digit7', key: '7', description: 'Nguyên anh rời xác bay đi do thám, xuyên qua mọi thứ, không ai thấy. Tốn thần thức, và thân xác ngồi lại không tự vệ được. Bấm lần nữa để về ngay.' },
  { id: 'blink', name: BLINK.name, code: 'KeyT', key: 'T', description: BLINK.description },
];

const QI_LEVEL = 1;
export const FOUNDATION_LEVEL = 11;
export const CORE_LEVEL = 20;
export const SOUL_LEVEL = 34;

/** Kỹ năng công pháp nằm ở ô này; undefined nếu ô không phải của công pháp hoặc chưa học công pháp. */
export function artOf(id: SkillId, me: Cultivator): Art | undefined {
  return me.technique?.arts[['art1', 'art2', 'art3'].indexOf(id)];
}

/** Kỹ năng tốn linh lực và phải hồi ở ô này: của công pháp, của pháp bảo đang dùng, hoặc thuấn di. */
export type Move = Art | Strike | BlinkMove;
export const moveOf = (id: SkillId, me: Cultivator): Move | undefined => (id === 'strike' ? me.strike : id === 'blink' ? BLINK : artOf(id, me));

/** Linh lực phải trả cho một đòn lúc này; ra đòn trên không thì tốn hơn. */
export const manaCost = (move: Move, me: Cultivator): number => move.mana * (me.flying ? ALOFT_COST : 1);

/** Đang bay nên không dùng được ô này. Ngự không thì tay rảnh, vẫn ra đòn pháp bảo và thuấn di được. */
export const isGrounded = (id: SkillId, me: Cultivator): boolean => me.flying && id !== 'fly' && id !== 'focus' && !((id === 'strike' || id === 'blink') && me.soaring);

/** Nguyên anh đang ở ngoài nên không dùng được ô này; chỉ còn gọi nó về. */
export const isAway = (id: SkillId, me: Cultivator): boolean => me.spirit !== undefined && id !== 'soul';

/** Ô Thiền định đang là ô Đột phá: đã chạm bình cảnh và đủ khoẻ. Còn phải dưỡng thương hay ôn dưỡng bản mệnh thì vẫn là Thiền định. */
export const canBreak = (me: Cultivator): boolean => me.trial !== undefined || (me.gate !== undefined && me.breakBlock !== 'weak' && !(me.breakBlock === 'natal' && me.nurturing));

/** Vì sao kỹ năng còn khoá; undefined là đã mở. */
export function lockReason(id: SkillId, me: Cultivator): string | undefined {
  const { level } = me.stage;
  switch (id) {
    case 'fly':
    case 'strike':
      if (id === 'fly' && level >= CORE_LEVEL) return undefined;
      if (level < FOUNDATION_LEVEL) return 'Mở khi đạt Trúc Cơ và có pháp bảo';
      return me.treasure ? undefined : 'Chưa có pháp bảo, hãy tìm mua ở Phường thị Bến Đá';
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
      return art.level === QI_LEVEL ? 'Mở khi vào Luyện Khí' : `Mở khi đạt Luyện Khí tầng ${art.level}`;
    }
    case 'soul':
    case 'blink':
      return level >= SOUL_LEVEL ? undefined : 'Mở khi kết Nguyên Anh';
    case 'focus':
      return level >= FOUNDATION_LEVEL ? undefined : 'Mở khi đạt Trúc Cơ';
  }
}
