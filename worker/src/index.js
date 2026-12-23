const DEFAULT_TO_EMAIL = 'info@oguzhanocak.com';
const DEFAULT_FROM_EMAIL = 'website@oguzhanocak.com';
const DEFAULT_FROM_NAME = 'Oğuzhan Ocak Website';
const MAX_BODY_BYTES = 16 * 1024;
const MIN_SUBMIT_MS = 1500;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DOMAIN_PENDING_CODES = new Set([
  'E_SENDER_DOMAIN_NOT_AVAILABLE',
  'E_SENDER_DOMAIN_NOT_CONFIGURED',
  'E_EMAIL_SENDING_NOT_READY',
  'E_RECIPIENT_NOT_ALLOWED',
  'E_RECIPIENT_PLAN_RESTRICTED',
]);

export function parseAllowedOrigins(raw) {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(',')
    .map(origin => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function sanitizeHeader(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function corsHeaders(origin) {
  const headers = {
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Max-Age': '86400',
  };
  if (origin) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function jsonResponse(payload, status, allowedOrigin) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(allowedOrigin),
    },
  });
}

function resolveAllowedOrigin(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return { origin: null, allowed: true, matchedOrigin: '' };
  const normalized = origin.trim().replace(/\/+$/, '');
  const allowlist = parseAllowedOrigins(env.ALLOWED_ORIGINS);
  const allowed = allowlist.includes(normalized);
  return { origin: normalized, allowed, matchedOrigin: allowed ? normalized : '' };
}

export function validatePayload(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Invalid enquiry payload.' };
  }

  const website = typeof input.website === 'string' ? input.website.trim() : '';
  if (website.length > 0) {
    return { ok: true, spam: true };
  }

  if (input.startedAt !== undefined && input.startedAt !== null && input.startedAt !== '') {
    const startedAt = Number(input.startedAt);
    if (!Number.isFinite(startedAt) || Date.now() - startedAt < MIN_SUBMIT_MS) {
      return { ok: false, error: 'Please wait a moment before submitting your enquiry.' };
    }
  }

  const interestRaw = typeof input.interest === 'string' ? sanitizeHeader(input.interest) : '';
  const interest = interestRaw || 'General enquiry';
  const name = typeof input.name === 'string' ? sanitizeHeader(input.name) : '';
  const company = typeof input.company === 'string' ? sanitizeHeader(input.company) : '';
  const emailRaw = typeof input.email === 'string' ? input.email.trim() : '';
  const message = typeof input.message === 'string' ? input.message.trim() : '';

  if (interest.length < 2 || interest.length > 120) {
    return { ok: false, error: 'Please select a valid area of interest.' };
  }
  if (name.length < 2 || name.length > 120) {
    return { ok: false, error: 'Please enter your name (2–120 characters).' };
  }
  if (company.length < 2 || company.length > 160) {
    return { ok: false, error: 'Please enter your company name (2–160 characters).' };
  }
  if (/[\r\n]/.test(emailRaw) || emailRaw.length > 200 || !EMAIL_PATTERN.test(emailRaw)) {
    return { ok: false, error: 'Please enter a valid work email address.' };
  }
  if (message.length < 10 || message.length > 4000) {
    return { ok: false, error: 'Please include a short message (10–4000 characters).' };
  }

  return {
    ok: true,
    spam: false,
    data: {
      interest,
      name,
      company,
      email: sanitizeHeader(emailRaw),
      message,
    },
  };
}

export function buildEmailContent(data) {
  const safeInterest = sanitizeHeader(data.interest);
  const safeCompany = sanitizeHeader(data.company);
  const safeName = sanitizeHeader(data.name);
  const safeEmail = sanitizeHeader(data.email);
  const subject = `Türkiye enquiry: ${safeInterest} — ${safeCompany}`;

  const text = [
    'New enquiry from oguzhanocak.com',
    '',
    `Area of interest: ${safeInterest}`,
    `Name: ${safeName}`,
    `Company: ${safeCompany}`,
    `Work email: ${safeEmail}`,
    '',
    'Message:',
    data.message,
  ].join('\n');

  const html = `<!doctype html>
<html lang="en">
<body style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#172f45;line-height:1.6">
  <h2 style="margin:0 0 16px;font-size:18px;color:#1e4b80">New enquiry from oguzhanocak.com</h2>
  <table style="border-collapse:collapse;margin-bottom:20px;font-size:14px">
    <tr><td style="padding:4px 16px 4px 0;font-weight:600">Area of interest</td><td style="padding:4px 0">${escapeHtml(safeInterest)}</td></tr>
    <tr><td style="padding:4px 16px 4px 0;font-weight:600">Name</td><td style="padding:4px 0">${escapeHtml(safeName)}</td></tr>
    <tr><td style="padding:4px 16px 4px 0;font-weight:600">Company</td><td style="padding:4px 0">${escapeHtml(safeCompany)}</td></tr>
    <tr><td style="padding:4px 16px 4px 0;font-weight:600">Work email</td><td style="padding:4px 0"><a href="mailto:${escapeHtml(safeEmail)}">${escapeHtml(safeEmail)}</a></td></tr>
  </table>
  <p style="margin:0 0 6px;font-size:14px;font-weight:600">Message</p>
  <div style="white-space:pre-wrap;font-size:14px;padding:14px 16px;background:#f8fafb;border:1px solid #cbd7e1;border-radius:4px">${escapeHtml(data.message)}</div>
</body>
</html>`;

  return { subject, text, html };
}

