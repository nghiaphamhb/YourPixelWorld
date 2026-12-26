/** Thanh kỹ năng ở cuối màn hình: kỹ năng ai cũng có, rồi các ô chờ công pháp. */
import type { Cultivator } from '../sim/cultivator.ts';
import { COMMON_SKILLS, TECHNIQUE_SLOTS, type SkillId } from '../sim/skills.ts';
import { element } from './hud.ts';
import { ICONS, pixelCanvas } from './skillIcons.ts';

export class SkillBar {
  private readonly buttons = new Map<SkillId, HTMLButtonElement>();

  /** Kỹ năng giữ (tập trung) có cách bấm riêng nên không gọi onUse. */
  constructor(onUse: (id: SkillId) => void) {
    const bar = element('#skills');
    for (const skill of COMMON_SKILLS) {
      const button = this.slot(skill.name, skill.key, skill.id);
      button.id = `skill-${skill.id}`;
      button.title = `${skill.description} (phím ${skill.key})`;
      if (skill.id !== 'focus') {
        button.addEventListener('click', (e) => {
          onUse(skill.id);
          // Bấm bằng chuột xong thì trả phím Space về cho bản đồ.
          if (e.detail) button.blur();
        });
      }
      this.buttons.set(skill.id, button);
      bar.append(button);
    }
    for (const key of TECHNIQUE_SLOTS) {
      const button = this.slot('Chưa có', key, 'locked');
      button.disabled = true;
      button.classList.add('locked');
      button.title = 'Ô dành cho kỹ năng của công pháp';
      bar.append(button);
    }
  }

  button(id: SkillId): HTMLButtonElement {
    return this.buttons.get(id)!;
  }

  update(me: Cultivator): void {
    // Không tắt hẳn nút, để bấm vào còn biết vì sao không dùng được.
    const show = (id: SkillId, on: boolean, usable: boolean) => {
      this.button(id).setAttribute('aria-pressed', String(on));
      this.button(id).setAttribute('aria-disabled', String(!usable));
    };
    show('focus', me.sense.focusing, !me.sense.blocked);
    show('meditate', me.meditating, me.meditating || !me.meditationBlock);
    show('hide', me.hiding, me.maxMana > 0);
  }

  private slot(name: string, key: string, icon: SkillId | 'locked'): HTMLButtonElement {
    const button = document.createElement('button');
    button.className = 'skill';
    const label = document.createElement('span');
    label.textContent = name;
    const badge = document.createElement('kbd');
    badge.textContent = key;
    badge.ariaHidden = 'true';
    button.append(pixelCanvas(ICONS[icon].rows, ICONS[icon].colors), label, badge);
    return button;
  }
}
