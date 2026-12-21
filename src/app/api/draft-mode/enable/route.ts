import { draftMode } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Aktiverer Next.js Draft Mode for forhåndsvisning av upubliserte Sanity-utkast.
 * Tillater kun relative stier på eget domene for å unngå åpne redirects.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawRedirect = searchParams.get('redirect') || '/';
  const safeRedirect =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/';

  const draft = await draftMode();
  draft.enable();

  return NextResponse.redirect(new URL(safeRedirect, request.url));
}
