import 'server-only';
import {blogPath} from './config';
import {mediaUrl} from './urls';
import type {PostRow} from './types';
export function cardView(post: PostRow) {
  return {slug: post.slug, href: blogPath(post.locale, post.slug), title: post.title,
    description: post.excerpt, tag: post.category_name || '',
    imageUrl: post.cover?.media_type.startsWith('image/') && post.cover.media_type !== 'image/svg+xml' ? mediaUrl(post.cover.public_url) || '/icon-512.png' : '/icon-512.png',
  };
}

