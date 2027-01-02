import { NextResponse } from 'next/server';

const MAX_FIELD_LEN = 200;
const MAX_MESSAGE_LEN = 5000;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const {
      name,
      email,
      phone,
      projectType,
      location,
      message,
      website, // honeypot
    } = data ?? {};

    // Server-side honeypot mot spam-boter
    if (typeof website === 'string' && website.trim().length > 0) {
      return NextResponse.json({
        success: true,
        message: 'Henvendelse er registrert.',
      });
    }

    const cleanName = typeof name === 'string' ? name.trim().slice(0, MAX_FIELD_LEN) : '';
    const cleanEmail = typeof email === 'string' ? email.trim().slice(0, MAX_FIELD_LEN) : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim().slice(0, 40) : '';
    const cleanProjectType =
      typeof projectType === 'string' ? projectType.trim().slice(0, MAX_FIELD_LEN) : '';
    const cleanLocation =
      typeof location === 'string' ? location.trim().slice(0, MAX_FIELD_LEN) : '';
    const cleanMessage =
      typeof message === 'string' ? message.trim().slice(0, MAX_MESSAGE_LEN) : '';

    if (!cleanName || !cleanEmail) {
      return NextResponse.json({ error: 'Navn og e-post er påkrevd.' }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
    }

    if (cleanPhone && cleanPhone !== '+47' && cleanPhone !== '+') {
      const digits = cleanPhone.replace(/\D/g, '');
      if (digits.length < 8 || digits.length > 15) {
        return NextResponse.json(
          { error: 'Enter a valid mobile phone number' },
          { status: 400 }
        );
      }
    }

    if (!cleanMessage) {
      return NextResponse.json({ error: 'Beskriv prosjektet.' }, { status: 400 });
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    const toEmail = process.env.CONTACT_TO_EMAIL || 'hello@studiotenev.com';
    const fromEmail =
      process.env.CONTACT_FROM_EMAIL || 'Studio Tenev Nettside <noreply@studiotenev.com>';

    const plainTextBody = [
      `Ny prosjekthenvendelse via studiotenev.com`,
      ``,
      `Navn: ${cleanName}`,
      `E-post: ${cleanEmail}`,
      cleanPhone ? `Telefon: ${cleanPhone}` : null,
      cleanProjectType ? `Prosjekttype: ${cleanProjectType}` : null,
      cleanLocation ? `Sted: ${cleanLocation}` : null,
      ``,
      `Melding:`,
      cleanMessage,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif; color: #000; line-height: 1.5; max-width: 600px;">
        <h2 style="font-weight: 400; font-size: 18px; border-bottom: 1px solid #000; padding-bottom: 8px; margin-bottom: 16px;">
          Ny prosjekthenvendelse — Studio Tenev
        </h2>
        <p style="margin: 0 0 12px;">
          <strong>Navn:</strong> ${escapeHtml(cleanName)}<br />
          <strong>E-post:</strong> <a href="mailto:${escapeHtml(cleanEmail)}">${escapeHtml(cleanEmail)}</a><br />
          ${cleanPhone ? `<strong>Telefon:</strong> ${escapeHtml(cleanPhone)}<br />` : ''}
          ${cleanProjectType ? `<strong>Prosjekttype:</strong> ${escapeHtml(cleanProjectType)}<br />` : ''}
          ${cleanLocation ? `<strong>Sted:</strong> ${escapeHtml(cleanLocation)}<br />` : ''}
        </p>
        <p style="margin: 16px 0 4px;"><strong>Melding:</strong></p>
        <p style="margin: 0; white-space: pre-wrap;">${escapeHtml(cleanMessage)}</p>
      </div>
    `;

    // Leverer via Resend HTTP API (100 % Cloudflare Workers-kompatibelt uten SMTP/Node-avhengigheter)
    if (resendApiKey) {
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: cleanEmail,
          subject: `Ny henvendelse fra ${cleanName.replace(/[\r\n]+/g, ' ')}`,
          text: plainTextBody,
          html: htmlBody,
        }),
      });

      if (!emailRes.ok) {
        const errText = await emailRes.text().catch(() => '');
        console.error('Resend API feilet:', emailRes.status, errText);
        return NextResponse.json(
          { error: 'Kunne ikke levere e-posten akkurat nå. Vennligst send direkte til hello@studiotenev.com.' },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        message: 'Henvendelse er sendt.',
      });
    }

    // Lokal utvikling uten RESEND_API_KEY: logg tydelig i terminalen
    if (process.env.NODE_ENV !== 'production') {
      console.log('--- [DEV] Ny prosjekthenvendelse mottatt (RESEND_API_KEY ikke satt) ---');
      console.log(plainTextBody);
      return NextResponse.json({
        success: true,
        message: 'Henvendelse er registrert (lokal utviklingsmodus).',
      });
    }

    // I produksjon skal henvendelser aldri "forsvinne stille" dersom RESEND_API_KEY mangler
    console.error('RESEND_API_KEY mangler i produksjonsmiljøet — kunne ikke sende henvendelse.');
    return NextResponse.json(
      { error: 'E-postlevering er ikke konfigurert. Vennligst kontakt oss på hello@studiotenev.com.' },
      { status: 503 }
    );
  } catch (error) {
    console.error('Feil ved mottak av henvendelse:', error);
    return NextResponse.json(
      { error: 'Kunne ikke behandle henvendelsen.' },
      { status: 500 }
    );
  }
}
