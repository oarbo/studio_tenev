import { cache } from 'react';
import { createClient, type QueryParams } from 'next-sanity';
import { apiVersion, dataset, projectId } from './env';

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

/**
 * Sentralisert Sanity-henting med Next.js cache-tags for on-demand revalidation via /api/revalidate.
 */
export async function sanityFetch<T>({
  query,
  params = {},
  tags = [],
  revalidate = 3600,
  useCdn = true,
}: SanityFetchOptions): Promise<T> {
  const activeClient = useCdn ? client : noCdnClient;
  return activeClient.fetch<T>(query, params, {
    next: {
      revalidate,
      tags,
    },
  });
}

// =========================================================================
// GROQ-SPØRRINGER
// =========================================================================

// Spørring for forsiden (siteSettings med utvalgt innhold i gridet)
export const getFrontpageQuery = `
*[_type == "siteSettings"][0] {
  _updatedAt,
  seo {
    title,
    titleEn,
    description,
    descriptionEn,
    "ogImage": ogImage.asset->url,
    "ogImageAlt": ogImage.alt,
    noIndex
  },
  "defaultOgImage": defaultOgImage.asset->url,
  "defaultOgImageAlt": defaultOgImage.alt,
  featuredContent[] {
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
        "lqip": overrideImage.asset->metadata.lqip,
        "hotspot": overrideImage.hotspot,
        "crop": overrideImage.crop
      },
      defined(coalesce(item->landingImage.asset, @->landingImage.asset)) => {
        "url": coalesce(item->landingImage.asset->url, @->landingImage.asset->url),
        "alt": coalesce(item->landingImage.alt, @->landingImage.alt, item->coverImage.alt, @->coverImage.alt),
        "aspectRatio": coalesce(item->landingImage.asset->metadata.dimensions.aspectRatio, @->landingImage.asset->metadata.dimensions.aspectRatio),
        "lqip": coalesce(item->landingImage.asset->metadata.lqip, @->landingImage.asset->metadata.lqip),
        "hotspot": coalesce(item->landingImage.hotspot, @->landingImage.hotspot),
        "crop": coalesce(item->landingImage.crop, @->landingImage.crop)
      },
      defined(coalesce(item->coverImage.asset, @->coverImage.asset)) => {
        "url": coalesce(item->coverImage.asset->url, @->coverImage.asset->url),
        "alt": coalesce(item->coverImage.alt, @->coverImage.alt),
        "aspectRatio": coalesce(item->coverImage.asset->metadata.dimensions.aspectRatio, @->coverImage.asset->metadata.dimensions.aspectRatio),
        "lqip": coalesce(item->coverImage.asset->metadata.lqip, @->coverImage.asset->metadata.lqip),
        "hotspot": coalesce(item->coverImage.hotspot, @->coverImage.hotspot),
        "crop": coalesce(item->coverImage.crop, @->coverImage.crop)
      },
      defined(coalesce(item->image.asset, @->image.asset)) => {
        "url": coalesce(item->image.asset->url, @->image.asset->url),
        "alt": coalesce(item->image.alt, @->image.alt),
        "aspectRatio": coalesce(item->image.asset->metadata.dimensions.aspectRatio, @->image.asset->metadata.dimensions.aspectRatio),
        "lqip": coalesce(item->image.asset->metadata.lqip, @->image.asset->metadata.lqip),
        "hotspot": coalesce(item->image.hotspot, @->image.hotspot),
        "crop": coalesce(item->image.crop, @->image.crop)
      }
    )
  }
}
`;

// Spørring for alle prosjekter (Work-siden)
export const getProjectsQuery = `
*[_type == "project" && hideFromOverview != true] | order(coalesce(completionYear, startYear) desc) {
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
  "hasProjectPage": defined(coverImage.asset) || count(carouselMedia) > 0 || count(contentBlocks) > 0 || count(gallery) > 0,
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
  team,
  size,
  "coverImage": coalesce(coverImage.asset->url, carouselMedia[_type == "image"][0].asset->url, carouselMedia[defined(asset)][0].asset->url, carouselMedia[_type == "carouselVideo"][0].poster.asset->url, contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->url, contentBlocks[_type == "imageBlock"][0].image.asset->url, contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset->url),
  "coverImageLqip": coalesce(coverImage.asset->metadata.lqip, carouselMedia[_type == "image"][0].asset->metadata.lqip, carouselMedia[defined(asset)][0].asset->metadata.lqip, contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->metadata.lqip, contentBlocks[_type == "imageBlock"][0].image.asset->metadata.lqip, contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset->metadata.lqip),
  "coverImageAspectRatio": coalesce(coverImage.asset->metadata.dimensions.aspectRatio, carouselMedia[_type == "image"][0].asset->metadata.dimensions.aspectRatio, carouselMedia[defined(asset)][0].asset->metadata.dimensions.aspectRatio, contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->metadata.dimensions.aspectRatio, contentBlocks[_type == "imageBlock"][0].image.asset->metadata.dimensions.aspectRatio, contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.asset->metadata.dimensions.aspectRatio),
  "coverImageHotspot": coalesce(coverImage.hotspot, carouselMedia[_type == "image"][0].hotspot, carouselMedia[defined(asset)][0].hotspot, contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].hotspot, contentBlocks[_type == "imageBlock"][0].image.hotspot, contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.hotspot),
  "coverImageAlt": coalesce(coverImage.alt, carouselMedia[_type == "image"][0].alt, carouselMedia[defined(asset)][0].alt, contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].alt, contentBlocks[_type == "imageBlock"][0].image.alt, contentBlocks[_type == "columnsBlock"][0].columns[_type == "columnImage"][0].image.alt)
}
`;

