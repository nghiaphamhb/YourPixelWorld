/**
 * Khuôn viên của những nơi có bố cục riêng, tính bằng pixel thế giới quanh tâm địa danh.
 * Tâm phải trống và đi tới được. Nhà rơi xuống nước thì bị bỏ; tests/walking.test.ts kiểm tra đủ nhà.
 */
import { around, clearingsOf, crate, house, lantern, prop, type Building, type GroundPatch, type SiteLayout } from './layoutParts.ts';

type Roof = Building['roof'];

/** Cùng một thứ đặt đối xứng hai bên trục dọc. */
const pair = (make: (x: number) => Building, ...xs: number[]) => xs.flatMap((x) => [make(-x), make(x)]);
const ledge = (from: number, to: number, y: number, roof?: Roof) => prop('ledge', (from + to) / 2, y, to - from, 16, roof);
const screen = (from: number, to: number, y: number, roof?: Roof) => prop('screen', (from + to) / 2, y, to - from, 8, roof);

/** Tường thành từ a tới b, chia khúc chừng 80 pixel để khúc nào vướng đường thì bỏ riêng khúc đó. */
function rampart(a: number, b: number, at: number, upright = false): Building[] {
  const count = Math.ceil((b - a) / 80);
  const cut = (i: number) => a + Math.round(((b - a) * i) / count / 2) * 2;
  return Array.from({ length: count }, (_, i) => {
    const [from, to] = [cut(i), cut(i + 1)];
    return upright ? prop('wall', at, to, 20, to - from) : prop('wall', (from + to) / 2, at, to - from, 20);
  });
}

/**
 * Vân Ẩn Tông: lưng tựa núi, hai con suối ôm hai bên, cổng mở về phía nam.
 * Từ dưới lên: sơn môn, sân đón khách, quảng trường (tâm địa danh), điện chính trên thềm cao.
 * Phía tây là dược viên, lò đan và nhà đệ tử; phía đông là tàng kinh các và sân tập.
 */
function cloudSect(): SiteLayout {
  const teal = (x: number, y: number, w?: number) => house(x, y, 'teal', w);
  const buildings: Building[] = [
    // Thềm trên: điện chính, hai đình
    prop('hall', 0, -244, 184, 44),
    prop('pavilion', -178, -216, 60, 36),
    prop('pavilion', 178, -216, 60, 36),
    lantern(-60, -196), lantern(60, -196),
    ledge(-240, -38, -152), ledge(38, 240, -152),
    // Quảng trường
    prop('lion', -56, -122, 16, 10), prop('lion', 56, -122, 16, 10),
    ...[-150, 150].flatMap((x) => [lantern(x, -84), lantern(x, 76)]),
    ...[-120, 120].flatMap((x) => [-108, 104].map((y) => prop('banner', x, y, 8, 8))),
    ...[-210, 210].flatMap((x) => [-104, -20, 60, 108].map((y) => prop('planter', x, y, 22, 12))),
    ...[-100, 100].map((x) => prop('planter', x, -186, 22, 12)),
    ledge(-240, -38, 136), ledge(38, 240, 136),
    // Sân đón khách, sơn môn
    teal(-150, 236, 72), teal(150, 236, 72),
    ...[180, 252].flatMap((y) => [lantern(-52, y), lantern(52, y)]),
    prop('stele', -84, 316, 22, 10),
    prop('lion', -72, 356, 16, 10), prop('lion', 72, 356, 16, 10),
    prop('gate', 0, 340, 112, 20),
    screen(-132, -60, 336), screen(60, 132, 336),
    // Phía tây: lò đan, dược viên, tĩnh thất, nhà đệ tử
    teal(-346, -112, 100),
    prop('cauldron', -346, -62, 30, 14),
    lantern(-410, -70), lantern(-282, -70),
    teal(-396, -216, 64),
    prop('pond', -312, -196, 64, 36),
    crate(-260, 52), crate(-260, 64),
    ...[-612, -516, -420].flatMap((x) => [teal(x, 236), teal(x, 330)]),
    prop('well', -468, 262, 24, 12),
    // Phía đông: tàng kinh các, nhà trưởng lão, sân tập
    prop('pagoda', 330, -108, 88, 32),
    lantern(270, -84), lantern(390, -84),
    teal(330, -270, 84),
    prop('rack', 282, -6, 30, 8), prop('rack', 330, -6, 30, 8),
    ...[0, 26, 52].map((y) => prop('target', 398, y, 12, 6)),
  ];
  const patches: GroundPatch[] = [
    // Lối đi
    { kind: 'paving', x: -600, y: -16, w: 370, h: 32 },
    { kind: 'paving', x: -478, y: 16, w: 28, h: 330 },
    { kind: 'paving', x: 230, y: -52, w: 180, h: 24 },
    { kind: 'paving', ...around(36, 120, 420) },
    { kind: 'paving', x: -190, y: 244, w: 380, h: 28 },
    // Các sân
    { kind: 'paving', ...around(240, -352, -152) },
    { kind: 'paving', ...around(240, -152, 122) },
    { kind: 'emblem', ...around(84, -70, 70) },
    { kind: 'stairs', ...around(38, -170, -132) },
    { kind: 'stairs', ...around(38, 118, 156) },
    { kind: 'stairs', ...around(38, 350, 420) },
    { kind: 'paving', x: -424, y: -112, w: 156, h: 98 },
    { kind: 'paving', x: 254, y: -108, w: 152, h: 58 },
    { kind: 'dirt', x: 246, y: -28, w: 176, h: 92 },
    { kind: 'dirt', x: -656, y: 232, w: 280, h: 124 },
    ...[-440, -352].flatMap((x) => [36, 96].map((y): GroundPatch => ({ kind: 'herbs', x, y, w: 72, h: 44 }))),
    { kind: 'paving', x: 316, y: -268, w: 28, h: 50 },
    { kind: 'paving', x: -410, y: -214, w: 28, h: 104 },
  ];
  return { buildings, patches, clearings: clearingsOf(buildings, patches) };
}

