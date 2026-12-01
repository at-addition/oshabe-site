import { getCollection } from 'astro:content';
import { SHOW_OLD } from './oldposts.mjs';

/** サイトに出す記事。昔の記事は SHOW_OLD が false のあいだ出さない（oldposts.mjs）。hidden: true の記事も出さない */
export const getPosts = async () => (await getCollection('posts')).filter((p) => (SHOW_OLD || !p.data.original) && !p.data.hidden);
