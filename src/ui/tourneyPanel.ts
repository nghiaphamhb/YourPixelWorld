/** Đại hội tỷ thí: bảng của chấp sự ghi danh, và bảng nhánh đấu hiện giữa các trận kèm phần thưởng của người vô địch. */
import { describeSoul, ELEMENTS, soulId } from '../sim/beastSouls.ts';
import { realmOf, STAGES } from '../sim/cultivation.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import { itemById, type ItemId } from '../sim/items.ts';
import { MATCH_SECONDS, RING_OUT } from '../sim/match.ts';
import { HUNTED_FROM } from '../sim/rovers.ts';
import { ENTRY_YEARS, INSIGHTS, PRIZE_PILLS, PRIZE_SOULS, PRIZES, ROUNDS, starById, TOURNEY_EVERY, WIN_MERIT, type Contest, type Entrant, type EntryBlock, type Tourney } from '../sim/tourney.ts';
import type { Menu } from './choicePanel.ts';
import { element } from './hud.ts';
import { itemIcon } from './itemIcon.ts';

const SURE_MS = 4000;
const stones = (n: number) => `${n.toLocaleString('vi')} linh thạch`;
const percent = (share: number) => `${Math.round(share * 100)}%`;

const BLOCKS: Record<EntryBlock, string> = {
  closed: 'Chưa tới kỳ.', mortal: 'Phải dẫn khí nhập thể, vào Luyện Khí đã.', done: 'Bạn đã dự kỳ này rồi.',
  sin: `Sát nghiệp từ ${HUNTED_FROM} trở lên thì không được lên đài.`,
};

/** Những viên và thú hồn nhà vô địch ở cảnh giới này được chọn. */
export const prizesOf = (realm: number): ItemId[] => [PRIZE_PILLS[realm], ...ELEMENTS.map(({ id }) => soulId(id, PRIZE_SOULS[realm]))];

const prizeText = (realm: number) =>
  `vô địch ${stones(PRIZES.champion[realm])} và chọn một: ${itemById(PRIZE_PILLS[realm]).name} hoặc một thú hồn cấp ${PRIZE_SOULS[realm]}. Á quân ${stones(PRIZES.second[realm])}. Mỗi trận thắng được cảm ngộ ${INSIGHTS.map(percent).join(', ')} tu vi một tầng.`;

/** Bảng của chấp sự ở chân lôi đài. busy là vì sao lúc này chưa ghi danh được. */
export function tourneyMenu(me: Cultivator, tourney: Tourney, year: number, member: boolean, busy: string | undefined, events: { onEnter(): void }): Menu {
  const open = tourney.openFor(year);
  const block = tourney.block(me, year);
  const { crowns } = tourney.record;
  const wasted = me.gate || me.peaked ? ' Tu vi của bạn đang đầy nên cảm ngộ sẽ phí mất, phá cửa ải rồi hãy lên đài thì hơn.' : '';
  return {
    title: 'Đại hội tỷ thí Thiên Đô',
    words: open && block !== 'done' ? `“Kỳ thứ ${tourney.edition(year)} đang ghi danh. Tám người cùng cảnh giới, ba vòng, ai trụ tới cuối là Khôi thủ!”` : `“Lôi đài đang quét dọn. ${tourney.nextIn(year)} năm nữa đạo hữu hãy quay lại.”`,
    note: open && !block ? `Đã lên đài thì thi một mạch tới khi thua hoặc vô địch, chừng vài phút. Tải lại trang giữa chừng là xử thua.${wasted}` : '',
    rows: [
      { title: 'Lịch', text: `${TOURNEY_EVERY} năm một kỳ, ghi danh mở ${ENTRY_YEARS} năm. ${open ? `Kỳ này còn nhận người ${open} năm nữa.` : `Còn ${tourney.nextIn(year)} năm tới kỳ sau.`}` },
      { title: 'Luật', text: `không ai chết. Còn một phần năm khí huyết là thua; ra khỏi đài quá ${RING_OUT} giây là thua; quá ${MATCH_SECONDS} giây thì ai còn nhiều phần khí huyết hơn thắng. Cấm uống đan, linh thú, bay, thuấn di, xuất khiếu. Giữa hai trận được hồi đầy.` },
      { title: 'Phần thưởng', text: `${prizeText(Math.max(0, realmOf(me.stage)))}${member ? ` Tông môn ghi thêm ${WIN_MERIT} cống hiến mỗi trận thắng.` : ''}` },
      ...(crowns.length ? [{ title: 'Khôi thủ các kỳ', text: crowns.map((c) => `kỳ ${c.edition} ${c.mine ? 'bạn' : c.name}`).join(', ') }] : []),
      ...(block === 'closed' || block === 'done' ? [] : [{ title: 'Ghi danh', text: 'bốc thăm rồi lên đài ngay.', action: 'Ghi danh', block: block ? BLOCKS[block] : busy, pick: () => events.onEnter() }]),
      ...(block === 'done' ? [{ title: 'Ghi danh', text: BLOCKS.done }] : []),
    ],
  };
}

/** Thiệp mời, tự hiện khi kỳ mới mở. */
export function inviteMenu(me: Cultivator, tourney: Tourney, year: number, where: string, events: { onGo(): void; onDecline(): void }): Menu {
  return {
    title: 'Thiệp mời',
    words: `Đại hội tỷ thí Thiên Đô kỳ thứ ${tourney.edition(year)} đã mở. Người ta mời ${me.name} lên lôi đài.`,
    note: 'Không dự thì không mất gì, 12 năm sau họ lại mời.',
    rows: [
      { title: 'Nơi thi', text: `lôi đài ngoài cổng nam Thiên Đô, phía ${where}. Ghi danh còn mở ${tourney.openFor(year)} năm.` },
      { title: 'Phần thưởng', text: prizeText(Math.max(0, realmOf(me.stage))) },
      { title: 'Nhận thiệp', text: 'mũi tên chỉ đường tới lôi đài.', action: 'Nhận', pick: () => events.onGo() },
      { title: 'Để kỳ khác', text: 'không hiện mũi tên.', action: 'Từ chối', pick: () => events.onDecline() },
    ],
  };
}

