/** Cột chỉ đường chỉ tới đâu: mỗi cột đứng cạnh một con đường lớn, hai tấm ván trỏ về hai nơi ở hai đầu đường. */
import type { Site } from './map.ts';

type Point = { x: number; y: number };

export interface Arm {
  site: Site;
  /** Hướng phải đi từ chỗ cột, tính theo khúc đường trước mặt. */
  arrow: string;
  /** Quãng đường tới đó, bằng mét. */
  metres: number;
}

export interface Signpost extends Point {
  arms: Arm[];
}

const ARROWS = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
/** Nhìn tới trước chừng này pixel để biết đường đi về hướng nào. */
const AHEAD = 260;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function signpostsOf(posts: readonly Point[], routes: readonly (readonly Point[])[], sites: readonly Site[]): Signpost[] {
  return posts.map((post) => {
    const spots = routes.map((route) => ({ route, at: route.reduce((best, p, i) => (apart(p, post) < apart(route[best], post) ? i : best), 0) }));
    const { route, at } = spots.reduce((a, b) => (apart(b.route[b.at], post) < apart(a.route[a.at], post) ? b : a));
    const arms = [route.slice(0, at + 1).reverse(), route.slice(at)].map((way): Arm => {
      const end = way.at(-1)!;
      const site = sites.reduce((a, b) => (apart(b, end) < apart(a, end) ? b : a));
      const length = way.reduce((sum, p, i) => sum + (i ? apart(way[i - 1], p) : 0), apart(end, site));
      const ahead = way.find((p) => apart(p, post) > AHEAD) ?? site;
      const turn = Math.round(Math.atan2(ahead.y - post.y, ahead.x - post.x) / (Math.PI / 4));
      return { site, arrow: ARROWS[(turn + 8) % 8], metres: Math.max(10, length < 1600 ? Math.round(length / 80) * 10 : Math.round(length / 400) * 50) };
    });
    return { x: post.x, y: post.y, arms };
  });
}
