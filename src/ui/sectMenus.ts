/** Nội dung các bảng chọn của tông môn: xin vào, việc và chức vị, kho công đức, đệ tử, nhà cửa, lời gọi ra trận. Bảng chung ở `choicePanel.ts`, luật ở `src/sim/`. */
import { portraitRows, type CharacterSprite } from '../render/characterSprites.ts';
import { roverSprite } from '../render/people.ts';
import { realmOf, STAGES } from '../sim/cultivation.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import { DUTY_NAMES } from '../sim/duties.ts';
import { itemById, type ItemId } from '../sim/items.ts';
import { buildBlock, FOUND_PRICE, FUND, HALLS, REVIVE_PRICE, REWARDS, reserveOf, roomIn, TASKS, taskById, TEACH, teachBlock, tierName, type Disciple, type HallId, type OwnSect, type Task, type TeachFailure, WAGE } from '../sim/ownSect.ts';
import {
  ABSENT_MERIT, describePower, DUTIES, DUTY_MERIT, ENTRY_HERBS, FOE, FOUND_STAGE, GIFT_MERIT, GIFT_MOST, HEIR_STAGE, herbsIn, LEADER, OUTRAGE_HUNTERS, PARDON_STONES, RANKS, sectById, SECTS, siteOf, stageName, STIPENDS, WAR_MERIT, WAR_PATIENCE,
  type DutyKind, type FactionId, type FoundFailure, type JoinFailure, type PastWar, type SectId, type Sects, type War, type Ware,
} from '../sim/sects.ts';
import { techniqueById } from '../sim/techniques.ts';
import { robeOf } from '../sim/warband.ts';
import type { Choice, Menu } from './choicePanel.ts';
import { itemIcon } from './itemIcon.ts';
import { pixelCanvas } from './skillIcons.ts';

const stones = (n: number) => `${n.toLocaleString('vi')} linh thạch`;
const merits = (n: number) => `${n.toLocaleString('vi')} cống hiến`;
const percent = (share: number) => `${Math.round(share * 100)}%`;
export const portrait = (sprite: CharacterSprite, rows = 18) => pixelCanvas(portraitRows(sprite, rows), Object.fromEntries(Object.entries(sprite.colors).map(([k, v]) => [k, `#${v}`])));
const back = (pick: () => void): Choice => ({ title: 'Trở ra', text: 'xem việc khác.', action: 'Trở ra', pick });

/** Người chơi đang thế nào, để biết lúc này làm được gì. */
export interface SectState {
  year: number;
  /** Đang dở việc khác nên chưa nhận thêm việc gì được; có thì là lý do. */
  busy: string | undefined;
  /** Vừa bấm một việc không quay lại được, bấm lần nữa mới làm. */
  armed: string | undefined;
}

export interface SectEvents {
  onJoin(id: SectId): void;
  onPromote(): void;
  onDuty(kind: DutyKind): void;
  onShop(): void;
  onGifts(): void;
  onStipend(): void;
  onWar(): void;
  onLeave(): void;
  onPardon(): void;
  onReclaim(): void;
}

const JOIN_BLOCKS: Record<JoinFailure, (id: SectId) => string> = {
  member: () => 'Bạn đã là người của một tông môn.',
  outlaw: () => 'Kẻ đang bị truy bắt vì phản môn thì không nơi nào nhận.',
  low: (id) => `Phải đạt ${stageName(sectById(id)!.needs)}.`,
  herbs: () => `Chưa đủ ${ENTRY_HERBS} cây.`,
  waiting: () => 'Năm nay đã thử rồi, sang năm hãy tới lại.',
  dead: () => '',
};
const TRIES: Record<'herbs' | 'spar' | 'sit', string> = { herbs: 'Nộp linh thảo', spar: 'Bắt đầu đấu', sit: 'Ngồi xuống' };

const DUTY_WORDS: Record<DutyKind, string> = {
  patrol: 'tới xem ba nơi quanh sơn môn, gặp thám tử Hắc Uyên Giáo thì đánh đuổi.',
  escort: 'đưa một đồng môn từ cổng tới linh mạch, dọc đường hai lần bị chặn.',
  vein: 'cùng hai đồng môn giữ trụ linh mạch qua ba đợt giáo đồ.',
};

const duties = (sects: Sects, { year, busy }: SectState, events: Pick<SectEvents, 'onDuty'>): Choice[] =>
  DUTIES.map((kind) => ({
    title: DUTY_NAMES[kind], text: `${DUTY_WORDS[kind]} +${merits(DUTY_MERIT[kind])}.`, action: 'Nhận',
    block: sects.dutyBlock(kind, year) ? 'Năm nay đã nhận.' : busy, pick: () => events.onDuty(kind),
  }));

