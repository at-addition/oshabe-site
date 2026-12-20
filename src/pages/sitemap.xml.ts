import { getPosts } from '../lib/posts';
import type { APIRoute } from 'astro';
import { catUrl, mainCats } from '../lib/themes';
import { byMonth } from '../lib/months';

// Google などに記事の一覧を伝えるサイトマップ。トップと全記事（更新日があればそれを最終更新に）
export const GET: APIRoute = async ({ site }) => {
  const base = import.meta.env.BASE_URL;
  const posts = await getPosts();
  const url = (path: string) => new URL(`${base}${path}`, site).href;
  const rows = [
    `<url><loc>${url('')}</loc></url>`,
    ...['about/', 'privacy/', 'contact/', 'archive/'].map((p) => `<url><loc>${url(p)}</loc></url>`),
    ...[...byMonth(posts).keys()].map((ym) => `<url><loc>${url(ym + '/')}</loc></url>`),
    // カテゴリの一覧は、記事が下限（themes.ts の MIN_LIST）以上あるものだけ（それより少ない一覧は noindex。2026-12-20）
    ...[...mainCats(posts)].map((c) => `<url><loc>${new URL(catUrl(base, c), site).href}</loc></url>`),
    ...posts.map((p) => {
      const d = (p.data.updatedDate ?? p.data.pubDate).toISOString().slice(0, 10);
      return `<url><loc>${url(p.id + '/')}</loc><lastmod>${d}</lastmod></url>`;
    }),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
