/* Launch Pad — the HTTP shapes every endpoint shares.
 *
 * One copy of the response headers, the cookie strings and the two cross-site
 * checks, because they have to be identical on Cloudflare Pages Functions, on
 * Firebase Cloud Functions and in the browser during verification. WebCrypto
 * and the fetch globals only: no Node built-ins, no imports, so the same file
 * loads in all three.
 *
 * The rules come from the authentication specification — the cookie is §1.1,
 * the CSRF layers are §1.5, the shared response headers are §4.
 */

/* Firebase Hosting strips every inbound cookie except this one before the
   request reaches a Cloud Function. Any other name authenticates correctly on
   Cloudflare and on server.py and never sees a credential on Firebase, so the
   most constrained host names the cookie for everybody. */
export const COOKIE_NAME = '__session';

/* 12 hours, matching the token's own lifetime. There is no refresh endpoint. */
export const COOKIE_MAX_AGE = 43200;

/* A custom header cannot be set cross-origin without a CORS preflight, and
   neither host emits CORS headers. That is the third CSRF layer. */
export const APPS = ['office', 'team', 'login'];

const encoder = new TextEncoder();

const BASE_HEADERS = {
  'Content-Type': 'application/json',
  /* Firebase Hosting only passes Set-Cookie through on an uncacheable
     response, so no-store is load-bearing here rather than tidy. */
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin'
};

/* ------------------------------------------------------------------ responses */

export function json(status, body, extraHeaders) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_HEADERS, ...(extraHeaders || {}) }
  });
}

/** 204 for logout and for an unchanged watch. A 204 carrying a body is a
    runtime error in the Workers runtime, so it cannot go through json(). */
export function noContent(extraHeaders) {
  return new Response(null, {
    status: 204,
    headers: { ...BASE_HEADERS, ...(extraHeaders || {}) }
  });
}

/* -------------------------------------------------------------------- request */

/** One header, whether the caller holds a fetch Request or an Express one.
    Firebase hands the function an Express request, whose headers are a plain
    object keyed in lower case. */
export function headerOf(request, name) {
  const headers = request && request.headers;
  if (!headers) return '';
  if (typeof headers.get === 'function') return headers.get(name) || '';
  return headers[name.toLowerCase()] || headers[name] || '';
}

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch (e) {
    return '';
  }
}

function protocolOf(url) {
  try {
    return new URL(url).protocol;
  } catch (e) {
    return '';
  }
}

/** The host the browser addressed. An Express request carries a path rather
    than an absolute URL, so the Host header is the fallback, not an extra. */
function requestHost(request) {
  return hostOf(request && request.url) || headerOf(request, 'Host');
}

export function isSecureRequest(request) {
  const forwarded = headerOf(request, 'X-Forwarded-Proto');
  /* A proxy chain appends rather than replaces, so the first hop is ours. */
  if (forwarded) return forwarded.split(',')[0].trim().toLowerCase() === 'https';
  return protocolOf(request && request.url) === 'https:';
}

/** Origin (falling back to Referer) must name the host the request went to.
    Absent on a non-GET is a refusal: the client is fetch-only, so Origin is
    always present on a real write, and a form POST from another site is not. */
export function checkOrigin(request) {
  const method = String((request && request.method) || 'GET').toUpperCase();
  const stated = headerOf(request, 'Origin') || headerOf(request, 'Referer');
  if (!stated) return method === 'GET' || method === 'HEAD';

  const host = hostOf(stated);
  return host !== '' && host === requestHost(request);
}

export function requireApp(request) {
  return APPS.indexOf(headerOf(request, 'X-LP-App')) !== -1;
}

/* --------------------------------------------------------------------- cookie */

export function sessionCookie(token, secure) {
  const parts = [
    COOKIE_NAME + '=' + token,
    'Path=/',                     // one session covers both apps and both API trees
    'HttpOnly',                   // no script on either side reads it
    'SameSite=Lax',               // Strict would sign people out of inbound links
    'Max-Age=' + COOKIE_MAX_AGE
  ];
  /* Only over TLS. server.py binds plain HTTP on 127.0.0.1 and a Secure cookie
     would not be stored there, so local dev would stop matching production. */
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

/** A browser matches a deletion on name and path alone, so none of the
    attributes above need repeating to retire the cookie. */
export function clearCookie() {
  return COOKIE_NAME + '=; Path=/; Max-Age=0';
}

export function readCookie(request, name) {
  const header = headerOf(request, 'Cookie');
  if (!header) return null;

  for (const pair of header.split(';')) {
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    /* The token is base64url and dots throughout, so there is nothing here to
       percent-decode. */
    if (pair.slice(0, eq).trim() === name) return pair.slice(eq + 1).trim();
  }
  return null;
}

/* --------------------------------------------------------------------- base64url */

export function b64uEnc(bytes) {
  let binary = '';
  /* One character at a time: String.fromCharCode(...bytes) overflows the call
     stack on anything large, and this is also given whole request bodies. */
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** The inverse, tolerant of the padding b64uEnc removed, and deliberately
    stricter than base64 needs to be so that nothing decodes here which
    authlib.b64u_dec would refuse. Throws on anything outside the base64url
    alphabet; every caller in token.mjs treats that as one more rejection. */
export function b64uDec(text) {
  const source = String(text);

  /* atob ignores ASCII whitespace, so without this a signature carrying a stray
     newline decoded to the same 32 bytes and the token verified here, while
     authlib.b64u_dec pads from a length that still counts the newline and
     raises Incorrect padding on a real 43-character signature. The signature is
     the one part of a token that is decoded rather than signed, so it is the
     one part where a character neither implementation means to accept can
     change the verdict instead of the bytes. '+', '/' and '=' go for the same
     reason: this alphabet is base64url and nothing else. */
  if (!/^[A-Za-z0-9_-]*$/.test(source)) throw new Error('not base64url');

  const standard = source.replace(/-/g, '+').replace(/_/g, '/');
  const padded = standard + '='.repeat((4 - (standard.length % 4)) % 4);
  const binary = atob(padded);

  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

/* ------------------------------------------------------------------ comparison */

function asBytes(value) {
  if (value instanceof Uint8Array) return value;
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return encoder.encode(String(value));
}

/** Constant-time for equal lengths, which is what hmac.compare_digest gives the
    Python side. The Workers runtime has no crypto.timingSafeEqual. */
export function timingSafeEqual(a, b) {
  const left = asBytes(a);
  const right = asBytes(b);
  if (left.length !== right.length) return false;

  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left[i] ^ right[i];
  return diff === 0;
}
