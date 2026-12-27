/**
 * Ba mức nhìn, vẽ bằng một shader phủ lên bản đồ:
 *  - chưa khám phá: mây dày, hình dạng lấy từ Exploration
 *  - đã khám phá nhưng ngoài thần thức: tối kín, không thấy địa hình hay người
 *  - trong thần thức: để nguyên
 */
import { Mesh, MeshGeometry, Shader, Texture, UniformGroup } from 'pixi.js';
import { FOG_CELL, type Exploration } from '../sim/exploration.ts';
import { FAN_ANGLE, FAN_EDGE, fadeOf, SIDE_WAVE, TIP_WAVE, type SpiritSense } from '../sim/spiritSense.ts';
import type { Camera } from './camera.ts';

const VERTEX = `#version 300 es
in vec2 aPosition;
in vec2 aUV;
out vec2 vWorld;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  vWorld = aPosition;
  vUV = aUV;
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
in vec2 vWorld;
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uMask;
uniform float uTime;
uniform float uDetail;
uniform vec2 uEye;
/** x: bán kính vòng tròn, y: tầm xa cánh quạt, z và w: bề rộng dải mờ của hai thứ đó. */
uniform vec4 uReach;
uniform vec2 uAim;
uniform float uFocus;
uniform float uPhase;

const float HALF_FAN = ${(FAN_ANGLE / 2).toFixed(6)};
const float FAN_EDGE = ${FAN_EDGE.toFixed(1)};
const float SIDE_WAVE = ${SIDE_WAVE.toFixed(4)};
const float TIP_WAVE = ${TIP_WAVE.toFixed(4)};

float hash(ivec2 p) {
  uint h = uint(p.x) * 374761393u ^ uint(p.y) * 668265263u;
  h = (h ^ (h >> 13)) * 1274126177u;
  return float((h ^ (h >> 16)) & 65535u) / 65535.0;
}
float noise(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + ivec2(1, 0)), f.x), mix(hash(i + ivec2(0, 1)), hash(i + ivec2(1, 1)), f.x), f.y);
}
void main() {
  // Mây cũng có pixel như bản đồ, mỗi hạt 2×2.
  vec2 p = floor(vWorld / 2.0) * 2.0;
  vec2 drift = vec2(uTime * 7.0, uTime * 2.0);
  float broad = noise((p + drift) / 640.0) * 0.6 + noise((p - drift) / 270.0 + 40.0) * 0.4;
  float fine = noise((p + drift * 1.6) / vec2(110.0, 70.0)) * 0.6 + noise((p + drift * 2.2) / vec2(42.0, 28.0) + 9.0) * 0.4;
  float cloud = mix(broad, broad * 0.4 + fine * 0.6, uDetail);
  // Mask lưu phần còn bị che; 1.0 là che kín.
  float hidden = texture(uMask, vUV).a;
  float alpha = smoothstep(0.32, 0.68, hidden + (cloud - 0.5) * 0.55);
  if (hidden > 0.995) alpha = 1.0;
  if (hidden < 0.005) alpha = 0.0;
  float tone = floor(cloud * 7.0) / 6.0;
  tone = mix(0.5 + (tone - 0.5) * 0.35, tone, uDetail);
  vec3 color = mix(vec3(0.10, 0.13, 0.20), vec3(0.25, 0.30, 0.40), tone);

  // Cùng công thức với SpiritSense.clarityAt.
  vec2 away = p - uEye;
  float reach = length(away);
  float seen = clamp((uReach.x - reach) / uReach.z, 0.0, 1.0);
  float glow = 0.0;
  if (uReach.y > 0.0 && reach > 0.0 && reach < uReach.y * 1.1) {
    float off = atan(uAim.x * away.y - uAim.y * away.x, dot(away, uAim));
    float across = off / HALF_FAN;
    float along = reach / uReach.y;
    float hand = sign(off);
    float sideWave = 0.6 * sin(along * 17.0 - uPhase * 2.2 + hand * 1.3) + 0.4 * sin(along * 31.0 + uPhase * 1.5 + hand * 2.6);
    float tipWave = 0.6 * sin(across * 7.0 + uPhase * 1.7) + 0.4 * sin(across * 13.0 - uPhase * 2.3);
    float side = reach * (HALF_FAN - abs(off)) + uReach.y * SIDE_WAVE * min(1.0, along * 3.0) * sideWave;
    float tip = uReach.y * (1.0 + TIP_WAVE * tipWave) - reach;
    float fan = min(clamp(tip / uReach.w, 0.0, 1.0), clamp(side / min(FAN_EDGE, reach * 0.25), 0.0, 1.0));
    seen = max(seen, fan);
    // Ô sương thô hơn gợn sóng, nên vén thêm mây ở đúng chỗ đang nhìn thấy.
    alpha *= 1.0 - fan;
    // Quầng sáng hai bên viền, mờ dần ra xa, và gợn sóng lan từ người ra.
    float ripple = smoothstep(0.9, 1.0, sin((reach + sideWave * 9.0) / 95.0 * 6.2832 - uPhase * 10.0)) * fan * 0.16;
    float edge = abs(min(side, tip));
    float halo = max(18.0, uReach.y * 0.022);
    float rim = (exp(-edge / halo * 2.5) * 0.45 + exp(-edge / halo * 0.8) * 0.15) * (1.0 - 0.65 * along) * smoothstep(12.0, 70.0, reach);
    glow = floor((ripple + rim) * uFocus * 12.0 + 0.5) / 12.0;
  }
  alpha = floor(alpha * 6.0 + 0.5) / 6.0;
  float dim = floor((1.0 - seen) * 12.0 + 0.5) / 12.0;
  // Chồng ba lớp: bóng tối, mây, rồi ánh thần thức trên cùng.
  vec4 result = vec4(vec3(0.03, 0.045, 0.08) * dim, dim);
  result = vec4(color * alpha, alpha) + result * (1.0 - alpha);
  finalColor = vec4(vec3(0.55, 0.95, 0.88) * glow, glow) + result * (1.0 - glow);
}`;

