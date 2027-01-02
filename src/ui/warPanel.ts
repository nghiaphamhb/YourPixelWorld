/** Hai thứ luôn hiện khi có việc tông môn: thẻ nhắc việc dưới thẻ nhân vật, và thanh thế trận ở đầu màn hình lúc đại chiến. */
import type { Battle } from '../sim/battle.ts';
import { element } from './hud.ts';

const write = (to: HTMLElement, text: string) => {
  if (to.textContent !== text) to.textContent = text;
};
/** Phải bấm hai lần trong chừng này mili giây. */
const SURE_MS = 4000;

/** Việc đang nhắc: tên, tình hình, chữ trên nút. sure là phải bấm hai lần. */
export interface Reminder {
  title: string;
  text: string;
  action: string;
  sure?: boolean;
  alert?: boolean;
  act(): void;
}

export class WarPanel {
  private readonly card = element('#duty');
  private readonly cardTitle = element('#duty b');
  private readonly cardText = element('#duty span');
  private readonly cardButton = element<HTMLButtonElement>('#duty button');
  private readonly bar = element('#war');
  private readonly title = element('#war b');
  private readonly meter = element('#war .meter');
  private readonly status = element('#war small');
  private readonly quit = element<HTMLButtonElement>('#war-leave');
  private reminder: Reminder | undefined;
  private sure = 0;
  private quitting = 0;

  constructor(onRetreat: () => void) {
    this.cardButton.addEventListener('click', () => {
      const { reminder } = this;
      if (!reminder) return;
      if (reminder.sure && performance.now() > this.sure) {
        this.sure = performance.now() + SURE_MS;
        return;
      }
      this.sure = 0;
      reminder.act();
    });
    this.quit.addEventListener('click', () => {
      if (performance.now() > this.quitting) {
        this.quitting = performance.now() + SURE_MS;
        return;
      }
      this.quitting = 0;
      onRetreat();
    });
  }

  update(reminder: Reminder | undefined, battle: Battle | undefined): void {
    this.reminder = reminder;
    this.card.hidden = !reminder;
    if (reminder) {
      write(this.cardTitle, `${reminder.title}: `);
      write(this.cardText, reminder.text);
      write(this.cardButton, reminder.sure && performance.now() < this.sure ? 'Bỏ thật?' : reminder.action);
      this.card.classList.toggle('alert', reminder.alert === true);
    }
    this.bar.hidden = !battle;
    if (battle) this.draw(battle);
  }

  private draw(battle: Battle): void {
    const { stage, chief, defending } = battle;
    const [ours, theirs] = [battle.standing('ours').length, battle.standing('theirs').length];
    const walls = battle.pillars.reduce((sum, p) => sum + Math.max(0, p.health) / p.maxHealth, 0) / battle.pillars.length;
    const fill = stage === 'duel' ? (chief?.vigor ?? 0) : stage === 'melee' ? ours / Math.max(1, ours + theirs) : walls;
    const titles = {
      muster: 'Hai bên đang dàn quân', pillars: defending ? `Giữ trụ hộ sơn, còn ${battle.pillarsLeft}/${battle.pillars.length}` : `Phá trụ huyết trận, còn ${battle.pillarsLeft}/${battle.pillars.length}`,
      melee: 'Giáp lá cà', duel: chief?.name ?? '', over: battle.won ? 'Đại thắng!' : 'Thua trận',
    };
    write(this.title, titles[stage]);
    write(this.status, stage === 'muster' ? 'Đứng cạnh đồng môn mà chờ lệnh' : stage === 'over' ? 'Sắp về lại chỗ cũ' : stage === 'duel' ? `Hạ kẻ này là thắng. Phe ta còn ${ours} người` : `Phe ta ${ours}, phe địch ${theirs}${stage === 'pillars' && battle.remaining ? `, còn ${Math.ceil(battle.remaining)} giây` : ''}`);
    this.meter.style.setProperty('--fill', `${Math.round(Math.max(0, fill) * 100)}%`);
    this.bar.classList.toggle('foe', stage === 'duel' || (stage === 'pillars' && !defending));
    this.quit.hidden = stage === 'over';
    write(this.quit, performance.now() < this.quitting ? 'Rút thật?' : 'Rút lui');
  }
}
