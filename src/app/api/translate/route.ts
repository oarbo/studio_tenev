import { NextResponse } from 'next/server';
import { applySmartQuotes } from '@/utils/typography';
import { toBritishEnglish } from '@/utils/britishEnglish';

const MAX_TRANSLATE_CHARS = 8000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(clientKey);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function isAuthorizedOrigin(request: Request): boolean {
  // Dersom egen hemmelig nøkkel er konfigurert, sjekk den først
  const secret = process.env.TRANSLATE_API_SECRET;
  if (secret) {
    const provided = request.headers.get('x-translate-secret');
    if (provided === secret) return true;
  }

  // Kun tillat kall fra egen opprinnelse (Sanity Studio på /admin)
  const reqUrl = new URL(request.url);
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');

  if (origin) {
    try {
      if (new URL(origin).host === reqUrl.host) return true;
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const refUrl = new URL(referer);
      if (refUrl.host === reqUrl.host && refUrl.pathname.startsWith('/admin')) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

function parseGoogleSegments(data: unknown): string | null {
  if (Array.isArray(data) && Array.isArray(data[0])) {
    return data[0]
      .map((segment: unknown) => (Array.isArray(segment) && typeof segment[0] === 'string' ? segment[0] : ''))
      .filter(Boolean)
      .join('');
  }
  return null;
}

async function translateWithGooglePost(text: string, from: string, to: string): Promise<string> {
  const params = new URLSearchParams({
    client: 'gtx',
    sl: from,
    tl: to,
    dt: 't',
    q: text.trim(),
  });

  const res = await fetch('https://translate.googleapis.com/translate_a/single', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    },
    body: params.toString(),
  });

  if (!res.ok) {
    throw new Error(`Google POST upstream returned ${res.status}`);
  }

  const parsed = parseGoogleSegments(await res.json());
  if (parsed !== null) return parsed;
  throw new Error('Google POST unexpected format');
}

async function translateWithMyMemory(text: string, from: string, to: string): Promise<string> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text.trim()
  )}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(to)}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)',
    },
  });

  if (!res.ok) {
    throw new Error(`MyMemory upstream returned ${res.status}`);
  }

  const data: { responseData?: { translatedText?: string } } = await res.json();
  if (data?.responseData?.translatedText) {
    return data.responseData.translatedText
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
  }
  throw new Error('MyMemory empty response');
}

async function translateWithGoogleGet(text: string, from: string, to: string): Promise<string> {
  const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=${encodeURIComponent(
    from
  )}&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(text.trim())}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    },
  });

  if (!res.ok) {
    throw new Error(`Google GET upstream returned ${res.status}`);
  }

  const parsed = parseGoogleSegments(await res.json());
  if (parsed !== null) return parsed;
  throw new Error('Google GET unexpected format');
}

async function translateSingleChunk(chunk: string, from: string, to: string): Promise<string> {
  const trimmed = chunk.trim();
  if (!trimmed) return '';

  try {
    return await translateWithGooglePost(trimmed, from, to);
  } catch (err) {
    console.warn('Translate provider 1 (Google POST) failed:', err instanceof Error ? err.message : err);
  }

  try {
    return await translateWithMyMemory(trimmed, from, to);
  } catch (err) {
    console.warn('Translate provider 2 (MyMemory) failed:', err instanceof Error ? err.message : err);
  }

  try {
    return await translateWithGoogleGet(trimmed, from, to);
  } catch (err) {
    console.warn('Translate provider 3 (Google GET) failed:', err instanceof Error ? err.message : err);
  }

  throw new Error('Alle oversettelsestjenester var midlertidig utilgjengelige.');
}

export async function POST(request: Request) {
  try {
    if (!isAuthorizedOrigin(request)) {
      return NextResponse.json({ error: 'Ingen tilgang.' }, { status: 403 });
    }

    const clientIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown';

    if (!checkRateLimit(clientIp)) {
      return NextResponse.json(
        { error: 'For mange forespørsler. Prøv igjen om ett minutt.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { text, from = 'no', to = 'en-GB' } = body ?? {};

    if (!text || typeof text !== 'string' || text.trim() === '') {
      return NextResponse.json({ translatedText: '' });
    }

    if (text.length > MAX_TRANSLATE_CHARS) {
      return NextResponse.json(
        { error: `Teksten overstiger maksgrensen på ${MAX_TRANSLATE_CHARS} tegn.` },
        { status: 413 }
      );
    }

    const paragraphs = text.split(/\n\s*\n/);
    const translatedParagraphs: string[] = [];

    for (const para of paragraphs) {
      if (!para.trim()) {
        translatedParagraphs.push('');
      } else {
        const translated = await translateSingleChunk(para, from, to);
        translatedParagraphs.push(translated);
      }
    }

    let result = translatedParagraphs.join('\n\n');

    if (typeof to === 'string' && to.toLowerCase().startsWith('en')) {
      result = toBritishEnglish(result);
    }

    result = applySmartQuotes(result);
    return NextResponse.json({ translatedText: result || applySmartQuotes(text) });
  } catch (error) {
    console.error('Translation error:', error);
    return NextResponse.json(
      {
        error: 'Kunne ikke oversette teksten',
        details: error instanceof Error ? error.message : 'Ukjent feil',
      },
      { status: 500 }
    );
  }
}
