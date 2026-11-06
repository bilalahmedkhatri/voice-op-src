import {notFound, redirect} from 'next/navigation';
import {isLocale} from '@/i18n/routing';
import {getPost} from '@/app/lib/blog/queries';
import {blogPath} from '@/app/lib/blog/config';
import {postSeo} from '@/app/lib/blog/seo';
import DatabaseBlogPost from '@/app/components/blog/DatabaseBlogPost';

type Props = {params: Promise<{locale: string; slug: string}>};
export async function generateMetadata({params}: Props) {
  const {locale, slug} = await params;
  if (!isLocale(locale)) notFound();
  const result = await getPost(locale, slug);
  if (!result) notFound();
  return postSeo(result.post).metadata;
}
export default async function Page({params}: Props) {
  const {locale, slug} = await params;
  if (!isLocale(locale)) notFound();
  const result = await getPost(locale, slug);
  if (!result) notFound();
  const canonical = blogPath(locale, slug);
  if (!canonical.includes('/blog/posts/')) redirect(canonical);
  return <DatabaseBlogPost result={result} locale={locale} />;
}