const warRow = (sects: Sects, id: SectId, events: Pick<SectEvents, 'onWar'>): Choice[] => {
  const { war } = sects.record;
  return war?.sect === id && !war.begun ? [{ title: 'Đại chiến', text: war.kind === 'defend' ? 'Hắc Uyên Giáo đang kéo tới sơn môn.' : 'mọi người đang tề tựu để đánh lên Hắc Uyên Giáo.', action: 'Xem', pick: () => events.onWar() }] : [];
};

/** Nói chuyện với người đứng đầu một tông môn mà mình chưa vào. */
export function joinMenu(me: Cultivator, sects: Sects, id: Exclude<SectId, 'own'>, state: SectState, events: SectEvents): Menu {
  const sect = sectById(id)!;
  const block = sects.joinBlock(me, id, state.year);
  const { outrage } = sects.record;
  return {
    title: sect.name,
    words: sect.creed,
    note: 'Làm tán tu cũng đi được hết con đường tu luyện. Mỗi người mỗi lúc chỉ ở được một tông môn.',
    rows: [
      ...(outrage?.sect === id ? [{ title: 'Tạ tội', text: `bạn từng phản môn, còn ${outrage.left} lượt người đi bắt. Nộp ${stones(PARDON_STONES)} thì chuyện cũ bỏ qua.`, action: 'Nộp', block: me.stones < PARDON_STONES ? 'Không đủ linh thạch.' : undefined, pick: () => events.onPardon() }] : []),
      ...warRow(sects, id, events),
      {
        title: 'Nhập môn', text: `${sect.trial}${sect.test === 'herbs' ? ` (đang có ${herbsIn(me)})` : ''}.`, action: TRIES[sect.test],
        block: block ? JOIN_BLOCKS[block](id) : sect.test === 'herbs' ? undefined : state.busy, pick: () => events.onJoin(id),
      },
      { title: 'Được gì', text: `bắt đầu là ngoại môn đệ tử. Lên nội môn thì ${sect.perkText} ${percent(sect.amounts[1])}, tới trưởng lão là ${percent(sect.amounts[3])}. Cống hiến đổi được đan dược${sect.pills < 1 ? ' rẻ hơn nơi khác ba phần' : ''}${sect.manual ? `, bộ ${techniqueById(sect.manual).name}` : ''}, hoặc mời trưởng lão canh lúc đột phá cửa ải lớn.` },
      { title: 'Mất gì', text: `từ nội môn trở lên, chừng một nửa kiếp tu bạn gặp sẽ là giáo đồ Hắc Uyên, không nhận linh thạch. Chừng 30 năm một lần phải ra trận, vắng mặt mất ${merits(ABSENT_MERIT)}. Bỏ đi khi đã là nội môn thì bị coi là phản môn.` },
    ],
  };
}

