/**
 * Shader vẽ một ô mặt đất: nước lăn tăn, cây lay, linh khí bay, và ánh sáng ngày đêm.
 * Mọi thứ tính theo pixel thế giới nên ô ghép lại không lộ viền.
 */
import { MeshGeometry, Shader, UniformGroup, type TextureSource } from 'pixi.js';
import { CHUNK } from './chunkPlan.ts';
import { LAMP_LIVE, LAVA_LIVE, RIVER_LIVE, SEA_LIVE, SPIRIT_LIVE, SWAY_MAX } from './detail/live.ts';

const VERTEX = `#version 300 es
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  vUV = aUV;
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uPicture;
uniform vec2 uOrigin;
uniform float uTime;
uniform float uLamps;
uniform vec3 uLight;

const float SIZE = ${CHUNK.toFixed(1)};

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
int liveAt(ivec2 t) {
  return int(texelFetch(uPicture, t, 0).a * 255.0 + 0.5);
}
void main() {
  ivec2 t = ivec2(min(vUV * SIZE, SIZE - 0.01));
  vec2 w = uOrigin + vec2(t);
  int live = liveAt(t);
  vec3 color = texture(uPicture, vUV).rgb;

  // Gió: từng cụm lá 2×2 nhích sang một pixel, ngọn cây cao thì hai. Gốc cây đứng yên.
  float gust = sin(uTime * 1.1 + w.x * 0.018 + w.y * 0.011) * 0.6 + sin(uTime * 2.3 + w.x * 0.05 - w.y * 0.031) * 0.4;
  float leaf = hash(ivec2(w) / 2) * 0.35;
  for (int reach = 2; reach >= 1; reach--) {
    if (abs(gust) < (reach == 2 ? 0.62 : 0.24) + leaf) continue;
    ivec2 from = t - ivec2(gust > 0.0 ? reach : -reach, 0);
    if (from.x < 0 || from.x >= int(SIZE)) continue;
    int source = liveAt(from);
    if (source > ${SWAY_MAX} || source < (reach == 2 ? 48 : 14)) continue;
    live = source;
    color = texture(uPicture, vUV + vec2(from - t) / SIZE).rgb;
    break;
  }

  vec3 glow = vec3(0.0);
  vec3 light = uLight;
  if (live >= ${RIVER_LIVE} && live <= ${SEA_LIVE + 6}) {
    bool sea = live >= ${SEA_LIVE};
    int shore = live - (sea ? ${SEA_LIVE} : ${RIVER_LIVE});
    float tone = 0.0;
    if (sea) {
      if (noise(vec2(w.x / 15.0 + uTime * 0.22, w.y / 4.0 - uTime * 0.16)) > 0.72) tone = 9.0;
      if (noise(vec2(w.x / 6.0 - uTime * 0.4, w.y / 2.5 + uTime * 0.3)) > 0.93) tone = 30.0;
    } else {
      if (noise(vec2(w.x / 5.0 + 7.0, w.y / 9.0 - uTime * 0.9)) > 0.68) tone = 18.0;
      if (noise(vec2(w.x / 3.0, w.y / 5.0 - uTime * 1.5)) > 0.92) tone = 38.0;
    }
    if (shore > 0) {
      // Bọt sóng dâng lên rồi rút xuống, mỗi quãng bờ một nhịp.
      float surge = 0.5 + 0.5 * sin(uTime * 0.9 + noise(w / 70.0) * 12.0);
      float foam = noise(w / 6.0);
      if (shore == 1) tone = 40.0 + 14.0 * surge;
      else if (shore <= 3 && foam > 0.68 - 0.36 * surge) tone += 26.0;
      else if (shore > 3 && foam > 0.92 - 0.34 * surge) tone += 14.0;
    }
    color += tone / 255.0;
  } else if (live == ${LAVA_LIVE}) {
    light = mix(light, vec3(1.0), 0.85);
    color *= 0.92 + 0.2 * noise(w / 11.0 + vec2(uTime * 0.35, -uTime * 0.2));
  } else if (live == ${LAMP_LIVE}) {
    light = mix(light, vec3(1.08, 1.02, 0.94), uLamps);
  } else if (live == ${SPIRIT_LIVE}) {
    // Mỗi ô lưới có thể có một đốm linh khí bay lên rồi tan.
    vec2 cell = floor(w / vec2(28.0, 46.0));
    float seed = hash(ivec2(cell));
    if (seed < 0.5) {
      float place = hash(ivec2(cell) + 71);
      float life = fract(uTime * (0.1 + 0.08 * place) + seed * 17.0);
      vec2 mote = cell * vec2(28.0, 46.0) + vec2(6.0 + 15.0 * place + 2.5 * sin(uTime * 1.4 + seed * 40.0), 43.0 - 40.0 * life);
      vec2 away = abs(w - floor(mote));
      float near = away.x + away.y;
      if (near < 1.5) glow = vec3(0.62, 1.0, 0.86) * sin(life * 3.1416) * (near < 0.5 ? 0.95 : 0.4);
    }
  }
  color *= light;
  finalColor = vec4(color + glow * (1.0 - color), 1.0);
}`;

/** Dùng chung cho mọi ô; đổi một chỗ là cả mặt đất đổi theo. */
export const airUniforms = () =>
  new UniformGroup({
    uTime: { value: 0, type: 'f32' },
    uLamps: { value: 0, type: 'f32' },
    uLight: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' },
  });
export type AirUniforms = ReturnType<typeof airUniforms>;

export const chunkGeometry = () =>
  new MeshGeometry({
    positions: new Float32Array([0, 0, CHUNK, 0, CHUNK, CHUNK, 0, CHUNK]),
    uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  });

export const chunkShader = (picture: TextureSource, origin: [number, number], air: AirUniforms) =>
  Shader.from({
    gl: { vertex: VERTEX, fragment: FRAGMENT },
    resources: {
      air,
      place: new UniformGroup({ uOrigin: { value: new Float32Array(origin), type: 'vec2<f32>' } }),
      uPicture: picture,
      uPictureSampler: picture.style,
    },
  });
