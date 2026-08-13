/* Files that must not be served, whatever else happens.
 *
 * Cloudflare Pages serves every file in the deployment that is not under
 * functions/, so the repository is the web root. That includes the shared
 * record, the auth vectors and — if one is ever left in the tree — the file
 * holding the HMAC signing secret and every password hash.
 *
 * A reviewer proved the shape of this against the local server: fetch the
 * secret, mint a token for `ahad`, and the session endpoint answers 200 with
 * role=Admin and settings=true. No amount of gating on /api/* matters once the
 * key to the gate is a static asset.
 *
 * This is not the "gate the whole app behind a login" middleware the design
 * deliberately rejected — the module graph and the seed data stay public, and
 * the two deployed hosts still behave the same as each other. It is a deny list
 * for files that were never meant to be part of the site, mirroring
 * firebase.json's `ignore` and server.py's DENY_* so all three agree.
 *
 * Kept in step by scripts/predeploy.sh, which fails the deploy if the three
 * lists drift.
 */

const DENY_PREFIXES = [
  '/data/',
  '/scripts/',
  '/tests/',
  '/firebase/',
  '/design/',
  '/__pycache__/'
];

const DENY_NAMES = [
  '/.launchpad.auth',
  '/.ai.key.backup',
  '/authlib.py',
  '/server.py',
  '/serve.sh',
  '/firebase.json',
  '/firestore.rules'
];

/** A dotfile anywhere in the path — .git, .gitignore, and anything added later
    that somebody hid with a leading dot for exactly this reason. */
const hasDotSegment = (path) =>
  path.split('/').some(part => part.length > 1 && part.startsWith('.'));

export function denied(pathname) {
  const path = decodeURIComponent(pathname || '/');
  if (DENY_NAMES.indexOf(path) !== -1) return true;
  if (DENY_PREFIXES.some(p => path.startsWith(p))) return true;
  return hasDotSegment(path);
}

export async function onRequest(context) {
  const { pathname } = new URL(context.request.url);

  /* /api/* is the Functions' own, and they answer their own refusals — passing
     it through here keeps one place responsible for each path. */
  if (!pathname.startsWith('/api/') && denied(pathname)) {
    return new Response(JSON.stringify({ error: 'not found' }), {
      status: 404,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  }

  return context.next();
}