/** Việc của một đệ tử: chức vị, việc năm nay, kho công đức. Dùng cho cả tông môn đời trước để lại. */
export function memberMenu(me: Cultivator, sects: Sects, state: SectState, events: SectEvents): Menu {
  const member = sects.member!;
  const sect = sectById(member.sect);
  const next = member.rank < LEADER - 1 ? RANKS[member.rank + 1] : undefined;
  const block = sects.promoteBlock(me);
  const wait = member.rank < STIPENDS.length ? sects.stipendWait(state.year) : 0;
  const pay = STIPENDS[member.rank];
  const gone = sects.parting();
  const shut = (sects.record.closed[member.sect] ?? -1) > state.year;
  const given = member.given.year === state.year ? member.given.merit : 0;
  const heir = sects.reclaimBlock(me, state.year);
  const { steward } = sects;
  return {
    title: sects.nameOf(member.sect),
    words: `Bạn là ${RANKS[member.rank].name.toLowerCase()}, còn ${merits(member.merit)}. Thế lực tông môn lúc này: ${describePower(sects.power(member.sect))}.`,
    note: 'Mỗi việc mỗi năm nhận được một lần. Xong việc thì thế lực tông môn cũng nhích lên, Hắc Uyên Giáo yếu đi.',
    rows: [
      ...warRow(sects, member.sect, events),
      next
        ? {
            title: next.name, text: `cần ${stageName(next.needs)} và lập được ${merits(next.earned)} (đã lập ${member.earned.toLocaleString('vi')}).${sect ? ` ${sect.perkText[0].toUpperCase()}${sect.perkText.slice(1)} ${percent(sect.amounts[member.rank + 1])}.` : ''}`,
            action: 'Lên chức', block: block === 'low' ? 'Tu vi chưa đủ.' : block === 'merit' ? 'Cống hiến chưa đủ.' : undefined, pick: () => events.onPromote(),
          }
        : { title: RANKS[member.rank].name, text: `chức cao nhất${sect ? `, ${sect.perkText} ${percent(sect.amounts[member.rank])}` : ''}.` },
      ...(member.sect === 'own' ? [{
        title: 'Chức chưởng môn', text: steward ? `${steward.name} (${tierName(steward.rank)}) đang lo liệu thay. Luận bàn thắng thì người đó nhường chỗ.` : 'đang để trống.', action: steward ? 'Thách đấu' : 'Nhận',
        block: heir === 'rank' ? 'Phải là chân truyền đệ tử.' : heir === 'low' ? `Phải đạt ${stageName(HEIR_STAGE)}.` : heir === 'waiting' ? 'Năm nay đã đấu rồi.' : steward ? state.busy : undefined, pick: () => events.onReclaim(),
      }] : []),
      ...duties(sects, state, events),
      { title: 'Kho công đức', text: shut ? `đóng cửa tới khi hồi sức sau trận thua, còn ${sects.record.closed[member.sect]! - state.year} năm.` : 'đổi cống hiến lấy đan dược, sách, hoặc mời trưởng lão canh.', action: 'Xem', block: shut ? 'Chưa mở.' : undefined, pick: () => events.onShop() },
      { title: 'Góp vào kho', text: `linh thảo, yêu đan, da thú đều nhận. Năm nay đã góp ${given}/${GIFT_MOST} cống hiến.`, action: 'Góp', block: given >= GIFT_MOST ? 'Năm nay đủ rồi.' : undefined, pick: () => events.onGifts() },
      ...(pay ? [{ title: 'Bổng lộc', text: `mười năm lĩnh một lần: ${stones(pay.stones)} và một ${itemById(pay.item).name}.`, action: 'Lĩnh', block: wait ? `Còn ${wait} năm.` : undefined, pick: () => events.onStipend() }] : []),
      {
        title: 'Rời tông môn', text: member.sect === 'own' ? 'nơi này không giữ ai, đi rồi vẫn vào lại được từ ngoại môn. Cống hiến mất hết.' : gone === 'free' ? 'chưa có chức gì ràng buộc, đi lúc nào cũng được. Cống hiến mất hết.' : `bị coi là phản môn: ${OUTRAGE_HUNTERS} lượt người đi bắt bạn, cống hiến mất hết.`,
        action: state.armed === 'leave' ? 'Rời thật?' : 'Rời đi', pick: () => events.onLeave(),
      },
    ],
  };
}

const WARE_BLOCKS = { closed: 'Kho đang đóng cửa.', rank: 'Chức vị chưa đủ.', merit: 'Không đủ cống hiến.', owned: 'Đã có rồi.' };

export function shopMenu(me: Cultivator, sects: Sects, year: number, redeem: (ware: Ware) => void, leave: () => void): Menu {
  const member = sects.member!;
  return {
    title: 'Kho công đức',
    words: `Còn ${merits(member.merit)}.`,
    note: 'Đổi bằng cống hiến, không nhận linh thạch. Tổng cống hiến đã lập để lên chức thì không bị trừ.',
    rows: [
      ...sects.wares().map((ware): Choice => {
        const block = sects.wareBlock(me, ware, year);
        const common = { action: ware.merit ? `Đổi, ${ware.merit}` : 'Lấy', block: block === 'rank' ? `Cần là ${RANKS[ware.rank].name.toLowerCase()}.` : block && WARE_BLOCKS[block], pick: () => redeem(ware) };
        if (ware.kind === 'pill') return { icon: () => itemIcon(ware.item), title: itemById(ware.item).name, text: `${itemById(ware.item).description} Đang có ${me.bag[ware.item] ?? 0}.`, ...common };
        if (ware.kind === 'manual') {
          const technique = techniqueById(ware.technique);
          return { title: technique.name, text: `${technique.style}. ${technique.gains.join('. ')}.`, ...common };
        }
        return { title: 'Mời trưởng lão canh', text: 'lần đột phá cửa ải lớn tới có người ngồi cạnh, động tĩnh chỉ còn một nửa.', ...common, block: block === 'owned' ? 'Đã hẹn rồi.' : common.block };
      }),
      back(leave),
    ],
  };
}

