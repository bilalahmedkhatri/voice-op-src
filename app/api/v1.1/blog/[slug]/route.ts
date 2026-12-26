import {NextRequest, NextResponse} from 'next/server';
import {isLocale} from '@/i18n/routing';
import {getLocalizedBlogPosts} from '@/i18n/blog';
import {getPost} from '@/app/lib/blog/queries';
import {cardView} from '@/app/lib/blog/adapter';
import {mediaUrl} from '@/app/lib/blog/urls';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest, {params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params;
  const locale = request.nextUrl.searchParams.get('locale') || 'en';
  if (!isLocale(locale)) return NextResponse.json({error: 'Unsupported locale'}, {status: 400});
  try {
    const post = request.nextUrl.searchParams.get('source') === 'database' ? undefined : (await getLocalizedBlogPosts(locale)).find(post => post.slug === slug);
    if (post) return NextResponse.json(post, {headers: {'Cache-Control': 'no-store'}});
    const result = await getPost(locale, slug);
    if (!result) return NextResponse.json({error: 'Post not found'}, {status: 404});
    // Only explicitly selected public fields leave the server.
    return NextResponse.json({
      ...cardView(result.post),
      id: result.post.id,
      document: result.document,
      blog_details_json: result.post.blog_details_json,
      metadata_json: result.post.metadata_json,
      author: {name: result.post.author_name, designation: result.post.author_designation},
      date: result.post.published_at.toISOString(),
      modified: result.post.updated_at.toISOString(),
      assets: result.assets.filter(asset => mediaUrl(asset.public_url)).map(asset => ({id: asset.id, public_url: asset.public_url,
        media_type: asset.media_type, alt_text: asset.alt_text, caption: asset.caption, width: asset.width, height: asset.height})),
    }, {headers: {'Cache-Control': 'no-store'}});
  } catch {
    return NextResponse.json({error: 'Blog content is temporarily unavailable.'}, {status: 503});
  }
}
