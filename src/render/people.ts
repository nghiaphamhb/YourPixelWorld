/** Dáng vẻ của người chơi và từng người có tên. Khung để ghép ở `figure.ts`. */
import type { CharacterSprite } from './characterSprites.ts';
import { personSprite, type Spec } from './figure.ts';

/** Màu áo của từng tông môn, và màu tóc bạc, tóc xám. */
const JADE = '58b3a5', INDIGO = '5a69ab', ICE = 'a4d0ea', WHITE = 'e8ecf2';
const white = 'ece8e0', grey = '9a97a3';

/** Kiểu người chơi chọn lúc tạo nhân vật. */
export interface HeroLook {
  id: string;
  name: string;
  spec: Omit<Spec, 'c'>;
}
export const LOOKS: HeroLook[] = [
  { id: 'flowing', name: 'Tóc xoã', spec: { hair: 'halfup', fit: 'robe', trim: 'f3ecd6', back: 'sword' } },
  { id: 'ponytail', name: 'Đuôi ngựa', spec: { hair: 'pony', orn: 'd8432f', fit: 'coat', in: 'f3ecd6', trim: 'e0b04c', sash: '3a3040', back: 'sword' } },
  { id: 'maiden', name: 'Nữ tu', spec: { hair: 'sidebun', lash: true, orn: '74d3b0', fit: 'dress', in: 'f3ecd6', trim: 'f3ecd6', sash: 'e0b04c', back: 'sword' } },
];

/** Màu áo chọn lúc tạo nhân vật. */
export interface Robe {
  id: string;
  name: string;
  color: string;
}
export const ROBES: Robe[] = [
  { id: 'blue', name: 'Lam', color: '5f7fd6' },
  { id: 'green', name: 'Lục', color: '4fa06a' },
  { id: 'red', name: 'Đỏ', color: 'c9513d' },
  { id: 'purple', name: 'Tím', color: '9468c8' },
  { id: 'white', name: 'Trắng', color: 'dfe3ea' },
  { id: 'black', name: 'Đen', color: '4d4f5e' },
];

/** Người chơi theo mã kiểu và mã màu áo; đã đoạt xá thì là dáng của tu sĩ bị chiếm; mã lạ thì lấy kiểu đầu tiên. */
export function heroSprite(lookId: string, robeId: string): CharacterSprite {
  if (lookId in ROVERS) return roverSprite(lookId, Number(robeId) in ROVER_TONES ? Number(robeId) : 0);
  const { spec } = LOOKS.find((l) => l.id === lookId) ?? LOOKS[0];
  const robe = ROBES.find((r) => r.id === robeId) ?? ROBES[0];
  // Áo trắng thì viền lam nhạt cho khỏi chìm.
  return personSprite({ ...spec, c: robe.color, ...(robe.id === 'white' ? { trim: '8fa6c8' } : {}) });
}

