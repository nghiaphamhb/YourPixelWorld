/** Bảng cơ duyên: đọc xem chỗ này có gì, chọn việc để làm; lúc phá cấm chế hay tham ngộ thì thành thanh canh lúc hoặc thanh chờ. */
import type { Cultivator } from '../sim/cultivator.ts';
import { deedBlock, DEEDS, describeGifts, FORTUNE_NAMES, FORTUNE_STONES, FRUIT_SHARE, giftsOf, HONOUR, ROBBERY, SEAL, sealWait, STELE, stelesRead, type Deed, type DeedFailure, type FortuneKind, type Place } from '../sim/fortunes.ts';
import { STROKES } from '../sim/gauge.ts';
import type { ItemId } from '../sim/items.ts';
import type { MarkKind } from '../sim/scan.ts';
import { describeDays } from './characterPanel.ts';
import { element, showGauge } from './hud.ts';
import { itemIcon, stoneIcon } from './itemIcon.ts';
import { pixelCanvas } from './skillIcons.ts';

const WORDS: Record<FortuneKind, string> = {
  cave: 'Từ trong hang vọng ra tiếng thở nặng nề. Có con gì đó to khoẻ hơn hẳn đồng loại đang canh giữ bên trong.',
  ruin: 'Giữa đống đổ nát còn một tấm bia, cấm chế của người xưa vẫn lập loè quanh nó.',
  stele: 'Chữ trên bia đã mờ, nhưng nhìn lâu thì thấy trong từng nét khắc có đạo lý đột phá.',
  tree: 'Giữa tán cây nghìn năm có một quả linh quả đã chín, linh khí toả ra thành vầng.',
  grave: 'Ngôi mộ cổ không còn đọc được tên. Cỏ mọc đầy, đã lâu không ai tới.',
};
const TITLES: Record<Deed, string> = { enter: 'Vào hang', unseal: 'Phá cấm chế', ponder: 'Tham ngộ', eat: 'Ăn linh quả', honour: 'Viếng mộ', rob: 'Đào mộ' };
const ACTIONS: Record<Deed, string> = { enter: 'Vào', unseal: 'Phá', ponder: 'Ngồi xuống', eat: 'Ăn', honour: 'Viếng', rob: 'Đào' };
const FAILURES: Record<DeedFailure, string> = {
  done: 'Cơ duyên ở đây đã hưởng rồi.',
  dead: '',
  flying: 'Phải đáp xuống đã.',
  busy: 'Đang bận việc khác.',
  mortal: 'Phải vào Luyện Khí đã.',
  full: 'Tu vi đang đầy, ăn lúc này chỉ phí. Quả vẫn còn đó, đột phá xong hãy quay lại.',
  shut: 'Cấm chế vừa bị động vào',
};
const SCENT: Record<Exclude<MarkKind, 'herb'>, string> = { weak: 'Thần thức cho thấy nó yếu hơn bạn.', even: 'Thần thức cho thấy nó ngang sức bạn.', strong: 'Thần thức cho thấy nó mạnh hơn bạn nhiều!' };

const fruit = () => pixelCanvas(['......gg..', '.....gGg..', '....bg....', '..rrbrrr..', '.rwrrrrrr.', '.wrrrrrrR.', '.rrrrrrrR.', '.rrrrrrRR.', '..rrrrRR..', '...RRRR...'], { g: '#7fbf5a', G: '#4d8a3c', b: '#6b4a2a', r: '#f07a4a', w: '#ffe0b0', R: '#b8402c' });
const incense = () => pixelCanvas(['..s....s..', '...s..s...', '..s....s..', '..r.r..r..', '..k.k..k..', '..k.k..k..', '..k.k..k..', '.bbbbbbbb.', '.bcccccCb.', '..bCCCCb..'], { s: '#cfc8bd', r: '#ff8a4a', k: '#8a5a34', b: '#6d5224', c: '#d2a548', C: '#a87c30' });
const brush = () => pixelCanvas(['.dddddddd.', '.dllllllD.', '.dlkklklD.', '.dllllllD.', '.dlklkklD.', '.dllllllD.', '.dlkkllkD.', '.dllllllD.', 'dddddddddd', 'DDDDDDDDDD'], { d: '#a8a39a', l: '#87827b', k: '#ffd66e', D: '#625e5a' });

