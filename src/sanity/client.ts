import { cache } from 'react';
import { createClient, type QueryParams } from 'next-sanity';
import { apiVersion, dataset, projectId } from './env';
import { applySanityCropsRecursive } from '@/utils/sanityImage';

/**
 * Standard Sanity-klient med globalt Edge CDN for lynrask lesing.
 * Kombineres med cache-tags og Sanity Webhook (/api/revalidate) for umiddelbar oppdatering ved publisering.
 */
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
});

/**
 * Direkte API-klient uten CDN-mellomlagring — brukes for generateStaticParams, sitemap og webhooks.
 */
export const noCdnClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
});

interface SanityFetchOptions {
  query: string;
  params?: QueryParams;
  tags?: string[];
  revalidate?: number | false;
  useCdn?: boolean;
}

const isDev = process.env.NODE_ENV === 'development';
export const isPreviewSite =
  process.env.SANITY_PREVIEW_DRAFTS === 'true' && Boolean(process.env.SANITY_API_READ_TOKEN);

const previewClient = isPreviewSite
  ? createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: false,
      perspective: 'drafts',
      token: process.env.SANITY_API_READ_TOKEN,
    })
  : null;

/**
 * Sentralisert Sanity-henting med Next.js cache-tags for on-demand revalidation via /api/revalidate.
 * I lokal utvikling (dev) hentes data alltid ferskt uten CDN/Next-cache slik at publiseringer i Sanity synes umiddelbart.
 * På egen testside (SANITY_PREVIEW_DRAFTS=true) hentes ferske utkast (drafts) umiddelbart uten deploy.
 */
export async function sanityFetch<T>({
  query,
  params = {},
  tags = [],
  revalidate = 3600,
  useCdn = false,
}: SanityFetchOptions): Promise<T> {
  if (previewClient) {
    const raw = await previewClient.fetch<T>(query, params, {
      cache: 'no-store',
    });
    return applySanityCropsRecursive(raw);
  }

  if (isDev) {
    const raw = await noCdnClient.fetch<T>(query, params, {
      cache: 'no-store',
    });
    return applySanityCropsRecursive(raw);
  }

  const activeClient = useCdn ? client : noCdnClient;
  const raw = await activeClient.fetch<T>(query, params, {
    next: {
      revalidate,
      tags,
    },
  });
  return applySanityCropsRecursive(raw);
}

// =========================================================================
// GROQ-SPØRRINGER
// =========================================================================

