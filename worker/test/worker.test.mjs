import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEmailContent,
  handleRequest,
  parseAllowedOrigins,
  sanitizeHeader,
  validatePayload,
} from '../src/index.js';

const BASE_ENV = {
  ALLOWED_ORIGINS: 'https://oguzhanocak.com,https://www.oguzhanocak.com',
  TO_EMAIL: 'info@oguzhanocak.com',
  FROM_EMAIL: 'website@oguzhanocak.com',
  FROM_NAME: 'Oğuzhan Ocak Website',
};

function makePost(body, origin = 'https://oguzhanocak.com') {
  return new Request('https://oguzhanocak-contact.omaycompany.workers.dev/api/contact', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': origin,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

test('GET /health reports Cloudflare Email Service binding status', async () => {
  const resOff = await handleRequest(
    new Request('https://oguzhanocak-contact.omaycompany.workers.dev/health'),
    BASE_ENV
  );
  assert.equal(resOff.status, 200);
  assert.deepEqual(await resOff.json(), {
    ok: true,
    service: 'oguzhanocak-contact',
    provider: 'cloudflare-email-service',
    bindingConfigured: false,
  });

  const resOn = await handleRequest(
    new Request('https://oguzhanocak-contact.omaycompany.workers.dev/health'),
    { ...BASE_ENV, EMAIL: { send: async () => ({ messageId: 'msg_1' }) } }
  );
  assert.equal(resOn.status, 200);
  assert.deepEqual(await resOn.json(), {
    ok: true,
    service: 'oguzhanocak-contact',
    provider: 'cloudflare-email-service',
    bindingConfigured: true,
  });
});

test('OPTIONS /api/contact allows configured origin and rejects unknown origin', async () => {
  const allowed = await handleRequest(
    new Request('https://oguzhanocak-contact.omaycompany.workers.dev/api/contact', {
      method: 'OPTIONS',
      headers: { Origin: 'https://oguzhanocak.com' },
    }),
    BASE_ENV
  );
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), 'https://oguzhanocak.com');
  assert.equal(allowed.headers.get('Vary'), 'Origin');

  const blocked = await handleRequest(
    new Request('https://oguzhanocak-contact.omaycompany.workers.dev/api/contact', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example' },
    }),
    BASE_ENV
  );
  assert.equal(blocked.status, 403);
  assert.equal(blocked.headers.get('Access-Control-Allow-Origin'), null);
});

test('POST /api/contact validates JSON, required fields, email, message length, and timing', async () => {
  const badJson = await handleRequest(makePost('{not json'), BASE_ENV);
  assert.equal(badJson.status, 400);

  const missing = await handleRequest(makePost({ name: 'Ada' }), BASE_ENV);
  assert.equal(missing.status, 400);

  const badEmail = await handleRequest(
    makePost({
      interest: 'Commercial representation',
      name: 'Ada Lovelace',
      company: 'Analytical Ltd',
      email: 'not-an-email',
      message: 'We are evaluating market entry into Türkiye.',
    }),
    BASE_ENV
  );
  assert.equal(badEmail.status, 400);

  const shortMsg = await handleRequest(
    makePost({
      interest: 'Commercial representation',
      name: 'Ada Lovelace',
      company: 'Analytical Ltd',
      email: 'ada@analytical.example',
      message: 'Too short',
    }),
    BASE_ENV
  );
  assert.equal(shortMsg.status, 400);

  const tooFast = await handleRequest(
    makePost({
      interest: 'Commercial representation',
      name: 'Ada Lovelace',
      company: 'Analytical Ltd',
      email: 'ada@analytical.example',
      message: 'We are evaluating market entry into Türkiye.',
      startedAt: Date.now() - 100,
    }),
    BASE_ENV
  );
  assert.equal(tooFast.status, 400);
});

test('POST /api/contact silently drops honeypot submissions without sending email', async () => {
  let called = false;
  const res = await handleRequest(
    makePost({
      interest: 'Commercial representation',
      name: 'Bot',
      company: 'Spam Corp',
      email: 'bot@spam.example',
      message: 'Buy something right now!',
      website: 'https://spam.example',
    }),
    {
      ...BASE_ENV,
      EMAIL: {
        send: async () => {
          called = true;
          return { messageId: 'should_not_send' };
        },
      },
    }
  );
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(called, false);
});

