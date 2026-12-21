import {localizedMetadata} from '@/i18n/metadata';
import {isLocale} from '@/i18n/routing';
import {notFound} from 'next/navigation';

import {getCopy} from '@/i18n/server';
import React from 'react';
import type { Metadata } from 'next';
import PostList from '../../components/PostList';
import {blogPage} from '@/app/lib/blog/service';
import {listCategories} from '@/app/lib/blog/categories';
import {blogPath} from '@/app/lib/blog/config';
import {BlogUnavailableError} from '@/app/lib/blog/database';
import BlogCategoryFilter, {categoryFilterLabels} from '@/app/components/blog/BlogCategoryFilter';
import BlogPagination from '@/app/components/blog/BlogPagination';

const pageMetadata: Metadata = {
  title: 'Creator Blog & Tutorials | GenZee Video',
  description:
    'Explore articles, tutorials, and workflows on AI voice synthesis, multi-platform social media automation, and creator growth from GenZee (genzee.video).',
  alternates: {
    canonical: 'https://www.genzee.video/blog',
  },
};

export default async function Blogs({params, searchParams}: {params: Promise<{locale: string}>; searchParams: Promise<{page?: string; category?: string}>}) {
  const copy = await getCopy();


  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const category = typeof query.category === 'string' && query.category.trim() ? query.category.trim().slice(0, 160) : undefined;
  const categories = await listCategories().catch(error => {
    if (!(error instanceof BlogUnavailableError)) throw error;
    return [];
  });
  const {posts, page, hasNext, unavailable} = await blogPage(locale, Number(query.page || 1), category);

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          {copy("GenZee Creator Blog")}</h1>
        <p className="text-base text-slate-500 max-w-xl mx-auto">
          {copy("Explore the latest tutorials, audio AI updates, and multi-platform automation workflows for modern creators.")}</p>
      </div>

      <BlogCategoryFilter action={blogPath(locale)} categories={categories} selected={category} labels={categoryFilterLabels(locale)} />
      <PostList posts={posts} />
      {unavailable && <p role="status" className="text-center text-slate-500">{copy("More articles are temporarily unavailable. Please try again shortly.")}</p>}
      {!posts.length && !unavailable && <p className="text-center text-slate-500">{copy("No published articles found.")}</p>}
      <BlogPagination locale={locale} page={page} hasNext={hasNext} category={category} />
    </div>
  );
}
export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  return localizedMetadata(pageMetadata, locale, "/blog");
}