// Spørring for forsiden (henter primært fra Landing Page, med automatisk fallback til Site Settings)
export const getFrontpageQuery = `
{
  "_updatedAt": coalesce(*[_type == "landingPage"][0]._updatedAt, *[_type == "siteSettings"][0]._updatedAt),
  "seo": *[_type == "siteSettings"][0].seo {
    title,
    titleEn,
    description,
    descriptionEn,
    "ogImage": ogImage.asset->url,
    "ogImageAlt": ogImage.alt,
    noIndex
  },
  "defaultOgImage": *[_type == "siteSettings"][0].defaultOgImage.asset->url,
  "defaultOgImageAlt": *[_type == "siteSettings"][0].defaultOgImage.alt,
  "featuredContent": coalesce(
    *[_type == "landingPage" && count(featuredContent) > 0][0].featuredContent,
    *[_type == "siteSettings"][0].featuredContent
  )[coalesce(item->trashed, @->trashed) != true] {
    ...coalesce(item->, @->) {
      _id,
      _type,
      title,
      titleEn,
      "tag": coalesce(tag, category),
      date,
      summary,
      summaryEn,
      link,
      "slug": slug.current,
      startYear,
      completionYear,
      location,
      country,
      type,
      use,
      status,
      statusEn,
      size
    },
    "title": coalesce(overrideTitle, item->title, @->title),
    "titleEn": coalesce(overrideTitleEn, item->titleEn, @->titleEn),
    disableLink,
    "linkTarget": linkTarget-> {
      _id,
      _type,
      "slug": slug.current
    },
    "videoUrl": coalesce(
      overrideVideo.asset->url,
      item->landingVideo.asset->url,
      @->landingVideo.asset->url,
      item->autoplayVideo.asset->url,
      @->autoplayVideo.asset->url
    ),
    "image": select(
      defined(overrideImage.asset) => {
        "url": overrideImage.asset->url,
        "alt": coalesce(overrideImage.alt, item->coverImage.alt, @->coverImage.alt),
        "aspectRatio": overrideImage.asset->metadata.dimensions.aspectRatio,
        "dimensions": overrideImage.asset->metadata.dimensions,
        "lqip": overrideImage.asset->metadata.lqip,
        "hotspot": overrideImage.hotspot,
        "crop": overrideImage.crop
      },
      defined(coalesce(item->landingImage.asset, @->landingImage.asset)) => {
        "url": coalesce(item->landingImage.asset->url, @->landingImage.asset->url),
        "alt": coalesce(item->landingImage.alt, @->landingImage.alt, item->coverImage.alt, @->coverImage.alt),
        "aspectRatio": coalesce(item->landingImage.asset->metadata.dimensions.aspectRatio, @->landingImage.asset->metadata.dimensions.aspectRatio),
        "dimensions": coalesce(item->landingImage.asset->metadata.dimensions, @->landingImage.asset->metadata.dimensions),
        "lqip": coalesce(item->landingImage.asset->metadata.lqip, @->landingImage.asset->metadata.lqip),
        "hotspot": coalesce(item->landingImage.hotspot, @->landingImage.hotspot),
        "crop": coalesce(item->landingImage.crop, @->landingImage.crop)
      },
      defined(coalesce(item->coverImage.asset, @->coverImage.asset)) => {
        "url": coalesce(item->coverImage.asset->url, @->coverImage.asset->url),
        "alt": coalesce(item->coverImage.alt, @->coverImage.alt),
        "aspectRatio": coalesce(item->coverImage.asset->metadata.dimensions.aspectRatio, @->coverImage.asset->metadata.dimensions.aspectRatio),
        "dimensions": coalesce(item->coverImage.asset->metadata.dimensions, @->coverImage.asset->metadata.dimensions),
        "lqip": coalesce(item->coverImage.asset->metadata.lqip, @->coverImage.asset->metadata.lqip),
        "hotspot": coalesce(item->coverImage.hotspot, @->coverImage.hotspot),
        "crop": coalesce(item->coverImage.crop, @->coverImage.crop)
      },
      defined(coalesce(item->image.asset, @->image.asset)) => {
        "url": coalesce(item->image.asset->url, @->image.asset->url),
        "alt": coalesce(item->image.alt, @->image.alt),
        "aspectRatio": coalesce(item->image.asset->metadata.dimensions.aspectRatio, @->image.asset->metadata.dimensions.aspectRatio),
        "dimensions": coalesce(item->image.asset->metadata.dimensions, @->image.asset->metadata.dimensions),
        "lqip": coalesce(item->image.asset->metadata.lqip, @->image.asset->metadata.lqip),
        "hotspot": coalesce(item->image.hotspot, @->image.hotspot),
        "crop": coalesce(item->image.crop, @->image.crop)
      }
    ),
    "mobileImage": select(
      defined(overrideImage.asset) => null,
      defined(coalesce(item->mobileCoverImage.asset, @->mobileCoverImage.asset)) => {
        "url": coalesce(item->mobileCoverImage.asset->url, @->mobileCoverImage.asset->url),
        "alt": coalesce(item->mobileCoverImage.alt, @->mobileCoverImage.alt),
        "aspectRatio": coalesce(item->mobileCoverImage.asset->metadata.dimensions.aspectRatio, @->mobileCoverImage.asset->metadata.dimensions.aspectRatio),
        "dimensions": coalesce(item->mobileCoverImage.asset->metadata.dimensions, @->mobileCoverImage.asset->metadata.dimensions),
        "lqip": coalesce(item->mobileCoverImage.asset->metadata.lqip, @->mobileCoverImage.asset->metadata.lqip),
        "hotspot": coalesce(item->mobileCoverImage.hotspot, @->mobileCoverImage.hotspot),
        "crop": coalesce(item->mobileCoverImage.crop, @->mobileCoverImage.crop)
      },
      defined(coalesce(item->, @->).carouselMedia[defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0].asset) => coalesce(item->, @->).carouselMedia[defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0] {
        "url": asset->url,
        "alt": alt,
        "aspectRatio": asset->metadata.dimensions.aspectRatio,
        "dimensions": asset->metadata.dimensions,
        "lqip": asset->metadata.lqip,
        "hotspot": hotspot,
        "crop": crop
      },
      defined(coalesce(item->, @->).contentBlocks[_type == "carouselBlock" && disabled != true].items[][defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0].asset) => coalesce(item->, @->).contentBlocks[_type == "carouselBlock" && disabled != true].items[][defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0] {
        "url": asset->url,
        "alt": alt,
        "aspectRatio": asset->metadata.dimensions.aspectRatio,
        "dimensions": asset->metadata.dimensions,
        "lqip": asset->metadata.lqip,
        "hotspot": hotspot,
        "crop": crop
      },
      defined(coalesce(item->, @->).contentBlocks[_type == "imageBlock" && disabled != true && image.asset->metadata.dimensions.aspectRatio < 1][0].image.asset) => coalesce(item->, @->).contentBlocks[_type == "imageBlock" && disabled != true && image.asset->metadata.dimensions.aspectRatio < 1][0].image {
        "url": asset->url,
        "alt": alt,
        "aspectRatio": asset->metadata.dimensions.aspectRatio,
        "dimensions": asset->metadata.dimensions,
        "lqip": asset->metadata.lqip,
        "hotspot": hotspot,
        "crop": crop
      }
    )
  }
}
`;

