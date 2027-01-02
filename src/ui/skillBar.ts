/** Thanh kỹ năng ở cuối màn hình. Ô còn khoá vẫn bấm được để biết khi nào mở. */
import type { Combat } from '../sim/combat.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import type { ArtSlot } from '../sim/combat.ts';
import { canBreak, isAway, isGrounded, lockReason, manaCost, moveOf, SKILLS, type Skill, type SkillId } from '../sim/skills.ts';
import { element } from './hud.ts';
import { ICONS, pixelCanvas, type IconId } from './skillIcons.ts';

/** Các nhóm ô, theo thứ tự trên thanh; phím của mỗi nhóm nằm cạnh nhau trên bàn phím. */
const GROUPS = ['Đánh đỡ', 'Ra đòn', 'Di chuyển', 'Tĩnh tu', 'Thần thức'] as const;
const GROUP_OF: Record<SkillId, (typeof GROUPS)[number]> = {
  attack: 'Đánh đỡ', guard: 'Đánh đỡ', jump: 'Đánh đỡ',
  art1: 'Ra đòn', art2: 'Ra đòn', art3: 'Ra đòn', strike: 'Ra đòn',
  fly: 'Di chuyển', blink: 'Di chuyển',
  meditate: 'Tĩnh tu', hide: 'Tĩnh tu',
  scan: 'Thần thức', press: 'Thần thức', soul: 'Thần thức',
};

interface Slot {
  skill: Skill;
  button: HTMLButtonElement;
  label: HTMLElement;
  icon: IconId | undefined;
}

export class SkillBar {
  private readonly slots: Slot[];

  /** Kỹ năng giữ có cách bấm riêng nên không gọi onUse. */
  constructor(onUse: (id: SkillId) => void) {
    this.slots = SKILLS.map((skill) => {
      const button = document.createElement('button');
      button.className = 'skill';
      button.id = `skill-${skill.id}`;
      const label = document.createElement('span');
      const badge = document.createElement('kbd');
      badge.textContent = skill.key;
      badge.ariaHidden = 'true';
      button.append(document.createElement('canvas'), label, badge);
      if (!skill.hold) {
        button.addEventListener('click', (e) => {
          onUse(skill.id);
          // Bấm bằng chuột xong thì trả phím Space về cho bản đồ.
          if (e.detail) button.blur();
        });
      }
      return { skill, button, label, icon: undefined };
    });
    element('#skills').append(
      ...GROUPS.map((name) => {
        const box = document.createElement('div');
        box.className = 'skill-group';
        box.role = 'group';
        box.ariaLabel = name;
        box.append(...this.slots.filter((s) => GROUP_OF[s.skill.id] === name).map((s) => s.button));
        return box;
      }),
    );
  }

  button(id: SkillId): HTMLButtonElement {
    return this.slots.find((s) => s.skill.id === id)!.button;
  }

  update(me: Cultivator, combat: Combat): void {
    const active: Partial<Record<SkillId, boolean>> = {
      attack: me.body.swinging > 0,
      guard: me.guarding,
      jump: me.body.lift > 0,
      meditate: me.meditating || me.trial !== undefined,
      hide: me.hiding,
      fly: me.flying,
      strike: combat.striking,
      scan: me.sense.waving,
      soul: me.spirit !== undefined,
      press: combat.burdens.size > 0,
    };
    /** Kỹ năng công pháp nào đang có tác dụng, dù nằm ở phím nào. */
    const running: Partial<Record<string, boolean>> = { flames: combat.flames > 0, decoy: combat.decoy !== undefined, feign: me.feigning, flurry: combat.flurry !== undefined, recoil: combat.recoil !== undefined, ignite: me.burning > 0, puppet: combat.puppet !== undefined, colossus: combat.colossus !== undefined, nirvana: me.nirvana > 0 };
    for (const slot of this.slots) {
      const { skill, button, label } = slot;
      const art = moveOf(skill.id, me);
      const locked = lockReason(skill.id, me);
      const awakening = skill.id === 'meditate' && me.technique && !me.stage.level;
      const breaking = skill.id === 'meditate' && canBreak(me);
      const name = breaking ? 'Đột phá' : awakening ? 'Dẫn khí' : (art?.name ?? skill.name);
      const icon: IconId = locked ? 'locked' : breaking ? 'breakthrough' : (art?.id ?? (skill.id as IconId));
      if (label.textContent !== name) {
        label.textContent = name;
        button.title = `${art?.description ?? skill.description} (phím ${skill.key})`;
      }
      if (slot.icon !== icon) {
        slot.icon = icon;
        button.querySelector('canvas')!.replaceWith(pixelCanvas(ICONS[icon].rows, ICONS[icon].colors));
        button.classList.toggle('locked', icon === 'locked');
        // Tên dài xuống hai dòng thì thu hình lại cho vừa nút.
        button.classList.toggle('long', label.textContent!.length > 12);
      }
      const usable = !locked && !isGrounded(skill.id, me) && !isAway(skill.id, me) && !(skill.id === 'soul' && !me.spirit && me.soulBlock) && !(skill.id === 'scan' && !me.sense.ready) && !(art && me.mana < manaCost(art, me)) && !(art && 'sense' in art && art.sense && me.sense.energy < art.sense);
      this.set(button, 'aria-pressed', String(active[skill.id] ?? (art && (running[art.id] || combat.secret.isRunning(art.id))) ?? false));
      this.set(button, 'aria-disabled', String(!usable));
      // Đổi pháp bảo giữa chừng thì số giây còn lại có thể dài hơn lượt hồi của món mới.
      const wait = art ? Math.min(100, Math.ceil((combat.cooldowns[skill.id as ArtSlot] / art.cooldown) * 100)) : 0;
      if (button.style.getPropertyValue('--wait') !== `${wait}%`) button.style.setProperty('--wait', `${wait}%`);
    }
  }

  private set(el: HTMLElement, name: string, value: string): void {
    if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  }
}
