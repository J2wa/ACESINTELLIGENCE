import { timingSafeEqual } from 'node:crypto';

// Server-to-server only. Leads owns the outbox and supplies a stable delivery
// key. Keep the existing Resend credential and the recipient list on this site.
async function notify(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const secret = process.env.INQUIRY_NOTIFICATION_SECRET;
  const expected = Buffer.from('Bearer ' + secret);
  const actual = Buffer.from(request.headers.get('authorization') || '');
  if (!secret || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return new Response(null, { status: 401 });
  }
  const key = request.headers.get('idempotency-key') || '';
  const body = await request.json().catch(() => null);
  if (!/^aces\/[a-z0-9_-]{1,120}$/i.test(key) ||
      typeof body?.reply_to !== 'string' || !/^[^\s<>@,;:]+@[^\s<>@,;:]+\.[^\s<>@,;:]+$/.test(body.reply_to) ||
      typeof body.subject !== 'string' || !/^New ACES inquiry — [a-z0-9-]{1,64} \((?:agents\.|business\.)?acesintelligence\.xyz\)$/.test(body.subject) ||
      typeof body.text !== 'string' || !body.text || body.text.length > 30000) {
    return new Response(null, { status: 400 });
  }
  const apiKey = process.env.connect_RESEND_API_KEY || process.env.RESEND_API_KEY;
  const domain = (process.env.connect_RESEND_EMAIL_DOMAIN || process.env.RESEND_EMAIL_DOMAIN || '').trim();
  if (!apiKey || !domain) return new Response(null, { status: 503 });
  const to = process.env.INQUIRY_RECIPIENT_EMAIL?.trim() || 'partners@acesintelligence.xyz';
  const copy = 'acesintelligenceph@gmail.com';
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify({
        from: 'ACES Intelligence <forms@' + domain + '>', to: [to],
        ...(to.toLowerCase() === copy ? {} : { bcc: [copy] }),
        reply_to: body.reply_to, subject: body.subject, text: body.text
      })
    });
    if (response.ok) {
      const { id } = await response.json();
      if (typeof id === 'string' && id) return Response.json({ id });
    }
    console.error('inquiry_notification_rejected', response.status);
  } catch { /* The Leads worker retains the pending delivery. */ }
  return new Response(null, { status: 502 });
}

export default { fetch: notify };