export interface ContestView {
  contest?: Contest;
  /** Chữ báo kết quả vừa rồi, hoặc lời dẫn. */
  title: string;
  words: string;
  /** Lần trước gặp thiên kiêu này thì thắng hay thua. */
  memory?: 'won' | 'lost';
  /** Cảnh giới để chọn thưởng; có thì hiện các phần thưởng. */
  prize?: number;
}

export class TourneyPanel {
  private readonly panel = element('#contest');
  private readonly title = element('#contest-title');
  private readonly words = element('#contest-words');
  private readonly tree = element('#contest-tree');
  private readonly next = element('#contest-next');
  private readonly prizes = element('#contest-prizes');
  private readonly go = element<HTMLButtonElement>('#contest-go');
  private readonly quit = element<HTMLButtonElement>('#contest-quit');
  private readonly events: { onFight(): void; onQuit(): void; onLeave(): void; onPrize(item: ItemId): void };
  private view: ContestView | undefined;
  private sure = 0;

  constructor(events: TourneyPanel['events']) {
    this.events = events;
    this.go.addEventListener('click', () => (this.view?.contest?.rival ? events.onFight() : events.onLeave()));
    this.quit.addEventListener('click', () => {
      if (performance.now() > this.sure) {
        this.sure = performance.now() + SURE_MS;
        this.quit.textContent = 'Bỏ thật?';
        return;
      }
      events.onQuit();
    });
  }

  get open(): boolean {
    return !this.panel.hidden;
  }

  show(view: ContestView): void {
    this.view = view;
    this.sure = 0;
    const { contest, title, words, memory, prize } = view;
    const rival = contest?.rival;
    this.title.textContent = title;
    this.words.textContent = words;
    this.tree.hidden = !contest;
    if (contest) this.drawTree(contest);
    this.next.replaceChildren(...(rival && contest ? this.describe(contest, rival, memory) : []));
    this.next.hidden = !rival;
    this.prizes.hidden = prize === undefined;
    this.prizes.replaceChildren(...(prize === undefined ? [] : prizesOf(prize).map((item) => this.prizeRow(item))));
    this.go.hidden = prize !== undefined;
    this.go.textContent = rival ? 'Lên đài' : 'Rời lôi đài';
    this.quit.hidden = !rival;
    this.quit.textContent = 'Bỏ cuộc';
    this.panel.hidden = false;
    this.panel.scrollTop = 0;
  }

  close(): void {
    this.view = undefined;
    this.panel.hidden = true;
  }

  /** Bốn cột: tám người, bốn, hai, rồi Khôi thủ. Chỗ chưa biết thì để trống. */
  private drawTree(contest: Contest): void {
    const { entrants, rounds } = contest;
    this.tree.replaceChildren(
      ...[...ROUNDS, 'Khôi thủ'].map((name, round) => {
        const column = document.createElement('ol');
        column.ariaLabel = name;
        const size = 8 >> round;
        const places = rounds[round];
        column.append(
          ...Array.from({ length: size }, (_, i) => {
            const cell = document.createElement('li');
            const one = places && entrants[places[i]];
            if (!one) return cell;
            const after = rounds[round + 1];
            cell.textContent = one.name;
            cell.title = one.design ? `${one.name}, ${STAGES[one.design.rank].name}` : one.name;
            cell.className = [one.design ? '' : 'me', after && !after.includes(places[i]) ? 'out' : '', round === 3 ? 'crown' : ''].join(' ').trim();
            return cell;
          }),
        );
        return column;
      }),
    );
  }

  private describe(contest: Contest, { design, star, name }: Entrant, memory: ContestView['memory']): HTMLElement[] {
    const line = (title: string, text: string) => {
      const p = document.createElement('p');
      p.append(Object.assign(document.createElement('b'), { textContent: `${title}: ` }), text);
      return p;
    };
    const from = star ? `thiên kiêu ${starById(star).sect}` : design!.peer ? (design!.peer.grudging ? 'đồng đạo đang thù bạn, đánh xong là hết thù' : 'đồng đạo') : 'tán tu';
    const past = memory === 'won' ? ' Lần trước bạn thắng.' : memory === 'lost' ? ' Lần trước bạn thua.' : '';
    return [line(ROUNDS[contest.round], `${name}, ${STAGES[design!.rank].name}, ${from}.${past}`), line('Lối đánh', star ? starById(star).manner : 'chém, phóng kiếm, lướt ra xa khi trúng đòn nặng.')];
  }

  private prizeRow(item: ItemId): HTMLElement {
    const row = document.createElement('div');
    const text = document.createElement('p');
    const soul = ELEMENTS.find(({ id }) => item.startsWith(`beast-soul-${id}-`));
    const grade = Number(item.at(-1)) as 1 | 2 | 3;
    text.append(Object.assign(document.createElement('b'), { textContent: itemById(item).name }), ` ${soul ? describeSoul(soul.id, grade) : itemById(item).description}`);
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Chọn' });
    button.ariaLabel = `Chọn ${itemById(item).name}`;
    button.addEventListener('click', () => this.events.onPrize(item));
    row.append(itemIcon(item), text, button);
    return row;
  }
}
