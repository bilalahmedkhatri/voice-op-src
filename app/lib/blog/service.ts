import 'server-only';
import {getLocalizedBlogPosts} from '@/i18n/blog';
import type {Locale} from '@/i18n/routing';
import {listBlogPage} from './queries';
import {BlogUnavailableError} from './database';
import {normalizeBlogPage} from './pagination';
import {cardView} from './adapter';
import {blogConfig} from './config';

export async function blogPage(locale: Locale, requestedPage = 1, category?: string, search?: string) {
  const page = normalizeBlogPage(requestedPage);
  let seeds = await getLocalizedBlogPosts(locale);
  if (category) seeds = seeds.filter(post => post.tag.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === category.toLowerCase());
  if (search) seeds = seeds.filter(post => `${post.title} ${post.description} ${post.content}`.toLowerCase().includes(search.toLowerCase()));
  try {
    const result = await listBlogPage(locale, page, seeds.map(post => ({slug: post.slug, publishDate: post.date})), category, search);
    const database = new Map(result.posts.map(post => [String(post.id), cardView(post)]));
    const statics = new Map(seeds.map(({slug, title, description, imageUrl, tag}) => [slug, {slug, title, description, imageUrl, tag, href: undefined as string | undefined}]));
    const posts = result.references.flatMap(reference => {
      const post = reference.source === 'database' ? database.get(reference.key) : statics.get(reference.key);
      return post ? [post] : [];
    });
    return {posts, page, hasNext: result.hasNext, unavailable: false};
  } catch (error) {
    if (!(error instanceof BlogUnavailableError)) throw error;
    const size = blogConfig.pageSize;
    const posts = seeds.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)).slice((page - 1) * size, page * size).map(({slug, title, description, imageUrl, tag}) => ({slug, title, description, imageUrl, tag}));
    return {posts, page, hasNext: seeds.length > page * size && page < blogConfig.maxPage, unavailable: true};
  }
}