/** Những gì bảng cần biết mà không nằm trong sổ của nhân vật. */
export interface Hints {
  /** Thú hồn của con canh hang, và dấu thần thức vừa quét được. */
  soul?: ItemId;
  mark?: MarkKind;
  /** Con canh đang ở ngoài hang. */
  roused?: boolean;
}

export interface FortuneEvents {
  onDeed(place: Place, deed: Deed): void;
  onStrike(): void;
  /** Đóng bảng giữa chừng là bỏ dở. */
  onAbandon(): void;
}

export class FortunePanel {
  private readonly me: Cultivator;
  private readonly events: FortuneEvents;
  private readonly hintsFor: (place: Place) => Hints;
  private readonly panel = element('#fortune');
  private readonly title = element('#fortune h2');
  private readonly plan = element('#fortune-plan');
  private readonly words = element('#fortune-words');
  private readonly deeds = element('#fortune-deeds');
  private readonly run = element('#fortune-run');
  private readonly status = element('#fortune-run p');
  private readonly gauge = element('#fortune-run .gauge');
  private readonly wait = element('#fortune-run .meter');
  private readonly strike = element<HTMLButtonElement>('#fortune-strike');
  private readonly hint = element('#fortune-run small');
  place: Place | undefined;
  private running = false;
  /** Khí huyết ở lần xem trước, để biết vừa bị đánh. */
  private health = 0;
  private shown = '';

  constructor(me: Cultivator, hintsFor: (place: Place) => Hints, events: FortuneEvents) {
    this.me = me;
    this.hintsFor = hintsFor;
    this.events = events;
    this.strike.addEventListener('click', () => events.onStrike());
    element('#fortune-close').addEventListener('click', () => this.close());
  }

  show(place: Place): void {
    this.place = place;
    this.health = this.me.health;
    this.shown = '';
    this.title.textContent = FORTUNE_NAMES[place.kind];
    this.words.textContent = WORDS[place.kind];
    this.draw(place);
    this.panel.hidden = false;
  }

  close(): void {
    if (this.running) {
      this.showRunning(false);
      this.events.onAbandon();
    }
    this.place = undefined;
    this.panel.hidden = true;
  }

  /** Đi xa, hoặc bị đánh thì tự đóng, kẻo bảng che mất kẻ địch. */
  update(reach: number): void {
    const { place, me } = this;
    if (!place) return;
    const busy = me.seal !== undefined || me.pondering !== undefined;
    if (this.running !== busy) {
      this.showRunning(busy);
      // Xong hay hỏng thì cũng trả lại bản đồ.
      if (!busy) return this.close();
      if (me.seal) this.strike.focus({ preventScroll: true });
    }
    if (busy) return this.showProgress();
    if (me.dead || me.health < this.health || Math.hypot(place.x - me.body.x, place.y - me.body.y) > reach) return this.close();
    this.health = me.health;
    this.draw(place);
  }

  private showRunning(running: boolean): void {
    this.running = running;
    this.plan.hidden = running;
    this.run.hidden = !running;
    const sealed = this.me.seal !== undefined;
    this.gauge.hidden = this.strike.hidden = !sealed;
    this.wait.hidden = sealed;
    this.hint.textContent = sealed ? `Bấm khi vạch trắng nằm trong vùng vàng, trúng ${SEAL.need} trong ${STROKES} lần là mở. Bị đánh hay bỏ đi giữa chừng là hỏng.` : 'Ngồi yên, đừng cử động. Bị đánh trúng thì phải ngồi lại từ đầu.';
    if (!running) this.strike.blur();
  }