/**
 * Thiên Đô: kinh thành vuông vức, tường bao bốn phía, cổng chính ở phía nam.
 * Trục dọc từ cổng thành qua quảng trường (tâm địa danh) tới hoàng cung mái vàng; trục ngang là phố chợ.
 * Tây bắc là vườn ngự uyển và phủ quý tộc, đông bắc là chùa và trại lính, phía nam là nhà dân và công viên.
 */
function capital(): SiteLayout {
  const roofs: Roof[] = ['slate', 'red', 'brown', 'slate', 'red'];
  // Nhà to nhỏ, trước sau hơi lệch nhau để phố không thẳng đuột.
  const home = (x: number, y: number) => {
    const k = Math.abs(x * 3 + y * 7);
    return house(x, y + (k % 3) * 6 - 6, roofs[k % 5], k % 4 === 1 ? 64 : 56);
  };
  const block = (xs: number[], ys: number[]) => ys.flatMap((y) => xs.map((x) => home(x, y)));
  const buildings: Building[] = [
    // Tường thành và ba cổng
    prop('gatehouse', 0, 640, 184, 24, 'slate'),
    ...rampart(-760, -92, 640), ...rampart(92, 760, 640), ...rampart(-760, 760, -620),
    ...[-750, 750].flatMap((x) => [...rampart(-620, -48, x, true), ...rampart(48, 620, x, true)]),
    ...pair((x) => prop('lion', x, 676, 16, 10), 74),
    ...[-66, 62].flatMap((y) => pair((x) => prop('banner', x, y, 8, 8, 'red'), 712)),
    // Hoàng cung
    prop('gatehouse', 0, -236, 160, 24, 'gold'),
    ...rampart(-300, -80, -236), ...rampart(80, 300, -236),
    ...rampart(-620, -256, -290, true), ...rampart(-620, -256, 290, true),
    prop('hall', 0, -486, 240, 52, 'gold'),
    ledge(-210, -38, -408), ledge(38, 210, -408),
    ...pair((x) => house(x, -330, 'gold', 72), 224),
    ...pair((x) => prop('pavilion', x, -470, 60, 36, 'gold'), 176),
    ...pair((x) => prop('lion', x, -376, 16, 10), 58),
    ...[-440, -350, -276].flatMap((y) => pair((x) => lantern(x, y), 62)),
    ...pair((x) => prop('planter', x, -290, 22, 12), 110),
    // Quảng trường: lầu chuông phía tây, Lạc Chuỳ Lâu (nhà đấu giá, xem auction.ts) phía đông
    prop('pagoda', -226, -92, 88, 32, 'red'),
    prop('auction', 226, -92, 112, 36, 'red'),
    ...pair((x) => prop('planter', x, -84, 22, 12), 130),
    ...[-60, 70].flatMap((y) => pair((x) => lantern(x, y), 64)),
    ...pair((x) => prop('banner', x, -196, 8, 8, 'gold'), 60),
    // Phố chợ, đèn dọc đại lộ
    ...pair((x) => prop('stall', x, 88, 44, 14), 120, 196, 272, 470, 546),
    ...pair((x) => lantern(x, -52), 340, 460, 580),
    ...[190, 290, 390, 490, 590].flatMap((y) => pair((x) => (y % 200 === 190 ? lantern(x, y) : prop('planter', x, y, 22, 12)), 54)),
    // Tây bắc: ngự uyển, phủ quý tộc
    prop('pond', -560, -470, 120, 64), prop('pavilion', -440, -440, 60, 36, 'gold'), prop('pavilion', -660, -400, 60, 36, 'red'),
    ...[-250, -120].flatMap((y) => [-650, -530, -410].map((x) => house(x, y, y < -200 ? 'slate' : 'red', 84))),
    // Đông bắc: trại lính, chùa
    ...[400, 520, 640].map((x) => house(x, -530, 'slate', 84)),
    ...[380, 428, 476].map((x) => prop('rack', x, -470, 30, 8)),
    ...[-450, -420, -390].map((y) => prop('target', 680, y, 12, 6)),
    prop('pagoda', 540, -270, 88, 32, 'teal'),
    house(400, -250, 'teal', 72), house(670, -250, 'teal', 72),
    prop('cauldron', 540, -226, 30, 14),
    house(410, -120, 'red', 84), house(650, -120, 'red', 84),
    // Phía nam: nhà dân hai bên các ngõ
    ...block([-688, -592, -496, -304, -208, -112, 112, 208, 304, 496, 592, 688], [178, 262]),
    ...block([-688, -592, -496, -304, -112], [414, 490, 566]),
    ...block([112, 304], [414, 490, 566]), home(-208, 566), home(208, 566),
    prop('well', -208, 470, 24, 12), prop('well', 208, 470, 24, 12), crate(-240, 520), crate(-226, 526), prop('haystack', 176, 520, 24, 10),
    ...[[-544, 206], [-160, 214], [256, 214], [640, 206], [-640, 470], [-256, 540], [256, 540]].map(([x, y]) => prop('planter', x, y, 22, 12)),
    prop('haystack', -544, 528, 24, 10), crate(-640, 528), crate(544, 296), crate(558, 300), 
    // Công viên đông nam
    prop('pond', 590, 480, 140, 72), prop('pavilion', 470, 470, 60, 36, 'red'), prop('pavilion', 690, 560, 60, 36, 'teal'),
  ];
  const patches: GroundPatch[] = [
    { kind: 'dirt', x: -760, y: -356, w: 1520, h: 712 },
    { kind: 'dirt', x: -360, y: -640, w: 1120, h: 320 },
    { kind: 'dirt', x: -760, y: 320, w: 1170, h: 320 },
    ...[-704, -452].map((x): GroundPatch => ({ kind: 'herbs', x, y: -600, w: 72, h: 44 })),
    // Ngõ
    { kind: 'paving', x: -724, y: 328, w: 1448, h: 28 },
    ...[-414, 386].map((x): GroundPatch => ({ kind: 'paving', x, y: 40, w: 28, h: 572 })),
    { kind: 'paving', x: 340, y: -186, w: 28, h: 150 },
    { kind: 'paving', x: 340, y: -210, w: 390, h: 28 },
    { kind: 'paving', x: -724, y: -206, w: 390, h: 28 },
    // Đại lộ, quảng trường
    { kind: 'paving', x: -776, y: -40, w: 1552, h: 84 },
    { kind: 'paving', ...around(288, -110, 126) },
    { kind: 'paving', ...around(40, -236, 700), tone: 'royal' },
    // Hoàng cung
    { kind: 'paving', ...around(280, -606, -256), tone: 'royal' },
    { kind: 'stairs', ...around(38, -426, -388), tone: 'royal' },
  ];
  return { buildings, patches, clearings: clearingsOf(buildings, patches) };
}

