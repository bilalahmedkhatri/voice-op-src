import 'server-only';
import type {Metadata} from 'next';
import {blogUrl} from './config';
import {cardView} from './adapter';
import type {PostRow} from './types';
import {mediaUrl} from './urls';

export function postSeo(post: PostRow) {
  const view = cardView(post);
  const text = (value: unknown, fallback: string) => typeof value === 'string' && value.trim() ? value.trim().slice(0, 320) : fallback;
  const title = text(post.metadata_json?.title, post.title);
  const description = text(post.metadata_json?.description, post.excerpt);
  const canonical = blogUrl(post.locale, post.slug);
  const image = new URL(view.imageUrl, 'https://www.genzee.video').href;
  const metadata: Metadata = {
    title, description, authors: [{name: post.author_name}],
    alternates: {canonical, languages: {[post.locale]: canonical}},
    openGraph: {type: 'article', siteName: 'GenZee Video', title, description, url: canonical,
      publishedTime: post.published_at.toISOString(), modifiedTime: post.updated_at.toISOString(),
      authors: [post.author_name], images: [{url: image, alt: post.cover?.alt_text || post.title}]},
    twitter: {card: 'summary_large_image', title, description, images: [image]},
  };
  const structuredData = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title,
    description, inLanguage: post.locale, mainEntityOfPage: canonical, image,
    datePublished: post.published_at.toISOString(), dateModified: post.updated_at.toISOString(),
    author: {'@type': 'Person', name: post.author_name, ...(mediaUrl(post.author_avatar_url) ? {image: mediaUrl(post.author_avatar_url)} : {})},
    publisher: {'@type': 'Organization', name: 'GenZee Video'},
  };
  return {metadata, structuredData};
}