// Spørring for alle prosjekter (Work-siden)
export const getProjectsQuery = `
*[_type == "project" && trashed != true && hideFromOverview != true] | order(coalesce(completionYear, startYear) desc) {
  _id,
  _updatedAt,
  title,
  titleEn,
  "slug": slug.current,
  "showInCarousel": hideFromCarousel != true && showInCarousel != false,
  summary,
  summaryEn,
  "firstTextBlock": contentBlocks[_type == "textBlock" && defined(text)][0].text,
  "firstTextBlockEn": contentBlocks[_type == "textBlock" && defined(textEn)][0].textEn,
  body,
  "hasProjectPage": hideProjectPage != true && (defined(coverImage.asset) || count(carouselMedia) > 0 || count(contentBlocks) > 0 || count(gallery) > 0),
  category,
  startYear,
  completionYear,
  buildYear,
  type,
  use,
  status,
  statusEn,
  location,
  country,
  client,
  contractor,
  photographer,
  renderingFirm,
  role,
  roleEn,
  team,
  size,
  "coverImage": select(
    defined(coverImage.asset) => coverImage.asset->url,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].asset->url,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].asset->url,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.asset->url,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->url,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.asset->url,
    defined(contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset) => contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset->url
  ),
  "coverImageLqip": select(
    defined(coverImage.asset) => coverImage.asset->metadata.lqip,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].asset->metadata.lqip,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].asset->metadata.lqip,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.asset->metadata.lqip,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->metadata.lqip,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.asset->metadata.lqip,
    defined(contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset) => contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset->metadata.lqip
  ),
  "coverImageAspectRatio": select(
    defined(coverImage.asset) => coverImage.asset->metadata.dimensions.aspectRatio,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].asset->metadata.dimensions.aspectRatio,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].asset->metadata.dimensions.aspectRatio,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.asset->metadata.dimensions.aspectRatio,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->metadata.dimensions.aspectRatio,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.asset->metadata.dimensions.aspectRatio,
    defined(contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset) => contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset->metadata.dimensions.aspectRatio
  ),
  "coverImageDimensions": select(
    defined(coverImage.asset) => coverImage.asset->metadata.dimensions,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].asset->metadata.dimensions,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].asset->metadata.dimensions,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.asset->metadata.dimensions,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->metadata.dimensions,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.asset->metadata.dimensions,
    defined(contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset) => contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset->metadata.dimensions
  ),
  "coverImageHotspot": select(
    defined(coverImage.asset) => coverImage.hotspot,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].hotspot,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].hotspot,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.hotspot,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].hotspot,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.hotspot,
    defined(contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset) => contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.hotspot
  ),
  "coverImageCrop": select(
    defined(coverImage.asset) => coverImage.crop,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].crop,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].crop,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.crop,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].crop,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.crop,
    defined(contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset) => contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.crop
  ),
  "coverImageAlt": select(
    defined(coverImage.asset) => coverImage.alt,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].alt,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].alt,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].alt,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].alt,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.alt,
    defined(contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset) => contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.alt
  ),
  "mobileCoverImage": select(
    defined(mobileCoverImage.asset) => {
      "url": mobileCoverImage.asset->url,
      "alt": mobileCoverImage.alt,
      "aspectRatio": mobileCoverImage.asset->metadata.dimensions.aspectRatio,
      "dimensions": mobileCoverImage.asset->metadata.dimensions,
      "lqip": mobileCoverImage.asset->metadata.lqip,
      "hotspot": mobileCoverImage.hotspot,
      "crop": mobileCoverImage.crop
    },
    defined(carouselMedia[defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0].asset) => carouselMedia[defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0] {
      "url": asset->url,
      "alt": alt,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      "hotspot": hotspot,
      "crop": crop
    },
    defined(contentBlocks[_type == "carouselBlock" && disabled != true].items[][defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0].asset) => contentBlocks[_type == "carouselBlock" && disabled != true].items[][defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0] {
      "url": asset->url,
      "alt": alt,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      "hotspot": hotspot,
      "crop": crop
    },
    defined(contentBlocks[_type == "imageBlock" && disabled != true && image.asset->metadata.dimensions.aspectRatio < 1][0].image.asset) => contentBlocks[_type == "imageBlock" && disabled != true && image.asset->metadata.dimensions.aspectRatio < 1][0].image {
      "url": asset->url,
      "alt": alt,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      "hotspot": hotspot,
      "crop": crop
    },
    defined(contentBlocks[_type == "columnsBlock" && disabled != true].columns[][_type == "columnImage" && image.asset->metadata.dimensions.aspectRatio < 1][0].image.asset) => contentBlocks[_type == "columnsBlock" && disabled != true].columns[][_type == "columnImage" && image.asset->metadata.dimensions.aspectRatio < 1][0].image {
      "url": asset->url,
      "alt": alt,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      "hotspot": hotspot,
      "crop": crop
    }
  )
}
`;