/**
 * Thái Hư Kiếm Phái: kiếm trận ở giữa (tâm địa danh), hai kiếm đá khổng lồ canh thềm điện chính.
 * Phía đông là kiếm trủng, nơi cắm kiếm của người đã khuất; phía tây là sân luyện kiếm; phía nam là nhà đệ tử.
 */
function swordSect(): SiteLayout {
  const blue = (x: number, y: number, w = 64) => house(x, y, 'indigo', w);
  // Kiếm cắm thành ba vòng quanh kiếm lớn, lệch nhau cho tự nhiên.
  const graves = [[62, 6], [104, 10]].flatMap(([radius, count], ring) =>
    Array.from({ length: count }, (_, i) => {
      const angle = ((i + ring * 0.5) / count) * Math.PI * 2;
      const lean = ((i * 7) % 5) * 3 - 6;
      return prop('blade', Math.round(400 + Math.cos(angle) * (radius + lean)), Math.round(-10 + Math.sin(angle) * (radius + lean) * 0.95), 7, 4);
    }),
  );
  const buildings: Building[] = [
    // Điện chính trên thềm
    prop('hall', 0, -300, 208, 48, 'indigo'),
    ...pair((x) => prop('pavilion', x, -270, 60, 36, 'indigo'), 186),
    ledge(-240, -38, -196), ledge(38, 240, -196),
    ...pair((x) => prop('sword', x, -158, 44, 18), 128),
    ...pair((x) => lantern(x, -240), 60),
    // Quanh kiếm trận
    ...[-90, 110].flatMap((y) => pair((x) => lantern(x, y), 176)),
    ...pair((x) => prop('banner', x, 170, 8, 8, 'indigo'), 64, 150),
    ...[-20, 40].flatMap((y) => pair((x) => prop('planter', x, y, 22, 12), 200)),
    // Sơn môn
    prop('gate', 0, 400, 112, 20, 'indigo'),
    screen(-250, -60, 396, 'indigo'), screen(60, 250, 396, 'indigo'),
    ...pair((x) => prop('lion', x, 420, 16, 10), 74),
    ...[210, 300].flatMap((y) => pair((x) => lantern(x, y), 52)),
    prop('stele', -92, 372, 22, 10),
    // Kiếm trủng
    prop('sword', 400, 0, 52, 20), ...graves,
    prop('stele', 290, 124, 22, 10),
    // Đông bắc: kiếm các
    prop('pagoda', 390, -250, 88, 32, 'indigo'), lantern(330, -226), lantern(450, -226),
    // Tây bắc: nhà trưởng lão
    blue(-330, -300, 84), blue(-456, -300, 84), prop('pond', -440, -200, 72, 40), prop('pavilion', -330, -200, 60, 36, 'indigo'),
    // Sân luyện kiếm
    ...[-470, -424, -378].map((x) => prop('rack', x, -76, 30, 8)),
    ...[-30, 0, 30, 60].map((y) => prop('target', -284, y, 12, 6)),
    prop('blade', -480, 60, 7, 4), prop('blade', -440, 84, 7, 4),
    // Nhà đệ tử
    ...[250, 340].flatMap((y) => pair((x) => blue(x, y), 170, 272, 374, 476)),
    prop('well', -323, 290, 24, 12), crate(323, 286), crate(323, 298),
  ];
  const patches: GroundPatch[] = [
    // Lối đi: cổng tây, trục chính, kiếm các, nhà đệ tử
    { kind: 'paving', x: -544, y: 148, w: 330, h: 32 },
    { kind: 'paving', ...around(36, 140, 460) },
    { kind: 'paving', x: -500, y: 262, w: 1000, h: 24 },
    { kind: 'paving', x: 376, y: -250, w: 28, h: 130 },
    { kind: 'paving', x: 220, y: 0, w: 60, h: 28 },
    { kind: 'paving', x: -404, y: -300, w: 28, h: 230 },
    // Các sân
    { kind: 'paving', ...around(240, -424, -196) },
    { kind: 'paving', ...around(232, -196, 176) },
    { kind: 'swords', ...around(124, -118, 130) },
    { kind: 'stairs', ...around(38, -214, -176) },
    { kind: 'stairs', ...around(38, 410, 460) },
    { kind: 'dirt', x: 266, y: -134, w: 270, h: 256 },
    { kind: 'dirt', x: -520, y: -84, w: 262, h: 192 },
  ];
  return { buildings, patches, clearings: clearingsOf(buildings, patches) };
}

