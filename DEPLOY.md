# Deploying Launch Pad

The app is static files plus two small endpoints. It runs on Cloudflare Pages or
Firebase Hosting with no build step.

**Read the first section before you deploy anything.** It is the difference
between a working site and a drained OpenRouter account.

---

## The one thing that will bite you

On a static host, **every file under `src/` is public**. Anyone can open

```
https://your-site/src/office/ai.local.js
```

and read whatever is in it. `.gitignore` does not help — deploying copies the
file regardless of what git thinks. If your OpenRouter key ships inside the
page, assume it is compromised within days: bots scrape deployed JavaScript for
exactly this.

So the app supports two modes, and picks between them by itself:

| | Where the key lives | Use it for |
|---|---|---|
| **Direct** | In the browser (`ai.local.js`, or pasted into Settings) | Local development |
| **Proxy** | On the server, as a secret | Anything deployed |

On boot the app asks the host whether `/api/ai` exists. If it does, requests go
there, the browser never sees a key, and Settings → AI router says so. If it
does not, it falls back to direct mode.

**Before every deploy:**

```bash
./scripts/predeploy.sh
```

It blanks the key in `ai.local.js` (backing it up so you can restore it), then
refuses to continue if a key is left anywhere in the deployable tree.

**After every deploy:**

```bash
./scripts/preflight.sh https://your-site
```

It downloads your live JavaScript and greps it for a key, calls the proxy for a
real completion, and checks the shared record and cache headers.

To get your local key back afterwards:

```bash
./scripts/restore-key.sh
```

---

## Cloudflare Pages

Everything is already in `functions/`, which Pages picks up automatically.

1. **Create the project** — Workers & Pages → Create → Pages → connect the repo.
   - Build command: *(leave empty)*
   - Build output directory: `/`

2. **Add the key** — Settings → Environment variables → Production:

   | Name | Value | Type |
   |---|---|---|
   | `OPENROUTER_API_KEY` | `sk-or-v1-…` | **Secret** (encrypt it) |
   | `OPENROUTER_MODEL` | `openrouter/free` | Plain text (optional) |
   | `SITE_URL` | `https://your-site` | Plain text (optional) |

3. **Add storage so people share data** — Settings → Functions → KV namespace
   bindings. Create a namespace, bind it as **`LAUNCHPAD`**.

   Without this the app still runs, but each browser keeps its own copy and
   nothing is shared. `/api/state` will tell you so.

4. **Redeploy** (env vars and bindings only apply to new deployments).

5. `./scripts/preflight.sh https://your-project.pages.dev`

### If you are using Cloudflare in front of Firebase

Cloudflare proxying (orange cloud) a Firebase Hosting origin works, with two
things to get right:

- **SSL/TLS mode must be Full (strict)**, not Flexible. Flexible causes redirect
  loops against Firebase.
- **Do not let Cloudflare cache the JavaScript.** Firebase already sends
  `no-cache` on `.js`/`.css`/`.html` via `firebase.json`, but add a Cache Rule
  for `/src/*` and `/vendor/*` with *Bypass cache* if you see stale modules
  after a deploy. Symptom: the app half-works and the console shows errors about
  something that is not in your source any more.

---

## Firebase

The functions and config are in `firebase/functions/` and `firebase.json`.

```bash
npm install -g firebase-tools
firebase login
firebase use --add            # pick your project

cd firebase/functions && npm install && cd ../..

firebase functions:secrets:set OPENROUTER_API_KEY     # paste the key

./scripts/predeploy.sh
firebase deploy --only functions,hosting,firestore
./scripts/preflight.sh https://your-project.web.app
```

Notes:

- **Cloud Functions need the Blaze plan.** The free Spark plan cannot deploy
  them, so you would get Hosting only — no proxy and no sharing. Blaze has a
  generous free tier; a six-person CRM will not approach it.
- The shared record is one Firestore document written in a transaction, so two
  people saving at the same instant cannot lose each other's change — the loser
  gets a 409 and the client merges and retries.
- `firestore.rules` denies all direct browser access on purpose. Only the Cloud
  Function touches Firestore, and it runs with admin credentials.

---

## Checking it worked

`preflight.sh` covers the common failures, but the honest test is two browsers:

1. Open `/office.html` in one window and `/team.html` in another.
2. In the office, tick one of Ahmed's jobs off on Tasks → Team.
3. The team window should show it ticked within about a second, without a
   reload.

If it does not, `/api/state` is missing or unbound — check the KV binding
(Cloudflare) or that the `state` function deployed (Firebase).

---

## Running it production-shaped, locally

To check the deployed behaviour before deploying:

```bash
OPENROUTER_API_KEY=sk-or-v1-… python3 scripts/mockproxy.py 8000
```

That serves the site with `/api/ai` and `/api/state` exactly as the hosts do.
Blank the key in `ai.local.js`, reload, and the assistant should still work —
which proves it is going through the proxy rather than the page.

---

## Costs and limits

- **OpenRouter free models** are rate limited and can be slow; `openrouter/free`
  routes to whatever is free right now, which is sometimes a very large model.
  The assistant has a 90-second timeout and a Stop button. Pin a specific fast
  model in Settings → AI router (or `OPENROUTER_MODEL`) if you would rather not
  wait.
- The proxy **fixes the model server-side**, so a stolen page cannot make you
  pay for an expensive one.
- Neither host charges meaningfully for this shape of app at six users.

## What is still missing for real production

Being straight about it:

- **There is no authentication.** Anyone with the URL can open the office and
  act as any role. The permission matrix is enforced in the browser, which
  shapes the UI but stops nobody determined. Put the site behind Cloudflare
  Access or Firebase Auth before it holds real client data.
- **The API has no authorisation either** — `/api/state` will accept a write
  from anyone who can reach it.
- Attachments record a filename, not the file. Nothing is uploaded anywhere.
