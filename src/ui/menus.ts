/** Nội dung các bảng chọn của trạm truyền tống và động phủ. Bảng chung ở `choicePanel.ts`, luật ở `src/sim/`. */
import { ABODES, CLAIM_PRICE, claimBlock, CROPS, GATHERING, growthOf, MOVE_PRICE, nextArray, upgradeBlock, type AbodeSite } from '../sim/abode.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import { HERBS } from '../sim/herbs.ts';
import { itemById, type HerbId } from '../sim/items.ts';
import { fareOf, metresBetween, travelBlock, type Station, type TravelFailure } from '../sim/waystations.ts';
import type { Choice, Menu } from './choicePanel.ts';
import { itemIcon } from './itemIcon.ts';

const stones = (n: number) => `${n.toLocaleString('vi')} linh thạch`;

const TRAVEL_BLOCKS: Record<TravelFailure, string> = {
  mortal: 'Phải có linh lực mới khởi động được trận.',
  busy: 'Lúc này không bước vào trận được.',
  fighting: 'Đang đánh nhau, trận không ổn định.',
  poor: 'Không đủ linh thạch.',
};

/** known là những trạm đã thấy, unknown là số trạm còn chưa tìm ra. */
export function stationMenu(me: Cultivator, here: Station, known: readonly Station[], unknown: number, state: { fighting: boolean; escorting: boolean }, go: (to: Station) => void): Menu {
  return {
    title: 'Trạm truyền tống',
    words: known.length ? 'Đặt linh thạch lên bệ đá, trận sẽ đưa bạn tới trạm bạn chọn.' : 'Trận còn chạy tốt, nhưng bạn chưa từng thấy trạm nào khác để tới. Cứ đi xa, gặp trạm nào thì từ đây tới được trạm đó.',
    note: unknown ? `Còn ${unknown} trạm bạn chưa tìm ra. Phải tận mắt thấy viên đá thì mới tới đó được.` : 'Bạn đã tìm ra mọi trạm.',
    rows: known
      .map((to) => ({ to, fare: fareOf(here, to), metres: metresBetween(here, to) }))
      .sort((a, b) => a.metres - b.metres)
      .map(({ to, fare, metres }): Choice => {
        const block = state.escorting ? 'Thương nhân còn đang chờ bạn đi cùng.' : TRAVEL_BLOCKS[travelBlock(me, fare, state.fighting)!];
        return { title: to.name, text: `cách đây ${(Math.round(metres / 50) * 50).toLocaleString('vi')} mét.`, action: fare ? `Đi, ${stones(fare)}` : 'Về nhà', block, pick: () => go(to) };
      }),
  };
}

export interface AbodeEvents {
  onClaim(site: AbodeSite): void;
  onUpgrade(): void;
  /** Mở bảng chọn cây cho một luống. */
  onSow(bed: number): void;
  onReap(bed: number): void;
}

const qiShare = (level: number) => `${Math.round((GATHERING[level - 1].qi / GATHERING[0].qi - 1) * 100)}%`;

export function abodeMenu(me: Cultivator, site: AbodeSite, events: AbodeEvents): Menu {
  const { abode } = me;
  if (abode?.id !== site.id) {
    const block = claimBlock(me, site);
    return {
      title: 'Động phủ bỏ hoang',
      words: 'Chủ cũ đi đâu không ai biết, chỉ còn tụ linh trận tắt ngấm và bốn luống đất trống. Ai kích hoạt lại trận thì thành chủ mới.',
      note: abode ? 'Mỗi người chỉ giữ được một động phủ. Dọn sang đây thì tụ linh trận mang theo được, cây đang trồng bên kia thì mất.' : `Có ${ABODES.length} nơi như thế này ngoài hoang dã, mỗi người chỉ giữ được một.`,
      rows: [
        {
          title: abode ? 'Dọn sang đây' : 'Nhận động phủ', text: 'ngồi thiền giữa trận thì linh khí dày như linh địa; yêu thú và người truy sát không thấy bạn khi ở trong; có đá truyền tống về nhà từ mọi trạm.',
          action: `${abode ? 'Dọn' : 'Nhận'}, ${stones(abode ? MOVE_PRICE : CLAIM_PRICE)}`, block: block === 'level' ? 'Phải đạt Trúc Cơ.' : block === 'poor' ? 'Không đủ linh thạch.' : undefined,
          pick: () => events.onClaim(site),
        },
      ],
    };
  }
  const next = nextArray(abode);
  const block = upgradeBlock(me);
  return {
    title: 'Động phủ của bạn',
    words: 'Cửa động khép lại, tiếng gió ngoài kia cũng lặng đi.',
    note: 'Ngồi thiền giữa tụ linh trận. Ra tay ngay trước cửa động thì yêu thú thấy bạn một lúc. Đột phá ở đây thì động tĩnh chỉ còn một nửa.',
    rows: [
      {
        title: `Tụ linh trận bậc ${abode.level}`,
        text: `${abode.level > 1 ? `linh khí hơn linh địa ${qiShare(abode.level)}.` : 'linh khí dày như linh địa.'}${next ? ` Bậc sau hơn linh địa ${qiShare(abode.level + 1)}.` : ' Đã tới bậc cao nhất.'}`,
        ...(next && { action: `Nâng, ${stones(next.price)}`, block: block === 'level' ? `Phải đạt ${abode.level === 1 ? 'Kim Đan' : 'Nguyên Anh'}.` : block === 'poor' ? 'Không đủ linh thạch.' : undefined, pick: () => events.onUpgrade() }),
      },
      ...abode.plots.map((plot, i): Choice => {
        if (!plot) return { title: `Luống ${i + 1}`, text: 'đang để trống.', action: 'Trồng', block: HERBS.some((h) => me.bag[h.id]) ? undefined : 'Bạn không có cây linh thảo nào.', pick: () => events.onSow(i) };
        const grown = growthOf(plot, me.ageDays);
        const { years, count } = CROPS[plot.herb];
        const { name } = itemById(plot.herb);
        return {
          icon: () => itemIcon(plot.herb), title: `Luống ${i + 1}`, held: grown >= 1,
          text: grown >= 1 ? `${name} đã chín, hái được ${count} cây.` : `${name}, còn ${((1 - grown) * years).toLocaleString('vi', { maximumFractionDigits: 1 })} năm nữa thì chín.`,
          action: 'Hái', block: grown >= 1 ? undefined : '', pick: () => events.onReap(i),
        };
      }),
    ],
  };
}

export function sowMenu(me: Cultivator, bed: number, sow: (herb: HerbId) => void, back: () => void): Menu {
  return {
    title: `Trồng ở luống ${bed + 1}`,
    words: 'Trồng xuống một cây, mấy năm sau thành một khóm.',
    rows: [
      ...HERBS.map(({ id }): Choice => {
        const { years, count } = CROPS[id];
        return { icon: () => itemIcon(id), title: itemById(id).name, text: `đang có ${me.bag[id] ?? 0}. ${years} năm thì hái được ${count} cây.`, action: 'Trồng', block: me.bag[id] ? undefined : '', pick: () => sow(id) };
      }),
      { title: 'Thôi', text: 'xem lại động phủ.', action: 'Quay lại', pick: back },
    ],
  };
}
