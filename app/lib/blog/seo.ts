import 'server-only';
import type {Metadata} from 'next';
import {blogUrl} from './config';
import {cardView} from './adapter';
import type {PostRow} from './types';
import {mediaUrl} from './urls';

export function postSeo(post: PostRow) {
  const view = cardView(post);
  const text = (value: unknown, fallback: string) => typeof value === 'string' && value.trim() ? value.trim().slice(0, 320) : fallback;
  const seo = (post.blog_details_json as Record<string, any> | undefined)?.seo;
  const title = text(seo?.seo_title, text(post.metadata_json?.seo_title, text(post.metadata_json?.title, post.title)));
  const description = text(seo?.meta_description, text(post.metadata_json?.meta_description, text(post.metadata_json?.description, post.excerpt)));
  const canonical = blogUrl(post.locale, post.slug);
  const image = new URL(view.imageUrl, 'https://www.genzee.video').href;

  const keywordsList: string[] = [];
  const primary = text(seo?.primary_keyword, text(post.metadata_json?.primary_keyword, ''));
  if (primary) keywordsList.push(primary);
  const secondaries = seo?.secondary_keywords || post.metadata_json?.secondary_keywords;
  if (Array.isArray(secondaries)) {
    for (const kw of secondaries) {
      if (typeof kw === 'string' && kw.trim() && !keywordsList.includes(kw.trim())) {
        keywordsList.push(kw.trim());
      }
    }
  }

  const metadata: Metadata = {
    title, description, authors: [{name: post.author_name}],
    keywords: keywordsList.length > 0 ? keywordsList : undefined,
    alternates: {canonical, languages: {[post.locale]: canonical}},
    openGraph: {type: 'article', siteName: 'GenZee Video', title, description, url: canonical,
      publishedTime: post.published_at.toISOString(), modifiedTime: post.updated_at.toISOString(),
      authors: [post.author_name], images: [{url: image, alt: post.cover?.alt_text || post.title}]},
    twitter: {card: 'summary_large_image', title, description, images: [image]},
  };
  const structuredData: Record<string, unknown> = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title,
    description, inLanguage: post.locale, mainEntityOfPage: canonical, image,
    datePublished: post.published_at.toISOString(), dateModified: post.updated_at.toISOString(),
    author: {'@type': 'Person', name: post.author_name, ...(mediaUrl(post.author_avatar_url) ? {image: mediaUrl(post.author_avatar_url)} : {})},
    publisher: {'@type': 'Organization', name: 'GenZee Video'},
    ...(keywordsList.length > 0 ? { keywords: keywordsList.join(', ') } : {}),
    ...(primary ? { about: { '@type': 'Thing', name: primary } } : {}),
  };
  return {metadata, structuredData};
}