/**
 * Hàn Nguyệt Cung: cung điện mái băng trên tuyết. Giữa sân (tâm địa danh) là vầng trăng khảm ngọc,
 * phía tây là hồ đóng băng có đình giữa hồ, phía đông là tháp và nhà đệ tử.
 */
function moonPalace(): SiteLayout {
  const cold = (x: number, y: number, w = 64) => house(x, y, 'ice', w);
  const crystal = (x: number, y: number, w = 22) => prop('crystal', x, y, w, 10);
  const buildings: Building[] = [
    prop('hall', 0, -284, 216, 48, 'ice'),
    ...pair((x) => prop('pavilion', x, -250, 60, 36, 'ice'), 190),
    ...pair((x) => crystal(x, -214, 26), 96),
    ledge(-240, -38, -180, 'ice'), ledge(38, 240, -180, 'ice'),
    // Sân trăng
    ...pair((x) => crystal(x, -112), 150),
    ...[-60, 60].flatMap((y) => pair((x) => lantern(x, y), 168)),
    ...pair((x) => crystal(x, 128), 150),
    // Cổng cung
    prop('gate', 0, 380, 112, 20, 'ice'),
    screen(-260, -60, 376, 'ice'), screen(60, 260, 376, 'ice'),
    ...pair((x) => crystal(x, 402, 26), 82),
    ...[190, 280].flatMap((y) => pair((x) => lantern(x, y), 52)),
    // Hồ băng
    prop('pavilion', -385, -20, 72, 44, 'ice'),
    crystal(-490, -110, 30), crystal(-300, -122), crystal(-484, 78), crystal(-296, 84, 26),
    // Phía đông: tháp hàn nguyệt, nhà trưởng lão
    prop('pagoda', 380, -180, 88, 32, 'ice'), lantern(320, -156), lantern(440, -156),
    cold(300, -30, 72), cold(410, -30, 72), cold(300, 70, 72), cold(410, 70, 72),
    prop('well', 480, 30, 24, 12),
    cold(-330, -270, 84), cold(-450, -270, 84),
    // Nhà đệ tử
    ...[226, 312].flatMap((y) => pair((x) => cold(x, y), 164, 266, 368, 470)),
  ];
  const patches: GroundPatch[] = [
    { kind: 'paving', ...around(36, 130, 440), tone: 'ice' },
    { kind: 'paving', x: -500, y: 238, w: 1000, h: 24, tone: 'ice' },
    { kind: 'paving', x: 210, y: -14, w: 270, h: 28, tone: 'ice' },
    { kind: 'paving', x: 366, y: -180, w: 28, h: 170, tone: 'ice' },
    { kind: 'paving', x: -476, y: -266, w: 240, h: 28, tone: 'ice' },
    { kind: 'frozen', x: -516, y: -170, w: 262, h: 300 },
    { kind: 'paving', x: -350, y: -44, w: 140, h: 20, tone: 'ice' },
    { kind: 'paving', x: -426, y: -70, w: 82, h: 56, tone: 'ice' },
    { kind: 'paving', ...around(240, -410, -180), tone: 'ice' },
    { kind: 'paving', ...around(222, -180, 146), tone: 'ice' },
    { kind: 'moon', ...around(112, -112, 112) },
    { kind: 'stairs', ...around(38, -198, -160), tone: 'ice' },
    { kind: 'stairs', ...around(38, 390, 440), tone: 'ice' },
  ];
  return { buildings, patches, clearings: clearingsOf(buildings, patches) };
}

