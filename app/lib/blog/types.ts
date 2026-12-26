export type Asset = {
  id: number; public_url: string; media_type: string; original_filename: string;
  alt_text: string; caption: string | null; width: number | null; height: number | null;
};
export type BlogImageDetails = {
  asset_id: number;
  alt_text: string;
  attribution: { credit: string; sourceUrl: string; license: string; licenseUrl: string };
  url?: string;
};
export type BlogDetails = {
  featured_image: BlogImageDetails | null;
  content_images: BlogImageDetails[];
  author_image?: { url: string | null; alt_text: string };
};
const text = (value: unknown, limit: number) => typeof value === 'string' ? value.slice(0, limit) : '';
export function parseBlogDetails(value: unknown): BlogDetails {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const image = (item: unknown): BlogImageDetails | null => {
    if (!item || typeof item !== 'object') return null;
    const row = item as Record<string, unknown>;
    const assetId = row.asset_id;
    if (typeof assetId !== 'number' || !Number.isSafeInteger(assetId) || assetId < 1) return null;
    const attribution = row.attribution && typeof row.attribution === 'object' ? row.attribution as Record<string, unknown> : {};
    return {
      asset_id: assetId,
      alt_text: text(row.alt_text, 1000),
      attribution: {
        credit: text(attribution.credit, 200),
        sourceUrl: text(attribution.sourceUrl, 2048),
        license: text(attribution.license, 200),
        licenseUrl: text(attribution.licenseUrl, 2048),
      },
      ...(typeof row.url === 'string' ? {url: row.url.slice(0, 2048)} : {}),
    };
  };
  const featured = image(raw.featured_image);
  const content = Array.isArray(raw.content_images)
    ? raw.content_images.map(image).filter((item): item is BlogImageDetails => item !== null).slice(0, 3)
    : [];
  const author = raw.author_image && typeof raw.author_image === 'object' ? raw.author_image as Record<string, unknown> : null;
  return {
    featured_image: featured,
    content_images: content,
    ...(author ? {author_image: {url: typeof author.url === 'string' ? author.url.slice(0, 2048) : null, alt_text: text(author.alt_text, 200)}} : {}),
  };
}
export type PostRow = {
  id: number; locale: string; title: string; slug: string; excerpt: string;
  content_json?: unknown; content_schema_version: number; metadata_json: Record<string, unknown>; blog_details_json: BlogDetails;
  author_name: string; author_designation: string | null; author_avatar_url: string | null;
  published_at: Date; updated_at: Date; category_name: string | null; category_slug: string | null;
  cover: Asset | null;
};