  private showProgress(): void {
    const { seal, pondering } = this.me;
    const text = seal ? `Cấm chế ${Math.min(STROKES, seal.strokes.length + 1)}/${STROKES}, đã trúng ${seal.hits} lần` : `Đang tham ngộ, còn ${Math.ceil(pondering ?? 0)} giây`;
    if (this.status.textContent !== text) this.status.textContent = text;
    if (seal) showGauge(this.gauge, seal);
    else this.wait.style.setProperty('--fill', `${(1 - (pondering ?? 0) / STELE.seconds) * 100}%`);
  }

  private draw(place: Place): void {
    const { me } = this;
    const hints = this.hintsFor(place);
    const rows = DEEDS[place.kind].map((deed) => ({ deed, text: this.describe(place, deed, hints), block: hints.roused ? 'busy' : deedBlock(me, place, deed) }));
    const key = JSON.stringify([place.id, rows]);
    if (key === this.shown) return;
    this.shown = key;
    this.deeds.replaceChildren(...rows.map(({ deed, text, block }) => {
      const row = document.createElement('div');
      const line = document.createElement('p');
      line.append(Object.assign(document.createElement('b'), { textContent: `${TITLES[deed]}:` }), ` ${text}`);
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: ACTIONS[deed], disabled: block !== undefined });
      button.ariaLabel = TITLES[deed];
      button.addEventListener('click', () => this.events.onDeed(place, deed));
      row.append({ enter: stoneIcon, unseal: () => itemIcon(giftsOf(place, deed)[0].item), ponder: brush, eat: fruit, honour: incense, rob: stoneIcon }[deed](), line, button);
      return row;
    }));
  }

  private describe(place: Place, deed: Deed, { soul, mark, roused }: Hints): string {
    const { me } = this;
    const block = deedBlock(me, place, deed);
    const gifts = describeGifts(FORTUNE_STONES[place.rank], giftsOf(place, deed, soul));
    const wait = sealWait(me.fortunes, place.id, me.ageDays);
    const why = block === 'shut' ? ` ${FAILURES.shut}, phải chờ ${describeDays(wait)} nữa.` : block && block !== 'dead' ? ` ${FAILURES[block]}` : '';
    switch (deed) {
      case 'enter':
        if (roused) return 'Con canh hang đang ở ngoài. Hạ nó, hoặc chạy cho xa để nó về hang.';
        return `Nó sẽ lao ra đánh. Hạ được thì lấy ${gifts}; chạy thoát thì nó về hang, hồi đầy máu. ${mark && mark !== 'herb' ? SCENT[mark] : 'Ấn E quét thần thức trước thì biết nó mạnh hay yếu hơn mình.'}${why}`;
      case 'unseal':
        return `Canh đúng lúc ${SEAL.need} trong ${STROKES} lần là mở, được ${gifts}. Hỏng thì mất ${SEAL.wound * 100}% khí huyết, một năm sau mới thử lại được.${why}`;
      case 'ponder':
        return `Ngồi yên ${STELE.seconds} giây. Ngộ ra thì từ nay mọi lần đột phá +${STELE.odds}% cơ hội${stelesRead(me.fortunes) ? `, cộng với ${stelesRead(me.fortunes)} tấm đã đọc` : ''}.${why}`;
      case 'eat':
        return `Ăn ngay tại chỗ, không mang đi được. Tu vi +${Math.round(me.stage.need * FRUIT_SHARE)}, bằng nửa tầng đang tu.${why}`;
      case 'honour':
        return `Thắp nén hương, nhổ sạch cỏ. Sát nghiệp −${HONOUR.sin}, lần đột phá tới +${HONOUR.odds}% cơ hội.${me.fortunes.blessed ? ' Đang được một người dưới mộ phù hộ rồi, viếng thêm không cộng dồn.' : ''}${why}`;
      case 'rob':
        return `Được ${gifts}, nhưng sát nghiệp +${ROBBERY.sin}. Viếng hay đào, chỉ chọn được một.${why}`;
    }
  }
}