// Spørring for et enkelt prosjekt basert på slug
export const getProjectBySlugQuery = `
*[_type == "project" && trashed != true && (slug.current == $slug || _id == $slug)][0] {
  _id,
  _updatedAt,
  title,
  titleEn,
  "slug": slug.current,
  summary,
  summaryEn,
  category,
  startYear,
  completionYear,
  buildYear,
  type,
  use,
  status,
  statusEn,
  location,
  country,
  client,
  contractor,
  photographer,
  renderingFirm,
  role,
  roleEn,
  team,
  size,
  seo {
    title,
    titleEn,
    description,
    descriptionEn,
    "ogImage": ogImage.asset->url,
    "ogImageAlt": ogImage.alt,
    noIndex
  },
  "hasProjectPage": hideProjectPage != true && (defined(coverImage.asset) || count(carouselMedia) > 0 || count(contentBlocks) > 0 || count(gallery) > 0),
  carouselMedia[] {
    _type,
    _key,
    defined(asset) => {
      "type": select(asset->_type == "sanity.fileAsset" || asset->mimeType match "video/*" => "video", "image"),
      "url": select(asset->_type != "sanity.fileAsset" && !(asset->mimeType match "video/*") => asset->url),
      "videoUrl": select(asset->_type == "sanity.fileAsset" || asset->mimeType match "video/*" => asset->url),
      alt,
      caption,
      captionEn,
      "aspectRatio": coalesce(asset->metadata.dimensions.aspectRatio, null),
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      hotspot,
      crop,
      hideOnDesktop,
      hideOnMobile,
      "mobileImage": select(
        defined(mobileImage.asset) => {
          "url": mobileImage.asset->url,
          "alt": mobileImage.alt,
          "aspectRatio": mobileImage.asset->metadata.dimensions.aspectRatio,
          "dimensions": mobileImage.asset->metadata.dimensions,
          "lqip": mobileImage.asset->metadata.lqip,
          "hotspot": mobileImage.hotspot,
          "crop": mobileImage.crop
        }
      ),
      "filename": asset->originalFilename
    },
    _type == "carouselVideo" => {
      "type": "video",
      "videoUrl": video.asset->url,
      "posterUrl": poster.asset->url,
      "aspectRatio": select(aspectRatio > 0 => aspectRatio, defined(poster.asset->metadata.dimensions.aspectRatio) => poster.asset->metadata.dimensions.aspectRatio, null),
      "lqip": poster.asset->metadata.lqip,
      alt,
      "filename": video.asset->originalFilename
    }
  },
  "coverImage": select(
    defined(coverImage.asset) => coverImage.asset->url,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].asset->url,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].asset->url,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.asset->url,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->url,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.asset->url
  ),
  "coverImageLqip": select(
    defined(coverImage.asset) => coverImage.asset->metadata.lqip,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].asset->metadata.lqip,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].asset->metadata.lqip,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.asset->metadata.lqip,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->metadata.lqip,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.asset->metadata.lqip
  ),
  "coverImageAspectRatio": select(
    defined(coverImage.asset) => coverImage.asset->metadata.dimensions.aspectRatio,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].asset->metadata.dimensions.aspectRatio,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].asset->metadata.dimensions.aspectRatio,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.asset->metadata.dimensions.aspectRatio,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->metadata.dimensions.aspectRatio,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.asset->metadata.dimensions.aspectRatio
  ),
  "coverImageDimensions": select(
    defined(coverImage.asset) => coverImage.asset->metadata.dimensions,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].asset->metadata.dimensions,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].asset->metadata.dimensions,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.asset->metadata.dimensions,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->metadata.dimensions,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.asset->metadata.dimensions
  ),
  "coverImageHotspot": select(
    defined(coverImage.asset) => coverImage.hotspot,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].hotspot,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].hotspot,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.hotspot,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].hotspot,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.hotspot
  ),
  "coverImageCrop": select(
    defined(coverImage.asset) => coverImage.crop,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].crop,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].crop,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].poster.crop,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].crop,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.crop
  ),
  "coverImageAlt": select(
    defined(coverImage.asset) => coverImage.alt,
    defined(carouselMedia[_type == "image"][0].asset) => carouselMedia[_type == "image"][0].alt,
    defined(carouselMedia[defined(asset)][0].asset) => carouselMedia[defined(asset)][0].alt,
    defined(carouselMedia[_type == "carouselVideo"][0].poster.asset) => carouselMedia[_type == "carouselVideo"][0].alt,
    defined(contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset) => contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].alt,
    defined(contentBlocks[_type == "imageBlock"][0].image.asset) => contentBlocks[_type == "imageBlock"][0].image.alt
  ),
  "coverImageFilename": coverImage.asset->originalFilename,
  "mobileCoverImage": select(
    defined(mobileCoverImage.asset) => {
      "url": mobileCoverImage.asset->url,
      "alt": mobileCoverImage.alt,
      "aspectRatio": mobileCoverImage.asset->metadata.dimensions.aspectRatio,
      "dimensions": mobileCoverImage.asset->metadata.dimensions,
      "lqip": mobileCoverImage.asset->metadata.lqip,
      "hotspot": mobileCoverImage.hotspot,
      "crop": mobileCoverImage.crop
    },
    defined(carouselMedia[defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0].asset) => carouselMedia[defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0] {
      "url": asset->url,
      "alt": alt,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      "hotspot": hotspot,
      "crop": crop
    },
    defined(contentBlocks[_type == "carouselBlock" && disabled != true].items[][defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0].asset) => contentBlocks[_type == "carouselBlock" && disabled != true].items[][defined(asset) && asset->metadata.dimensions.aspectRatio < 1][0] {
      "url": asset->url,
      "alt": alt,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      "hotspot": hotspot,
      "crop": crop
    },
    defined(contentBlocks[_type == "imageBlock" && disabled != true && image.asset->metadata.dimensions.aspectRatio < 1][0].image.asset) => contentBlocks[_type == "imageBlock" && disabled != true && image.asset->metadata.dimensions.aspectRatio < 1][0].image {
      "url": asset->url,
      "alt": alt,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      "hotspot": hotspot,
      "crop": crop
    },
    defined(contentBlocks[_type == "columnsBlock" && disabled != true].columns[][_type == "columnImage" && image.asset->metadata.dimensions.aspectRatio < 1][0].image.asset) => contentBlocks[_type == "columnsBlock" && disabled != true].columns[][_type == "columnImage" && image.asset->metadata.dimensions.aspectRatio < 1][0].image {
      "url": asset->url,
      "alt": alt,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      "hotspot": hotspot,
      "crop": crop
    }
  ),
  gallery[] {
    "url": asset->url,
    alt,
    caption,
    "aspectRatio": asset->metadata.dimensions.aspectRatio,
    "dimensions": asset->metadata.dimensions,
    "lqip": asset->metadata.lqip,
    hotspot,
    crop,
    "filename": asset->originalFilename
  },
  body,
  contentBlocks[] {
    _type,
    _key,
    disabled,
    text,
    textEn,
    caption,
    captionEn,
    size,
    isDrawings,
    singleSlide,
    items[] {
      _type,
      _key,
      defined(asset) => {
        "type": select(asset->_type == "sanity.fileAsset" || asset->mimeType match "video/*" => "video", "image"),
        "url": select(asset->_type != "sanity.fileAsset" && !(asset->mimeType match "video/*") => asset->url),
        "videoUrl": select(asset->_type == "sanity.fileAsset" || asset->mimeType match "video/*" => asset->url),
        alt,
        caption,
        captionEn,
        size,
        "aspectRatio": coalesce(asset->metadata.dimensions.aspectRatio, null),
        "dimensions": asset->metadata.dimensions,
        "lqip": asset->metadata.lqip,
        hotspot,
        crop,
        hideOnDesktop,
        hideOnMobile,
        "mobileImage": select(
          defined(mobileImage.asset) => {
            "url": mobileImage.asset->url,
            "alt": mobileImage.alt,
            "aspectRatio": mobileImage.asset->metadata.dimensions.aspectRatio,
            "dimensions": mobileImage.asset->metadata.dimensions,
            "lqip": mobileImage.asset->metadata.lqip,
            "hotspot": mobileImage.hotspot,
            "crop": mobileImage.crop
          }
        ),
        "filename": asset->originalFilename
      },
      _type == "carouselVideo" => {
        "type": "video",
        "videoUrl": video.asset->url,
        "posterUrl": poster.asset->url,
        "aspectRatio": select(aspectRatio > 0 => aspectRatio, defined(poster.asset->metadata.dimensions.aspectRatio) => poster.asset->metadata.dimensions.aspectRatio, null),
        "lqip": poster.asset->metadata.lqip,
        alt,
        size,
        "filename": video.asset->originalFilename
      }
    },
    "image": image.asset->url,
    "imageAlt": image.alt,
    "imageFilename": image.asset->originalFilename,
    "imageLqip": image.asset->metadata.lqip,
    "imageAspectRatio": image.asset->metadata.dimensions.aspectRatio,
    "imageDimensions": image.asset->metadata.dimensions,
    "imageHotspot": image.hotspot,
    "imageCrop": image.crop,
    "videoUrl": video.asset->url,
    title,
    titleEn,
    images[] {
      "url": asset->url,
      alt,
      caption,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      hotspot,
      crop,
      hideOnDesktop,
      hideOnMobile,
      "mobileImage": select(
        defined(mobileImage.asset) => {
          "url": mobileImage.asset->url,
          "alt": mobileImage.alt,
          "aspectRatio": mobileImage.asset->metadata.dimensions.aspectRatio,
          "dimensions": mobileImage.asset->metadata.dimensions,
          "lqip": mobileImage.asset->metadata.lqip,
          "hotspot": mobileImage.hotspot,
          "crop": mobileImage.crop
        }
      ),
      "filename": asset->originalFilename
    },
    columnsCount,
    verticalAlign,
    columns[] {
      _type,
      _key,
      title,
      titleEn,
      text,
      textEn,
      caption,
      captionEn,
      aspectRatio,
      "image": image.asset->url,
      "imageAlt": image.alt,
      "imageFilename": image.asset->originalFilename,
      "imageLqip": image.asset->metadata.lqip,
      "imageAspectRatio": image.asset->metadata.dimensions.aspectRatio,
      "imageDimensions": image.asset->metadata.dimensions,
      "imageHotspot": image.hotspot,
      "imageCrop": image.crop,
      "videoUrl": video.asset->url
    },
    _type == "newsBlock" => {
      "newsItems": items[@->trashed != true]-> {
        _id,
        title,
        titleEn,
        "tag": coalesce(tag, category),
        date,
        link,
        summary,
        summaryEn,
        "image": image.asset->url,
        "imageAlt": image.alt,
        "imageLqip": image.asset->metadata.lqip,
        "imageAspectRatio": image.asset->metadata.dimensions.aspectRatio,
        "imageDimensions": image.asset->metadata.dimensions,
        "imageHotspot": image.hotspot,
        "imageCrop": image.crop
      }
    }
  },
  "relatedNews": *[_type == "news" && trashed != true && (
    _id in ^.relatedNews[]._ref ||
    "drafts." + _id in ^.relatedNews[]._ref ||
    references(^._id) ||
    ^._id in relatedProjects[]._ref ||
    relatedProject._ref == ^._id ||
    project == ^.title ||
    project == ^.slug.current
  )] | order(date desc) {
    _id,
    title,
    titleEn,
    "tag": coalesce(tag, category),
    date,
    link,
    summary,
    summaryEn,
    "image": image.asset->url,
    "imageAlt": image.alt,
    "imageLqip": image.asset->metadata.lqip,
    "imageAspectRatio": image.asset->metadata.dimensions.aspectRatio,
    "imageDimensions": image.asset->metadata.dimensions,
    "imageHotspot": image.hotspot,
    "imageCrop": image.crop
  }
}
`;