async function readJsonWithLimit(request) {
  const contentLength = request.headers.get('Content-Length');
  if (contentLength && Number(contentLength) > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }

  let rawText;
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }

  if (new TextEncoder().encode(rawText).byteLength > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }

  try {
    return { ok: true, value: JSON.parse(rawText) };
  } catch {
    return { ok: false, status: 400, error: 'Request body must be valid JSON.' };
  }
}

export async function handleRequest(request, env = {}) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  const { allowed, matchedOrigin } = resolveAllowedOrigin(request, env);

  if (method === 'GET' && pathname === '/health') {
    return jsonResponse(
      {
        ok: true,
        service: 'oguzhanocak-contact',
        provider: 'cloudflare-email-service',
        bindingConfigured: Boolean(env.EMAIL && typeof env.EMAIL.send === 'function'),
      },
      200,
      matchedOrigin
    );
  }

  const isContactPath = pathname === '/' || pathname === '/api/contact';
  if (!isContactPath) {
    return jsonResponse({ ok: false, error: 'Not found.' }, 404, matchedOrigin);
  }

  if (method === 'OPTIONS') {
    if (!allowed) {
      return jsonResponse({ ok: false, error: 'Origin not allowed.' }, 403, '');
    }
    return new Response(null, { status: 204, headers: corsHeaders(matchedOrigin) });
  }

  if (method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, matchedOrigin);
  }

  if (!allowed) {
    return jsonResponse({ ok: false, error: 'Origin not allowed.' }, 403, '');
  }

  const parsed = await readJsonWithLimit(request);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, matchedOrigin);
  }

  const validation = validatePayload(parsed.value);
  if (!validation.ok) {
    return jsonResponse({ ok: false, error: validation.error }, 400, matchedOrigin);
  }

  if (validation.spam) {
    return jsonResponse({ ok: true }, 200, matchedOrigin);
  }

  if (!env.EMAIL || typeof env.EMAIL.send !== 'function') {
    return jsonResponse(
      {
        ok: false,
        error: 'Email service binding is not configured. Please email info@oguzhanocak.com directly.',
      },
      503,
      matchedOrigin
    );
  }

  const toEmail = sanitizeHeader(env.DESTINATION_EMAIL || env.TO_EMAIL || DEFAULT_TO_EMAIL);
  const fromEmail = sanitizeHeader(env.FROM_EMAIL || DEFAULT_FROM_EMAIL);
  const fromName = sanitizeHeader(env.FROM_NAME || DEFAULT_FROM_NAME);
  const content = buildEmailContent(validation.data);

  try {
    const sendResult = await env.EMAIL.send({
      from: { email: fromEmail, name: fromName },
      to: toEmail,
      replyTo: { email: validation.data.email, name: validation.data.name },
      subject: sanitizeHeader(content.subject),
      html: content.html,
      text: content.text,
    });
    return jsonResponse({ ok: true, messageId: sendResult?.messageId || null }, 200, matchedOrigin);
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? String(error.code) : undefined;
    const message = error instanceof Error ? error.message : String(error);
    console.error(JSON.stringify({ event: 'email_send_failed', code: code || null, message }));

    if (code === 'E_RATE_LIMIT_EXCEEDED') {
      return jsonResponse(
        {
          ok: false,
          error: 'Too many requests right now. Please try again shortly or email info@oguzhanocak.com.',
        },
        429,
        matchedOrigin
      );
    }

    if (code && DOMAIN_PENDING_CODES.has(code)) {
      return jsonResponse(
        {
          ok: false,
          error: 'Email delivery is still being activated for this domain. Please email info@oguzhanocak.com directly.',
        },
        503,
        matchedOrigin
      );
    }

    return jsonResponse(
      {
        ok: false,
        error: 'Unable to deliver enquiry right now. Please email info@oguzhanocak.com directly.',
      },
      502,
      matchedOrigin
    );
  }
}

export default {
  async fetch(request, env) {
    return handleRequest(request, env);
  },
};
