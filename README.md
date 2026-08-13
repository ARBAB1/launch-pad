# Launch Pad

The project and sales system for Sky High Designs, built from the Claude Design
project on the Launchpad design system.

Two sides:

- **Office** (`office.html`) — what the agency runs on. Every client, project,
  deadline and pound.
- **Team** (`team.html`) — what one person is asked to do. Their queue, their
  clients, their deliverables.

## Run it

```bash
./serve.sh
```

Then open <http://localhost:8000> — `index.html` is a launcher linking both sides.

It has to be served. The app uses ES modules, so **double-clicking the HTML and
opening it as `file://` gives a blank page** — the browser blocks module loads
from the filesystem. The server also sends `no-store`, so an edit shows up on
reload without clearing the browser cache.

`server.py` is Python standard library only — nothing to install.

### Where the data lives

The record both apps share — who ticked what, logged work, files sent up,
deadline-move requests, the audit trail — is a file at `data/shared.json`,
behind a small API:

```
GET  /api/state              -> {rev, state}
PUT  /api/state              <- {rev, state}   409 if someone wrote first
GET  /api/state/watch?rev=n  -> long-polls until the record changes
```

`rev` is an optimistic lock: a 409 hands back the current record, and the client
merges its change on top and retries. Open the office in one window and the team
app in another and they track each other live, usually inside a second.

If you serve the folder with anything else — `python3 -m http.server`, a CDN —
there is no API, so it falls back to `localStorage` automatically. Same
behaviour, but only within one browser.

There is no build step and no Node dependency. React, lucide and htm are
vendored in `vendor/`, and the design system is dropped in unmodified at
`ds/_ds_bundle.js`.

---

## Office — what works

**23 screens**, all reachable from the left rail or the ⌘K palette.

| Screen | What it does |
|---|---|
| Dashboard | Figures, urgent alerts, first-month projects, money, the project table |
| Clients / Client | Directory, then the full profile: months, plan, files, comms, deliverables |
| Keeping in touch | Days since each client last heard from you, worst first, with the call they are owed |
| Archive | Closed clients and finished projects, by reason, all restorable |
| Sales | Month's money, renewal board with scores, front and upsell pipelines |
| Tasks | Live board (mine / team) and the archive, with restore |
| Waiting on me | The approval queue, clearable one at a time or in a batch |
| Inbox | Outlook and OpenPhone threads, each with an assistant ask |
| Calendar | Deadlines, renewals, and calls you book |
| Team load | Capacity per person against their deadlines |
| Invoices | Paid, scheduled, overdue, in query — all editable |
| Retainers | Every long-term deal, what it was worth, when it ends |
| Lead inbox / Proposal | Qualification detail, then the built proposal |
| Project | Halcyon month one: questionnaire gate, goals, live runbook, tracks, rankings |
| Processes | SOP step tables per service, plus the trigger-driven runbook |
| Reports | Commitments kept, who kept them, where the time goes |
| Activity trail | Every change, with who made it and when |
| Settings | Team and permissions, automations, AI router, email sync, integrations |
| Intake / Report builder / Setup states | The paper-like and empty-state screens |

### Keeping in touch

The thing that loses a client is not usually the work. It is three weeks of
silence while everyone assumes someone else called them.

The target is **two calls a month per client** — one check-in with no agenda,
one review that walks them through the report — and the office counts the days
against it rather than leaving you to remember. Everything is derived from
contact that already gets recorded, so there is no second calendar to keep
honest:

- A client is **due a call** at 14 days, and has **gone quiet** at 21. Both
  thresholds and the monthly target are on Settings → Automations.
- Dialling a call here, or anyone on the team logging contact, resets the clock.
  A call already in the diary counts too — until the silence passes the quiet
  mark, at which point a future date stops being good enough.
- A renewal inside the fortnight switches which call is owed to the review one,
  because that is the conversation that decides whether they stay.
- The two most overdue clients lead the dashboard's alerts, the nav badge counts
  everyone owed a call, and the assistant is given the same figures — so asking
  it "who haven't I spoken to?" answers from the data.

**Keeping in touch** lists every client worst first, and tells you what the
cadence costs: 13 clients at two calls a month is 6 calls a week. Past ten a week
it says so, and suggests dropping the steady clients to one or putting a second
name on the calls, because a target nobody can hit is a target that gets ignored.

### Ending things

