/** Danh sách kỹ năng hiện trên thanh kỹ năng, theo thứ tự các ô. */
export type SkillId = 'focus' | 'meditate' | 'hide';

export interface Skill {
  id: SkillId;
  name: string;
  /** Mã phím theo KeyboardEvent.code và chữ hiện trên ô. */
  code: string;
  key: string;
  description: string;
}

/** Ai cũng có, không cần công pháp. */
export const COMMON_SKILLS: Skill[] = [
  { id: 'focus', name: 'Tập trung', code: 'Space', key: 'Space', description: 'Giữ để dồn thần thức về một phía, thấy rất xa nhưng quanh người chỉ còn sát thân. Chỉ hướng bằng chuột hoặc kéo ngón tay.' },
  { id: 'meditate', name: 'Thiền định', code: 'Digit1', key: '1', description: 'Ngồi xuống hấp thu linh khí để tăng tu vi. Thời gian trôi nhanh, thần thức thu hẹp. Bước đi là ngừng.' },
  { id: 'hide', name: 'Liễm tức', code: 'Digit2', key: '2', description: 'Giấu khí tức: đi chậm một nửa, phạm vi thần thức giảm một nửa, tốn linh lực.' },
];

/** Số ô dành cho kỹ năng của công pháp; hiện chưa có công pháp nào nên đều khoá. */
export const TECHNIQUE_SLOTS = ['3', '4', '5'];