/** Thứ ít giá thì góp từng bó cho đỡ phải bấm nhiều. */
const bundleOf = (item: ItemId): number => (GIFT_MERIT[item]! >= 4 ? 1 : GIFT_MERIT[item]! >= 2 ? 2 : 5);

export function giftMenu(me: Cultivator, sects: Sects, year: number, give: (item: ItemId, count: number) => void, leave: () => void): Menu {
  const items = (Object.keys(GIFT_MERIT) as ItemId[]).filter((id) => me.bag[id]);
  return {
    title: 'Góp vào kho',
    words: items.length ? `Còn ${merits(sects.member!.merit)}. Góp được nhiều nhất ${GIFT_MOST} cống hiến mỗi năm.` : 'Bạn chưa có linh thảo, yêu đan hay da thú nào để góp.',
    rows: [
      ...items.map((item): Choice => {
        const worth = sects.giftWorth(item, year);
        const count = Math.min(bundleOf(item), me.bag[item]!);
        return {
          icon: () => itemIcon(item), title: itemById(item).name, text: `đang có ${me.bag[item]}, mỗi món ${GIFT_MERIT[item]!.toLocaleString('vi')} cống hiến${worth > 0 && worth < GIFT_MERIT[item]! ? `, năm nay chỉ còn tính được ${worth.toLocaleString('vi')}` : ''}.`,
          action: `Góp ${count}`, block: worth <= 0 ? 'Năm nay đủ rồi.' : undefined, pick: () => give(item, count),
        };
      }),
      back(leave),
    ],
  };
}

const WAR_STAGES: Record<War['kind'], string> = {
  defend: 'giữ ba trụ hộ sơn, giáp lá cà, rồi một mình đấu với kẻ cầm đầu.',
  assault: 'phá ba trụ huyết trận, giáp lá cà, rồi một mình đấu với kẻ cầm đầu.',
};

/** Tông môn gọi người ra trận. pay là số linh thạch trả cho người ngoài. */
export function warMenu(sects: Sects, war: War, pay: number, state: SectState, events: { onMarch(): void; onDecline(): void }): Menu {
  const name = sects.nameOf(war.sect);
  const mine = sects.member?.sect === war.sect;
  const count = (id: FactionId) => `${sects.nameOf(id)} ${describePower(sects.power(id))}`;
  return {
    title: 'Đại chiến',
    words: war.kind === 'defend' ? `Hắc Uyên Giáo đang kéo tới ${name}, khói bốc lên thấy được từ xa.` : `${name} gom người, định đánh thẳng lên Hắc Uyên Giáo.`,
    note: `Ngã xuống trong trận là chết thật, người quen của bạn cũng vậy. Chưa sẵn sàng thì cứ đi chuẩn bị, họ chờ được ${WAR_PATIENCE} năm.`,
    rows: [
      { title: 'Thế trận', text: `${count(war.sect)}, ${count(FOE)}. Phe nào mạnh hơn thì đông người và đánh đau hơn.` },
      { title: 'Ba chặng', text: `${WAR_STAGES[war.kind]} Qua mỗi chặng được tiếp thuốc một lần.` },
      { title: 'Thắng', text: `${mine ? `+${merits(WAR_MERIT)}` : `được trả ${stones(pay)}`}, Hắc Uyên Giáo suy yếu hẳn một thời gian.` },
      { title: 'Thua', text: `thế lực tụt, kho công đức đóng cửa 8 năm${war.sect === 'own' ? ', kho và đệ tử đều tổn thất' : ''}.` },
      { title: 'Ra trận', text: 'tới thẳng chiến địa, đánh xong thì về lại chỗ này.', action: 'Lên đường', block: state.busy, pick: () => events.onMarch() },
      { title: 'Không đi', text: `trận đánh tự phân thắng bại.${mine && sects.member!.rank < LEADER ? ` Mất ${merits(ABSENT_MERIT)}.` : ''}`, action: state.armed === 'decline' ? 'Không đi thật?' : 'Từ chối', pick: () => events.onDecline() },
    ],
  };
}

// ——— Tông môn của mình ———

export interface HallEvents extends SectEvents {
  onFound(): void;
  onRevive(): void;
  onAdmit(): void;
  onTurnAway(): void;
  onPupils(): void;
  onBuild(): void;
  onCollect(): void;
  onFund(): void;
  onShelve(): void;
  onWork(): void;
  onBook(): void;
}