A client who leaves and a project that finishes both get closed off rather than
deleted — *Close client* on a client profile, *Close* on a project row — with a
reason (completed, cancelled, lost, paused) and a note.

Closing filters the record out at the accessor, so every count, total, health
score, capacity bar and picker drops it in the same move. Closing Copperline
takes the book from 13 clients to 12, revenue down $650, and clears the at-risk
count. **Archive** keeps them by reason with Reopen on every row, which puts
their projects, retainers and history back exactly as they were. Re-adding a
client who left reopens their record instead of making a second one.

### Upsells

Finishing something is the only moment a client has fresh proof in front of them,
so that is when the office asks. Closing a retainer month or a completed project
raises an offer worked out from what they already buy, what they pay and how the
work has actually gone:

- On a rolling monthly deal it asks for the commitment — six months upfront at
  10% off, priced from their real MRR.
- A finished build with no retainer behind it becomes "sell the month after it".
- A client who already buys the obvious next service is offered the one after,
  or told there is nothing left to add.
- **Below 60 health it refuses to pitch** and says why. Asking on the back of a
  late, silent month is how a wobble becomes a cancellation.

Taking the offer puts a real card at the top of the upsell pipeline. Declining is
remembered, so the same completion does not ask twice.

### Nothing waits in silence

Three things used to happen and then sit there until somebody wandered past.

**Work the team sends up** now appears at the top of **Waiting on me**, not only
inside the client it belongs to — a mockup finished on Friday afternoon is on
your list, with *Look at it* and *Send on*. Sending it on is one file changing
state, not a copy: it keeps `sentBy` (who made it) and gains `sentOnBy` (who put
it in front of the client), so the credit stays right and it drops out of the
queue.

**The team hears back.** A shared `notices` list carries what has landed for one
person, and because both apps already poll the record it reaches them in about a
second. They are told when work is assigned to them, when an approval they were
blocked on lands, when a deadline they asked to move is answered, and when
something they made goes to the client. It sits at the top of their day rather
than behind a bell — the point is not having to go and look.

**A client's reply becomes the next task.** When an email reads like sign-off
*and* that client has work actually waiting on them, the inbox asks:

> **Did Dave Mullen approve “Inner pages build”?**
> That deliverable is the one waiting on Copperline Roofing. Saying yes releases
> it and gives “QA pass” to Taha, who will be told straight away.

One click then does five things: releases the deliverable, tells the person who
was blocked, raises the next step from that service's own template against
whoever the template says owns it, tells them too, and resets the client's
silence counter — a reply is contact.

Two deliberate limits. The matching is **deterministic**, not a model call, so it
works whether or not the assistant has a key: it matches the wording of the reply
against work that is genuinely waiting on that client. And it **always asks** —
"looks great" about the wrong thing is a mistake that reaches the client, and
only a person can tell which thing they meant. "Looks great, but can we change
the header" is correctly not a sign-off.

### The AI assistant

The right-hand rail is a working chat against an OpenAI-compatible endpoint. It
is given a summary of the live clients, projects and open tasks before your
question, so it answers from your data rather than guessing.

**Where the key lives** depends on how it is running, and the app works this out
for itself:

- **Deployed** — requests go to `/api/ai`, a Cloudflare Pages Function or
  Firebase Function that holds the key as a server secret. The browser never
  sees it. Settings → AI router says so and greys out the key fields.
- **Locally** — requests go straight to OpenRouter with the key from
  `src/office/ai.local.js`, or whatever you paste into Settings → AI router,
  which also lets you set the base URL per slot to point at another provider.

> On a static host every file under `src/` is public, so a key in the page is a
> key anyone can take. **Run `./scripts/predeploy.sh` before deploying** — it
> strips the local key and refuses to continue if one is left anywhere — and
> `./scripts/preflight.sh https://your-site` after, which greps your live
> JavaScript for a key and tests the proxy for real. See [DEPLOY.md](DEPLOY.md).

**Who may use it.** The assistant and its settings are held to Admin. Both rows
are marked ADMIN LOCKED in the permission matrix, meaning an owner cannot
accidentally remove their own access; turn the dot on for another column to widen
it.

