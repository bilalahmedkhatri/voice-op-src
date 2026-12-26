import {NextRequest, NextResponse} from 'next/server';
import {isLocale} from '@/i18n/routing';
import {blogPage} from '@/app/lib/blog/service';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const locale = query.get('locale') || 'en';
  if (!isLocale(locale)) return NextResponse.json({error: 'Unsupported locale'}, {status: 400});
  try {
    const result = await blogPage(locale, Number(query.get('page') || 1), query.get('category') || query.get('tag') || undefined, query.get('search')?.slice(0, 300));
    return NextResponse.json({
      items: result.posts,
      page: result.page,
      limit: 12,
      page_size: 12,
      total: result.posts.length,
      hasNext: result.hasNext,
      scope: 'all',
      counts: { mine: result.posts.length, total: result.posts.length },
      unavailable: result.unavailable,
    }, {headers: {'Cache-Control': 'no-store'}});
  } catch {
    return NextResponse.json({error: 'Blog content is temporarily unavailable.'}, {status: 503});
  }
}