const FOUND_BLOCKS: Record<FoundFailure, string> = { dead: '', taken: '', low: 'Tu vi chưa đủ.', poor: 'Không đủ linh thạch.' };
const TALENTS = ['kém', 'thường', 'khá', 'giỏi', 'hiếm thấy'];
const describeTalent = (talent: number) => `tư chất ${TALENTS[talent - 1]}`;
const describeLoyalty = (loyalty: number) => (loyalty < 25 ? 'sắp bỏ đi' : loyalty < 45 ? 'lung lay' : loyalty < 70 ? 'yên lòng' : 'một lòng một dạ');

/** Trước đại điện của di chỉ Lạc Hà Môn, khi chưa ai dựng lại. */
export function ruinMenu(me: Cultivator, sects: Sects, events: HallEvents): Menu {
  const block = sects.foundBlock(me);
  const gone = sects.parting(true);
  const member = sects.member;
  return {
    title: 'Sơn môn bỏ hoang',
    words: 'Mái điện đã sập một nửa, cỏ mọc kín bậc thềm. Nhưng nền đá còn vững, sau núi linh mạch vẫn chảy.',
    note: 'Lập tông rồi thì tông môn sống tiếp cả khi bạn không còn: nhân vật sau tìm về được, và thấy tượng của người đã lập ra nó.',
    rows: [
      {
        title: 'Khai tông lập phái', text: `cần ${stageName(FOUND_STAGE)} và ${stones(FOUND_PRICE)}. Dựng lại đại điện, tự đặt tên, chọn màu áo. Hai đệ tử đầu tiên theo vào ngay.`,
        action: 'Dựng lại', block: block && FOUND_BLOCKS[block], pick: () => events.onFound(),
      },
      { title: 'Về sau', text: 'nhận thêm đệ tử, sai họ hái thuốc, săn yêu thú, giữ linh mạch; xây thêm đan phòng, tàng kinh các, luyện võ trường, hộ sơn đại trận.' },
      { title: 'Cái giá', text: 'đệ tử ăn lương từ kho, lòng không yên thì bỏ sang Hắc Uyên Giáo. Chừng 30 năm một lần chúng kéo tới, hoặc bạn đánh lên.' },
      ...(member ? [{ title: `Bạn đang ở ${sects.nameOf(member.sect)}`, text: gone === 'blessed' ? 'với chức vị của bạn, họ sẽ tiễn đi tử tế.' : gone === 'free' ? 'chưa có chức gì ràng buộc, đi lúc nào cũng được.' : 'lên tới chân truyền thì được tiễn đi, còn đi lúc này là phản môn, sẽ có người truy bắt.' }] : []),
    ],
  };
}

/** Tông môn đời trước để lại, người chơi chưa vào. */
export function legacyMenu(me: Cultivator, sects: Sects, own: OwnSect, year: number, events: HallEvents): Menu {
  const { member } = sects;
  const block = sects.joinBlock(me, 'own', year);
  const revive = sects.reviveBlock(me);
  const empty = !own.disciples.length;
  const { steward } = sects;
  return {
    title: own.name,
    words: empty ? 'Sân vắng, lá rụng đầy bậc thềm. Người lập ra nơi này đã không còn, đệ tử cũng tản đi cả.' : `Tông môn do ${own.founder.name} lập ra. Người đã khuất, ${steward!.name} đang thay mặt lo liệu.`,
    note: 'Đây là tông môn của nhân vật trước. Sách trong tàng kinh các và mọi toà nhà vẫn còn nguyên.',
    rows: [
      ...warRow(sects, 'own', events),
      empty
        ? { title: 'Gọi người về', text: `cần ${stageName(HEIR_STAGE)} và ${stones(REVIVE_PRICE)}. Sửa sang lại, rồi làm chưởng môn ngay.`, action: 'Sửa sang', block: member ? 'Bạn đang ở tông môn khác.' : revive && FOUND_BLOCKS[revive], pick: () => events.onRevive() }
        : { title: 'Nhập môn', text: 'người ta nhận ra bạn có duyên với nơi này, không phải thử gì cả. Bắt đầu là ngoại môn đệ tử.', action: 'Xin vào', block: block && JOIN_BLOCKS[block]('own'), pick: () => events.onJoin('own') },
      ...(empty ? [] : [{ title: 'Chức chưởng môn', text: `lên tới chân truyền đệ tử và đạt ${stageName(HEIR_STAGE)} thì được thách đấu người đang lo liệu để lấy lại.` }]),
      { title: 'Trong sơn môn', text: describeHalls(own) },
    ],
  };
}

const describeHalls = (own: OwnSect) => `${own.disciples.length} đệ tử. ${HALLS.filter((h) => own.halls[h.id] !== undefined).map((h) => h.name).join(', ') || 'Chưa xây thêm gì ngoài đại điện'}.`;

