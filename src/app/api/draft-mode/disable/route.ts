import { draftMode } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Deaktiverer Next.js Draft Mode og går tilbake til publisert innhold.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawRedirect = searchParams.get('redirect') || '/';
  const safeRedirect =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/';

  const draft = await draftMode();
  draft.disable();

  return NextResponse.redirect(new URL(safeRedirect, request.url));
}
