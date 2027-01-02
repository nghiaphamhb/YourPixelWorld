/**
 * Ba mức nhìn, vẽ bằng một shader phủ lên bản đồ:
 *  - chưa khám phá: mây dày, hình dạng lấy từ Exploration
 *  - đã khám phá nhưng ngoài thần thức: tối kín, không thấy địa hình hay người; thu nhỏ làm bản đồ thì chỉ tối mờ, thấy lại địa hình
 *  - trong thần thức: để nguyên
 */
import { Mesh, MeshGeometry, Shader, Texture, UniformGroup } from 'pixi.js';
import { FOG_CELL, type Exploration } from '../sim/exploration.ts';
import { fadeOf, type SpiritSense } from '../sim/spiritSense.ts';
import type { Camera } from './camera.ts';
import { chartness } from './siteMarks.ts';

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
/** Phần bóng tối được vén lên ở nơi đã khám phá, lúc thu nhỏ làm bản đồ. */
uniform float uMemory;
uniform vec2 uEye;
/** x: bán kính vòng nhìn, y: đầu sóng thần thức, z và w: bề rộng dải mờ của hai thứ đó. */
uniform vec4 uReach;
/** x: sóng còn sáng mấy phần, y: quầng sáng ở đầu sóng. */
uniform vec2 uWave;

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
  if (uReach.y > 0.0) {
    float swept = uWave.x * clamp((uReach.y - reach) / uReach.w, 0.0, 1.0);
    seen = max(seen, swept);
    // Ô sương thô hơn đầu sóng, nên vén thêm mây ở đúng chỗ đang nhìn thấy.
    alpha *= 1.0 - swept;
    // Đầu sóng là một vòng sáng, phía sau còn vài gợn mờ dần.
    float behind = uReach.y - reach;
    float rim = exp(-abs(behind) / 16.0) * 0.6 + (behind > 0.0 ? smoothstep(0.7, 1.0, cos(behind / 60.0 * 6.2832)) * exp(-behind / 110.0) * 0.3 : 0.0);
    glow = floor(rim * uWave.y * 12.0 + 0.5) / 12.0;
  }
  alpha = floor(alpha * 6.0 + 0.5) / 6.0;
  float dim = floor((1.0 - seen) * 12.0 + 0.5) / 12.0 * (1.0 - uMemory);
  // Chồng ba lớp: bóng tối, mây, rồi ánh thần thức trên cùng.
  vec4 result = vec4(vec3(0.03, 0.045, 0.08) * dim, dim);
  result = vec4(color * alpha, alpha) + result * (1.0 - alpha);
  finalColor = vec4(vec3(0.55, 0.95, 0.88) * glow, glow) + result * (1.0 - glow);
}`;

/** Thu nhỏ hẳn thì nơi đã khám phá sáng lại chừng này, vẫn tối hơn chỗ đang nhìn thấy. */
const REMEMBERED = 0.65;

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
    uMemory: { value: 0, type: 'f32' },
    uEye: { value: new Float32Array(2), type: 'vec2<f32>' },
    uReach: { value: new Float32Array(4), type: 'vec4<f32>' },
    uWave: { value: new Float32Array(2), type: 'vec2<f32>' },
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
    if (!this.still.matches) this.uniforms.uniforms.uTime += seconds;
  }

  update(camera: Camera): void {
    // Nhìn từ xa thì bỏ gợn mây nhỏ, nếu không chúng thành hạt nhiễu.
    const { uniforms } = this.uniforms;
    const { front, light, range } = this.sense;
    uniforms.uEye.set([this.eye.x, this.eye.y]);
    uniforms.uReach.set([range, front, fadeOf(range), Math.max(1, fadeOf(front))]);
    uniforms.uWave.set([light, this.still.matches ? 0 : light]);
    uniforms.uDetail = Math.max(0, Math.min(1, (camera.zoom - 0.15) / 0.5));
    uniforms.uMemory = chartness(camera.zoom) * REMEMBERED;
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