export function leaderMenu(me: Cultivator, sects: Sects, own: OwnSect, events: HallEvents): Menu {
  const { applicant } = own;
  const full = own.disciples.length >= roomIn(own);
  const goods = Object.entries(own.goods) as [ItemId, number][];
  const spare = Math.max(0, own.stones - reserveOf(own));
  const fresh = own.halls.library === undefined ? 0 : me.techniques.filter((t) => !own.manuals.includes(t.id)).length;
  return {
    title: own.name,
    words: `${own.disciples.length}/${roomIn(own)} đệ tử, kho còn ${stones(own.stones)}. Thế lực: ${describePower(sects.power('own'))}.`,
    note: 'Đệ tử ăn lương 3 linh thạch mỗi người mỗi năm, lấy từ kho. Kho cạn thì lòng người không yên.',
    rows: [
      ...warRow(sects, 'own', events),
      ...(applicant ? [
        { icon: () => pupilIcon(sects, applicant), title: applicant.name, text: `${applicant.age} tuổi, ${tierName(applicant.rank)}, ${describeTalent(applicant.talent)}, đang quỳ trước cổng xin nhập môn.`, action: 'Nhận', block: full ? 'Hết chỗ ở, xây thêm đã.' : undefined, pick: () => events.onAdmit() },
        { title: 'Từ chối', text: `bảo ${applicant.name} về. Vài năm nữa lại có người khác.`, action: 'Cho về', pick: () => events.onTurnAway() },
      ] : []),
      { title: 'Đệ tử', text: own.disciples.length ? own.disciples.map((d) => d.name).join(', ') + '.' : 'chưa có ai.', action: 'Xem', block: own.disciples.length ? undefined : 'Chờ người tới xin.', pick: () => events.onPupils() },
      { title: 'Xây dựng', text: HALLS.map((h) => `${own.halls[h.id] === undefined ? '' : '✓ '}${h.name}`).join(', ') + '.', action: 'Xem', pick: () => events.onBuild() },
      { title: 'Kho', text: goods.length || spare ? `${[...(spare ? [stones(spare)] : []), ...goods.map(([id, n]) => `${n} ${itemById(id).name}`)].join(', ')}. Tiền lương 5 năm tới thì để lại.` : 'chưa có gì để lấy.', action: 'Lấy về', block: goods.length || spare ? undefined : 'Trống.', pick: () => events.onCollect() },
      { title: 'Bỏ thêm vào kho', text: own.disciples.length ? `số đang có đủ trả lương ${Math.floor(own.stones / (own.disciples.length * WAGE))} năm.` : 'để dành trả lương đệ tử.', action: `Bỏ ${FUND}`, block: me.stones >= FUND ? undefined : 'Không đủ linh thạch.', pick: () => events.onFund() },
      ...(own.halls.library === undefined ? [] : [{ title: 'Tàng kinh các', text: own.manuals.length ? `đang cất: ${own.manuals.map((id) => techniqueById(id).name).join(', ')}.` : 'chưa cất bộ nào. Cất rồi thì đời sau đọc được.', action: 'Cất sách', block: fresh ? undefined : 'Đã cất đủ.', pick: () => events.onShelve() }]),
      { title: 'Việc và kho công đức', text: `chưởng môn cũng làm việc như mọi người. Bạn còn ${merits(sects.member!.merit)}.`, action: 'Xem', pick: () => events.onWork() },
      { title: 'Sổ tông môn', text: 'những chuyện mấy năm qua, và các đời chưởng môn.', action: 'Xem', pick: () => events.onBook() },
    ],
  };
}

/** Việc của chưởng môn ở chính tông mình. */
export function workMenu(sects: Sects, state: SectState, events: SectEvents, leave: () => void): Menu {
  return {
    title: 'Việc tông môn',
    words: `Còn ${merits(sects.member!.merit)}.`,
    note: 'Mỗi việc mỗi năm nhận được một lần. Xong việc thì thế lực tông môn nhích lên.',
    rows: [...duties(sects, state, events), { title: 'Kho công đức', text: 'đổi cống hiến lấy đan dược, hoặc mời người canh lúc đột phá.', action: 'Xem', pick: () => events.onShop() }, back(leave)],
  };
}

const pupilIcon = (sects: Sects, one: Disciple) => portrait(roverSprite(one.look, robeOf(sects, 'own')));
const doing = (one: Disciple, year: number) => (one.hurt >= year ? 'đang dưỡng thương' : one.task === 'rest' ? 'ở nhà tu luyện' : `đang ${taskById(one.task).name.toLowerCase()}, còn ${Math.max(1, one.since + taskById(one.task).years - year)} năm nữa thì về`);

