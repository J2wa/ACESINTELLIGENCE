import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleSubmission as handle } from '../lib/submissions.js';

const id = '00000000-1111-2222-3333-444444444444';
const configured = {
  VERCEL_URL: 'preview.invalid', connect_RESEND_API_KEY: 'test', connect_RESEND_EMAIL_DOMAIN: 'example.invalid',
  ACES_LEADS_WEBHOOK_URL: 'https://leads.invalid/inquiry', ACES_INBOUND_LEAD_SECRET: 'test'
};

function request(valid = true, kind = 'inquiry') {
  const data = new FormData();
  const fields = { kind, startedAt: String(Date.now() - 5000), submissionId: id, consent: 'yes',
    name: 'Fixture', email: valid ? 'test@example.invalid' : '', service: 'Music',
    message: 'Synthetic preview inquiry', ALLOW_PREVIEW_LIVE_DELIVERY: '1' };
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  if (kind === 'application') {
    data.set('phone', '12345678');
    data.set('resume', new Blob(['%PDF-1.4 synthetic %%EOF']), 'test.pdf');
  }
  return new Request('https://preview.invalid/api/submit', {
    method: 'POST', headers: { origin: 'https://preview.invalid' }, body: data
  });
}

test('preview validates, then returns a synthetic receipt without any fetch', async t => {
  const network = t.mock.method(globalThis, 'fetch', async () => { throw Error('Unexpected delivery'); });
  for (const settings of [configured, { ...configured, ALLOW_PREVIEW_LIVE_DELIVERY: 'true' }, { VERCEL_URL: 'preview.invalid' }]) {
    const env = { ...settings, VERCEL_ENV: 'preview' };
    assert.equal((await handle(request(false), { env })).status, 400);
    for (const req of [request(), request(true, 'application')]) {
      const response = await handle(req, { env });
      assert.equal(response.status, 200);
      const receipt = await response.json();
      assert.equal(receipt.submissionId, id);
      assert.ok(receipt.ok && receipt.synthetic && receipt.preview);
      assert.equal(receipt.leadsSynced, false);
      assert.equal(receipt.emailSent, false);
    }
  }
  assert.equal(network.mock.callCount(), 0);
});

test('production and explicit preview opt-in retain both delivery paths with mocked endpoints', async () => {
  for (const mode of [{ VERCEL_ENV: 'production' }, { VERCEL_ENV: 'preview', ALLOW_PREVIEW_LIVE_DELIVERY: '1' }]) {
    const calls = [];
    const send = async url => { calls.push(url); return Response.json({ id: 'fixture' }); };
    const response = await handle(request(), { env: { ...configured, ...mode }, send });
    assert.equal(response.status, 200);
    assert.deepEqual(calls, ['https://api.resend.com/emails', configured.ACES_LEADS_WEBHOOK_URL]);
  }
});