/** Mọi người có tên trong game: ông lão, những người bán hàng, người gõ búa và `FOLK`. */
export const PEOPLE: Record<string, Spec> = {
  // Làng và phường thị
  'Lão Khương': { hair: 'bun', hc: white, orn: '8a5a38', beard: 'long', wrinkle: true, skin: 'e6bd94', shut: true, smile: true, fit: 'robe', c: '9a7450', in: 'e8d9b8', sash: 'c9b27a', item: 'crooked' },
  'Ngô Bá Khánh': { hair: 'topknot', hat: 'official', hatc: '8c2a2a', beard: 'goatee', smile: true, fit: 'robe', c: 'b8432f', in: 'f3ecd6', trim: 'ffd25e', sash: '3a3040', item: 'scroll' },
  'Bà Lục': { hair: 'bun', hc: '6a5a60', orn: '6fae5a', lash: true, wrinkle: true, smile: true, fit: 'apron', c: '6aa35a', in: 'f3ecd6', sash: '43763f', item: 'herb', ic: 'f0a5c4' },
  'Thạch Tam': { hair: 'short', hc: '2a2026', hat: 'band', hatc: 'c9513d', beard: 'full', heavy: true, skin: 'd9a273', fit: 'apron', c: 'ead9b2', in: '8a5a34', sash: '5f3c22', stout: true, item: 'hammer' },
  'Lê Điền': { hair: 'short', hat: 'straw', hatc: 'd9b45a', skin: 'c98f62', beard: 'stubble', smile: true, fit: 'short', c: '7d8f5e', sash: '5a4630', pants: '6b5a44', item: 'pole' },
  'Thím Hạnh': { hair: 'bun', orn: '8a5a38', lash: true, smile: true, skin: 'e0b088', fit: 'apron', c: '6f86a8', in: 'e8d9b8', sash: 'e8d9b8', item: 'basket' },
  'Cu Tí': { hair: 'topknot', orn: 'd8432f', smile: true, child: true, fit: 'short', c: '7fae9a', sash: '8a5a38', pants: '5f6a58', item: 'twig' },
  'Ngô Quý': { hair: 'topknot', hat: 'scarf', hatc: 'e8d9b8', beard: 'mustache', smile: true, stout: true, fit: 'apron', c: 'a8604a', in: 'f3ecd6', sash: 'e8d9b8', pants: '5a4a3a', item: 'cloth' },

  // Vân Ẩn Tông
  'Tạ Cương': { hair: 'topknot', orn: 'e0b04c', heavy: true, fit: 'robe', c: JADE, trim: '2f6f6a', sash: '2f6f6a', item: 'spear' },
  'Đỗ Kha': { hair: 'short', hat: 'band', hatc: '2f6f6a', skin: 'e6b98c', smile: true, fit: 'robe', c: JADE, trim: '2f6f6a', sash: '2f6f6a', item: 'spear' },
  'Vân Hạc chân nhân': { hair: 'crane', hc: white, orn: 'c8503c', beard: 'long', fit: 'daoist', c: WHITE, trim: '4a9a92', sash: '4a9a92', item: 'whisk' },
  'Hoắc Tùng': { hair: 'wild', hc: 'b8b0a8', beard: 'full', heavy: true, skin: 'e0a980', fit: 'coat', c: 'c4823e', in: '6b3f24', trim: 'e0b04c', sash: '4b3122', item: 'featherfan' },
  'Tiểu Cúc': { hair: 'twinbuns', lash: true, orn: 'ffd25e', smile: true, fit: 'dress', c: '8fcf9f', trim: 'f3ecd6', sash: 'e0a04c', back: 'basket' },
  'Lục Thư': { hair: 'topknot', hat: 'scholar', hatc: '2f6f6a', fit: 'coat', c: '7fbcb2', in: 'f3ecd6', trim: '2f6f6a', sash: '2f6f6a', item: 'book', ic: '3f5f9e' },
  'Trịnh Võ': { hair: 'pony', orn: 'd8432f', heavy: true, skin: 'e6b98c', fit: 'robe', c: JADE, trim: 'f3ecd6', sash: '3a3040', back: 'sword' },
  'Lâm Sương': { hair: 'pony', orn: 'f3ecd6', lash: true, fit: 'dress', c: JADE, trim: 'f3ecd6', sash: '2f6f6a', item: 'sword' },
  'Thẩm Tĩnh': { hair: 'long', shut: true, fit: 'robe', c: '7cc4b8', trim: 'f3ecd6', sash: 'f3ecd6' },
  'Lão Bộc': { hair: 'bald', hc: white, brow: white, beard: 'goatee', wrinkle: true, skin: 'e0b48c', fit: 'short', c: 'a58a68', sash: '6b5238', pants: '7a6a5a', item: 'broom' },
  'Chu Bình': { hair: 'bun', orn: '2f6f6a', smile: true, skin: 'eec197', fit: 'short', c: JADE, sash: 'f3ecd6', pants: '4a5a68', back: 'pack' },
  'Ninh Chi': { hair: 'loops', orn: 'ffe27a', lash: true, fit: 'dress', c: '9ddccf', trim: 'eda3c2', sash: 'd2708f', item: 'fan', ic: 'eda3c2' },

  // Phường thị Bến Đá
  'Triệu Bân': { hair: 'short', hat: 'helmet', beard: 'mustache', skin: 'e0b088', fit: 'armor', c: 'a04a38', in: '9aa6b5', trim: 'e0b04c', sash: '4b3122', item: 'spear' },
  'Phạm Thất Nương': { hair: 'sidebun', orn: 'ffd25e', lash: true, smile: true, fit: 'dress', c: 'd2533f', trim: 'ffd25e', sash: '3a3040', item: 'cup' },
  'Quách Lãng': { hair: 'wild', hat: 'straw', hatc: 'c9a04c', scar: true, beard: 'stubble', skin: 'dba77c', fit: 'cape', c: '6f7a5a', in: '4a4038', trim: 'a8946a', sash: '8a5a38', back: 'sword' },
  'Mù Thất': { hair: 'topknot', hc: white, orn: '6a5a80', hat: 'blind', hatc: '3a3448', beard: 'goatee', fit: 'daoist', c: '7a6894', trim: '44385a', sash: 'c9b27a', item: 'bell' },
  'Trương Phúc': { hair: 'short', hat: 'scarf', hatc: '5d7a98', beard: 'mustache', smile: true, skin: 'e6b98c', fit: 'short', c: 'c49a58', sash: '80592c', pants: '6b5238', stout: true, back: 'pack' },
  'Bé Na': { hair: 'twinbuns', orn: 'd8432f', lash: true, smile: true, child: true, fit: 'short', c: 'ea8a5e', sash: 'ffd25e', pants: 'a8483a', item: 'candy' },
  'Lý Mộc': { hair: 'bun', orn: '8a5a38', skin: 'eec197', fit: 'coat', c: '8a9a6a', in: 'e8d9b8', trim: '5c6a44', sash: '5c3e2a', item: 'umbrella', ic: 'b8794a' },

  // Quầy hàng ở Vương trướng Thương Lang, Thành Toái Tinh và Thiên Đô
  'A Nhã': { hair: 'braid', orn: '4fb8a4', lash: true, smile: true, skin: 'd9a273', hat: 'fur', hatc: 'b08a5a', fit: 'coat', c: '3f8a7a', in: 'f3ecd6', trim: 'e0b04c', sash: 'c9513d', item: 'herb', ic: 'ffd25e' },
  'Hô Nhật': { hair: 'wild', hc: '3a2a22', hat: 'fur', hatc: '6b4a30', beard: 'full', heavy: true, skin: 'c98f62', fit: 'cape', c: '7a4a34', in: 'c9a870', trim: 'e0c89a', sash: '3a3040', stout: true, item: 'hammer' },
  'Ba Đồ': { hair: 'pony', orn: 'e0b04c', hat: 'fur', hatc: 'd8c8a8', beard: 'mustache', smile: true, skin: 'c98f62', fit: 'coat', c: 'b0763a', in: 'f3ecd6', trim: '6b4a30', sash: '3f8a7a', item: 'twig' },
  'Hải Đường bà': { hair: 'sidebun', hc: 'b8b4c0', orn: 'ff8a7a', wrinkle: true, lash: true, smile: true, fit: 'apron', c: '3f7fae', in: 'f3ecd6', sash: 'ff8a7a', item: 'basket' },
  'Lạc Cửu': { hair: 'short', hat: 'scarf', hatc: '2f4a6a', scar: true, beard: 'mustache', heavy: true, skin: 'cf9463', fit: 'short', c: '4a6a8a', sash: 'e0b04c', pants: '2a3448', back: 'twin' },
  'Tần dược sư': { hair: 'crane', hc: 'd8d4cc', hat: 'scholar', hatc: '3f6a4a', beard: 'goatee', wrinkle: true, smile: true, fit: 'coat', c: '5f9a6a', in: 'f3ecd6', trim: 'e0b04c', sash: '3a5a40', back: 'gourd' },
  'Nhạc Thiết': { hair: 'topknot', hat: 'band', hatc: 'e0b04c', beard: 'stubble', heavy: true, skin: 'd9a273', fit: 'apron', c: '5a5f72', in: 'c9513d', sash: '2a2e3c', item: 'sword' },

  // Thiên Đô
  'Cấm vệ Hạ Uy': { hair: 'short', hat: 'helmet', hatc: 'd8b04a', orn: 'c9513d', heavy: true, fit: 'armor', c: '8c3230', in: 'd8b04a', trim: 'd8432f', sash: '3a3040', item: 'spear' },
  'Cấm vệ Hạ Vũ': { hair: 'short', hat: 'helmet', hatc: 'd8b04a', orn: 'c9513d', skin: 'dba77c', beard: 'goatee', fit: 'armor', c: '8c3230', in: 'd8b04a', trim: 'd8432f', sash: '3a3040', item: 'spear' },
  'Phùng Nhất Chuỳ': { hair: 'bun', hc: 'c8c4c8', hat: 'official', hatc: '8c2a2a', beard: 'mustache', wrinkle: true, smile: true, fit: 'robe', c: '7a2f4a', in: 'f3e2b0', trim: 'ffd25e', sash: '3a1f2a', item: 'hammer' },
  'Tư Mã Lễ': { hair: 'short', hat: 'official', hatc: '34303f', beard: 'goatee', fit: 'robe', c: '8a4aa0', trim: 'ffd25e', sash: 'ffd25e', stout: true, item: 'scroll' },
  'Bạch công tử': { hair: 'halfup', hat: 'guan', hatc: 'ffd25e', fit: 'coat', c: 'f4eee0', in: 'b996dc', trim: 'e0b04c', sash: '9468c8', item: 'fan', ic: 'f3ecd6' },
  'Huyền Cơ đạo trưởng': { hair: 'topknot', hc: grey, orn: '3a5a8c', beard: 'long', heavy: true, fit: 'daoist', c: '4a5f94', trim: 'f3ecd6', sash: '2a3458', back: 'sword' },
  'Cố Văn': { hair: 'topknot', hat: 'scholar', hatc: '47628a', fit: 'robe', c: '8fb0d4', trim: 'f3ecd6', sash: '47628a', item: 'scroll' },
  'Tô Nương': { hair: 'bun', orn: 'eda3c2', lash: true, smile: true, fit: 'dress', c: 'e2895a', trim: 'ffe0a8', sash: '3f7a6c', item: 'cloth', ic: '9468c8' },
  'Lỗ sư phó': { hair: 'bald', hc: '3a2a2a', beard: 'mustache', heavy: true, skin: 'cf9463', fit: 'apron', c: 'cf9463', in: '6b4a30', sash: '3a3040', stout: true, item: 'hammer' },
  'Lính tuần Mã Đạt': { hair: 'topknot', hat: 'band', hatc: 'd8432f', skin: 'e0b088', beard: 'stubble', fit: 'armor', c: '8c3230', in: '8a6a4a', trim: 'e0b04c', sash: '3a3040', item: 'lantern', ic: 'd8432f' },
  'Uyển Nhi': { hair: 'coiffure', orn: 'ff9ab8', lash: true, fit: 'dress', c: 'f2b3cb', trim: 'fff0f4', sash: 'd2506e', item: 'umbrella', ic: 'f0a5c4' },
  'Đinh Tam': { hair: 'short', hat: 'scarf', hatc: '6a8a5a', skin: 'cf9a6c', smile: true, fit: 'short', c: 'b89468', sash: '4b3122', pants: '5a4a3a', stout: true, back: 'pack', ic: '8a7a5a' },

  // Thái Hư Kiếm Phái
  'Kỷ Hàn': { hair: 'topknot', orn: 'c8d0d8', heavy: true, fit: 'robe', c: INDIGO, trim: 'c8d0d8', sash: '2a3158', item: 'sword' },
  'Kỷ Sương': { hair: 'pony', orn: 'c8d0d8', fit: 'robe', c: INDIGO, trim: 'c8d0d8', sash: '2a3158', item: 'sword' },
  'Nghiêm Trường Phong': { hair: 'crane', hc: grey, orn: 'ffd25e', beard: 'goatee', heavy: true, fit: 'cape', c: '3a4684', in: 'dfe3ea', trim: 'dfe3ea', sash: 'e0b04c', back: 'greatsword' },
  'Kha Luật': { hair: 'short', hat: 'band', hatc: 'f3ecd6', fit: 'coat', c: INDIGO, in: 'dfe3ea', trim: '2a3158', sash: '2a3158', back: 'twin' },
  'Mạc Thanh': { hair: 'long', orn: 'c8d0d8', hat: 'band', hatc: '2a3158', fit: 'coat', c: '7a88c4', in: '2a3158', trim: 'dfe3ea', sash: 'dfe3ea', back: 'sword' },
  'Phùng Kiệt': { hair: 'wild', skin: 'e6b98c', heavy: true, fit: 'short', c: INDIGO, sash: 'd8432f', pants: '3a3f60', back: 'sword' },
  'Doãn Nhu': { hair: 'braid', orn: 'd8432f', lash: true, fit: 'dress', c: '6f7fc0', trim: 'dfe3ea', sash: '2a3158', back: 'sword' },
  'Lôi giáo đầu': { hair: 'bald', hc: '2e2638', beard: 'full', heavy: true, scar: true, skin: 'd39c6e', fit: 'coat', c: '3a4684', in: '8a5a38', trim: 'c8d0d8', sash: '8c3230', stout: true, back: 'greatsword' },
  'Cổ bà bà': { hair: 'bun', hc: white, orn: '8a5a38', wrinkle: true, brow: white, lash: true, blush: false, shut: true, fit: 'robe', c: '6a6478', in: 'b8b0c0', sash: '44405a', item: 'broom' },
  'Tống Minh': { hair: 'topknot', hat: 'scholar', hatc: '2a3158', beard: 'mustache', fit: 'coat', c: '6c79b4', in: 'f3ecd6', trim: '2a3158', sash: '2a3158', item: 'book', ic: '8c3230' },
  'Úc trưởng lão': { hair: 'topknot', hc: white, orn: '5a69ab', beard: 'long', shut: true, fit: 'daoist', c: '4a5796', trim: 'dfe3ea', sash: 'e0b04c' },
  'Diệp Lam': { hair: 'halfup', orn: 'c8d0d8', lash: true, fit: 'dress', c: '7f90d8', trim: 'f3ecd6', sash: 'f3ecd6', back: 'sword', ic: '2a3158' },

  // Hàn Nguyệt Cung
  'Thanh Loan': { hair: 'topknot', orn: '3f5f9e', lash: true, eye: '3f6fb0', fit: 'dress', c: ICE, trim: 'f4f8fc', sash: '3f5f9e', item: 'spear' },
  'Thanh Loa': { hair: 'loops', orn: '3f5f9e', lash: true, eye: '3f6fb0', fit: 'dress', c: ICE, trim: 'f4f8fc', sash: '3f5f9e', item: 'spear' },
  'Tuyết Vi cung chủ': { hair: 'coiffure', hc: '56688c', hat: 'phoenix', hatc: 'dff2ff', orn: '6cc0ec', lash: true, blush: false, eye: '4a90d0', mark: '6cc0ec', fit: 'dress', c: 'f0f6fb', trim: '7db8e0', sash: '3f5f9e', item: 'whisk' },
  'Nguyệt Ca': { hair: 'pony', orn: 'ffe27a', lash: true, eye: '3f6fb0', fit: 'dress', c: '86bfe6', trim: 'ffe8a8', sash: 'ffe27a', item: 'sword' },
  'Nguyệt Dao': { hair: 'braid', orn: 'ffe27a', lash: true, smile: true, eye: '3f6fb0', fit: 'dress', c: 'b9b4ea', trim: 'ffe8a8', sash: '5f5aa8', item: 'sword' },
  'Băng Tâm': { hair: 'long', hc: '3f4a70', lash: true, blush: false, shut: true, hat: 'tiara', hatc: 'bfe8ff', fit: 'dress', c: 'd8ecf8', trim: '8cc4e8', sash: '8cc4e8' },
  'Tiểu Tuyết': { hair: 'twinbuns', orn: 'f4f8fc', lash: true, smile: true, child: true, fit: 'short', c: 'c0e0f4', sash: 'eda3c2', pants: '7aa8d0', item: 'bell' },
  'Lãnh Thư': { hair: 'halfup', hc: '4a5474', hat: 'guan', hatc: '9fd4f0', fit: 'coat', c: '7fa6cc', in: 'f4f8fc', trim: '3f5f9e', sash: '3f5f9e', item: 'scroll' },
  'Hạ Vân': { hair: 'bun', orn: 'eda3c2', lash: true, fit: 'dress', c: '9ccbe8', trim: 'f4f8fc', sash: 'eda3c2', item: 'pole' },
  'Mai trưởng lão': { hair: 'crane', hc: white, orn: '3f5f9e', beard: 'long', wrinkle: true, fit: 'cape', c: '7f9cc0', in: 'f4f8fc', trim: 'f4f8fc', sash: '3f5f9e', item: 'staff', ic: '8cd4f4' },
  'Kiều Lạc': { hair: 'sidebun', orn: '8cd4f4', lash: true, eye: '3f6fb0', fit: 'dress', c: '6fa3d4', trim: 'f4f8fc', sash: 'f4f8fc', item: 'lantern', ic: '3f5f9e' },
  'Hồ Bát': { hair: 'short', hat: 'fur', hatc: '9a6a40', beard: 'full', skin: 'eab08c', blush: true, fit: 'cape', c: '9c6a44', in: 'c9a870', trim: 'e9e0cf', sash: '5c3e2a', stout: true, back: 'pack' },

  // Thiên Trụ Sơn
  'Mộc An': { hair: 'bun', orn: '6fae5a', smile: true, child: true, fit: 'short', c: '9ab86a', sash: '5c3e2a', pants: '6a7a4a', item: 'twig' },
  'Khô Tùng lão nhân': { hair: 'wild', hc: 'cfd4c0', beard: 'long', heavy: true, wrinkle: true, skin: 'd8b48c', shut: true, fit: 'robe', c: '7a8a64', in: '4f5c42', sash: '5c3e2a', orn: '6fae5a' },
  'Xích Tu lão tổ': { hair: 'wild', hc: 'd8562c', beard: 'full', heavy: true, skin: 'e6a878', fit: 'coat', c: '8c3a2c', in: 'e0a04c', trim: 'ffd25e', sash: '3a2a2a', stout: true, item: 'fan', ic: 'd8b45a' },
  'Hồng Y phu nhân': { hair: 'coiffure', orn: 'ffd25e', hat: 'tiara', hatc: 'ffd25e', lash: true, mark: 'd8432f', fit: 'dress', c: 'c93a44', trim: 'ffd25e', sash: '7a1f34', item: 'cup' },
  'Hắc Thạch tán nhân': { hair: 'long', hat: 'hood', hatc: '4c4860', eye: 'd8432f', beard: 'stubble', skin: 'c9b8b0', fit: 'cape', c: '4c4860', in: '2e2a3c', trim: '6a6480', sash: '8d93a3' },
  'Bạch Mi thượng nhân': { hair: 'bald', hc: white, brow: 'ffffff', heavy: true, beard: 'long', wrinkle: true, fit: 'robe', c: 'e6dcc4', in: 'c98a3a', trim: 'c98a3a', sash: '8a5a38', item: 'staff', ic: 'c9513d' },
  'Tuý Ông': { hair: 'topknot', hc: 'a8a09a', orn: '8a5a38', beard: 'full', shut: true, smile: true, blush: true, skin: 'eeb490', fit: 'coat', c: 'a8986a', in: 'cf9a72', trim: '776a42', sash: 'c9513d', stout: true, back: 'gourd' },
  'Linh Nhi': { hair: 'braid', orn: 'ff9ab8', hat: 'flowers', lash: true, smile: true, fit: 'dress', c: 'f0c4a0', trim: 'fff0dc', sash: '6fae5a', item: 'basket', ic: 'ff9ab8' },
};

