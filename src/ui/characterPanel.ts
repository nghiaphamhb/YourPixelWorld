/** Thẻ nhân vật luôn hiện ở góc trái và bảng nhân vật đầy đủ. */
import { portraitRows } from '../render/characterSprites.ts';
import { heroSprite } from '../render/people.ts';
import { CYCLE, elementById, OVERCOME } from '../sim/beastSouls.ts';
import { GEAR_SLOTS } from '../sim/gear.ts';
import { PET_STAGES, petDesign } from '../sim/pet.ts';
import { BOSSES } from '../sim/bosses.ts';
import { DAYS_PER_YEAR, type Cultivator } from '../sim/cultivator.ts';
import { HONOUR, STELE, stelesRead } from '../sim/fortunes.ts';
import { itemById } from '../sim/items.ts';
import { HUNTED_FROM, MOST_SIN } from '../sim/rovers.ts';
import { CORE_LEVEL, SOUL_LEVEL } from '../sim/skills.ts';
import { MAX_ENERGY } from '../sim/spiritSense.ts';
import { TRAIT_MOST, TRAITS, type Trait } from '../sim/traits.ts';
import { NURTURE_MARKS, natalLevel } from '../sim/treasures.ts';
import { element } from './hud.ts';
import { stoneIcon } from './itemIcon.ts';
import { pixelCanvas } from './skillIcons.ts';

const number = (v: number, digits = 0) => v.toLocaleString('vi-VN', { maximumFractionDigits: digits });

export function describeDays(days: number): string {
  if (days >= DAYS_PER_YEAR * 2) return `${number(days / DAYS_PER_YEAR)} năm`;
  if (days >= 60) return `${number(days / 30)} tháng`;
  return `${number(Math.max(1, Math.ceil(days)))} ngày`;
}

const QI_WORDS = ['không có', 'rất loãng', 'loãng', 'khá', 'dồi dào'];

/** Linh khí dày tới đâu: 0 là không có, 4 là dồi dào. */
function qiGrade(qi: number): number {
  if (qi >= 3) return 4;
  if (qi >= 1.5) return 3;
  if (qi >= 1) return 2;
  return qi > 0 ? 1 : 0;
}

export const describeQi = (qi: number): string => QI_WORDS[qiGrade(qi)];

export interface PanelEvents {
  onRename(): void;
  /** Vừa cộng một điểm thuộc tính. */
  onTrain(): void;
  /** Mở bảng kỹ năng công pháp, hoặc phần chữ ẩn nếu còn thiên chưa đọc. */
  onArts(): void;
  /** Mở bảng linh thú. */
  onPet(): void;
  /** Mở bảng thế cục các tông môn. */
  onSect(): void;
  /** Bỏ nhân vật này, tạo người mới. */
  onRestart(): void;
}

export class CharacterPanel {
  private readonly card = element<HTMLButtonElement>('#self');
  private readonly sheet = element('#sheet');
  private readonly pips = [...document.querySelectorAll('#self .pips i')];
  private readonly artsButton = element<HTMLButtonElement>('#arts-open');
  private readonly petButton = element<HTMLButtonElement>('#pet-open');
  private readonly nameInput = element<HTMLInputElement>('#name');
  /** Mọi chỗ hiện cùng một thông tin, gom theo data-field. */
  private readonly fields = new Map<string, HTMLElement[]>();
  private readonly shown = new Map<string, string | number>();
  private readonly traitButtons: { trait: Trait; button: HTMLButtonElement }[] = [];

