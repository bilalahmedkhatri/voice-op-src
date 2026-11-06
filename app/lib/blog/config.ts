import {isLocale, routing, localizePath} from '@/i18n/routing';
import {getAllBlogPosts} from '../blogMockData';

export const blogConfig = {
  origin: 'https://www.genzee.video', locales: routing.locales as readonly string[],
  routeBase(locale: string) {
    if (!isLocale(locale)) throw new Error('Unsupported blog locale.');
    return localizePath('/blog', locale);
  },
  pageSize: 12, maxPageSize: 48, maxPage: 10000,
};
export const blogPath = (locale: string, slug?: string) => blogConfig.routeBase(locale) + (slug ? `${getAllBlogPosts().some(post => post.slug === slug) ? '/posts' : ''}/${encodeURIComponent(slug)}` : '');
export const blogUrl = (locale: string, slug?: string) => new URL(blogPath(locale, slug), blogConfig.origin).href;

export function mediaOrigins(): string[] {
  return (process.env.BLOG_MEDIA_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean).map(value => {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('Invalid blog media configuration.');
    return url.origin;
  });
}