// Spørring for oppsummering av alle prosjekter (for relaterte prosjekter nederst)
export const getAllProjectsSummaryQuery = `
*[_type == "project" && trashed != true && hideFromOverview != true && hideProjectPage != true && defined(slug.current) && (defined(coverImage.asset) || count(carouselMedia) > 0)] | order(coalesce(completionYear, startYear) desc, _createdAt desc) {
  _id,
  title,
  titleEn,
  "slug": slug.current,
  category,
  team,
  client,
  contractor,
  use,
  type,
  "carouselLandscapeImage": carouselMedia[_type == "image" && hideOnDesktop != true && defined(asset) && asset->metadata.dimensions.aspectRatio > 1][0] {
    "url": asset->url,
    "lqip": asset->metadata.lqip,
    "aspectRatio": asset->metadata.dimensions.aspectRatio,
    "dimensions": asset->metadata.dimensions,
    hotspot,
    crop
  },
  "coverImage": coalesce(coverImage.asset->url, carouselMedia[_type == "image"][0].asset->url, carouselMedia[defined(asset)][0].asset->url, carouselMedia[_type == "carouselVideo"][0].poster.asset->url),
  "coverImageLqip": coalesce(coverImage.asset->metadata.lqip, carouselMedia[_type == "image"][0].asset->metadata.lqip, carouselMedia[defined(asset)][0].asset->metadata.lqip),
  "coverImageAspectRatio": coalesce(coverImage.asset->metadata.dimensions.aspectRatio, carouselMedia[_type == "image"][0].asset->metadata.dimensions.aspectRatio, carouselMedia[defined(asset)][0].asset->metadata.dimensions.aspectRatio),
  "coverImageDimensions": coalesce(coverImage.asset->metadata.dimensions, carouselMedia[_type == "image"][0].asset->metadata.dimensions, carouselMedia[defined(asset)][0].asset->metadata.dimensions),
  "coverImageHotspot": coalesce(coverImage.hotspot, carouselMedia[_type == "image"][0].hotspot, carouselMedia[defined(asset)][0].hotspot),
  "coverImageCrop": coalesce(coverImage.crop, carouselMedia[_type == "image"][0].crop, carouselMedia[defined(asset)][0].crop)
}
`;