test('POST /api/contact sends structured payload via env.EMAIL.send and returns messageId', async () => {
  let capturedMessage = null;
  const res = await handleRequest(
    makePost({
      interest: 'Channel development & management',
      name: 'Ada Lovelace',
      company: 'Analytical Engines',
      email: 'ada@analytical.example',
      message: 'We would like to establish distributor coverage in Istanbul and Ankara.',
      startedAt: Date.now() - 5000,
    }),
    {
      ...BASE_ENV,
      EMAIL: {
        send: async msg => {
          capturedMessage = msg;
          return { messageId: 'cf_msg_123' };
        },
      },
    }
  );

  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://oguzhanocak.com');
  assert.deepEqual(await res.json(), { ok: true, messageId: 'cf_msg_123' });
  assert.deepEqual(capturedMessage.from, {
    email: 'website@oguzhanocak.com',
    name: 'Oğuzhan Ocak Website',
  });
  assert.equal(capturedMessage.to, 'info@oguzhanocak.com');
  assert.deepEqual(capturedMessage.replyTo, {
    email: 'ada@analytical.example',
    name: 'Ada Lovelace',
  });
  assert.equal(
    capturedMessage.subject,
    'Türkiye enquiry: Channel development & management — Analytical Engines'
  );
  assert.match(capturedMessage.text, /distributor coverage in Istanbul and Ankara/);
  assert.match(capturedMessage.html, /Analytical Engines/);
});

test('POST /api/contact prefers DESTINATION_EMAIL secret over TO_EMAIL', async () => {
  let capturedTo = null;
  const res = await handleRequest(
    makePost({
      interest: 'Commercial representation',
      name: 'Ada Lovelace',
      company: 'Analytical Engines',
      email: 'ada@analytical.example',
      message: 'Testing private destination email override.',
      startedAt: Date.now() - 5000,
    }),
    {
      ...BASE_ENV,
      DESTINATION_EMAIL: 'dest@company.example',
      EMAIL: {
        send: async msg => {
          capturedTo = msg.to;
          return { messageId: 'cf_msg_override' };
        },
      },
    }
  );
  assert.equal(res.status, 200);
  assert.equal(capturedTo, 'dest@company.example');
});

test('sanitizeHeader and buildEmailContent neutralize CRLF header injection and HTML', () => {
  assert.equal(sanitizeHeader('Acme\r\nBcc: evil@example.com'), 'Acme Bcc: evil@example.com');
  const invalidEmail = validatePayload({
    interest: 'Market entry',
    name: 'Test User',
    company: 'Acme\r\nBcc: evil@example.com',
    email: 'user@acme.example\r\nBcc: evil@example.com',
    message: 'Checking header injection protection.',
  });
  assert.equal(invalidEmail.ok, false);

  const built = buildEmailContent({
    interest: 'Market\r\nentry',
    name: 'Ada\nLovelace',
    company: 'Acme\r\nCorp',
    email: 'ada@acme.example',
    message: 'Hello <script>alert(1)</script>',
  });
  assert.ok(!/[\r\n]/.test(built.subject));
  assert.ok(built.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.deepEqual(parseAllowedOrigins(' https://a.com/ , https://b.com '), ['https://a.com', 'https://b.com']);
});

test('POST /api/contact maps missing binding and Cloudflare Email Service errors properly', async () => {
  const validBody = {
    interest: 'Commercial representation',
    name: 'Ada Lovelace',
    company: 'Analytical Ltd',
    email: 'ada@analytical.example',
    message: 'We are evaluating market entry into Türkiye.',
  };

  const missingBinding = await handleRequest(makePost(validBody), BASE_ENV);
  assert.equal(missingBinding.status, 503);
  const bodyMissing = await missingBinding.json();
  assert.equal(bodyMissing.ok, false);
  assert.match(bodyMissing.error, /info@oguzhanocak\.com/);

  const originalError = console.error;
  console.error = () => {};
  try {
    const domainError = Object.assign(new Error('domain not onboarded'), {
      code: 'E_SENDER_DOMAIN_NOT_AVAILABLE',
    });
    const resDomain = await handleRequest(makePost(validBody), {
      ...BASE_ENV,
      EMAIL: { send: async () => { throw domainError; } },
    });
    assert.equal(resDomain.status, 503);

    const rateError = Object.assign(new Error('rate limited'), {
      code: 'E_RATE_LIMIT_EXCEEDED',
    });
    const resRate = await handleRequest(makePost(validBody), {
      ...BASE_ENV,
      EMAIL: { send: async () => { throw rateError; } },
    });
    assert.equal(resRate.status, 429);

    const resGeneric = await handleRequest(makePost(validBody), {
      ...BASE_ENV,
      EMAIL: { send: async () => { throw new Error('unexpected failure'); } },
    });
    assert.equal(resGeneric.status, 502);
    const bodyGeneric = await resGeneric.json();
    assert.equal(bodyGeneric.ok, false);
    assert.match(bodyGeneric.error, /info@oguzhanocak\.com/);
  } finally {
    console.error = originalError;
  }
});
