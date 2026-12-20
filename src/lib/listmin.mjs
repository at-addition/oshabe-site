// カテゴリの一覧を入口として扱う本数の下限（2026-12-20）。使い方は src/lib/themes.ts の MIN_LIST の注釈
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SHOW_OLD } from './oldposts.mjs';

export const MIN_LIST = 3;

/**
 * サイトに出す記事（src/lib/posts.ts の getPosts と同じ条件: 昔の記事は SHOW_OLD のときだけ、hidden: true は出さない）の
 * カテゴリごとの本数。astro.config.mjs は astro:content を使えないので、記事の .md の front matter を直に読む（2026-12-20）
 * @param {string} dir 記事のフォルダ（src/content/posts）
 * @returns {Map<string, number>}
 */
export function countCats(dir) {
  const n = new Map();
  for (const f of readdirSync(dir, { recursive: true })) {
    if (!String(f).endsWith('.md')) continue;
    const fm = readFileSync(join(dir, String(f)), 'utf-8').split(/^---\s*$/m)[1] ?? '';
    if (/^hidden:\s*true\s*$/m.test(fm)) continue;
    if (!SHOW_OLD && /^original:/m.test(fm)) continue;
    const m = fm.match(/^categories:\s*(\[.*\])\s*$/m);
    for (const c of m ? JSON.parse(m[1]) : []) n.set(c, (n.get(c) ?? 0) + 1);
  }
  return n;
}