// Spørring for alle prosjekt-slugs med prosjektside (for forhåndsgenerering)
export const getAllProjectSlugsQuery = `
*[_type == "project" && trashed != true && hideFromOverview != true && defined(slug.current) && (defined(coverImage.asset) || count(carouselMedia) > 0 || count(contentBlocks) > 0 || count(gallery) > 0)] {
  "slug": slug.current
}
`;

// Spørring for nyheter
export const getNewsQuery = `
*[_type == "news" && trashed != true] | order(date desc) {
  _id,
  _updatedAt,
  title,
  titleEn,
  "tag": coalesce(tag, category),
  summary,
  summaryEn,
  date,
  link,
  "image": image.asset->url,
  "imageAlt": image.alt,
  "imageLqip": image.asset->metadata.lqip,
  "imageAspectRatio": image.asset->metadata.dimensions.aspectRatio,
  "imageDimensions": image.asset->metadata.dimensions,
  "imageHotspot": image.hotspot,
  "imageCrop": image.crop
}
`;

// Spørring for Studio-siden
export const getStudioQuery = `
*[_type == "studio"][0] {
  _updatedAt,
  studioName,
  address,
  orgNumber,
  contactEmail,
  contactPhone,
  instagram,
  seo {
    title,
    titleEn,
    description,
    descriptionEn,
    "ogImage": ogImage.asset->url,
    "ogImageAlt": ogImage.alt,
    noIndex
  },
  contentBlocks[] {
    _key,
    _type,
    disabled,
    text,
    textEn,
    title,
    titleEn,
    size,
    caption,
    captionEn,
    "image": image.asset->url,
    "imageAlt": image.alt,
    "imageLqip": image.asset->metadata.lqip,
    "imageAspectRatio": image.asset->metadata.dimensions.aspectRatio,
    "imageDimensions": image.asset->metadata.dimensions,
    "imageHotspot": image.hotspot,
    "imageCrop": image.crop,
    "videoUrl": video.asset->url,
    images[] {
      "url": asset->url,
      alt,
      caption,
      captionEn,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "dimensions": asset->metadata.dimensions,
      "lqip": asset->metadata.lqip,
      hotspot,
      crop
    },
    members[] {
      name
    },
    items,
    memberEmails[] {
      name,
      email
    },
    studioName,
    address,
    email,
    phone,
    instagram
  }
}
`;

// Spørring for Applications-siden
export const getApplicationsQuery = `
*[_type == "studio"][0] {
  _updatedAt,
  "text": coalesce(contentBlocks[_type == "applicationsBlock"][0].text, applicationsText),
  "textEn": coalesce(contentBlocks[_type == "applicationsBlock"][0].textEn, applicationsTextEn)
}
`;

// Spørring for fotografer og visualiseringer fra prosjekter til Imprint & Credits
export const getProjectCreditsQuery = `
*[_type == "project" && trashed != true && (
  (defined(photographer) && photographer != "") ||
  (defined(renderingFirm) && renderingFirm != "")
)] | order(title asc) {
  _id,
  title,
  titleEn,
  "slug": slug.current,
  photographer,
  renderingFirm
}
`;

// Spørring for Global Kontaktinformasjon, OG-fallback & Site Settings (kun 1 oppslag mot studio!)
export const getSiteSettingsQuery = `
{
  "settings": *[_type == "siteSettings"][0] {
    _updatedAt,
    tagTranslations[] {
      no,
      en
    },
    studioName,
    address,
    orgNumber,
    contactEmail,
    contactPhone,
    instagram,
    linkedin,
    spotify,
    "defaultOgImage": coalesce(
      defaultOgImage.asset->url,
      *[_type == "landingPage"][0].featuredContent[0].overrideImage.asset->url,
      *[_type == "landingPage"][0].featuredContent[0].item->landingImage.asset->url,
      *[_type == "landingPage"][0].featuredContent[0].item->coverImage.asset->url,
      *[_type == "landingPage"][0].featuredContent[0]->landingImage.asset->url,
      *[_type == "landingPage"][0].featuredContent[0]->coverImage.asset->url,
      featuredContent[0].overrideImage.asset->url,
      featuredContent[0].item->landingImage.asset->url,
      featuredContent[0].item->coverImage.asset->url,
      featuredContent[0]->landingImage.asset->url,
      featuredContent[0]->coverImage.asset->url
    ),
    "defaultOgImageAlt": coalesce(defaultOgImage.alt, "Studio Tenev — Architecture Studio in Bergen, Norway")
  },
  "studio": *[_type == "studio"][0] {
    _updatedAt,
    studioName,
    address,
    orgNumber,
    contactEmail,
    contactPhone,
    instagram,
    "teamItems": contentBlocks[_type == "teamBlock"][0].items,
    "teamMembers": contentBlocks[_type == "teamBlock"][0].members[].name
  },
  "projectLocations": array::unique(*[_type == "project" && trashed != true && hideFromOverview != true && defined(location) && location != ""].location),
  "projectCountries": array::unique(*[_type == "project" && trashed != true && hideFromOverview != true && defined(country) && country != ""].country),
  "projectTypes": array::unique(*[_type == "project" && trashed != true && hideFromOverview != true && defined(type)].type[]),
  "projectUses": array::unique(*[_type == "project" && trashed != true && hideFromOverview != true && defined(use)].use[])
}
`;