  constructor(me: Cultivator, events: PanelEvents) {
    for (const el of document.querySelectorAll<HTMLElement>('[data-field]')) {
      const key = el.dataset.field!;
      this.fields.set(key, [...(this.fields.get(key) ?? []), el]);
    }
    this.drawPortrait(me);
    element('#self .purse').prepend(stoneIcon());
    this.card.addEventListener('click', () => this.toggle());
    element('#sheet-close').addEventListener('click', () => this.toggle(false));
    this.nameInput.value = me.name;
    this.nameInput.addEventListener('change', () => {
      me.name = this.nameInput.value.trim() || me.name;
      this.nameInput.value = me.name;
      events.onRename();
    });
    this.buildTraits(me, events.onTrain);
    this.attachRestart(events.onRestart);
    this.artsButton.addEventListener('click', () => events.onArts());
    this.petButton.addEventListener('click', () => events.onPet());
    element('#sect-open').addEventListener('click', () => events.onSect());
    this.nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') this.nameInput.blur();
    });
  }

  drawPortrait(me: Cultivator): void {
    const sprite = heroSprite(me.look, me.robe);
    const colors = Object.fromEntries(Object.entries(sprite.colors).map(([k, v]) => [k, `#${v}`]));
    for (const el of document.querySelectorAll('#self .portrait, #sheet .portrait')) el.replaceChildren(pixelCanvas(portraitRows(sprite, 18), colors));
  }

  private buildTraits(me: Cultivator, onTrain: () => void): void {
    for (const trait of TRAITS) {
      const { id, name, gains } = trait;
      const row = document.createElement('div');
      const label = document.createElement('p');
      const note = document.createElement('small');
      const count = document.createElement('output');
      const each = gains.map((g) => `${g.name} +${number(g.percent, 2)}%`).join(', ');
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: '+', title: `Mỗi điểm: ${each}` });
      button.setAttribute('aria-label', `Cộng 1 điểm ${name}: ${each}`);
      button.addEventListener('click', (e) => {
        if (!me.train(id)) return;
        // Bấm bằng chuột thì trả bàn phím lại cho game.
        if (e.detail) button.blur();
        this.updateTraits(me);
        onTrain();
      });
      const rate = Object.assign(document.createElement('i'), { textContent: `mỗi điểm ${gains.map((g) => `+${number(g.percent, 2)}%`).join(' và ')}` });
      label.append(Object.assign(document.createElement('b'), { textContent: name }), rate, note);
      row.append(label, count, button);
      element('#traits').append(row);
      this.fields.set(`trait-${id}`, [count]);
      this.fields.set(`gain-${id}`, [note]);
      this.traitButtons.push({ trait, button });
    }
  }

  private updateTraits(me: Cultivator): void {
    const left = me.traitsLeft;
    this.text('traits-left', left ? `còn ${left} điểm` : me.summit.tier ? 'đã cộng hết' : 'mỗi tầng tu vi được 1 điểm');
    for (const { trait: { id, gains }, button } of this.traitButtons) {
      const points = me.traits[id];
      this.text(`trait-${id}`, `${points}/${TRAIT_MOST}`);
      this.text(`gain-${id}`, gains.map((g) => `${g.name} +${number(g.percent * points, 2)}%`).join(', '));
      button.disabled = me.dead || !left || points >= TRAIT_MOST;
    }
  }

  /** Phải bấm hai lần, vì xoá là không lấy lại được. */
  private attachRestart(onRestart: () => void): void {
    const button = element('#new-game');
    const label = button.textContent;
    let armed = 0;
    const disarm = () => {
      clearTimeout(armed);
      armed = 0;
      button.textContent = label;
      button.classList.remove('danger');
    };
    button.addEventListener('click', () => {
      if (armed) return onRestart();
      armed = window.setTimeout(disarm, 4000);
      button.textContent = 'Bấm nữa là xoá hẳn';
      button.classList.add('danger');
    });
    button.addEventListener('blur', disarm);
  }

  toggle(open = this.sheet.hidden): void {
    this.sheet.hidden = !open;
    this.card.setAttribute('aria-expanded', String(open));
    if (document.activeElement === this.card) this.card.blur();
  }

  /** sect: đang ở tông môn nào, chức gì; crown: danh hiệu đang giữ. */
  update(me: Cultivator, sect: string, crown = ''): void {
    const { stage, stats, sense } = me;
    this.text('name', me.name);
    this.text('crown', crown);
    this.text('stage', stage.name);
    this.text('age', `${Math.floor(me.age)} tuổi`);
    this.meter('health', me.health, me.maxHealth);
    this.meter('mana', me.mana, me.maxMana);
    this.meter('energy', sense.energy, MAX_ENERGY);
    this.meter('progress', me.progress, stage.need);
    this.text('health-text', `${number(me.health)} / ${number(me.maxHealth)}`);
    this.text('mana-text', me.maxMana ? `${number(me.mana)} / ${number(me.maxMana)}` : '');
    this.text('stones', number(me.stones));
    const grade = qiGrade(me.qi);
    if (this.shown.get('qi') !== describeQi(me.qi)) this.pips.forEach((pip, i) => pip.classList.toggle('on', i < grade));
    this.text('qi', describeQi(me.qi));
    this.text('spare', me.traitsLeft && !me.dead ? `+${me.traitsLeft}` : '');
    if (this.sheet.hidden) return;

    this.updateTraits(me);
    this.text('lifespan', `${Math.floor(me.age)} / ${me.lifespan} tuổi`);
    this.text('origin', me.origin);
    this.text('sect', sect);
    this.text('fate', me.possessed ? 'Chết hẳn, vì đã đoạt xá' : me.stage.level >= SOUL_LEVEL ? 'Nguyên anh thoát xác được' : 'Chết hẳn');
    this.text('sin', !me.sin ? 'Không' : `${Math.ceil(me.sin)}/${MOST_SIN}, ${me.sin < HUNTED_FROM ? 'chưa ai để ý' : 'đang bị truy sát'}`);
    this.text('trophies', BOSSES.filter((b) => b.id in me.trophies).map((b) => `${b.trophy.name}, ${b.trophy.text}`).join('; ') || 'Chưa có');
    this.text('fortunes', this.describeFortunes(me));
    this.text('root', `${me.root.name}. ${me.root.gains.join(', ')}`);
    this.text('technique', me.technique ? [me.technique, ...me.scriptures].map((t) => t.name).join(', ') : 'Chưa có');
    const fresh = me.unread !== undefined;
    const label = fresh ? 'Đọc phần chữ ẩn trong sách' : 'Kỹ năng công pháp';
    if (this.artsButton.textContent !== label) this.artsButton.textContent = label;
    this.artsButton.classList.toggle('fresh', fresh);
    this.artsButton.hidden = !me.technique || me.dead;
    this.petButton.hidden = !me.pet || me.dead;
    this.text('pet', me.pet ? `${petDesign(me.pet.kind).name}, ${PET_STAGES[me.pet.level - 1]}${me.pet.out ? '' : ', đang cất'}` : 'Chưa nuôi');
    this.text('outfit', GEAR_SLOTS.flatMap(({ id }) => me.outfit[id] ?? []).map((id) => itemById(id).name).join(', ') || 'Chưa mặc gì');
    this.text('attack', number(me.attackPower, 1));
    this.text('element', this.describeElement(me));
    this.text('energy-text', stage.sense ? `${number(sense.energy)} / ${MAX_ENERGY}` : 'Chưa có');
    this.text('progress-text', me.peaked ? 'Đã tới đỉnh của bản này' : `${number(me.progress)} / ${number(stage.need)}`);
    this.text('pace', this.describePace(me));
    this.text('natal', this.describeNatal(me));
    this.text('bone', stats.bone);
    this.text('wit', stats.wit);
    this.text('soul', stats.soul);
    this.text('agility', stats.agility);
    this.text('range', `nhìn xa ${number(sense.range / 8)} mét`);
    this.text('state', this.describeState(me));
  }

  /** Không nói còn bao nhiêu nơi, để người chơi tự tìm. */
  private describeFortunes({ fortunes }: Cultivator): string {
    const count = Object.keys(fortunes.done).length;
    const steles = stelesRead(fortunes);
    return [count ? `Đã hưởng ${count} nơi` : 'Chưa gặp', steles && `${steles} bia cổ, mọi lần đột phá +${steles * STELE.odds}%`, fortunes.blessed && `được phù hộ, lần đột phá tới +${HONOUR.odds}%`].filter(Boolean).join('; ');
  }

  private describeElement({ strikeElement, cycling }: Cultivator): string {
    if (!strikeElement) return 'Không có, khảm thú hồn vào pháp bảo thì có';
    const { name, beats } = elementById(strikeElement);
    return `${name}, đánh hệ ${elementById(beats).name} mạnh thêm ${number(OVERCOME * 100)}%${cycling ? `. Ngũ Hành Luân Chuyển: sức đánh +${number(CYCLE.attack * 100)}%, sát thương phải chịu −${number(CYCLE.armor * 100)}%` : ''}`;
  }

  private describeNatal({ natal, qi, stage }: Cultivator): string {
    if (!natal) return stage.level >= CORE_LEVEL ? 'Chưa luyện, mở Túi đồ (L), bấm Luyện đan' : 'Cần Kim Đan';
    const level = natalLevel(natal);
    const mark = NURTURE_MARKS[level - 1];
    const next = mark === undefined ? 'đã tới đỉnh' : qi > 0 ? `thiền ở đây ${describeDays((mark - natal.nurture) / qi)} nữa lên cấp` : 'ở đây không có linh khí để ôn dưỡng';
    return `${itemById(natal.id).name} cấp ${level}, ${next}`;
  }

  private describePace(me: Cultivator): string {
    if (!me.technique) return 'Chưa biết cách tu luyện';
    if (me.gate) return me.gate === 'soul' && me.nurturing ? 'Tu vi đã đầy, chỉ còn ôn dưỡng bản mệnh' : 'Đã chạm bình cảnh, phải đột phá';
    if (me.peaked) return me.nurturing ? 'Ôn dưỡng pháp bảo bản mệnh' : 'Chưa thể tiến thêm';
    if (!me.gainPerDay) return 'Không tu luyện được ở đây';
    return `${number(me.gainPerDay, 1)} mỗi ngày, còn ${describeDays((me.stage.need - me.progress) / me.gainPerDay)}${me.guided ? `, có tâm đắc đời trước giúp tới ${me.lore!.name}` : ''}`;
  }

  private describeState(me: Cultivator): string {
    if (me.fleeing) return 'Mất thân xác, nguyên anh đang tìm chỗ nương thân';
    if (me.dead) return 'Đã toạ hoá';
    const states = [
      me.meditating && 'Đang thiền định',
      me.guarding && 'Đang phòng thủ',
      me.feigning && 'Đang giả chết',
      me.venom > 0 && 'Trúng độc',
      me.numbed > 0 && 'Rét cóng, chậm chân',
      me.brew && 'Đang luyện đan',
      me.forge && 'Đang luyện pháp bảo',
      me.trial && 'Đang đột phá',
      me.seal && 'Đang phá cấm chế',
      me.pondering !== undefined && 'Đang tham ngộ bia cổ',
      me.spirit && 'Nguyên anh đang xuất khiếu',
      me.boosts['qi-pill'] && `Tụ Khí Đan còn ${describeDays(me.boosts['qi-pill'].left)} thiền`,
      me.boosts['sense-pill'] && `Dưỡng Thần Đan còn ${Math.ceil(me.boosts['sense-pill'].left)} giây`,
      me.boosts['rage-pill'] && `Cuồng Huyết Đan còn ${Math.ceil(me.boosts['rage-pill'].left)} giây`,
      me.boosts['iron-pill'] && `Kim Cương Đan còn ${Math.ceil(me.boosts['iron-pill'].left)} giây`,
      me.hiding && 'Đang liễm tức',
      me.flying && (me.soaring ? 'Đang ngự không' : 'Đang phi hành'),
      me.sense.waving && 'Đang quét thần thức',
      me.sense.blocked === 'exhausted' && 'Thần thức cạn',
      me.health < me.maxHealth * 0.5 && 'Bị thương',
      me.lifespan - me.age < 10 && 'Thọ nguyên sắp cạn',
    ].filter((s) => typeof s === 'string');
    return states.join(', ') || 'Bình thường';
  }

  /** Chỉ đụng tới trang khi giá trị thật sự đổi. */
  private text(key: string, value: string | number): void {
    if (this.shown.get(key) === value) return;
    this.shown.set(key, value);
    for (const el of this.fields.get(key) ?? []) el.textContent = String(value);
  }

  private meter(key: string, value: number, max: number): void {
    const percent = max ? Math.round((value / max) * 1000) / 10 : 0;
    if (this.shown.get(key) === percent) return;
    this.shown.set(key, percent);
    for (const el of this.fields.get(key) ?? []) {
      el.style.setProperty('--fill', `${percent}%`);
      el.setAttribute('aria-valuenow', String(Math.round(percent)));
    }
  }
}
