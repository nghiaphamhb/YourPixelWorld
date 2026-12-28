import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { unreadOf, type News } from '../src/storage/news.ts';

const news: News[] = JSON.parse(readFileSync('public/news.json', 'utf8'));

test('file thông báo đúng dạng, tin mới đứng đầu, không trùng mã', () => {
  expect(news.length).toBeGreaterThan(0);
  for (const { id, date, title, lines } of news) {
    expect(id).toMatch(/^[a-z0-9-]+$/);
    expect(new Date(date).toISOString().slice(0, 10), id).toBe(date);
    expect([title.trim().length > 0, lines.length > 0, lines.every((l) => l.trim())], id).toEqual([true, true, true]);
  }
  expect(new Set(news.map((n) => n.id)).size).toBe(news.length);
  const dates = news.map((n) => n.date);
  expect(dates).toEqual([...dates].sort().reverse());
});

test('chỉ những tin mới hơn tin đã đọc cuối cùng là chưa đọc; chưa đọc gì thì là tất cả', () => {
  const list = ['c', 'b', 'a'].map((id) => ({ id, date: '2026-12-29', title: id, lines: [id] }));
  const unread = (seen?: string) => unreadOf(list, seen).map((n) => n.id);
  expect([unread(), unread('a'), unread('b'), unread('c'), unread('tin đã gỡ')]).toEqual([['c', 'b', 'a'], ['c', 'b'], ['c'], [], ['c', 'b', 'a']]);
});
