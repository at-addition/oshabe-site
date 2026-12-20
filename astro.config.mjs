// @ts-check
import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import imgSizes from './scripts/img-sizes.mjs';
import { SHOW_OLD } from './src/lib/oldposts.mjs';
import { MIN_LIST, countCats } from './src/lib/listmin.mjs';

// 2026-11-04 に外した記事（本文の薄い30本とインスタ映えの8本。scripts/import.py の HIDDEN_POSTS）の転送先。記事のテーマのカテゴリの一覧へ
const hidden = JSON.parse(readFileSync(new URL('./scripts/redirects.json', import.meta.url), 'utf-8'));
// 昔の記事を出さないあいだ（2026-12-02〜、src/lib/oldposts.mjs）の転送先。記事のテーマのカテゴリの一覧へ、無ければトップへ。
// 行き先が昔の記事や消えたカテゴリだった上の転送も、ここで付け替える（後に書いた方が勝つ）
const oldHidden = SHOW_OLD ? {} : JSON.parse(readFileSync(new URL('./scripts/redirects_old.json', import.meta.url), 'utf-8'));

// 外した記事の転送のうち、行き先が読者の目的に合わないもの（トップ・記事の無いカテゴリ・記事が MIN_LIST 本に届かない一覧）は転送せず、
// 404 にする（2026-12-20。USJ の一覧は記事1本なのに昔の USJ の記事 68本が送られていた）。中身の無い転送のページを何百も見せない。
// 記事の URL から一覧やトップへの転送だけが対象。記事から記事への転送（日付の付け直し）と、昔のカテゴリの一覧の転送は残す。
// 記事が増えて一覧が MIN_LIST に届けば、その一覧への転送は自動で戻る。昔の記事を戻す（SHOW_OLD）と記事そのものが出るので転送は要らない
const SLUGS = { USJ: 'usj', クリスマス: 'xmas', プチプラ: 'puchipura', グッズ: 'goods', イベント: 'event' }; // src/lib/themes.ts の SLUGS と同じ
const okLists = new Set(
  [...countCats(fileURLToPath(new URL('./src/content/posts', import.meta.url)))]
    .filter(([, n]) => n >= MIN_LIST)
    .map(([c]) => `/category/${SLUGS[c] ?? c}/`),
);
// 記事の URL は /年/月/日/… のほか、昔の記事の名前付きの URL（/usj_amex2・/halloween2016 など）もある。一覧とフィードとサイトマップ以外を記事とみなす
const isPost = (from) => !from.startsWith('/category/') && !['/feed', '/sitemap'].includes(from);
/** 転送の表から、記事から合わない行き先への転送を外す。行き先がさらに転送されるときは最後の行き先で見る */
function keepUseful(table) {
  const norm = (u) => (u.endsWith('/') ? u : u + '/');
  const last = (to) => {
    for (let i = 0; i < 5 && table[to.replace(/\/$/, '')]; i++) to = table[to.replace(/\/$/, '')];
    return norm(decodeURI(to.replace('https://oshabe.com', '')));
  };
  return Object.fromEntries(
    Object.entries(table).filter(([from, to]) => {
      if (!isPost(from)) return true;
      const end = last(to);
      return !(end === '/' || (end.startsWith('/category/') && !okLists.has(end)));
    }),
  );
}

