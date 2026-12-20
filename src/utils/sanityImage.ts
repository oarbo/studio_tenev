export interface SanityCrop {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export interface SanityImageDimensions {
  width?: number;
  height?: number;
  aspectRatio?: number;
}

/**
 * Legger til query-parametre på en Sanity CDN bilde-URL uten å overskrive eksisterende
 * parametre som ?rect=x,y,w,h.
 */
export function withSanityImageParams(
  url: string,
  params: Record<string, string | number>
): string {
  try {
    const parsed = new URL(url);
    for (const [key, value] of Object.entries(params)) {
      parsed.searchParams.set(key, String(value));
    }
    return parsed.href;
  } catch {
    return url;
  }
}

export function applyCropToSanityImage(
  url?: string,
  dimensions?: SanityImageDimensions | null,
  crop?: SanityCrop | null,
  fallbackAspectRatio?: number
): { url?: string; aspectRatio?: number; wasCropped: boolean } {
  const baseAspect = dimensions?.aspectRatio || fallbackAspectRatio;
  if (!url || !crop || typeof crop !== 'object') {
    return { url, aspectRatio: baseAspect, wasCropped: false };
  }

  const top = Math.max(0, Math.min(0.95, Number(crop.top) || 0));
  const bottom = Math.max(0, Math.min(0.95, Number(crop.bottom) || 0));
  const left = Math.max(0, Math.min(0.95, Number(crop.left) || 0));
  const right = Math.max(0, Math.min(0.95, Number(crop.right) || 0));

  const wFrac = 1 - left - right;
  const hFrac = 1 - top - bottom;
  if (wFrac <= 0.01 || hFrac <= 0.01) {
    return { url, aspectRatio: baseAspect, wasCropped: false };
  }

  const hasCrop = top > 0.001 || bottom > 0.001 || left > 0.001 || right > 0.001;
  if (!hasCrop) {
    return { url, aspectRatio: baseAspect, wasCropped: false };
  }

  const origW = dimensions?.width;
  const origH = dimensions?.height;

  if (origW && origH && origW > 0 && origH > 0) {
    const x = Math.round(left * origW);
    const y = Math.round(top * origH);
    const w = Math.max(1, Math.round(wFrac * origW));
    const h = Math.max(1, Math.round(hFrac * origH));
    return {
      url: withSanityImageParams(url, { rect: `${x},${y},${w},${h}` }),
      aspectRatio: w / h,
      wasCropped: true,
    };
  }

  return {
    url,
    aspectRatio: baseAspect ? baseAspect * (wFrac / hFrac) : undefined,
    wasCropped: false,
  };
}

/**
 * Går rekursivt gjennom Sanity GROQ-resultater og anvender lagret `crop` på både
 * Sanity CDN URL (?rect=x,y,w,h) og beregnet `aspectRatio` på tvers av hele nettstedet.
 */
export function applySanityCropsRecursive<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => applySanityCropsRecursive(item)) as unknown as T;
  }

  if (!input || typeof input !== 'object') {
    return input;
  }

  const source = input as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const [key, val] of Object.entries(source)) {
    out[key] = applySanityCropsRecursive(val);
  }

  // Mønster 1: { url, aspectRatio, crop, dimensions, lqip }
  if (typeof out.url === 'string' && out.crop && typeof out.crop === 'object') {
    const { url, aspectRatio, wasCropped } = applyCropToSanityImage(
      out.url,
      out.dimensions as SanityImageDimensions | undefined,
      out.crop as SanityCrop,
      typeof out.aspectRatio === 'number' ? out.aspectRatio : undefined
    );
    if (wasCropped) {
      if (url) out.url = url;
      if (aspectRatio) out.aspectRatio = aspectRatio;
      out.lqip = undefined;
    }
  }

  // Mønster 2: { image, imageAspectRatio, imageCrop, imageDimensions, imageLqip }
  if (typeof out.image === 'string' && out.imageCrop && typeof out.imageCrop === 'object') {
    const { url, aspectRatio, wasCropped } = applyCropToSanityImage(
      out.image,
      out.imageDimensions as SanityImageDimensions | undefined,
      out.imageCrop as SanityCrop,
      typeof out.imageAspectRatio === 'number' ? out.imageAspectRatio : undefined
    );
    if (wasCropped) {
      if (url) out.image = url;
      if (aspectRatio) out.imageAspectRatio = aspectRatio;
      out.imageLqip = undefined;
    }
  }

  // Mønster 3: { coverImage, coverImageAspectRatio, coverImageCrop, coverImageDimensions, coverImageLqip }
  if (
    typeof out.coverImage === 'string' &&
    out.coverImageCrop &&
    typeof out.coverImageCrop === 'object'
  ) {
    const { url, aspectRatio, wasCropped } = applyCropToSanityImage(
      out.coverImage,
      out.coverImageDimensions as SanityImageDimensions | undefined,
      out.coverImageCrop as SanityCrop,
      typeof out.coverImageAspectRatio === 'number' ? out.coverImageAspectRatio : undefined
    );
    if (wasCropped) {
      if (url) out.coverImage = url;
      if (aspectRatio) out.coverImageAspectRatio = aspectRatio;
      out.coverImageLqip = undefined;
    }
  }

  return out as T;
}