/** Tu sĩ qua đường, tra theo `look` trong `rovers.ts`. Tán tu thì áo đổi theo ROVER_TONES, hạng khác có màu riêng để nhìn là biết. */
export const ROVERS: Record<string, Spec> = {
  hiker: { hair: 'topknot', orn: '8a5a38', skin: 'e6b98c', fit: 'short', c: '', sash: '5c3e2a', pants: '5a5048', back: 'pack' },
  swordsman: { hair: 'pony', orn: 'c9b27a', heavy: true, fit: 'coat', c: '', in: 'e8d9b8', trim: 'c9b27a', sash: '3a3040', back: 'sword' },
  scholar: { hair: 'topknot', hat: 'scholar', hatc: '4a4a5a', smile: true, fit: 'robe', c: '', trim: 'f3ecd6', sash: '4a4a5a', item: 'fan', ic: 'e8d9b8' },
  uncle: { hair: 'short', hc: '4a4048', beard: 'full', skin: 'dba77c', fit: 'coat', c: '', in: '6b5238', trim: 'a8946a', sash: '4b3122', stout: true, back: 'gourd' },
  herbalist: { hair: 'braid', orn: '6fae5a', lash: true, smile: true, fit: 'dress', c: '', trim: 'f3ecd6', sash: '6b5238', back: 'basket' },
  swordswoman: { hair: 'pony', orn: 'eda3c2', lash: true, heavy: true, fit: 'dress', c: '', trim: 'dfe3ea', sash: '3a3040', back: 'twin' },
  veiled: { hair: 'long', orn: 'c8d0d8', lash: true, hat: 'straw', hatc: 'c9b27a', fit: 'dress', c: '', trim: 'e8d9b8', sash: '5c3e2a', back: 'sword' },
  // Kiếp tu: áo tối, đai đỏ.
  hooded: { hair: 'long', hat: 'hood', hatc: '34303c', eye: 'd8432f', beard: 'stubble', skin: 'd8b8a0', fit: 'cape', c: '34303c', in: '221e28', trim: '6a2a2a', sash: '8c2a2a', item: 'sword' },
  scarred: { hair: 'wild', hat: 'band', hatc: '8c2a2a', scar: true, heavy: true, beard: 'stubble', skin: 'cf9a6c', fit: 'short', c: '3a3440', sash: '8c2a2a', pants: '26222c', back: 'greatsword' },
  masked: { hair: 'short', hat: 'blind', hatc: '8c2a2a', skin: 'dcc0a8', fit: 'robe', c: '2c2a38', trim: '6a2a2a', sash: '8c2a2a', back: 'twin' },
  brute: { hair: 'bald', hc: '2a2026', beard: 'full', heavy: true, scar: true, skin: 'c98f60', fit: 'coat', c: '40303a', in: '6a4a34', trim: '8c2a2a', sash: '8c2a2a', stout: true, item: 'sword' },
  // Thương nhân ăn mặc sang, đeo gánh hàng; hộ vệ giáp nâu, khăn vàng.
  trader: { hair: 'topknot', hat: 'official', hatc: '5c3a6a', beard: 'mustache', smile: true, stout: true, fit: 'robe', c: '8a4a9a', trim: 'f0c060', sash: 'c98a30', back: 'pack' },
  tradeswoman: { hair: 'coiffure', orn: 'f0c060', lash: true, smile: true, fit: 'dress', c: 'c4607a', trim: 'f0c060', sash: '8a3a5a', back: 'basket' },
  escort: { hair: 'topknot', hat: 'band', hatc: 'e0b040', heavy: true, fit: 'armor', c: '7a5636', trim: 'e0b040', sash: 'e0b040', item: 'sword' },
  spearman: { hair: 'short', hat: 'helmet', hatc: '8a6a48', beard: 'goatee', fit: 'armor', c: '6a4c34', trim: 'e0b040', sash: 'e0b040', item: 'spear' },
  // Người truy sát: áo xanh thẫm viền bạc.
  justiciar: { hair: 'topknot', hat: 'guan', hatc: 'dfe3ea', heavy: true, beard: 'goatee', fit: 'coat', c: '24507a', in: 'dfe3ea', trim: 'dfe3ea', sash: '9fc4e0', back: 'greatsword' },
  avenger: { hair: 'pony', orn: 'dfe3ea', lash: true, heavy: true, fit: 'coat', c: '2a5a72', in: 'f4f6fa', trim: 'dfe3ea', sash: 'dfe3ea', back: 'twin' },
  // Đệ tử tông môn: áo theo màu tông môn.
  novice: { hair: 'topknot', orn: 'f3ecd6', smile: true, fit: 'robe', c: '', in: 'f3ecd6', trim: 'f3ecd6', sash: '4a5568', item: 'sword' },
  acolyte: { hair: 'twinbuns', orn: 'f0a5c4', lash: true, smile: true, fit: 'dress', c: '', trim: 'f3ecd6', sash: '4a5568', back: 'sword' },
  swordling: { hair: 'pony', orn: 'c9b27a', heavy: true, fit: 'coat', c: '', in: 'f3ecd6', trim: 'f3ecd6', sash: '3a3040', back: 'sword' },
  // Thiên kiêu ở đại hội: áo sang, màu theo tông môn.
  'star-alchemist': { hair: 'coiffure', orn: 'ff9a4a', lash: true, smile: true, mark: 'ff9a4a', fit: 'dress', c: '3f9a8c', trim: 'ffd25e', sash: 'c9513d', back: 'gourd' },
  'star-sword': { hair: 'pony', orn: 'dfe3ea', heavy: true, hat: 'band', hatc: 'dfe3ea', fit: 'coat', c: '3a4f9e', in: 'dfe3ea', trim: 'ffd25e', sash: 'dfe3ea', item: 'sword' },
  'star-frost': { hair: 'long', hc: 'b8cce4', orn: '6cc0ec', lash: true, blush: false, mark: '6cc0ec', fit: 'dress', c: 'dcecf8', trim: '6cc0ec', sash: '8cb4dc', item: 'fan', ic: '8cd4f4' },
  'star-mountain': { hair: 'topknot', orn: 'c98a30', heavy: true, beard: 'stubble', skin: 'cf9a6c', stout: true, fit: 'armor', c: '8a6a3e', in: '5c4630', trim: 'e0b040', sash: '4b3122' },
  // Hắc Uyên Giáo: áo tím than, viền tím sáng, mắt tím.
  zealot: { hair: 'long', hat: 'hood', hatc: '3a2450', eye: 'c77be8', skin: 'd4c2cc', fit: 'cape', c: '3a2450', in: '20142e', trim: 'a04be0', sash: '7a35b0', item: 'sword' },
  witch: { hair: 'wild', hc: '4a2a5e', orn: 'd68cff', eye: 'c77be8', lash: true, blush: false, mark: 'd68cff', skin: 'e0d0d8', fit: 'dress', c: '4a2a62', trim: 'a04be0', sash: '20142e', back: 'twin' },
  hexer: { hair: 'bald', hat: 'blind', hatc: '20142e', beard: 'goatee', hc: '6a5a72', skin: 'c8b4bc', fit: 'robe', c: '33254a', trim: 'a04be0', sash: '7a35b0', item: 'staff', ic: 'c77be8' },
  warlock: { hair: 'wild', hc: 'd8d0e4', hat: 'guan', hatc: 'a04be0', eye: 'ff6a8a', heavy: true, beard: 'goatee', mark: 'e6b8ff', skin: 'd8c8d0', fit: 'armor', c: '2c1a42', in: '6a2a8a', trim: 'd68cff', sash: 'a04be0', back: 'greatsword' },
  bloodrobe: { hair: 'crane', hc: '2a1830', orn: 'ff6a8a', eye: 'ff6a8a', lash: true, blush: false, mark: 'ff6a8a', skin: 'ecdce0', fit: 'dress', c: '7a1f3e', trim: 'd68cff', sash: '2c1a42', back: 'twin' },
  // Cao nhân
  greybeard: { hair: 'topknot', hc: white, orn: '9a97a3', beard: 'long', wrinkle: true, shut: true, fit: 'daoist', c: 'a8a6b2', trim: 'dfe3ea', sash: '6a6878', item: 'crooked' },
  whitelady: { hair: 'crane', hc: 'c8ccd8', orn: '8cd4f4', lash: true, blush: false, shut: true, mark: '6cc0ec', fit: 'dress', c: 'f4f6fa', trim: 'b8d4ea', sash: '9fc4e0', item: 'whisk' },
  drunkard: { hair: 'wild', hc: grey, hat: 'straw', hatc: 'b8944a', beard: 'full', smile: true, shut: true, blush: true, skin: 'eab08c', fit: 'cape', c: '7a7462', in: 'c9b27a', trim: '5c5444', sash: '4b3122', back: 'gourd' },
};
/** Màu áo tán tu, nhạt và cũ hơn áo người chơi; số màu là ROVER_ROBES. */
export const ROVER_TONES = [
  '8a9a78', '9a8264', '6f8494', 'a8806a', '87789a',
  // Áo tông môn: Vân Ẩn, Thái Hư, Hàn Nguyệt, rồi sáu màu của tông môn tự lập.
  '58b3a5', '5a69ab', 'a4d0ea', ...ROBES.map((r) => r.color),
];

const wanderers = new Map<string, CharacterSprite>();
export function roverSprite(look: string, robe: number): CharacterSprite {
  const spec = ROVERS[look];
  if (!spec) throw new Error(`Chưa có hình cho tu sĩ "${look}"`);
  const key = spec.c ? look : `${look}${robe}`;
  let sprite = wanderers.get(key);
  if (!sprite) wanderers.set(key, (sprite = personSprite(spec.c ? spec : { ...spec, c: ROVER_TONES[robe] })));
  return sprite;
}

const drawn = new Map<string, CharacterSprite>();
/** Hình của một người theo tên; chỉ vẽ khi cần tới lần đầu. */
export function spriteOf(name: string): CharacterSprite {
  let sprite = drawn.get(name);
  if (!sprite) {
    if (!PEOPLE[name]) throw new Error(`Chưa có hình cho "${name}"`);
    drawn.set(name, (sprite = personSprite(PEOPLE[name])));
  }
  return sprite;
}