/** Màu trung bình của mây, dùng cho bản đồ nhỏ. */
const FLAT_COLOR = 45 | (55 << 8) | (77 << 16);

export class Fog {
  readonly mesh: Mesh<MeshGeometry, Shader>;
  /** Mỗi pixel là một ô sương; độ đục là phần còn bị che. */
  readonly canvas = document.createElement('canvas');

  private readonly exploration: Exploration;
  private readonly sense: SpiritSense;
  private readonly eye: { x: number; y: number };
  private readonly texture: Texture;
  private readonly uniforms = new UniformGroup({
    uTime: { value: 0, type: 'f32' },
    uDetail: { value: 1, type: 'f32' },
    uEye: { value: new Float32Array(2), type: 'vec2<f32>' },
    uReach: { value: new Float32Array(4), type: 'vec4<f32>' },
    uAim: { value: new Float32Array(2), type: 'vec2<f32>' },
    uFocus: { value: 0, type: 'f32' },
    uPhase: { value: 0, type: 'f32' },
  });
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private drawn = -1;

  /** eye là nơi người nhìn đang đứng, được đọc lại mỗi lần vẽ. */
  constructor(exploration: Exploration, sense: SpiritSense, eye: { x: number; y: number }) {
    this.exploration = exploration;
    this.sense = sense;
    this.eye = eye;
    this.canvas.width = exploration.cols;
    this.canvas.height = exploration.rows;
    this.texture = Texture.from(this.canvas);
    this.texture.source.scaleMode = 'linear';
    const w = exploration.cols * FOG_CELL;
    const h = exploration.rows * FOG_CELL;
    this.mesh = new Mesh({
      geometry: new MeshGeometry({
        positions: new Float32Array([0, 0, w, 0, w, h, 0, h]),
        uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
        indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
      }),
      shader: Shader.from({
        gl: { vertex: VERTEX, fragment: FRAGMENT },
        resources: { fog: this.uniforms, uMask: this.texture.source, uMaskSampler: this.texture.source.style },
      }),
    });
  }

  /** Gọi mỗi khung hình để mây trôi. */
  drift(seconds: number): void {
    this.sense.still = this.still.matches;
    if (!this.still.matches) this.uniforms.uniforms.uTime += seconds;
  }

  update(camera: Camera): void {
    // Nhìn từ xa thì bỏ gợn mây nhỏ, nếu không chúng thành hạt nhiễu.
    const { uniforms } = this.uniforms;
    const { angle, blend, fan, phase, radius } = this.sense;
    uniforms.uEye.set([this.eye.x, this.eye.y]);
    uniforms.uReach.set([radius, fan, fadeOf(radius), Math.max(1, fadeOf(fan))]);
    uniforms.uAim.set([Math.cos(angle), Math.sin(angle)]);
    uniforms.uFocus = blend;
    uniforms.uPhase = phase;
    uniforms.uDetail = Math.max(0, Math.min(1, (camera.zoom - 0.15) / 0.5));
    if (this.drawn === this.exploration.version) return;
    this.drawn = this.exploration.version;
    const { clarity, cols, rows } = this.exploration;
    const image = new ImageData(cols, rows);
    // Ghi mỗi pixel một số cho nhanh: thế giới có hơn nửa triệu ô sương.
    const pixels = new Uint32Array(image.data.buffer);
    for (let p = 0; p < clarity.length; p++) pixels[p] = FLAT_COLOR | ((255 - clarity[p]) << 24);
    this.canvas.getContext('2d')!.putImageData(image, 0, 0);
    this.texture.source.update();
  }
}