/**
 * Thiên Trụ Sơn: không phải tông môn mà là nơi các lão quái ẩn cư. Trụ đá chọc trời quanh một trận tụ linh
 * (tâm địa danh), động phủ khoét trong đá nằm rải rác, nối nhau bằng lối đá giữa rừng.
 */
function pillarMountain(): SiteLayout {
  const spire = (x: number, y: number, w: number) => prop('spire', x, y, w, 22);
  const cave = (x: number, y: number, w = 68) => prop('cave', x, y, w, 24);
  const crystal = (x: number, y: number, w = 20) => prop('crystal', x, y, w, 10);
  const buildings: Building[] = [
    spire(0, -210, 72), spire(-236, -170, 56), spire(240, -200, 60), spire(-496, 130, 48), spire(466, 184, 50),
    ...[-96, 104].flatMap((y) => pair((x) => crystal(x, y), 150)),
    crystal(-60, -188, 16), crystal(62, -186, 16),
    // Động phủ
    cave(-360, -230, 76), cave(-450, -90), cave(-330, 20), cave(370, -290, 76), cave(450, -120), cave(320, -40),
    cave(-400, 240, 76), cave(400, 240, 76),
    ...[[-300, -200], [-392, 46], [386, -14], [-336, 262], [336, 262]].map(([x, y]) => lantern(x, y)),
    // Đan phòng, ao, đình
    house(-220, 226, 'brown', 72), prop('cauldron', -148, 234, 30, 14),
    prop('pond', 190, 236, 110, 56), prop('pavilion', 292, 220, 60, 36, 'teal'),
    crate(-270, 236), prop('stele', -70, 200, 22, 10),
    // Lối lên núi
    prop('gate', 0, 372, 96, 20, 'teal'),
    ...pair((x) => prop('lion', x, 392, 16, 10), 66),
    ...[170, 270].flatMap((y) => pair((x) => lantern(x, y), 40)),
  ];
  const path = (x: number, y: number, w: number, h: number): GroundPatch => ({ kind: 'paving', x, y, w, h, tone: 'dark' });
  const patches: GroundPatch[] = [
    path(-26, 100, 52, 340),
    path(-464, 24, 360, 24), path(-464, -90, 28, 130), path(-374, -226, 28, 250),
    path(100, -36, 364, 24), path(436, -120, 28, 100), path(356, -290, 28, 260),
    path(-414, 262, 800, 24), path(-414, 240, 28, 30), path(386, 240, 28, 46),
    { kind: 'dirt', x: -276, y: 210, w: 156, h: 46 },
    { kind: 'array', ...around(132, -128, 136) },
    { kind: 'stairs', ...around(26, 384, 440), tone: 'dark' },
  ];
  // Chỉ dọn cây sát công trình, để rừng còn len vào giữa các động phủ.
  return { buildings, patches, clearings: clearingsOf(buildings, patches) };
}

