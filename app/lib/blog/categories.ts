import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import { readQuery } from './database';

export type BlogCategory = { id: number; name: string; slug: string };

// Include empty categories so new editorial topics are immediately selectable.
export const listCategories = cache(async (): Promise<BlogCategory[]> => {
  await connection();
  return readQuery(async sql => await sql<BlogCategory[]>`
    SELECT id, name, slug FROM public.blog_categories
    WHERE normalized_name !~ '^acceptance (test|race)( |$)'
    ORDER BY lower(name), id
  `);
});