// 独自ドメイン oshabe.com の直下に出す（public/CNAME と GitHub の Pages 設定も oshabe.com）。
// 記事の本文の画像とリンクは相対パスで書いてある（scripts/import.py）ので、site や base を変えても記事は直さなくてよい
export default defineConfig({
  site: 'https://oshabe.com',
  base: '/',
  trailingSlash: 'always',
  // 本文の写真に大きさ違いの候補（srcset）を付ける。sizes は scripts/img-sizes.mjs がビルドの最後に表示の幅へ直す（2026-11-06）。
  // 見た目は今の CSS（[...slug].astro の .body img）のままにするので、Astro の付ける CSS は使わない。一覧のカードの画像は PostCard.astro で layout="none"
  image: { layout: 'constrained', responsiveStyles: false },
  integrations: [imgSizes()],
  // フォントのファイルは CSS に埋め込まない（4KB 未満が埋め込まれ、ページに無い文字の分まで毎回読ませていた。2026-11-06）
  vite: { build: { assetsInlineLimit: (file) => (/\.(woff2?|ttf)$/.test(file) ? false : undefined) } },
  // 昔の WordPress の URL（RSS とサイトマップのページ）を今のページへ送る
  // 今は出していないカテゴリ（芸能・漫画・家電・雑学）の一覧はトップへ
  redirects: keepUseful({
    // 転送先はサイトの外の形（絶対 URL）で書く。'/rss.xml' だと trailingSlash で無いページ /rss.xml/ へ送ってしまう（2026-11-06）
    '/feed': 'https://oshabe.com/rss.xml', '/sitemap': '/',
    '/category/news': '/', '/category/未分類': '/', '/category/漫画': '/', '/category/家電': '/', '/category/雑学': '/',
    // おでかけのカテゴリはやめた（2026-11-05 本人の指示）
    '/category/おでかけ': '/',
    // ポケモンセンターはグッズに集約し、ディズニーシー（とディズニーランド）はディズニーにした（2026-11-14 本人の指示）
    '/category/ポケモンセンター': '/category/goods/',
    '/category/ディズニーシー': '/category/ディズニー/', '/category/ディズニーランド': '/category/ディズニー/',
    // 公開した日の URL で出してしまった記事を、写真を撮った日へ移した（2026-11-03）
    '/2026/11/03/koalas-march-fantasy-soda': '/2026/07/15/koalas-march-fantasy-soda/',
    '/2026/11/04/usj-mario-goods': '/2026/09/21/usj-mario-goods/',
    // 同じく写真を撮った日へ移した（2026-11-05 本人の指示。麦わらストアは10月の日付で、という指示なので 10/18 にした）
    '/2026/11/05/mugiwara-store-goods': '/2026/10/18/mugiwara-store-goods/',
    '/2026/11/05/capcorom': '/2026/10/16/capcorom/',
    '/2026/11/05/pokemon-center-stickers': '/2026/11/01/pokemon-center-stickers/',
    '/2026/11/06/myakumyaku-goods': '/2026/11/07/myakumyaku-goods/',
    // 記事の日付を付け直した（2026-11-13）
    '/2026/11/02/capcorom': '/2026/10/16/capcorom/',
    '/2026/11/08/myakumyaku-mascot': '/2026/10/20/myakumyaku-mascot/',
    '/2026/11/13/xmas-ornament-headband': '/2026/11/02/xmas-ornament-headband/',
    '/2026/11/06/loft-new-year-2027': '/2026/11/13/loft-new-year-2027/',
    // 外した記事（2026-11-03 本人「AMEX の記事、中身の薄い記事、重複の1本を外して」。scripts/import.py の HIDDEN_POSTS）は近いカテゴリの一覧へ
    '/2018/08/30/usj_amex': '/category/usj/', '/usj_amex2': '/category/usj/', '/2016/09/23/65': '/category/usj/',
    '/2017/02/07/149': '/category/バレンタイン/', '/2016/09/07/48': '/category/ハロウィン/', '/2017/03/26/192': '/category/puchipura/',
    '/2016/11/11/113': '/category/xmas/', '/2016/11/11/114': '/category/xmas/', '/2016/11/18/121': '/category/100均/',
    '/2017/03/03/177': '/category/event/', '/2017/03/03/178': '/category/event/', '/2017/04/04/208': '/category/100均/',
    '/2016/11/18/120/310': '/2016/11/18/120/',
    // 写真がガチャの台紙ばかりの2本を一時的に出さない（2026-12-03 本人。記事の front matter の hidden）。戻すときはこの2行も消す
    '/2026/11/05/cpla-capsule-toys': '/category/ガチャ/', '/2026/12/01/cpla-character-gacha': '/category/ガチャ/',
    ...hidden,
    ...oldHidden,
  }),
});
