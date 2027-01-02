/** Nhớ người chơi bật hay tắt tiếng, to nhỏ ra sao. Theo từng trình duyệt, không nằm trong bản lưu nhân vật. */
const KEY = 'your-pixel-world.sound';

/** Ba loại tiếng chỉnh riêng được. */
export const CHANNELS = ['effects', 'places', 'music'] as const;
export type Channel = (typeof CHANNELS)[number];

export interface SoundSettings extends Record<Channel, number> {
  on: boolean;
}

export const DEFAULT_SOUND: SoundSettings = { on: true, effects: 80, places: 70, music: 70 };

/** Bản cất bị hỏng hay thiếu chỗ nào thì chỗ đó lấy mức mặc định. */
export function parseSound(text: string | null): SoundSettings {
  const settings = { ...DEFAULT_SOUND };
  try {
    const kept: unknown = JSON.parse(text ?? 'null');
    if (typeof kept !== 'object' || kept === null) return settings;
    const { on, ...levels } = kept as Partial<Record<keyof SoundSettings, unknown>>;
    if (typeof on === 'boolean') settings.on = on;
    for (const channel of CHANNELS) {
      const level = levels[channel];
      if (typeof level === 'number' && level >= 0 && level <= 100) settings[channel] = level;
    }
  } catch {
    // Không đọc được thì dùng mức mặc định.
  }
  return settings;
}

export function readSound(): SoundSettings {
  try {
    return parseSound(localStorage.getItem(KEY));
  } catch {
    return { ...DEFAULT_SOUND };
  }
}

export function rememberSound(settings: SoundSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Không nhớ được thì lần sau mở game lại về mức mặc định.
  }
}
