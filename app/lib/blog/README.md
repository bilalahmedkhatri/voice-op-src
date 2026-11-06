# GenZee blog database reader

This adapts AzeemLab's published-only blog reader to the existing GenZee cards,
article layout and six locales. The dedicated GenZee blog database is independent
of the voice app database, authentication, credits and offline IndexedDB mode.

Set the server-only variables in `.env.blog.example` in `.env.local` and separately
in the deployment environment. Restart Next after changing them. The local URL
comes from the backend's `BLOG_GENZEE_VIDEO_DATABASE_URL`, never the AzeemLab URL.
Credentials stay in ignored files. Do not prefix these settings with NEXT_PUBLIC_.

- `database.ts`: lazy PostgreSQL connection, verified TLS, disabled prepared
  statements for poolers, bounded pool/timeouts and read-only transactions.
- `queries.ts`: parameterized published-only locale/slug/category reads, batched
  content assets, combined static/database pagination with a 13-row lookahead.
  Cards show 12 per page; numbers group by ten; no total-count query.
- `config.ts`: GenZee origin/locales/routes and exact HTTPS media origins.
- `document.ts`, `renderer.tsx`, `urls.ts`: validated Tiptap JSON, escaped React
  content, tables/images/audio/video/YouTube/attachments and safe media URLs.
- `adapter.ts`, `service.ts`: public card fields and localized static coexistence.
  Existing static URLs retain ownership; colliding database slugs use
  `/[locale]/blog/posts/[slug]`. The original and DB records are both discoverable.
- `seo.ts`: canonical/OG/X/JSON-LD from published rows, author snapshot and cover;
  database articles declare only their actual locale, without invented translations.

Server pages call the reader directly. Client cards receive only display fields.
Public GET APIs use the same reader and explicit public projections, with no-store
responses. They do not require login, accept writes, expose drafts or return raw
metadata/database credentials. List API accepts locale/page/category (or tag)/search;
page size is 12 and pagination returns hasNext, without a total count.
Detail API accepts locale and optional source=database for colliding slugs.

There is no cross-request content cache. Publish/unpublish changes take effect on
the next server request. Existing open pages need refresh/navigation. A targeted article-only
`request.ts` preflight in the existing proxy preserves missing/archived HTTP 404
responses even when a parent loading boundary streams early. It reads publication
state without changing API authorization, sessions or site-wide metadata streaming.

Database outages retain the existing static listing and show an unavailable notice.
Missing published articles return 404; database failures produce sanitized errors,
not false missing-post responses. The sitemap retains static entries on outages.

`schema.sql` is AzeemLab's manual **v1 baseline for empty databases only**. It is
never executed by the app. Existing databases use the backend migration owner;
the configured GenZee database was verified at `blog_0003`. No migration or data
write is required by this reader. Never run the baseline on the configured DB.

Validation: `node tests/blog.test.cjs`, optional live read-only regression check
`node scripts/check-blog-database.cjs`, TypeScript, targeted ESLint, production
build and local HTTP checks. A live read-only check found one archived English
post and zero published posts; publishing content remains an explicit admin action.
