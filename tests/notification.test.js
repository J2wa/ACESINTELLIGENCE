import test from 'node:test';
import assert from 'node:assert/strict';
import endpoint from '../api/inquiry-notification.js';

test('only a trusted worker can request a fixed-recipient notification with a provider receipt', async t => {
  process.env.INQUIRY_NOTIFICATION_SECRET = 'test';
  process.env.connect_RESEND_EMAIL_DOMAIN = 'example.test';
  process.env.connect_RESEND_API_KEY = 'test';
  process.env.INQUIRY_RECIPIENT_EMAIL = 'inquiries@example.test';
  const key = 'aces/' + crypto.randomUUID();
  const req = token => new Request('https://example.test', {
    method:'POST',headers:{authorization:'Bearer '+token,'idempotency-key':key},
    body: JSON.stringify({to:['other@example.test'],reply_to:'qa@example.test',text:'QA',
      subject:'New ACES inquiry — music (acesintelligence.xyz)'})
  });
  const send = t.mock.method(globalThis,'fetch',async () => Response.json({id:'receipt'}));
  assert.equal((await endpoint.fetch(req('invalid'))).status,401);
  assert.equal(send.mock.callCount(),0);
  assert.equal((await (await endpoint.fetch(req('test'))).json()).id,'receipt');
  const options = send.mock.calls[0].arguments[1];
  assert.equal(options.headers['Idempotency-Key'],key);
  assert.deepEqual(JSON.parse(options.body).to,['inquiries@example.test']);
  send.mock.mockImplementation(async () => Response.json({}, {status:500}));
  assert.equal((await endpoint.fetch(req('test'))).status,502);
});
