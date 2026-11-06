import 'server-only';
import {isLocale} from '@/i18n/routing';
import {getBlogPostBySlug} from '../blogMockData';
import {readQuery} from './database';

// Loading boundaries can commit 200 before page/metadata notFound() resolves.
// Check only article requests before streaming, preserving the normal page UI.
export async function blogRequestStatus(pathname: string): Promise<404 | 503 | undefined> {
  const match = /^\/([^/]+)\/blog\/(posts\/)?([^/]+)\/?$/.exec(pathname);
  if (!match || !isLocale(match[1])) return;
  const [, locale, databaseOnly, encoded] = match;
  let slug: string;
  try { slug = decodeURIComponent(encoded); } catch { return 404; }
  if (!databaseOnly && getBlogPostBySlug(slug)) return;
  if (!slug || slug.length > 200) return 404;
  try {
    const exists = await readQuery(async sql => await sql`
      SELECT 1 FROM public.blog_posts
      WHERE status = 'published' AND locale = ${locale} AND slug = ${slug} LIMIT 1
    `);
    return exists.length ? undefined : 404;
  } catch { return 503; }
}