**It can act, not just talk.** Ask it to create a task, book a call, add a client
or a lead, tick something off or note something in the trail, and it proposes the
change as a card with "Do it" / "No thanks" — the same pattern as the inbox asks.
Nothing happens until you confirm, and nothing client-facing is exposed: it
cannot send a proposal, a report or an email. Those stay on buttons a person has
to press. Asking it a *question* answers in words and proposes nothing.

Free models can be slow — `openrouter/free` routes to whatever is available,
sometimes a very large model. There is a Stop button and a 90-second timeout;
pin a specific fast model on Settings → AI router if you would rather not wait.

### Roles and permissions

The office has a signed-in user — switch with the chips on **Settings → Team and
permissions**, or by clicking your role in the bottom-left of the nav, which
opens the same list from anywhere.

The matrix on that screen is live and editable by admins. Changing a dot changes
behaviour immediately — the nav drops the screens that role can no longer open,
and the command palette drops the same entries so search cannot route around it:

| Capability | What it gates |
|---|---|
| **Open the office system** | The whole office. Without it you get sent to the team app |
| **Move between the office and the team app** | The Team app pill in the nav, and the Office pill in the team header |
| See client billing and revenue | Invoices, Retainers, the two money panes on the dashboard, closing a client and what they were worth in the archive |
| Work the sales pipeline and leads | Lead inbox, Pipeline, the proposal, and New client/lead/project |
| Send files to a client | Send proposal, send intake form, send report, the report builder |
| Assign work to other people | Team load |
| Mark a deliverable complete | — |
| Approve work before it goes out | The "Waiting on me" screen |
| Create or change an upsell | "Open opportunity" on the renewal board |
| See reports and the activity trail | Reports and KPIs, Activity trail |
| **Change settings, team and permissions** | Settings, Setup states, and editing this matrix |
| **Use the AI assistant** | The whole right rail, and the assistant's inbox asks |
| **Manage AI keys and routing** | The AI router settings tab |

Rows in bold are ADMIN LOCKED: the Admin dot cannot be turned off, so an owner
cannot shut themselves out of their own system. Every other dot is editable.

Out of the box that means three tiers:

- **Abdul Ahad (Admin)** — everything, plus the only account that can move
  between the office and the team app.
- **Hamza (Project mgr)** — the whole operation except Settings, Setup states
  and the assistant. No app switcher.
- **Ahmed, Taha, Umaid, Mohib (delivery)** — no office at all. Opening
  `office.html` shows them the door to the team app rather than a CRM with
  every panel stripped out.

Sign in as Ahmed to see it: the office is replaced by a card pointing at the
team app, and the team app's header loses its Office pill.

Until sign-in exists this is a preview device, not a security boundary — it
decides what the interface offers, and the browser could be made to lie about
it. Anything that must actually be enforced belongs on the server; see
[DEPLOY.md](DEPLOY.md).

**Things that actually change state:**

- **New client** — writes a directory row, a retainer on the package and term you
  chose, and one month-one project per service. It then shows up everywhere:
  the dashboard, the retainers table, the call picker and the task form.
- **New project** — attaches to a matching client, or creates that client too if
  the name is new.
- **New lead** (⌘K → New lead) — lands in the lead inbox with its qualification
  skeleton, and can be marked lost or moved to qualified.
- **Tasks** — create, edit, reassign, re-deadline, tick done, archive the done
  ones, restore from the archive. The nav badge tracks what is genuinely late.
- **Any table row** — the record editor edits or removes rows on projects,
  invoices, retainers and deliverables. Nothing mutates the seed data; edits are
  stored by `section:index` and layered on top.
- **Month plans** — tick steps, add steps with a date, remove them, rebuild from
  the service template, close the month, reopen it. Month one uses the setup
  sequence; month two onward uses the recurring set.
- **Deliverables from a paste** — paste from an email, get parsed rows with
  quantity, deadline and owner picked out, review them, then add.
- **Approvals** — clear individually or batch.
- **Inbox asks** — accept (which really creates the task or books the call),
  change first (which opens the form pre-filled), or decline.
- **Calls** — pick a client, slot and purpose; booked calls appear on the calendar.
- **Project runbook** — advance the stage, skip a stage, attach the questionnaire,
  add and tick goals.
- **Settings** — flip automations, flip router rules, paste API keys.
- **Theme** — light and dark, four accents. Status colours stay fixed so red
  always means late.

Every one of those writes a line to the **activity trail**, and everything
survives a reload (`localStorage`, key `launchpad.office.v1`).

---

