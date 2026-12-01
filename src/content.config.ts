import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// 昔の記事は scripts/import.py が手元の取り出し結果から書き出す。新しい記事は同じフォルダに手で足す。
// id はフォルダからのパスで、そのまま URL になる
const posts = defineCollection({
  loader: glob({
    base: './src/content/posts',
    pattern: '**/*.md',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      categories: z.array(z.string()).default([]),
      // 一覧のカードに出す画像。記事の .md から見た相対パス（無ければテーマの色の帯になる）
      cover: image().optional(),
      // カードは 4:3 に切り抜く。商品が真ん中に無い写真は、切り抜く位置を「横% 縦%」で書く（例: "50% 30%" は上寄り。無ければ真ん中）
      coverPosition: z.string().regex(/^\d{1,3}% \d{1,3}%$/).optional(),
      // 商品が小さく写っていて余白の多い写真は、カードでだけ拡大する倍率（例: 1.25。coverPosition の点を中心に寄る。2026-11-14）
      coverZoom: z.number().min(1).max(2).optional(),
      original: z.string().optional(),
      // 検索結果・共有・RSS に出す説明文。無ければ本文の書き出しから作る（2026-11-06）
      description: z.string().optional(),
      // 一時的に出さない新しい記事（2026-12-03 本人「ガチャの台紙と POP の写真を外し、薄くなりすぎる記事は非表示に」。AdSense の審査のため）。
      // true のあいだは一覧・記事ページ・サイトマップから外れる（src/lib/posts.ts）。URL の転送は astro.config.mjs。戻すときは行ごと消す
      hidden: z.boolean().optional(),
    }),
});

export const collections = { posts };