// Sitemap-spørring med reelle oppdateringsdatoer og prosjektbilder for Google Image Sitemap
export const getSitemapDataQuery = `
{
  "siteUpdatedAt": coalesce(*[_type == "landingPage"][0]._updatedAt, *[_type == "siteSettings"][0]._updatedAt),
  "studioUpdatedAt": *[_type == "studio"][0]._updatedAt,
  "latestNewsUpdatedAt": *[_type == "news" && trashed != true] | order(_updatedAt desc)[0]._updatedAt,
  "latestProjectUpdatedAt": *[_type == "project" && trashed != true && hideFromOverview != true] | order(_updatedAt desc)[0]._updatedAt,
  "projects": *[_type == "project" && trashed != true && hideFromOverview != true && hideProjectPage != true && seo.noIndex != true && defined(slug.current) && (defined(coverImage.asset) || count(carouselMedia) > 0 || count(contentBlocks) > 0 || count(gallery) > 0)] {
    "slug": slug.current,
    _updatedAt,
    "images": [
      coverImage.asset->url,
      ...carouselMedia[_type == "image" && defined(asset)].asset->url,
      ...contentBlocks[_type == "imageBlock" && disabled != true].image.asset->url
    ]
  }
}
`;

// =========================================================================
// REQUEST-DEDUPLISERTE SERVER-HENTER (React.cache)
// =========================================================================

const DEFAULT_LINKEDIN_URL = 'https://no.linkedin.com/company/studio-tenev';
const DEFAULT_SPOTIFY_URL =
  'https://open.spotify.com/playlist/4DvLThK3OudzHCbdONydOL?si=241c0cf23b3b4437';

export interface NormalizedSiteSettings {
  tagTranslations?: { no?: string; en?: string }[];
  studioName?: string;
  address?: string;
  orgNumber?: string;
  contactEmail?: string;
  contactPhone?: string;
  instagram?: string;
  linkedin?: string;
  spotify?: string;
  defaultOgImage?: string;
  defaultOgImageAlt?: string;
  teamItems?: string[];
  teamMembers?: string[];
  projectLocations?: string[];
  projectCountries?: string[];
  projectTypes?: string[];
  projectUses?: string[];
}

interface RawSiteSettingsPayload {
  settings?: {
    tagTranslations?: { no?: string; en?: string }[];
    studioName?: string;
    address?: string;
    orgNumber?: string;
    contactEmail?: string;
    contactPhone?: string;
    instagram?: string;
    linkedin?: string;
    spotify?: string;
    defaultOgImage?: string;
    defaultOgImageAlt?: string;
  } | null;
  studio?: {
    studioName?: string;
    address?: string;
    orgNumber?: string;
    contactEmail?: string;
    contactPhone?: string;
    instagram?: string;
    teamItems?: string[];
    teamMembers?: string[];
  } | null;
  projectLocations?: string[];
  projectCountries?: string[];
  projectTypes?: string[];
  projectUses?: string[];
}

export const getSiteSettings = cache(async (): Promise<NormalizedSiteSettings | null> => {
  const raw = await sanityFetch<RawSiteSettingsPayload>({
    query: getSiteSettingsQuery,
    tags: ['siteSettings', 'landingPage', 'studio', 'project'],
  }).catch(() => null);

  if (!raw) return null;

  const hasMigratedContactSettings = Boolean(
    raw.settings?.studioName ||
      raw.settings?.address ||
      raw.settings?.orgNumber ||
      raw.settings?.contactEmail ||
      raw.settings?.contactPhone ||
      raw.settings?.instagram ||
      raw.settings?.linkedin ||
      raw.settings?.spotify
  );

  return {
    tagTranslations: raw.settings?.tagTranslations,
    studioName: raw.settings?.studioName || raw.studio?.studioName,
    address: raw.settings?.address || raw.studio?.address,
    orgNumber: raw.settings?.orgNumber || raw.studio?.orgNumber,
    contactEmail: raw.settings?.contactEmail || raw.studio?.contactEmail,
    contactPhone: raw.settings?.contactPhone || raw.studio?.contactPhone,
    instagram: raw.settings?.instagram || raw.studio?.instagram,
    linkedin: raw.settings?.linkedin || (hasMigratedContactSettings ? undefined : DEFAULT_LINKEDIN_URL),
    spotify: raw.settings?.spotify || (hasMigratedContactSettings ? undefined : DEFAULT_SPOTIFY_URL),
    defaultOgImage: raw.settings?.defaultOgImage,
    defaultOgImageAlt: raw.settings?.defaultOgImageAlt,
    teamItems: raw.studio?.teamItems,
    teamMembers: raw.studio?.teamMembers,
    projectLocations: raw.projectLocations,
    projectCountries: raw.projectCountries,
    projectTypes: raw.projectTypes,
    projectUses: raw.projectUses,
  };
});

