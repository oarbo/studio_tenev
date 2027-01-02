import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

interface SanityWebhookPayload {
  _type?: string;
  _id?: string;
  slug?: { current?: string } | string;
}

/**
 * Verifiserer Sanity webhook-signatur (HMAC-SHA256 via Web Crypto API — fungerer på Cloudflare Workers og Node).
 * Støtter også direkte Bearer / x-revalidate-secret header for enkel manuell eller CI-testing.
 */
/**
 * Constant-time strengsammenligning (Cloudflare Workers- og Node-kompatibel)
 * for å unngå timing-lekkasjer ved verifisering av webhook-signatur/secret.
 */
function timingSafeEqualString(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

async function verifyWebhookSecret(request: NextRequest, rawBody: string): Promise<boolean> {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    return false;
  }

  // 1. Direkte hemmelig header (f.eks. ved manuell webhook-konfigurasjon i Sanity)
  const directHeader =
    request.headers.get('x-revalidate-secret') ||
    request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (directHeader && timingSafeEqualString(directHeader, secret)) {
    return true;
  }

  // 2. Sanity innebygd signatur-header (sanity-webhook-signature: t=...,v1=...)
  const sigHeader = request.headers.get('sanity-webhook-signature');
  if (!sigHeader) return false;

  const parts = Object.fromEntries(
    sigHeader.split(',').map((pair) => {
      const [k, v] = pair.split('=');
      return [k?.trim(), v?.trim()];
    })
  );

  const timestamp = parts['t'];
  const signature = parts['v1'];
  if (!timestamp || !signature) return false;

  // Beskytt mot replay-angrep (maks 5 minutter avvik)
  const ageMs = Math.abs(Date.now() - Number(timestamp));
  if (Number.isNaN(ageMs) || ageMs > 5 * 60 * 1000) {
    return false;
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signed = await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${rawBody}`));
  const base64 = btoa(String.fromCharCode(...new Uint8Array(signed)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return timingSafeEqualString(base64, signature);
}

export async function POST(request: NextRequest) {
  try {
    if (!process.env.SANITY_REVALIDATE_SECRET) {
      return NextResponse.json(
        { error: 'SANITY_REVALIDATE_SECRET er ikke konfigurert i miljøvariablene.' },
        { status: 500 }
      );
    }

    const rawBody = await request.text();
    const isValid = await verifyWebhookSecret(request, rawBody);

    if (!isValid) {
      return NextResponse.json({ error: 'Ugyldig webhook-signatur.' }, { status: 401 });
    }

    const body: SanityWebhookPayload = rawBody ? JSON.parse(rawBody) : {};
    const docType = body._type;
    const slug = typeof body.slug === 'string' ? body.slug : body.slug?.current;

    const revalidatedTags: string[] = [];

    if (docType === 'project') {
      revalidateTag('project', { expire: 0 });
      revalidatedTags.push('project');
      if (slug) {
        revalidateTag(`project:${slug}`, { expire: 0 });
        revalidatedTags.push(`project:${slug}`);
        revalidatePath(`/work/${slug}`);
        revalidatePath(`/en/work/${slug}`);
      }
      revalidatePath('/work');
      revalidatePath('/en/work');
      revalidatePath('/');
      revalidatePath('/en');
    } else if (docType === 'projectOrder') {
      revalidateTag('projectOrder', { expire: 0 });
      revalidateTag('project', { expire: 0 });
      revalidatedTags.push('projectOrder', 'project');
      revalidatePath('/work');
      revalidatePath('/en/work');
    } else if (docType === 'news') {
      revalidateTag('news', { expire: 0 });
      revalidatedTags.push('news');
      revalidatePath('/news');
      revalidatePath('/en/news');
      revalidatePath('/');
      revalidatePath('/en');
    } else if (docType === 'studio') {
      revalidateTag('studio', { expire: 0 });
      revalidatedTags.push('studio');
      revalidatePath('/studio');
      revalidatePath('/en/studio');
      revalidatePath('/applications');
      revalidatePath('/en/applications');
    } else if (docType === 'landingPage') {
      revalidateTag('landingPage', { expire: 0 });
      revalidatedTags.push('landingPage');
      revalidatePath('/');
      revalidatePath('/en');
    } else if (docType === 'servicesPage') {
      revalidateTag('servicesPage', { expire: 0 });
      revalidatedTags.push('servicesPage');
      revalidatePath('/tjenester');
      revalidatePath('/en/services');
    } else if (docType === 'imprintPage') {
      revalidateTag('imprintPage', { expire: 0 });
      revalidatedTags.push('imprintPage');
      revalidatePath('/imprint-and-privacy-policy');
      revalidatePath('/en/imprint-and-privacy-policy');
    } else if (docType === 'siteSettings') {
      revalidateTag('siteSettings', { expire: 0 });
      revalidatedTags.push('siteSettings');
      revalidatePath('/', 'layout');
    } else {
      // Fallback: revalider alle hoved-tags dersom payload mangler _type
      for (const tag of ['siteSettings', 'imprintPage', 'landingPage', 'studio', 'servicesPage', 'project', 'projectOrder', 'news']) {
        revalidateTag(tag, { expire: 0 });
        revalidatedTags.push(tag);
      }
      revalidatePath('/', 'layout');
    }

    revalidatePath('/sitemap.xml');

    return NextResponse.json({
      revalidated: true,
      docType: docType || 'all',
      slug: slug || null,
      tags: revalidatedTags,
      now: Date.now(),
    });
  } catch (error) {
    console.error('Sanity webhook revalidation error:', error);
    return NextResponse.json({ error: 'Kunne ikke behandle webhook.' }, { status: 500 });
  }
}
