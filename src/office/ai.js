/* The assistant's connection to a model.

   OpenAI-compatible chat completions, in one of two modes:

   - Proxy (production). If the site serves /api/ai — a Cloudflare Pages
     Function or a Firebase Function — requests go there and the key stays on
     the server. The browser never sees it. This is detected at boot.
   - Direct (local development). Requests go straight to OpenRouter with the key
     from Settings → AI router or ai.local.js.

   SECURITY: in direct mode the key is in the browser, so anyone with access to
   the machine can read it. That is fine on your own laptop and is NOT fine on a
   deployed site — see DEPLOY.md. */

import { OPENROUTER_BASE_URL, OPENROUTER_MODEL } from './ai.local.js';

export const DEFAULT_BASE_URL = OPENROUTER_BASE_URL;
export const DEFAULT_MODEL = OPENROUTER_MODEL;

/** Where the server-side proxy lives, when there is one. */
export const PROXY_PATH = '/api/ai';

/* OpenRouter attributes browser traffic with these; they are not secrets. */
const APP_TITLE = 'Launch Pad CRM';

/* null until probed, then true/false. Module-level so one probe serves the
   whole session. */
let proxyAvailable = null;

/**
 * Ask the host once whether it proxies for us. Cheap, cached, and safe to call
 * before every request — it only goes to the network the first time.
 */
export async function detectProxy() {
  if (proxyAvailable !== null) return proxyAvailable;
  try {
    const res = await fetch(PROXY_PATH, { method: 'GET' });
    /* The proxy answers a bare GET with a small JSON banner. Anything else —
       a 404 page, an SPA fallback returning HTML — means no proxy. */
    const ok = res.ok && /json/.test(res.headers.get('content-type') || '');
    proxyAvailable = ok && !!(await res.json()).launchpadProxy;
  } catch (e) {
    proxyAvailable = false;
  }
  return proxyAvailable;
}

export const usingProxy = () => proxyAvailable === true;

/** Resolve the endpoint for a slot, falling back to the shared base URL. */
export function endpointFor(state, slot) {
  if (usingProxy()) return PROXY_PATH + '/chat/completions';
  const perSlot = (state.apiUrls || {})[slot];
  const base = (perSlot || state.apiBase || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
  return base + '/chat/completions';
}

/** The first slot with a key in it. */
export function activeSlot(state) {
  const keys = state.apiKeys || {};
  return ['or1', 'or2', 'or3', 'own'].find(id => (keys[id] || '').trim()) || null;
}

/** With a proxy there is nothing for the user to set; the server has the key. */
export const hasKey = (state) => usingProxy() || !!activeSlot(state);

/** What the assistant is told about the office before the question. */
export function systemPrompt(state, context) {
  return [
    'You are the assistant inside Launch Pad, the project and sales system for',
    'Sky High Designs, a small agency. You are talking to ' + context.user + ',',
    'whose role is ' + context.role + '.',
    '',
    'Be brief and concrete. Plain sentences, no bullet lists unless asked, no',
    'preamble. If you do not know something about their data, say so rather than',
    'inventing a client, figure or deadline.',
    '',
    'You can change the system by calling a tool. Call one only when the person',
    'is actually asking for something to happen — a question about the data is',
    'answered in words, not by creating anything. Nothing you call happens',
    'immediately: it is shown to them to confirm first, so do not claim you have',
    'done it. Use the exact client and person names listed below.',
    '',
    'What is on their screen right now:',
    context.screen,
    '',
    context.data
  ].join('\n');
}

/**
 * Send a conversation and return { text, calls }, where `calls` are the tools
 * the model wants to run. Nothing is executed here — the caller confirms first.
 * Throws an Error with a readable message on any failure.
 */
export const TIMEOUT_MS = 90000;

export async function ask(state, messages, { signal, tools } = {}) {
  await detectProxy();

  const slot = activeSlot(state);
  if (!usingProxy() && !slot) {
    throw new Error('No API key set. Add one on Settings → AI router.');
  }

  const key = slot ? (state.apiKeys[slot] || '').trim() : '';
  const model = (state.apiModel || '').trim() || DEFAULT_MODEL;
  const url = endpointFor(state, slot);

  /* In proxy mode the server attaches the key and the attribution headers;
     sending them from here would be pointless and would leak the local key to
     the proxy. */
  const headers = usingProxy()
    ? { 'Content-Type': 'application/json' }
    : {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + key,
      'HTTP-Referer': window.location.origin,
      'X-Title': APP_TITLE
    };

  /* Free models can be very slow, and a stalled provider must not hang the rail
     forever. Time out, and honour an explicit cancel from the caller. */
  const timer = new AbortController();
  const bail = setTimeout(() => timer.abort(), TIMEOUT_MS);
  if (signal) signal.addEventListener('abort', () => timer.abort(), { once: true });

  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      signal: timer.signal,
      headers,
      body: JSON.stringify(tools && tools.length ? { model, messages, tools } : { model, messages })
    });
  } catch (e) {
    if (signal && signal.aborted) throw new Error('Stopped.');
    if (e && e.name === 'AbortError') {
      throw new Error('The model took longer than ' + Math.round(TIMEOUT_MS / 1000) +
        's. "openrouter/free" can route to very large models — pin a faster one on Settings → AI router.');
    }
    throw new Error('Could not reach ' + url + '. Check the base URL, and that the network allows it.');
  } finally {
    clearTimeout(bail);
  }

  const body = await res.text();
  let json = null;
  try { json = JSON.parse(body); } catch (e) { /* keep the raw text below */ }

  if (!res.ok) {
    const detail = (json && json.error && (json.error.message || json.error.code))
      || body.slice(0, 200) || res.statusText;
    if (res.status === 401) throw new Error('Key rejected (401). Check it starts with sk-or-v1- and is an OpenRouter key.');
    if (res.status === 402) throw new Error('Out of credit (402) — ' + detail);
    if (res.status === 404) throw new Error('Model "' + model + '" was not found (404). Change it on Settings → AI router.');
    if (res.status === 429) throw new Error('Rate limited (429). Free models throttle hard — wait, or add a second key.');
    throw new Error(res.status + ' — ' + detail);
  }

  const message = json && json.choices && json.choices[0] && json.choices[0].message;
  if (!message) throw new Error('The model returned nothing usable.');

  const calls = (message.tool_calls || []).map(c => {
    let args = {};
    try { args = JSON.parse(c.function.arguments || '{}'); } catch (e) { /* leave empty */ }
    return { id: c.id, name: c.function.name, args };
  });

  const text = String(message.content || '').trim();
  if (!text && !calls.length) throw new Error('The model returned nothing usable.');
  return { text, calls };
}