export const getFrontpageData = cache(async <T = Record<string, unknown>>(): Promise<T | null> => {
  return sanityFetch<T>({
    query: getFrontpageQuery,
    tags: ['landingPage', 'siteSettings', 'project', 'news'],
  }).catch(() => null);
});

export const getProjectsData = cache(async <T = unknown[]>(): Promise<T> => {
  try {
    const result = await sanityFetch<{
      projects: Array<{ _id: string }>;
      orderedIds?: string[];
    }>({
      query: `{
        "projects": ${getProjectsQuery},
        "orderedIds": *[_id == "projectOrder"][0].orderedIds
      }`,
      tags: ['project', 'projectOrder'],
    });
    const projects = Array.isArray(result?.projects) ? result.projects : [];
    const orderedIds = Array.isArray(result?.orderedIds) ? result.orderedIds : [];
    if (orderedIds.length === 0) {
      return projects as unknown as T;
    }
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, idx) => orderMap.set(id.replace(/^drafts\./, ''), idx));

    const sorted = [...projects].sort((a, b) => {
      const idxA = orderMap.get(a._id.replace(/^drafts\./, ''));
      const idxB = orderMap.get(b._id.replace(/^drafts\./, ''));
      if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
      if (idxA !== undefined) return -1;
      if (idxB !== undefined) return 1;
      return 0;
    });
    return sorted as unknown as T;
  } catch (err) {
    console.error('getProjectsData failed:', err);
    return [] as unknown as T;
  }
});

export const getProjectBySlug = cache(async <T = Record<string, unknown>>(slug: string): Promise<T | null> => {
  return sanityFetch<T | null>({
    query: getProjectBySlugQuery,
    params: { slug },
    tags: ['project', `project:${slug}`, 'news'],
  }).catch(() => null);
});

export const getAllProjectsSummary = cache(async <T = unknown[]>(): Promise<T> => {
  try {
    const items = await sanityFetch<Array<Record<string, unknown>>>({
      query: getAllProjectsSummaryQuery,
      tags: ['project'],
    });
    if (!Array.isArray(items)) return [] as unknown as T;

    const mapped = items.map((item) => {
      const landscape = item.carouselLandscapeImage as
        | {
            url?: string;
            lqip?: string;
            aspectRatio?: number;
            dimensions?: unknown;
            hotspot?: unknown;
            crop?: unknown;
          }
        | null
        | undefined;
      if (landscape?.url) {
        return {
          ...item,
          coverImage: landscape.url,
          coverImageLqip: landscape.lqip,
          coverImageAspectRatio: landscape.aspectRatio,
          coverImageDimensions: landscape.dimensions,
          coverImageHotspot: landscape.hotspot,
          coverImageCrop: landscape.crop,
        };
      }
      return item;
    });
    return mapped as unknown as T;
  } catch (err) {
    console.error('getAllProjectsSummary failed:', err);
    return [] as unknown as T;
  }
});

export const getNewsData = cache(async <T = unknown[]>(): Promise<T> => {
  return sanityFetch<T>({
    query: getNewsQuery,
    tags: ['news'],
  }).catch(() => [] as unknown as T);
});

export const getStudioData = cache(async <T = Record<string, unknown>>(): Promise<T | null> => {
  return sanityFetch<T | null>({
    query: getStudioQuery,
    tags: ['studio'],
  }).catch(() => null);
});

export const getApplicationsData = cache(async <T = Record<string, unknown>>(): Promise<T | null> => {
  return sanityFetch<T | null>({
    query: getApplicationsQuery,
    tags: ['studio'],
  }).catch(() => null);
});

export const getProjectCreditsData = cache(async <T = unknown[]>(): Promise<T> => {
  return sanityFetch<T>({
    query: getProjectCreditsQuery,
    tags: ['project'],
  }).catch(() => [] as unknown as T);
});

export const getServicesPageQuery = `
*[_type == "servicesPage"][0] {
  headingNo,
  headingEn,
  introNo,
  introEn,
  ctaLabelNo,
  ctaLabelEn,
  phases[] {
    _key,
    id,
    title,
    titleEn,
    description,
    descriptionEn
  }
}
`;

export const getImprintPageQuery = `
*[_type == "imprintPage"][0] {
  pageTitleNo,
  pageTitleEn,
  privacyHeadingNo,
  privacyHeadingEn,
  privacyIntroNo,
  privacyIntroEn,
  enquiriesHeadingNo,
  enquiriesHeadingEn,
  enquiriesBodyNo,
  enquiriesBodyEn,
  analyticsHeadingNo,
  analyticsHeadingEn,
  analyticsBodyNo,
  analyticsBodyEn,
  copyrightHeadingNo,
  copyrightHeadingEn,
  copyrightBodyNo,
  copyrightBodyEn,
  copyrightNoteNo,
  copyrightNoteEn,
  websiteHeadingNo,
  websiteHeadingEn,
  websiteCreditNo,
  websiteCreditEn,
  imprintHeadingNo,
  imprintHeadingEn
}
`;

export const getServicesPageData = cache(async <T = Record<string, unknown>>(): Promise<T | null> => {
  return sanityFetch<T | null>({
    query: getServicesPageQuery,
    tags: ['servicesPage'],
  }).catch(() => null);
});

export const getImprintPageData = cache(async <T = Record<string, unknown>>(): Promise<T | null> => {
  return sanityFetch<T | null>({
    query: getImprintPageQuery,
    tags: ['imprintPage'],
  }).catch(() => null);
});