export function pupilsMenu(sects: Sects, own: OwnSect, year: number, open: (id: number) => void, leave: () => void): Menu {
  return {
    title: 'Đệ tử',
    words: `${own.disciples.length}/${roomIn(own)} người.`,
    note: 'Mỗi toà nhà xây thêm thì có chỗ cho một người nữa.',
    rows: [
      ...own.disciples.map((one): Choice => ({ icon: () => pupilIcon(sects, one), title: one.name, text: `${tierName(one.rank)}, ${describeTalent(one.talent)}, ${describeLoyalty(one.loyalty)}; ${doing(one, year)}.`, action: 'Xem', pick: () => open(one.id) })),
      back(leave),
    ],
  };
}

const TEACH_BLOCKS: Record<TeachFailure, string> = { taught: 'Năm nay đã chỉ rồi.', stronger: 'Người này không kém bạn, chẳng còn gì để chỉ.', hurt: 'Đang bị thương.' };

export function pupilMenu(me: Cultivator, one: Disciple, state: SectState, events: { onTask(task: Task): void; onTeach(): void; onReward(item: ItemId): void; onExpel(): void }, leave: () => void): Menu {
  const block = teachBlock(one, STAGES.indexOf(me.stage), state.year);
  return {
    title: one.name,
    words: `${one.age} tuổi, ${tierName(one.rank)} (${percent(one.progress)}), ${describeTalent(one.talent)}. Lòng dạ: ${describeLoyalty(one.loyalty)} (${Math.round(one.loyalty)}/100).`,
    note: one.aided ? 'Đang giữ một viên Phá Chướng Đan cho cửa ải tới.' : 'Lòng trung thành dưới 25 thì có ngày bỏ đi. Chỉ điểm và cho đan thì tăng.',
    rows: [
      ...TASKS.map((task): Choice => ({ title: task.name, text: `${task.text}.`, held: one.task === task.id, ...(one.task === task.id ? {} : { action: 'Giao', pick: () => events.onTask(task.id) }) })),
      { title: 'Chỉ điểm', text: `tu vi thêm ${percent(TEACH.progress)} một tầng, trung thành +${TEACH.loyalty}.`, action: 'Chỉ', block: block && TEACH_BLOCKS[block], pick: () => events.onTeach() },
      ...(Object.entries(REWARDS) as [ItemId, { loyalty: number; text: string }][]).map(([item, { loyalty, text }]): Choice => ({
        icon: () => itemIcon(item), title: `Cho ${itemById(item).name}`, text: `${text}, trung thành +${loyalty}. Bạn có ${me.bag[item] ?? 0}.`, action: 'Cho', block: me.bag[item] ? undefined : 'Không có.', pick: () => events.onReward(item),
      })),
      { title: 'Trục xuất', text: 'đuổi khỏi sư môn, không gọi lại được.', action: state.armed === 'expel' ? 'Đuổi thật?' : 'Đuổi', pick: () => events.onExpel() },
      back(leave),
    ],
  };
}

const BUILD_BLOCKS = { built: 'Đã xây.', poor: 'Không đủ linh thạch.' };
export function buildMenu(me: Cultivator, own: OwnSect, build: (id: HallId) => void, leave: () => void): Menu {
  return {
    title: 'Xây dựng',
    words: 'Nền cũ của Lạc Hà Môn vẫn còn, chỉ cần dựng lại.',
    rows: [
      ...HALLS.map((h): Choice => {
        const block = buildBlock(me, own, h.id);
        return { title: h.name, text: `${h.text}. Thêm chỗ cho một đệ tử.`, held: block === 'built', ...(block === 'built' ? {} : { action: `Xây, ${h.price}`, block: block && BUILD_BLOCKS[block], pick: () => build(h.id) }) };
      }),
      back(leave),
    ],
  };
}

const describePast = (sects: Sects, past: PastWar, year: number) => `${year > past.year ? `${year - past.year} năm trước` : 'năm nay'}, ${past.kind === 'defend' ? `Hắc Uyên Giáo đánh lên ${sects.nameOf(past.sect)}` : `${sects.nameOf(past.sect)} đánh lên Hắc Uyên Giáo`} và ${(past.kind === 'defend') === past.won ? 'thua' : 'thắng'}${past.fought ? ', bạn có mặt' : ''}.`;

