/** Sương mù che nơi chưa khám phá: mây trôi vẽ bằng shader, hình dạng lấy từ Exploration. */
import { Mesh, MeshGeometry, Shader, Texture, UniformGroup } from 'pixi.js';
import { FOG_CELL, type Exploration } from '../sim/exploration.ts';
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
  alpha = floor(alpha * 6.0 + 0.5) / 6.0;
  float tone = floor(cloud * 7.0) / 6.0;
  tone = mix(0.5 + (tone - 0.5) * 0.35, tone, uDetail);
  vec3 color = mix(vec3(0.27, 0.34, 0.45), vec3(0.62, 0.70, 0.79), tone);
  finalColor = vec4(color * alpha, alpha);
}`;

/** Màu trung bình của mây, dùng cho bản đồ nhỏ. */
const FLAT_COLOR = [113, 133, 158];

export class Fog {
  readonly mesh: Mesh<MeshGeometry, Shader>;
  /** Mỗi pixel là một ô sương; độ đục là phần còn bị che. */
  readonly canvas = document.createElement('canvas');

  private readonly exploration: Exploration;
  private readonly texture: Texture;
  private readonly uniforms = new UniformGroup({
    uTime: { value: 0, type: 'f32' },
    uDetail: { value: 1, type: 'f32' },
  });
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private drawn = -1;

  constructor(exploration: Exploration) {
    this.exploration = exploration;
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
    this.uniforms.uniforms.uDetail = Math.max(0, Math.min(1, (camera.zoom - 0.15) / 0.5));
    if (this.drawn === this.exploration.version) return;
    this.drawn = this.exploration.version;
    const { clarity, cols, rows } = this.exploration;
    const image = new ImageData(cols, rows);
    for (let p = 0; p < clarity.length; p++) {
      image.data.set(FLAT_COLOR, p * 4);
      image.data[p * 4 + 3] = 255 - clarity[p];
    }
    this.canvas.getContext('2d')!.putImageData(image, 0, 0);
    this.texture.source.update();
  }
}