// Spørring for et enkelt prosjekt basert på slug
export const getProjectBySlugQuery = `
*[_type == "project" && (slug.current == $slug || _id == $slug)][0] {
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
  "hasProjectPage": defined(coverImage.asset) || count(carouselMedia) > 0 || count(contentBlocks) > 0 || count(gallery) > 0,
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
      "lqip": asset->metadata.lqip,
      hotspot,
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
  "coverImage": coalesce(coverImage.asset->url, carouselMedia[_type == "image"][0].asset->url, carouselMedia[defined(asset)][0].asset->url, carouselMedia[_type == "carouselVideo"][0].poster.asset->url, contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->url, contentBlocks[_type == "imageBlock"][0].image.asset->url),
  "coverImageLqip": coalesce(coverImage.asset->metadata.lqip, carouselMedia[_type == "image"][0].asset->metadata.lqip, carouselMedia[defined(asset)][0].asset->metadata.lqip, contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->metadata.lqip, contentBlocks[_type == "imageBlock"][0].image.asset->metadata.lqip),
  "coverImageAspectRatio": coalesce(coverImage.asset->metadata.dimensions.aspectRatio, carouselMedia[_type == "image"][0].asset->metadata.dimensions.aspectRatio, carouselMedia[defined(asset)][0].asset->metadata.dimensions.aspectRatio, contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].asset->metadata.dimensions.aspectRatio, contentBlocks[_type == "imageBlock"][0].image.asset->metadata.dimensions.aspectRatio),
  "coverImageHotspot": coalesce(coverImage.hotspot, carouselMedia[_type == "image"][0].hotspot, carouselMedia[defined(asset)][0].hotspot, contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].hotspot, contentBlocks[_type == "imageBlock"][0].image.hotspot),
  "coverImageAlt": coalesce(coverImage.alt, carouselMedia[_type == "image"][0].alt, carouselMedia[defined(asset)][0].alt, contentBlocks[_type == "carouselBlock"][0].items[defined(asset)][0].alt, contentBlocks[_type == "imageBlock"][0].image.alt),
  "coverImageFilename": coverImage.asset->originalFilename,
  gallery[] {
    "url": asset->url,
    alt,
    caption,
    "aspectRatio": asset->metadata.dimensions.aspectRatio,
    "lqip": asset->metadata.lqip,
    hotspot,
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
        "lqip": asset->metadata.lqip,
        hotspot,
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
    "imageHotspot": image.hotspot,
    "videoUrl": video.asset->url,
    title,
    titleEn,
    images[] {
      "url": asset->url,
      alt,
      caption,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "lqip": asset->metadata.lqip,
      hotspot,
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
      "imageHotspot": image.hotspot,
      "videoUrl": video.asset->url
    }
  },
  "relatedNews": *[_type == "news" && (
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
    "imageLqip": image.asset->metadata.lqip,
    "imageAspectRatio": image.asset->metadata.dimensions.aspectRatio,
    "imageHotspot": image.hotspot
  }
}
`;

// Spørring for oppsummering av alle prosjekter (for relaterte prosjekter nederst)
export const getAllProjectsSummaryQuery = `
*[_type == "project" && hideFromOverview != true && (defined(coverImage.asset) || count(carouselMedia) > 0)] | order(_createdAt desc) {
  _id,
  title,
  titleEn,
  "slug": slug.current,
  use,
  type,
  "coverImage": coalesce(coverImage.asset->url, carouselMedia[_type == "image"][0].asset->url, carouselMedia[defined(asset)][0].asset->url, carouselMedia[_type == "carouselVideo"][0].poster.asset->url),
  "coverImageLqip": coalesce(coverImage.asset->metadata.lqip, carouselMedia[_type == "image"][0].asset->metadata.lqip, carouselMedia[defined(asset)][0].asset->metadata.lqip),
  "coverImageAspectRatio": coalesce(coverImage.asset->metadata.dimensions.aspectRatio, carouselMedia[_type == "image"][0].asset->metadata.dimensions.aspectRatio, carouselMedia[defined(asset)][0].asset->metadata.dimensions.aspectRatio),
  "coverImageHotspot": coalesce(coverImage.hotspot, carouselMedia[_type == "image"][0].hotspot, carouselMedia[defined(asset)][0].hotspot)
}
`;