export function bookMenu(sects: Sects, own: OwnSect, state: SectState, step: () => void, leave: () => void): Menu {
  return {
    title: 'Sổ tông môn',
    words: `${own.founder.name} lập ra cách đây ${state.year - own.founded} năm.`,
    rows: [
      ...own.log.map((l): Choice => ({ title: state.year - l.year ? `${state.year - l.year} năm trước` : 'Năm nay', text: `${l.text}.` })),
      ...(own.lineage.length ? [{ title: 'Các đời chưởng môn', text: `${own.lineage.map((l) => `${l.name} (${stageName(l.stage)})`).join(', ')}.` }] : []),
      ...(sects.leads ? [{ title: 'Trao lại chức chưởng môn', text: 'bạn về làm tán tu, đệ tử giỏi nhất lo liệu thay. Muốn lấy lại thì phải vào từ ngoại môn.', action: state.armed === 'step' ? 'Trao thật?' : 'Trao lại', pick: step }] : []),
      back(leave),
    ],
  };
}

/** Tượng giữa sân: người lập ra, và các đời sau. */
export function statueMenu(own: OwnSect | undefined, me: Cultivator, year: number): Menu {
  if (!own) return { title: 'Tượng đá cụt đầu', words: 'Dưới lớp rêu còn đọc được mấy chữ “Lạc Hà Môn”. Không rõ tượng của ai.', rows: [] };
  const { founder } = own;
  const alive = founder.name === me.name && !own.lineage.length;
  return {
    title: `Tượng ${founder.name}`,
    words: alive ? 'Đệ tử khăng khăng đòi dựng. Nhìn mãi thì cũng thấy hơi giống bạn.' : `“${founder.name}, người dựng lại nơi này, tu tới ${stageName(founder.stage)}.”`,
    note: `Lập tông cách đây ${year - own.founded} năm.`,
    rows: own.lineage.map((l, i) => ({ title: `Đời chưởng môn thứ ${i + 1}`, text: `${l.name}, ${stageName(l.stage)}.` })),
  };
}

/** Thế cục thiên hạ, mở từ bảng nhân vật. wind là hướng tới một nơi chưa tìm ra, tính từ làng. */
export function worldMenu(sects: Sects, year: number, isKnown: (site: string) => boolean, wind: (site: string) => string): Menu {
  const { member, war, outrage, past, own } = sects.record;
  const factions: FactionId[] = [...SECTS.map((s) => s.id), ...(own ? ['own' as const] : []), FOE];
  return {
    title: 'Thế cục các tông môn',
    words: member ? `Bạn là ${RANKS[member.rank].name.toLowerCase()} của ${sects.nameOf(member.sect)}, còn ${merits(member.merit)}.` : outrage ? `Bạn là kẻ phản môn của ${sects.nameOf(outrage.sect)}, còn ${outrage.left} lượt người đi bắt.` : 'Bạn là tán tu, không theo ai.',
    note: member ? 'Muốn nhận việc, đổi cống hiến thì về gặp người đứng đầu.' : 'Muốn vào tông môn nào thì tới gặp người đứng đầu nơi đó.',
    rows: [
      ...factions.map((id): Choice => {
        if (!isKnown(siteOf(id)) && id !== 'own') return { title: id === FOE ? 'Một phe tà tu' : 'Một tông môn chưa biết tên', text: `nghe nói ở phía ${wind(siteOf(id))}.` };
        const sect = id === FOE || id === 'own' ? undefined : sectById(id)!;
        return { title: sects.nameOf(id), text: `${describePower(sects.power(id))}.${sect && !member ? ` Nhập môn: ${sect.trial}, từ ${stageName(sect.needs)}.` : ''}`, held: member?.sect === id };
      }),
      ...(own ? [] : [{ title: 'Tự lập tông môn', text: isKnown(siteOf('own')) ? `Di chỉ Lạc Hà Môn còn nền móng. Cần ${stageName(FOUND_STAGE)} và ${stones(FOUND_PRICE)}, tới trước đại điện mà dựng lại.` : `cần ${stageName(FOUND_STAGE)}. Nghe nói phía ${wind(siteOf('own'))} có một sơn môn bỏ hoang.` }]),
      ...(war && !war.begun ? [{ title: 'Đang có chiến sự', text: `${sects.nameOf(war.sect)} đang gọi người.` }] : []),
      ...past.slice(0, 3).map((p): Choice => ({ title: 'Trận cũ', text: describePast(sects, p, year) })),
    ],
  };
}

/** Công thuê người ngoài ra trận, theo cảnh giới. */
export const WAR_PAY = [80, 200, 500, 1000];
export const warPay = (me: Cultivator) => WAR_PAY[Math.max(0, realmOf(me.stage))];