### Filtering

Both apps have it, off one engine.

**Office** — a filter rail on Tasks, the dashboard project table, Clients, Leads,
Inbox, Invoices, Retainers, Approvals and Reports.

**Team** — on Deliverables, Projects and Clients. *My day* deliberately has none:
it is meant to be the short list of what to do next, and a filter rail on four
items would be furniture.

| Screen | Narrow by |
|---|---|
| Office · Tasks | Owner · State · Deadline |
| Office · Projects | Health · Status · Owner · Deadline |
| Office · Clients | Book · Health · Last contact · Owner |
| Office · Leads | Stage · Owner |
| Office · Inbox | Channel · State |
| Office · Invoices | Status |
| Office · Retainers | Status · Term |
| Office · Approvals | Kind · From · Waiting |
| Office · Reports | Person |
| Team · Deliverables | State · Deadline · Client (on both the *me* and *all clients* views) |
| Team · Projects | Month · Progress |
| Team · Clients | Month · Progress |

Each gives you free-text search plus chip groups, and the groups compose — on
office Tasks, *Owner: Ahmed* + *State: Late* narrows 36 rows to 1. Every chip
shows how many rows it would leave, and options with no matches dim rather than
disappear, so the shape of the data stays visible. The count on the right reads
`2 of 36`, with a Clear beside it. Filters persist across reloads.

Options can be dynamic: the team's *Client* group is built from the clients
actually in front of you, not a fixed list.

The office header's **Filters** button opens the same groups for whatever screen
you are on and shows how many are active. Narrow a screen, hit **Save this view**,
and it is listed there to click back into later — the view carries its screen, so
picking one takes you there and re-applies it.

The engine is `src/shared/filtering.js`; each app declares its own groups
(`src/office/filters.js`, `src/filters.js`) and gets the rail, the counts, the
search, the empty state and the header panel for free. No screen writes filtering
logic. The two bars are styled differently on purpose — the office's is a dense
admin toolbar, the team's is built from the design system's Chip so it sits in
the calmer card layout.

### The two sides are one system

The office board and a team member's queue are the same list. Ahmed's four jobs
in the team app *are* four of the 36 rows on the office Team tab, and a tick
means the same thing on both. Concretely, all of this crosses over live:

| Someone does this | And this happens |
|---|---|
| Office ticks a job off | It shows done in that person's team app |
| Team ticks it off | The office board, reliability bars and team load all move |
| Team logs work | It appears in the office activity trail and the report builder |
| Team attaches work to a finished deliverable | It appears on the office task row, on the client profile as *Evidence for "…"*, and in the report |
| Team sends a file | It lands on the client's month in the office, marked "From the team" |
| Team asks to move a deadline | It queues in the office's *Waiting on me* to grant or hold |

## Team — what works

**Five accounts**: Ahmed (SEO), Mohib (social), Umaid (design) and Taha (dev)
each with their own queue, clients, timelines and presets — plus Joe, who has no
role and lands on the empty state.

- **My day** — tick work off; the counter and the "Done today" figure follow.
- **This week** — click any row to tick it off.
- **Projects** — progress, the timeline step you are on, files already sent.
- **Clients** — read only, by design.
- **Deliverables** — two views: **Assigned to me**, and **All clients**, which
  shows every deliverable across the clients you are on, whoever is carrying it,
  with an owner column. You can only tick off and attach to your own work; other
  people's rows show whose they are.
- **Attach what you finished** — tick a deliverable off and the row's action
  becomes *Attach work*. The file is filed against that deliverable, so the
  attachment shows as a chip on the row, on the office's task board, on the
  client profile labelled *Evidence for "…"*, and in the report builder.
- **Ask to move** — on work that is not done yet, sends the office a request.
- **Log work** — free text with per-role presets, Enter to save.
- **Add a file** — real file picker and drag-and-drop, 50 MB limit; sending is
  itself logged as work.

Persists to `launchpad.team.v1`.

---

## Layout