/** Các phần của sơn môn đổ nát, dựng lại lần lượt; 'main' là đại điện và sân, dựng ngay lúc lập tông. Mã khác trùng với `HALLS` trong `src/sim/ownSect.ts`. */
export type SectPart = 'main' | 'alchemy' | 'library' | 'arena' | 'array';

/**
 * Di chỉ Lạc Hà Môn: sơn môn bỏ hoang giữa rừng, người chơi dựng lại thành tông môn của mình.
 * Lúc đầu nhà nào cũng đổ nát (`worn`), vẫn chắn đường như khi còn lành nên đường đi không đổi.
 */
function lostSect(): SiteLayout {
  const of = (part: SectPart, ...list: Building[]) => list.map((b): Building => ({ ...b, part, worn: true }));
  const floor = (part: SectPart, ...list: GroundPatch[]) => list.map((p): GroundPatch => ({ ...p, part, worn: true }));
  const buildings: Building[] = [
    ...of('main',
      prop('hall', 0, -178, 160, 40, 'red'),
      ledge(-170, -38, -100), ledge(38, 170, -100),
      lantern(-56, -124), lantern(56, -124),
      prop('statue', 0, -46, 26, 12),
      ...pair((x) => prop('banner', x, -64, 8, 8, 'red'), 104),
      ...pair((x) => lantern(x, 72), 72),
      ...pair((x) => prop('planter', x, 20, 22, 12), 150),
      prop('gate', 0, 204, 112, 20, 'red'),
      screen(-132, -60, 200, 'red'), screen(60, 132, 200, 'red'),
      ...pair((x) => prop('lion', x, 222, 16, 10), 72),
      house(-250, 118, 'red'), house(-176, 158, 'red'),
    ),
    ...of('alchemy', house(-240, -44, 'red', 84), prop('cauldron', -240, 4, 30, 14), crate(-188, -2)),
    ...of('library', prop('pagoda', 240, -60, 88, 32, 'red'), prop('stele', 190, -34, 22, 10)),
    ...of('arena', prop('rack', 196, 66, 30, 8), prop('rack', 240, 66, 30, 8), prop('target', 290, 92, 12, 6), prop('target', 290, 120, 12, 6), prop('target', 290, 148, 12, 6)),
    ...of('array', ...pair((x) => prop('crystal', x, -196, 20, 10), 214), ...pair((x) => prop('crystal', x, 196, 20, 10), 206)),
  ];
  const patches: GroundPatch[] = [
    ...floor('main',
      { kind: 'paving', ...around(170, -262, -100) },
      { kind: 'paving', ...around(170, -100, 88) },
      { kind: 'paving', ...around(34, 88, 260) },
      { kind: 'stairs', ...around(38, -118, -80) },
      { kind: 'paving', x: -214, y: 96, w: 180, h: 26 },
    ),
    ...floor('alchemy', { kind: 'paving', x: -296, y: -44, w: 126, h: 70 }),
    ...floor('library', { kind: 'paving', x: 170, y: -60, w: 126, h: 48 }),
    { kind: 'dirt', x: 156, y: 44, w: 160, h: 126, part: 'arena' },
  ];
  return { buildings, patches, clearings: clearingsOf(buildings, patches) };
}