// Spørring for alle prosjekt-slugs med prosjektside (for forhåndsgenerering)
export const getAllProjectSlugsQuery = `
*[_type == "project" && hideFromOverview != true && defined(slug.current) && (defined(coverImage.asset) || count(carouselMedia) > 0 || count(contentBlocks) > 0 || count(gallery) > 0)] {
  "slug": slug.current
}
`;

// Spørring for nyheter
export const getNewsQuery = `
*[_type == "news"] | order(date desc) {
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
  "imageLqip": image.asset->metadata.lqip,
  "imageAspectRatio": image.asset->metadata.dimensions.aspectRatio,
  "imageHotspot": image.hotspot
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
    "imageHotspot": image.hotspot,
    "videoUrl": video.asset->url,
    images[] {
      "url": asset->url,
      caption,
      "aspectRatio": asset->metadata.dimensions.aspectRatio,
      "lqip": asset->metadata.lqip,
      hotspot
    },
    members[] {
      name
    },
    items,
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
*[_type == "project" && (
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
    showGridOverlay,
    tagTranslations[] {
      no,
      en
    },
    studioName,
    address,
    contactEmail,
    contactPhone,
    instagram,
    "defaultOgImage": coalesce(
      defaultOgImage.asset->url,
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
  "projectLocations": array::unique(*[_type == "project" && hideFromOverview != true && defined(location) && location != ""].location),
  "projectCountries": array::unique(*[_type == "project" && hideFromOverview != true && defined(country) && country != ""].country),
  "projectTypes": array::unique(*[_type == "project" && hideFromOverview != true && defined(type)].type[]),
  "projectUses": array::unique(*[_type == "project" && hideFromOverview != true && defined(use)].use[])
}
`;

// Sitemap-spørring med reelle oppdateringsdatoer og prosjektbilder for Google Image Sitemap
export const getSitemapDataQuery = `
{
  "siteUpdatedAt": *[_type == "siteSettings"][0]._updatedAt,
  "studioUpdatedAt": *[_type == "studio"][0]._updatedAt,
  "latestNewsUpdatedAt": *[_type == "news"] | order(_updatedAt desc)[0]._updatedAt,
  "latestProjectUpdatedAt": *[_type == "project" && hideFromOverview != true] | order(_updatedAt desc)[0]._updatedAt,
  "projects": *[_type == "project" && hideFromOverview != true && seo.noIndex != true && defined(slug.current) && (defined(coverImage.asset) || count(carouselMedia) > 0 || count(contentBlocks) > 0 || count(gallery) > 0)] {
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

export interface NormalizedSiteSettings {
  showGridOverlay?: boolean;
  tagTranslations?: { no?: string; en?: string }[];
  studioName?: string;
  address?: string;
  orgNumber?: string;
  contactEmail?: string;
  contactPhone?: string;
  instagram?: string;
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
    showGridOverlay?: boolean;
    tagTranslations?: { no?: string; en?: string }[];
    studioName?: string;
    address?: string;
    contactEmail?: string;
    contactPhone?: string;
    instagram?: string;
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
    tags: ['siteSettings', 'studio', 'project'],
  }).catch(() => null);

  if (!raw) return null;

  return {
    showGridOverlay: raw.settings?.showGridOverlay,
    tagTranslations: raw.settings?.tagTranslations,
    studioName: raw.studio?.studioName || raw.settings?.studioName,
    address: raw.studio?.address || raw.settings?.address,
    orgNumber: raw.studio?.orgNumber,
    contactEmail: raw.studio?.contactEmail || raw.settings?.contactEmail,
    contactPhone: raw.studio?.contactPhone || raw.settings?.contactPhone,
    instagram: raw.studio?.instagram || raw.settings?.instagram,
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
    tags: ['siteSettings', 'project', 'news'],
  }).catch(() => null);
});

export const getProjectsData = cache(async <T = unknown[]>(): Promise<T> => {
  return sanityFetch<T>({
    query: getProjectsQuery,
    tags: ['project'],
  }).catch(() => [] as unknown as T);
});

export const getProjectBySlug = cache(async <T = Record<string, unknown>>(slug: string): Promise<T | null> => {
  return sanityFetch<T | null>({
    query: getProjectBySlugQuery,
    params: { slug },
    tags: ['project', `project:${slug}`, 'news'],
  }).catch(() => null);
});

export const getAllProjectsSummary = cache(async <T = unknown[]>(): Promise<T> => {
  return sanityFetch<T>({
    query: getAllProjectsSummaryQuery,
    tags: ['project'],
  }).catch(() => [] as unknown as T);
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