```
index.html            launcher linking both sides
team.html             team app
office.html           office app
serve.sh / server.py  static files + the shared-record API (local)
data/shared.json      the shared record, when running locally

DEPLOY.md             Cloudflare Pages / Firebase, and the key-leak trap
functions/api/        Cloudflare Pages Functions — AI proxy + shared record
firebase/functions/   the same two endpoints as Firebase Functions
firebase.json         hosting config and /api rewrites
scripts/
  predeploy.sh        strip the local key, refuse to ship one
  preflight.sh        check a deployed site is safe and working
  restore-key.sh      put your dev key back
  mockproxy.py        run the app production-shaped, locally

src/shared/           what both apps use
  store.js            API client, long-poll, localStorage fallback, merge
  work.js             the canonical work list, merged from both seeds
  actions.js          the writes both sides make
  filtering.js        the filter engine both apps declare against
  whoami.js           who is at the keyboard, for both apps


src/
  ui.js               React/DS/htm glue, shared helpers and style tokens
  app.css             page frame, focus rings, motion, responsive rules
  main.js App.js      team app root
  data.js model.js store.js
  filters.js          the team's filter groups
  filterbar.js        the team's filter rail, built from the DS Chip
  screens/ modals/    team screens and modals
  office/
    theme.js          light/dark + accent token generation
    data.js           the agency's book of business
    model.js          derivations — state + data -> what screens render
    permissions.js    who is signed in, what their role may do, what they may open
    metrics.js        reports, capacity and health, counted from the board
    filters.js        every screen's filter groups, declared once
    ai.js             the assistant's OpenAI-compatible client
    ai.local.js       API key and endpoint defaults (gitignored)
    tools.js          what the assistant may do, and what happens on confirm
    store.js          state shape and persistence
    kit.js            office primitives (pill, chip, bar, table, tick, switch)
    App.js main.js    office root and mount
    office.css
    shell/            Nav (+ viewing-as sheet), Header (+ theme/notif/filter
                      panels), Rail, NoAccess
    screens/          Dashboard, Clients, Sales, Tasks, Ops, Inbox, Project,
                      Leads, Docs, Processes, Reports, Settings
    modals.js         record editor, task form, entity form, call, ⌘K palette

ds/                   the Launchpad design system, unmodified
vendor/               React 18, ReactDOM, lucide 0.544, htm 3
assets/               logo lockup and mark
design/               the original design-project source, for reference
```

`model.js` on each side is the layer worth reading first: state and seed data
become the shapes every screen renders, with no DOM involved.

---

## What is still seeded

Being straight about which numbers have a source and which do not:

| Real, counted from the board | Still a fixture |
|---|---|
| Commitments kept, late count, per-person reliability | Turnaround and client reply-time averages (no timestamps are kept) |
| Team load, and who has room | Revenue and the monthly target |
| Deliverables shipped vs owed, per service | The sales pipeline and upsell boards |
| Client health, and who is at risk | Rankings, GSC/GA4/GBP figures — no integrations exist |
| Everything on the task board | The intake form, proposal and report documents are fixed copy |

Reliability is measured against work that has been *decided* — finished, or open
and past its date. Work that is open and not yet due counts neither way, which is
the only definition that means anything on a board with most of the month ahead
of it.

## Notes on the implementation

- **Components come from the design system as shipped.** `ds/_ds_bundle.js` is
  the file from the design project, untouched. The team app reads `Card`,
  `Button`, `Badge`, `Chip`, `Checkbox`, `PillTabs`, `SegmentedProgress`,
  `StatFigure`, `Avatar` and `Icon` off `window.CrextioDesignSystem_db117b`.
  The office is dense and re-themes itself for dark mode, so its surfaces come
  from generated tokens (`office/theme.js`) rather than the fixed CSS variables —
  which is how the design draws it. Type, radii and status colours are still the
  system's.
- **Views share one key per deliverable (team).** In the design source, My day,
  This week and Deliverables each kept their own tick state, so the same item
  could read done in one place and outstanding in another. Every piece of work
  now has one key and one tick.
- **The last ~10% of the office design source could not be read.** The design
  MCP caps a file read at 256 KB and `LaunchPad.dc.html` is 262 KB, so the tail
  of its `renderVals()` — the view-model mapping for the later screens — was cut
  off. Every field name it produces is named in the markup and every value comes
  from the seed data, both of which were read in full, so those derivations were
  reconstructed from that contract rather than copied. They render the same
  screens; they are not character-for-character the original.
- **`htm` instead of JSX.** No Node on this machine, so no build step; `htm`
  gives JSX-shaped templates the browser parses directly, at ~1 KB and no runtime
  cost. If you add a bundler later, the templates convert to JSX almost
  mechanically.
# launch-pad
