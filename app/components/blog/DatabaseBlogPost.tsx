import 'server-only';
import {Link} from '@/i18n/navigation';
import {getCopy} from '@/i18n/server';
import {languageTags, type Locale} from '@/i18n/routing';
import {getPost} from '@/app/lib/blog/queries';
import {cardView} from '@/app/lib/blog/adapter';
import {BlogContent} from '@/app/lib/blog/renderer';
import {documentHeadings, documentText} from '@/app/lib/blog/document';
import {mediaUrl} from '@/app/lib/blog/urls';
import {blogUrl} from '@/app/lib/blog/config';
import {postSeo} from '@/app/lib/blog/seo';

export default async function DatabaseBlogPost({result, locale}: {result: NonNullable<Awaited<ReturnType<typeof getPost>>>; locale: Locale}) {
  const {post, document, assets} = result;
  const copy = await getCopy(locale);
  const view = cardView(post);
  const headings = documentHeadings(document);
  const avatar = mediaUrl(post.author_avatar_url);
  const featured = post.blog_details_json?.featured_image;
  const bio = typeof post.metadata_json?.author_description === 'string' ? post.metadata_json.author_description.slice(0, 4000) : '';
  const url = encodeURIComponent(blogUrl(locale, post.slug));
  const share = [
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${url}`],
    ['X', `https://twitter.com/intent/tweet?url=${url}&text=${encodeURIComponent(post.title)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${url}`],
    ['WhatsApp', `https://wa.me/?text=${encodeURIComponent(post.title + ' ' + blogUrl(locale, post.slug))}`],
    ['Telegram', `https://t.me/share/url?url=${url}&text=${encodeURIComponent(post.title)}`],
  ];
  return <article className="space-y-10 max-w-3xl mx-auto px-4 sm:px-0 pt-4 pb-20">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(postSeo(post).structuredData).replace(/</g, '\\u003c')}} />
    <Link href="/blog" className="text-sm text-[#c83a2a]">← {copy('GenZee Creator Blog')}</Link>
    <header className="space-y-4">
      <div className="flex flex-wrap gap-3 text-xs text-slate-500">
        {post.category_name && <span className="rounded-full bg-orange-50 px-3 py-1 text-[#c83a2a]">{post.category_name}</span>}
        <time dateTime={post.published_at.toISOString()}>{new Intl.DateTimeFormat(languageTags[locale], {dateStyle: 'long', timeZone: 'UTC'}).format(post.published_at)}</time>
        {document && <span>{Math.max(1, Math.ceil(documentText(document).split(/\s+/).filter(Boolean).length / 200))} min read</span>}
      </div>
      <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 leading-[1.1]">{post.title}</h1>
      <p className="text-lg text-slate-600 leading-relaxed">{post.excerpt}</p>
      <div className="flex items-start gap-3 text-sm text-slate-500">
        {avatar ? <img src={avatar} alt={post.author_name} width={40} height={40} className="rounded-full" /> : <span className="rounded-full bg-slate-900 text-white p-3">{post.author_name.slice(0, 1)}</span>}
        <div><p className="font-semibold text-slate-800">{post.author_name}</p>{post.author_designation && <p>{post.author_designation}</p>}{bio && <p className="mt-2 whitespace-pre-line">{bio}</p>}</div>
      </div>
    </header>
    {post.cover && view.imageUrl !== '/icon-512.png' && <figure><img src={view.imageUrl} alt={featured?.alt_text || post.cover.alt_text || post.title} width={post.cover.width || 1200} height={post.cover.height || 630} className="w-full h-auto rounded-3xl" />{post.cover.caption && <figcaption className="mt-2 text-sm text-slate-500">{post.cover.caption}</figcaption>}</figure>}
    {headings.length > 0 && <nav aria-label={copy('Table of contents')} className="rounded-2xl border border-slate-200 p-6 space-y-3"><h2 className="font-bold text-slate-900">{copy('In This Article')}</h2><ul className="space-y-2">{headings.map(heading => <li key={heading.id}><a className="text-[#c83a2a] hover:underline" href={`#${heading.id}`}>{heading.heading}</a></li>)}</ul></nav>}
    <BlogContent document={document} assets={assets} details={post.blog_details_json} />
    <div className="flex flex-wrap gap-3">{share.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="rounded-full bg-orange-50 text-[#c83a2a] px-4 py-2 text-sm">{name}</a>)}</div>
    <aside className="rounded-2xl bg-slate-900 text-white p-6 space-y-4"><h2 className="text-xl font-bold">{copy('Ready to bring your video scripts to life?')}</h2><p>{copy('Synthesize broadcast voiceovers using ElevenLabs, Google Gemini, and Fish Audio with zero setup.')}</p><Link href="/" className="inline-block rounded-xl bg-[#ff7d6e] px-5 py-3 text-slate-950 font-bold">{copy('Start Free')}</Link></aside>
  </article>;
}