/**
 * Hắc Uyên Giáo: đàn tế giữa đất ma, nhà mái tím than, chậu lửa tím thay cho đèn lồng, cổng mở về phía nam.
 * Sân giữa để trống vì đó là chiến địa khi các tông môn kéo tới.
 */
function darkCult(): SiteLayout {
  const brazier = (x: number, y: number) => prop('brazier', x, y, 14, 8);
  const buildings: Building[] = [
    prop('hall', 0, -186, 184, 44, 'violet'),
    ledge(-220, -38, -104), ledge(38, 220, -104),
    ...pair((x) => prop('pagoda', x, -150, 88, 32, 'violet'), 196),
    ...pair((x) => brazier(x, -124), 60),
    ...pair((x) => prop('pillar', x, -66, 14, 10), 224),
    ...pair((x) => prop('pillar', x, 116, 14, 10), 224),
    ...pair((x) => brazier(x, 24), 232),
    ...pair((x) => prop('banner', x, -78, 8, 8, 'violet'), 120, 176),
    ...pair((x) => house(x, 212, 'violet', 72), 160),
    prop('gate', 0, 226, 112, 20, 'violet'),
    screen(-118, -60, 222, 'violet'), screen(60, 118, 222, 'violet'),
    ...pair((x) => brazier(x, 246), 78),
  ];
  const patches: GroundPatch[] = [
    { kind: 'paving', ...around(244, -272, -104), tone: 'dark' },
    { kind: 'paving', ...around(244, -104, 140), tone: 'dark' },
    { kind: 'paving', ...around(38, 140, 284), tone: 'dark' },
    { kind: 'stairs', ...around(38, -122, -84), tone: 'dark' },
    { kind: 'ruins', ...around(92, -52, 100) },
  ];
  return { buildings, patches, clearings: clearingsOf(buildings, patches) };
}

export const ESTATES: Record<string, () => SiteLayout> = {
  'van-an-tong': cloudSect,
  'thien-do': capital,
  'thai-hu-kiem-phai': swordSect,
  'han-nguyet-cung': moonPalace,
  'thien-tru-son': pillarMountain,
  'hac-uyen-giao': darkCult,
  'di-chi-lac-ha': lostSect,
};
