/** Luồng nền tính tiếng, để màn hình không khựng. */
import type { Stereo } from './synth.ts';
import { melody, PLACES, VOICES, type PlaceId, type VoiceId } from './voices.ts';

export type SoundKey = VoiceId | PlaceId | 'melody';
export interface SoundReply {
  key: SoundKey;
  sound: Stereo;
}

const MAKERS: Record<SoundKey, () => Stereo> = { ...VOICES, ...PLACES, melody };

self.onmessage = ({ data: key }: MessageEvent<SoundKey>) => {
  const sound = MAKERS[key]();
  const reply: SoundReply = { key, sound };
  self.postMessage(reply, { transfer: sound.map((channel) => channel.buffer) });
};
