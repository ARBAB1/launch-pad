/* Launch Pad — the write path.
 *
 * POST /api/state/ops carries a list of intentions; this turns them into the
 * next shared record. It is built to replace PUT /api/state, which takes a whole
 * document from the browser and therefore lets anyone who can reach it rewrite
 * the trail, forge somebody else's completions and delete every move request.
 *
 * NOT YET WIRED. No host routes to this module: server.py has no POST route,
 * there is no functions/api/state/ops.js, firebase/functions/index.js exports
 * only ai and state, and src/shared/store.js still writes through PUT. Until
 * those land, every capability check and byte budget below is dead code and the
 * live write path is the unauthenticated PUT — which DEPLOY.md says plainly.
 * Nothing here is a mitigation you have; it is one you have written down.
 *
 * Three things make the difference, and all of them live here rather than in
 * the three host adapters:
 *
 *   - The actor is stamped from the session and never read from the op body, so
 *     `by`, `doneBy`, `sentBy` and `person` are unforgeable (§5.2). Ownership is
 *     recorded and compared as a uid, because a display name is not an identity:
 *     two principals can carry the same one and a user record with no name
 *     carries none at all.
 *   - Ids are minted server-side as <prefix>-<uid>-<rev>-<n>. The client's old
 *     newId was a per-browser counter, so two people could mint the same id and
 *     the de-duplication then dropped one of them silently.
 *   - Every store has a byte budget of its own, and the only lists this file
 *     ever evicts from are the two journals — and only to keep the journals
 *     inside the journals' budget. Nothing else can be paid for out of history.
 *
 * The record shape is the one src/shared/store.js already reads — assignments,
 * workLog, files, moveRequests, contact, trail — so nothing on the client has
 * to change to read what this writes.
 */

export const EMPTY_STATE = {
  version: 1,
  assignments: {},
  workLog: [],
  files: {},
  moveRequests: [],
  contact: {},
  trail: []
};

/* §4. Beyond this a request is refused rather than truncated: a client that
   sends 33 ops has a bug, and half-applying it would hide the bug. */
export const MAX_OPS = 32;

/* Nothing here deletes, so these are the only thing standing between an
   authenticated user and an unbounded record (§9.4). Oldest entries fall off
   the end; every list is newest-first. */
const MAX_WORK_LOG = 2000;
const MAX_TRAIL = 2000;
const MAX_MOVE_REQUESTS = 500;
const MAX_FILES_PER_KEY = 200;

/* The caps above bound how many entries a list or one file bucket holds. These
   bound how many keys the three maps hold, which nothing did: a fresh clientId,
   a fresh task key or a fresh month minted a fresh key on every request, so the
   maps grew for ever while every list sat politely at its cap.

   Growth past these is refused, never evicted. An assignment and a contact date
   carry no timestamp, so there is no oldest one to drop and a victim would be
   chosen at random — refusing the write says what happened, dropping a key
   would not. */
const MAX_ASSIGNMENT_KEYS = 2000;   // distinct deliverables ever ticked
const MAX_CONTACT_KEYS = 500;       // one per client; the seed book carries 13
const MAX_FILE_KEYS = 600;          // one per client-month: fifty clients, a year

/* Three lengths, because these fields are three different kinds of thing and
   one number for all of them was how a move request came to cost ~1,300 bytes
   a row.

   MAX_TEXT is prose somebody typed: a trail line (§4 says 400) and a work-log
   entry, which the team app composes as "<deliverable> — attached <file> —
   <note>" and so needs room for all three.

   MAX_REASON is a single sentence explaining a decision — "cannot hit the
   current date". Two hundred characters is a long sentence; four hundred was
   never a reason, it was a paragraph nobody reads.

   MAX_LABEL is a name lifted off a row: a deliverable, a client, a file, a
   contact method. The longest in the seeds is under sixty characters, so this
   is double the real worst case. It is what makes the byte budgets below hold
   at their row counts rather than at a fifth of them. */
const MAX_TEXT = 400;
const MAX_REASON = 200;
const MAX_LABEL = 120;

/* Keys are identifiers, not prose: a client id is a slug of the client's name
   (makeId, src/office/model.js), a task key is `seo:q0` or `t1`, and an id
   minted here is `move-<uid>-<rev>-<n>`. 64 is several times the longest of
   those, and it is what makes the key caps above worth having — at the old 400
   the same number of keys costs six times the bytes. */
const MAX_KEY = 64;

/* How many rows one request may add to any one list.
 *
 * §6.4 flushes one request per user action, and the largest of those — attach a
 * file, log it, note the contact, write the trail — adds one work-log entry,
 * one trail entry, one file and one contact key. Twelve is six times the
 * largest real action, which leaves room for a bulk action that touches half a
 * dozen rows, and it is well inside MAX_OPS so it is a real cap rather than a
 * restatement of it.
 *
 * Two numbers rather than one because they answer different questions. The
 * journals are evictable, so the cap there is about how much history a single
 * request may displace: at four the largest real action had a margin of one and
 * a 413 threw away the whole user action instead of a line. The unevictable
 * stores cannot be evicted from at all, so the cap there is about how fast one
 * caller can walk a store towards its budget — 12 a request, not 32. */
const MAX_JOURNAL_ADDS = 12;
const MAX_STORE_ADDS = 12;

/* Firestore refuses a document over 1,048,576 bytes, and a refused write on
   this document is a dead site rather than a degraded one — there are no
   backups. The ceiling is measured on the record this request would store, so
   an oversized version is never written; the ~340 KB left over covers the field
   names and per-document overhead Firestore counts and JSON does not. */
const MAX_RECORD_BYTES = 700000;

/* Every store gets its own share of that ceiling, and the shares are what the
 * request is refused against — never the whole record.
 *
 * Before this, growth anywhere was paid for by eviction from the two journals,
 * and three of these stores can never be evicted from: an open move request is
 * somebody's pending question, and no op in §4 deletes an assignment or a
 * contact date. So filling them destroyed history permanently and there was no
 * way back — one reviewer took the trail from 2000 entries to 200 with 29 move
 * requests, after which nothing in the API could undo it. Files are in the same
 * position in aggregate: a bucket evicts its own oldest at MAX_FILES_PER_KEY,
 * but 600 buckets do not evict each other.
 *
 * With a share each, the journals' allowance no longer moves when anything else
 * grows, so the flood buys the flooder a 413 naming their own store instead of
 * somebody else's history.
 *
 * The shares, and what each one buys at that store's typical row:
 *   assignments  ~1,600 rows x ~75 B    = 120 KB   (count cap 2000)
 *   contact        ~300 rows x ~80 B    =  24 KB   (the seed book carries 13)
 *   moveRequests   ~160 rows x ~250 B   =  40 KB   (count cap 500)
 *   files          ~640 rows x ~250 B   = 160 KB   (13 clients x 12 months x 4)
 *   journals     ~4,000 short entries   = 345 KB   (count cap 2000 each)
 *                                         ------
 *                                         689 KB of the 700 KB ceiling
 *
 * The journals take half the record because they are the only thing here that
 * cannot be rebuilt from anywhere else, and because they are the only thing
 * here that can be evicted from at all — a share they cannot be pushed out of
 * is worth more to them than a bigger one they can.
 *
 * Two honest notes on those numbers. First, no division of 700 KB holds every
 * store at its count cap: 2000 trail entries of 400 characters is 900 KB on its
 * own. The count caps were never a size bound and this does not make them one;
 * what changes is that the journals now run out of room because of their own
 * length rather than because of somebody else's move requests. Second, the
 * journals' share has to clear their floor or a record could reach a state
 * where every write is refused: fitJournals will not cut either journal below
 * MIN_JOURNAL, a trail entry is at most ~520 bytes and a work-log entry at most
 * ~640, so the floor costs at most 232 KB and the share clears it by 113 KB. */
const BUDGET = {
  assignments: 120000,
  contact: 24000,
  moveRequests: 40000,
  files: 160000,
  /* Two shares, not one. They used to share a single "journals" budget, and
     fitJournals evicts from whichever list is longer — so flooding the work log
     evicted the trail. A reviewer destroyed 89% of a 2000-entry audit trail in
     21 requests without writing a single trail entry. The trail is the only
     store here that cannot be rebuilt from anything else, so it gets a share
     nothing but the trail can spend.

     Each clears its own floor with room to spare, which is what closes the
     wedge: MIN_JOURNAL rows at the largest a row can now be must fit inside the
     share, or a record could reach a state where both lists are below the floor
     fitJournals will cut to and still over budget, refusing every journal write
     from everyone for ever. A trail row is at most ~520 bytes and a work-log row
     at most ~640 now that text() counts bytes, so 200 rows cost at most 104 KB
     and 128 KB against shares of 180 KB and 165 KB. */
  trail: 180000,
  workLog: 165000
};

/* Where fitJournals stops taking journal entries: below this the journals are
   no longer why they are over their share, and dropping more of them would cost
   history without buying room. */
const MIN_JOURNAL = 200;

const SETTLEMENTS = ['approved', 'declined'];

/** Still waiting on an approver, and therefore not the trimmer's to drop. */
const isOpen = (request) => !!request && request.state === 'open';

/* The roster with its per-person colour lives in the client seeds, which the
   server has no copy of, so the trail takes the same neutral colour the client
   already falls back to for a name it does not recognise. */
const TRAIL_COLOUR = 'var(--ink-500)';

/* A file arrives by one of two routes, and they are not the same act. The team
   app submits finished work to the office; the office delivers a document to
   the client. They share this bucket because everything downstream reads one
   list per client-month, and they are told apart by these two fields rather
   than by guessing from a taskKey. */
const TEAM_SUBMISSION = { source: 'team', delivered: false, verb: 'attached' };
const OFFICE_DELIVERY = { source: 'office', delivered: true, verb: 'sent' };

/* -------------------------------------------------------------- field reading */

/* One encoder for the life of the module. Every length in this file is a UTF-8
   byte count, because that is what the stored document costs. */
const ENCODER = new TextEncoder();
const utf8Bytes = (s) => ENCODER.encode(s).length;

/** Free text from an op body: trimmed, and null when it is not a string or
    runs past its cap. Every string field in every op goes through here.
 *
 *  The cap is in BYTES, not characters. `String.length` counts UTF-16 code
 *  units, and the budgets below count UTF-8 bytes, so a 400-character string of
 *  em-dashes or CJK is 1,200 bytes — three times what every byte figure in this
 *  file assumes. That gap was load-bearing for two separate attacks: it let the
 *  journals reach their share while both lists sat below the floor fitJournals
 *  will cut to, wedging every future trail write shut, and it tripled the cost
 *  of every row in every other store. Counting the same unit everywhere is what
 *  makes the arithmetic in the BUDGET comment true rather than aspirational. */
function text(value, limit) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  /* The cheap check first: no string of N code units can exceed N*3 bytes, and
     ASCII — which is nearly all of it — never needs the encoder at all. */
  if (trimmed.length > limit) return null;
  return utf8Bytes(trimmed) > limit ? null : trimmed;
}

/** A value used as an object key. `__proto__` as a key assigns the prototype
    rather than a property, which is a way to corrupt the record from the
    outside, so the three dangerous names are simply not keys. */
function key(value) {
  const name = text(value, MAX_KEY);
  if (!name) return null;
  if (name === '__proto__' || name === 'constructor' || name === 'prototype') return null;
  return name;
}

/** A field somebody typed that the op can do without.
 *
 *  Absent takes the fallback. Present but past its cap is TOO_LONG, so the
 *  handler refuses the op rather than storing the fallback: `text(...) || 'No
 *  reason given'` quietly threw away what the person actually wrote and told
 *  them the request had gone through. Anything that is not a string at all
 *  still takes the fallback — that is a client bug, not a lost sentence. */
const TOO_LONG = Symbol('too long');

function optional(value, limit, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = text(value, limit);
  if (trimmed === null) return TOO_LONG;
  return trimmed || fallback;
}

/** The same, for an optional key: a taskKey too long to store must not become
    null, which would file the attachment against no deliverable at all. */
function optionalKey(value, fallback) {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  return key(value) || TOO_LONG;
}

const hasCap = (caps, name) => !!(caps && caps[name] === true);

/** Own keys only: an id of "toString" is a key like any other, and `in` would
    read it off the prototype and mis-count the map. */
const has = (map, name) => Object.prototype.hasOwnProperty.call(map, name);
const countKeys = (map) => Object.keys(map).length;

const badOp = (detail) => ({ detail });
const tooLong = (field, limit) => badOp(field + ' is at most ' + limit + ' bytes');
const needs = (cap) => ({ cap });
/* The record has no room for this op. Refused as 413 rather than 400: the op
   itself is well formed, it is the document that cannot take it. */
const full = (detail) => ({ full: detail });
/* The record already holds something this op would have to speak for. Refused
   as 409 rather than 400: the op is well formed and would be accepted against
   a different record. */
const conflict = (detail) => ({ conflict: detail });

/** One request may only add so many rows to any one list. */
function listAdd(context, list, cap) {
  context.added[list] += 1;
  if (context.added[list] > cap) {
    return full(list + ' takes at most ' + cap + ' new entries per request');
  }
  return null;
}

const journalAdd = (context, list) => listAdd(context, list, MAX_JOURNAL_ADDS);
const storeAdd = (context, list) => listAdd(context, list, MAX_STORE_ADDS);

/* ----------------------------------------------------------------- ownership */

/** A completion or a request the record credits to nobody it can name.
 *
 *  A Symbol so it can never be equal to a caller's own key, whatever their
 *  name or uid is. A user record with no name gave context.name === '' and the
 *  stored '' then matched every other nameless principal, so those rows were
 *  owned by everybody; now they are owned by nobody and taking one off a person
 *  needs 'assign' like any other. */
const UNOWNED = Symbol('unowned');

/** Who a stored row belongs to, as a comparable key.
 *
 *  A uid is an identity; a display name is a label two principals can share and
 *  a user record can leave empty. New rows carry both — the uid to compare, the
 *  name to show. Rows written before this file did fall back to the name,
 *  because that is the only ownership those rows record and refusing to read it
 *  would hand every completion made before the change to whoever holds
 *  'assign'. That fallback is exactly as strong as the rule it replaces, no
 *  weaker, and it decays: the owner's next tick rewrites the row with a uid. */
function ownerKey(row, uidField, nameField) {
  if (!row) return UNOWNED;
  const uid = row[uidField];
  if (typeof uid === 'string' && uid) return 'uid:' + uid;
  const name = row[nameField];
  if (typeof name === 'string' && name) return 'name:' + name;
  return UNOWNED;
}

/** Is this row the caller's own? An empty name never matches anything. */
function isCallers(owner, context) {
  if (owner === context.owner) return true;
  return context.ownerByName !== null && owner === context.ownerByName;
}

/* ------------------------------------------------------------------- stamping */

/** Two initials for the trail's avatar, the same shape the client's roster
    carries. A single-word name gives its first two letters. */
function initialsOf(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '??';

  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0];
  return letters.toUpperCase();
}

/** The clock string the record carries, in UTC.
 *
 *  The client used to write this in the browser's own timezone. The server has
 *  no idea what that is and guessing it from a header would be worse than
 *  saying so, so every entry written from here reads in UTC. */
function clockStamp(millis) {
  const at = new Date(millis);
  const pad = (n) => String(n).padStart(2, '0');
  return pad(at.getUTCHours()) + ':' + pad(at.getUTCMinutes());
}

function mintId(context, prefix) {
  context.minted += 1;
  return prefix + '-' + context.uid + '-' + context.rev + '-' + context.minted;
}

/* ------------------------------------------------------------------ the eight */

function applyWorkToggle(draft, op, context) {
  const id = key(op.id);
  if (!id) return badOp('work.toggle needs an id of at most ' + MAX_KEY + ' bytes');
  if (typeof op.done !== 'boolean') return badOp('work.toggle needs done as a boolean');

  const fresh = !has(draft.assignments, id);
  if (fresh && countKeys(draft.assignments) >= MAX_ASSIGNMENT_KEYS) {
    return full('the record already holds ' + MAX_ASSIGNMENT_KEYS + ' assignments');
  }
  if (fresh) {
    const over = storeAdd(context, 'assignments');
    if (over) return over;
  }

  /* Answered against context.before — the record as it stood when the request
     arrived — and never against the draft, which earlier ops in this same batch
     have already written to. See completionsAt. */
  const creditedTo = context.before.get(id);
  const somebodyElse = creditedTo !== undefined && !isCallers(creditedTo, context);

  if (somebodyElse && !hasCap(context.caps, 'assign')) {
    /* Un-ticking a completion the record credits to somebody else is an
       assignment decision, not a completion: it takes finished work off a
       person. This is the one ownership rule the server can enforce, because
       the completion is the only ownership it knows (§4, §5). */
    if (!op.done) return needs('assign');

    /* Ticking something already ticked is a no-op in every client — the client
       only ever sends the flip — so leaving the stored completion alone costs
       nothing real and closes the other half of the same hole: restamping
       somebody else's finished work with the caller's name without 'assign'. */
    return null;
  }

  draft.assignments[id] = op.done
    ? { done: true, doneBy: context.name, doneUid: context.uid, doneAt: context.stamp }
    : { done: false };
  return null;
}

function applyWorkLog(draft, op, context) {
  const what = text(op.what, MAX_TEXT);
  if (!what) return badOp('work.log needs what: text of at most ' + MAX_TEXT + ' bytes');

  const client = optional(op.client, MAX_LABEL, '');
  if (client === TOO_LONG) return tooLong('work.log client', MAX_LABEL);

  const over = journalAdd(context, 'workLog');
  if (over) return over;

  draft.workLog.unshift({
    id: mintId(context, 'log'),
    person: context.name,
    what,
    client,
    when: 'Just now'
  });
  return null;
}

/** file.attach and file.send. Same bucket, same row shape, two different acts.
 *
 *  They used to be one op with a carve-out: file.send rode on 'complete' when
 *  it carried a taskKey the record showed finished. That is not fixable, because
 *  `assignments` is written by anyone holding 'complete' — work.toggle takes any
 *  string id and the real work list never reaches the server — so a caller
 *  invents an id, ticks it, names it here, and the carve-out opens. The two acts
 *  are now two ops with two capabilities and nothing in the body decides which
 *  one happened.
 *
 *  Which one is which is the product's own answer, not a new rule: the file a
 *  team member attaches "is what the office puts in the client's monthly report"
 *  (README) — a submission to the office, not something the client has seen.
 *  The office delivering a document to a client is the one that needs
 *  'sendFiles', and it is the only one that marks the file delivered. */
function applyFileWrite(draft, op, context, route) {
  const name = text(op.name, MAX_LABEL);
  if (!name) return badOp('a file needs name: text of at most ' + MAX_LABEL + ' bytes');

  const kind = optional(op.kind, MAX_LABEL, 'File');
  if (kind === TOO_LONG) return tooLong('a file kind', MAX_LABEL);

  const note = optional(op.note, MAX_REASON, '');
  if (note === TOO_LONG) return tooLong('a file note', MAX_REASON);

  const taskName = optional(op.taskName, MAX_LABEL, '');
  if (taskName === TOO_LONG) return tooLong('a file taskName', MAX_LABEL);

  const taskKey = optionalKey(op.taskKey, null);
  if (taskKey === TOO_LONG) return tooLong('a file taskKey', MAX_KEY);

  const clientId = optionalKey(op.clientId, 'none');
  if (clientId === TOO_LONG) return tooLong('a file clientId', MAX_KEY);

  /* Months are 1-12. Number.isInteger(1e300) is true, so "a positive integer"
     accepted 1e300 and the bucket key became "none:1e+300" — a fresh permanent
     key for every request that asked for one. */
  const month = Number.isInteger(op.month) && op.month >= 1 && op.month <= 12 ? op.month : 1;
  const bucket = clientId + ':' + month;

  if (!has(draft.files, bucket) && countKeys(draft.files) >= MAX_FILE_KEYS) {
    return full('the record already holds ' + MAX_FILE_KEYS + ' file buckets');
  }

  const over = storeAdd(context, 'files');
  if (over) return over;

  const rows = draft.files[bucket] || [];

  /* A bucket at its cap used to drop its oldest row whatever that row was, and
     both ops write here — so a caller holding only 'complete' could push 200
     attachments into a client's month and evict the office's delivered rows out
     of the record entirely. Nothing restores them, and the record then says a
     client was sent nothing when they were sent a contract.

     Deliveries are the authoritative account of what left the building, so they
     are never the ones dropped. Attachments still age out; once a bucket is
     nothing but deliveries the attach is refused instead. */
  if (rows.length >= MAX_FILES_PER_KEY) {
    const spare = rows.filter(f => f.delivered !== true).length;
    if (!route.delivered && spare === 0) {
      return full('every file on ' + bucket + ' has been sent to the client; nothing here can be replaced');
    }
  }

  rows.unshift({
    id: mintId(context, 'file'),
    name,
    kind,
    taskKey,
    taskName,
    note,
    meta: kind + ' · ' + route.verb + ' just now' + (note ? ' — ' + note : ''),
    sentBy: context.name,
    source: route.source,
    delivered: route.delivered,
    when: 'Just now'
  });
  draft.files[bucket] = trimBucket(rows);
  return null;
}

/** Hold a bucket at its cap by dropping the oldest ATTACHMENT, never a delivery.
    Only when the bucket is all deliveries does the oldest of those go, and by
    then it is the cap doing the work rather than one caller's flood — the attach
    path refuses before it gets there. */
function trimBucket(rows) {
  if (rows.length <= MAX_FILES_PER_KEY) return rows;

  const kept = [];
  const droppable = [];
  rows.forEach((f, i) => (f.delivered === true ? kept : droppable).push(i));

  const toDrop = rows.length - MAX_FILES_PER_KEY;
  const doomed = new Set(droppable.slice(-toDrop));
  /* All deliveries and still over: fall back to the plain oldest-first cut, so
     the cap is never silently exceeded. */
  if (doomed.size < toDrop) return rows.slice(0, MAX_FILES_PER_KEY);

  return rows.filter((_, i) => !doomed.has(i));
}

const applyFileAttach = (draft, op, context) => applyFileWrite(draft, op, context, TEAM_SUBMISSION);
const applyFileSend = (draft, op, context) => applyFileWrite(draft, op, context, OFFICE_DELIVERY);

function applyMoveRequest(draft, op, context) {
  const taskKey = key(op.taskKey);
  if (!taskKey) return badOp('move.request needs taskKey of at most ' + MAX_KEY + ' bytes');

  const what = text(op.what, MAX_LABEL);
  if (!what) return badOp('move.request needs what: text of at most ' + MAX_LABEL + ' bytes');

  const client = optional(op.client, MAX_LABEL, '');
  if (client === TOO_LONG) return tooLong('move.request client', MAX_LABEL);

  const reason = optional(op.reason, MAX_REASON, 'No reason given');
  if (reason === TOO_LONG) return tooLong('move.request reason', MAX_REASON);

  const standing = draft.moveRequests.find(r => isOpen(r) && r.taskKey === taskKey);
  if (standing) {
    /* Asking twice for the same deadline is not an error — the office already
       has the question open, and a second row would only be answered twice. */
    if (isCallers(ownerKey(standing, 'byUid', 'by'), context)) return null;

    /* Somebody else's question, though, is not this caller's to stand in for.
       Answering 200 with nothing stored let one person pre-empt every taskKey
       with their own reason: the real owner's request vanished into a success
       and the office was never told what they actually asked for. */
    return conflict('a move request for that deliverable is already open, raised by ' +
      (text(standing.by, MAX_LABEL) || 'somebody else'));
  }

  /* Open requests are never trimmed away (see trimMoveRequests), so the only
     way to keep that promise is to stop minting them once the cap is reached.
     An approval queue 500 deep is a broken process, not a request to serve. */
  if (draft.moveRequests.filter(isOpen).length >= MAX_MOVE_REQUESTS) {
    return full(MAX_MOVE_REQUESTS + ' move requests are already waiting on an approver');
  }

  const over = storeAdd(context, 'moveRequests');
  if (over) return over;

  draft.moveRequests.unshift({
    id: mintId(context, 'move'),
    taskKey,
    what,
    client,
    by: context.name,
    byUid: context.uid,
    reason,
    state: 'open',
    when: 'Just now'
  });
  return null;
}

function applyMoveSettle(draft, op) {
  const id = key(op.id);
  if (!id) return badOp('move.settle needs an id');
  if (SETTLEMENTS.indexOf(op.decision) === -1) {
    return badOp('move.settle decision must be approved or declined');
  }

  /* Only an open request settles. A stale button in a tab somebody left open
     must not reverse a decision that has already been given, and an id nobody
     recognises is a no-op rather than a 400: two people answering the same
     request at once is ordinary, not a bug worth failing the whole batch for. */
  draft.moveRequests = draft.moveRequests.map(r =>
    isOpen(r) && r.id === id ? { ...r, state: op.decision } : r);
  return null;
}

function applyContactNote(draft, op, context) {
  const clientId = key(op.clientId);
  if (!clientId) return badOp('contact.note needs clientId of at most ' + MAX_KEY + ' bytes');

  const how = optional(op.how, MAX_LABEL, 'Contact');
  if (how === TOO_LONG) return tooLong('contact.note how', MAX_LABEL);

  const fresh = !has(draft.contact, clientId);
  if (fresh && countKeys(draft.contact) >= MAX_CONTACT_KEYS) {
    return full('the record already holds ' + MAX_CONTACT_KEYS + ' contact dates');
  }
  if (fresh) {
    const over = storeAdd(context, 'contact');
    if (over) return over;
  }

  draft.contact[clientId] = { when: 'Today', days: 0, how, by: context.name };
  return null;
}

function applyTrailAdd(draft, op, context) {
  const body = text(op.text, MAX_TEXT);
  if (!body) return badOp('trail.add needs text: at most ' + MAX_TEXT + ' bytes');

  const over = journalAdd(context, 'trail');
  if (over) return over;

  draft.trail.unshift({
    who: initialsOf(context.name),
    color: TRAIL_COLOUR,
    by: context.name,
    text: body,
    when: context.stamp
  });
  return null;
}

/* The table from §4: what each op is called, what it needs and what it does. A
   Map rather than an object so an op named "constructor" resolves to nothing
   instead of to something off the prototype.

   The capability here is the whole answer for seven of the eight. work.toggle
   is the exception: it also wants 'assign' to un-tick a completion the record
   credits to somebody else, which depends on the record and so is decided in
   the handler. Nothing else reads the record to decide what it is allowed to
   do, which is the point of splitting file.send. */
const OPS = new Map([
  ['work.toggle', { cap: 'complete', apply: applyWorkToggle }],
  ['work.log', { cap: 'complete', apply: applyWorkLog }],
  ['file.attach', { cap: 'complete', apply: applyFileAttach }],
  ['file.send', { cap: 'sendFiles', apply: applyFileSend }],
  ['move.request', { cap: 'complete', apply: applyMoveRequest }],
  ['move.settle', { cap: 'approve', apply: applyMoveSettle }],
  ['contact.note', { cap: 'complete', apply: applyContactNote }],
  ['trail.add', { cap: 'complete', apply: applyTrailAdd }]
]);

/* ------------------------------------------------------------------ applying */

const asList = (value) => (Array.isArray(value) ? value.slice() : []);
const asMap = (value) => (value && typeof value === 'object' ? { ...value } : {});

/** A private copy to work on, so a batch that fails half way through leaves the
    stored record exactly as it was. Anything the record carries that this file
    does not know about is copied across untouched. */
function draftFrom(state) {
  const source = state && typeof state === 'object' ? state : {};

  const files = {};
  for (const bucket of Object.keys(asMap(source.files))) files[bucket] = asList(source.files[bucket]);

  return {
    ...EMPTY_STATE,
    ...source,
    assignments: asMap(source.assignments),
    workLog: asList(source.workLog),
    files,
    moveRequests: asList(source.moveRequests),
    contact: asMap(source.contact),
    trail: asList(source.trail)
  };
}

/** Who the record credited each completion to before this request began.
 *
 *  Every ownership question is answered against this rather than against the
 *  draft. The draft is what earlier ops in the same batch have already written,
 *  so a tick followed by an un-tick of the same id found the caller's own name
 *  sitting in doneBy and walked straight past the 'assign' check — one request,
 *  and somebody else's stored completion was gone. Reading a fixed snapshot
 *  means no ordering of ops inside one request changes the answer. */
function completionsAt(state) {
  const before = new Map();
  const source = state && typeof state.assignments === 'object' && state.assignments
    ? state.assignments
    : {};

  for (const id of Object.keys(source)) {
    const held = source[id];
    if (held && held.done) before.set(id, ownerKey(held, 'doneUid', 'doneBy'));
  }
  return before;
}

/** The §4 count caps. Every list is newest-first, so the tail is the oldest.
 *
 *  workLog and trail are honestly lossy, and this is the whole of what
 *  MAX_JOURNAL_ADDS buys: a signed-in user who wants the oldest trail entries
 *  gone can still get them gone by adding their own, it now costs about 170
 *  requests rather than about 63. That is the difference between a click and a
 *  script, not the difference between possible and impossible. What it is no
 *  longer possible to do is take the trail apart by filling something else —
 *  see the budgets. The real fix is the rolling snapshot §9.4 asks for; it does
 *  not live in this file. */
function trimLists(draft) {
  draft.workLog = draft.workLog.slice(0, MAX_WORK_LOG);
  draft.trail = draft.trail.slice(0, MAX_TRAIL);
  draft.moveRequests = trimMoveRequests(draft.moveRequests);
}

/** Settled requests fall off the end; open ones never do.
 *
 *  An open request is a question waiting on an approver, and letting one drop
 *  off the tail hands back exactly what removing PUT /api/state took away: a
 *  way for an authenticated person to make somebody else's pending request
 *  disappear by adding enough of their own. move.request refuses once
 *  MAX_MOVE_REQUESTS open ones stand, so opens cannot run away with the cap
 *  either. A record that already carries more opens than the cap — nothing
 *  written by this file can — is kept whole and left to the byte share.
 *
 *  Settled ones go on the list's own byte share as well as its count, because
 *  otherwise a queue that filled up would stay full for ever: settling is the
 *  only thing that drains it, no op deletes, and a store nobody can empty is
 *  the same trap the journals were in. Nothing renders a settled request —
 *  src/office/screens/Ops.js and openMoves() both filter to open — so this
 *  costs a row of history the trail already carries a line about. */
function trimMoveRequests(list) {
  if (list.length <= MAX_MOVE_REQUESTS && jsonBytes(list) <= BUDGET.moveRequests) return list;

  const open = list.filter(isOpen);
  const kept = new Set(open);
  let room = MAX_MOVE_REQUESTS - kept.size;
  let bytes = jsonBytes(open);

  for (const request of list) {
    if (room <= 0) break;
    if (isOpen(request)) continue;

    const cost = jsonBytes(request) + 1;    // the row and its comma
    if (bytes + cost > BUDGET.moveRequests) break;
    kept.add(request);
    room -= 1;
    bytes += cost;
  }
  return list.filter(request => kept.has(request));
}

/** The bytes a value costs, counted the way the wire counts them: all three
    hosts store JSON, and the '·' and '—' this record is full of are one string
    unit each and two and three bytes respectively. */
function jsonBytes(value) {
  return utf8Bytes(JSON.stringify(value));
}

/** What one store costs, on a draft or on a stored record. */
function storeBytes(state, name) {
  const source = state && typeof state === 'object' ? state : {};
  if (name === 'trail') return jsonBytes(asList(source.trail));
  if (name === 'workLog') return jsonBytes(asList(source.workLog));
  if (name === 'moveRequests') return jsonBytes(asList(source.moveRequests));
  return jsonBytes(asMap(source[name]));
}

/** Bring the two journals back inside the journals' share.
 *
 *  This is the only eviction in the file, and it may only ever be spent on the
 *  journals' own growth: its target is BUDGET.journals, which does not move
 *  when a move request, an assignment, a contact date or a file is added. That
 *  is the whole repair. Before it, the target was the size of the whole record,
 *  so anything that grew anywhere was paid for out of history — permanently,
 *  because no op in §4 can delete what did the filling.
 *
 *  The count caps in §4 are not a size bound: 2000 trail entries of 400
 *  characters is over 900 KB on their own, so the journals can be inside every
 *  count cap and still be over their share. Squeezing them here means ordinary
 *  growth settles at the share and keeps working, at the cost of history
 *  falling off earlier than 2000. */
function fitJournals(draft) {
  /* Each list against its OWN share. Sharing one budget and evicting whichever
     list was longer meant work-log growth was paid for out of the trail: a
     reviewer flooded the work log and destroyed 89% of a 2000-entry audit trail
     without writing a single trail entry. */
  for (const name of ['trail', 'workLog']) {
    let bytes = storeBytes(draft, name);

    while (bytes > BUDGET[name]) {
      const list = draft[name];
      if (list.length <= MIN_JOURNAL) break;

      /* Drop what the overshoot actually costs, measured against this list's own
         average entry, rather than a fixed slice: the entries are between 60 and
         400 bytes and guessing wrong either loops or over-trims. */
      const average = Math.max(1, Math.ceil(jsonBytes(list) / list.length));
      const excess = Math.ceil((bytes - BUDGET[name]) / average);
      const keep = Math.max(MIN_JOURNAL, list.length - Math.max(1, excess));

      draft[name] = list.slice(0, keep);
      bytes = storeBytes(draft, name);
    }
  }
}

/** How many rows this request put into a store that it did not find there. */
function addedTo(context, name) {
  return context.added[name];
}

/** The first store this request pushed past its share, if any.
 *
 *  A ratchet, not a gate on adds. A store may finish over its share only if it
 *  was already over and this request did not make it bigger, so a record that
 *  arrives oversized — written by an older version of this file, or by
 *  PUT /api/state before it was removed — still accepts every write that
 *  shrinks it or leaves it alone, and a full store never becomes a trap with no
 *  way out through the API.
 *
 *  It used to test rows ADDED rather than bytes grown, and skipped any store
 *  this request only rewrote. That was the hole a reviewer drove a truck
 *  through: contact.note on an existing key is a rewrite, so 32 of them a
 *  request never incremented the counter and never faced the check, taking
 *  contact to seven times its share with no refusal. Since the shares sum to
 *  less than the ceiling, an over-share store then pins the whole record at
 *  MAX_RECORD_BYTES while the journals — the only evictable store, and the only
 *  one that can be over its own share and therefore the only one fitJournals
 *  will cut — sit comfortably under theirs and cannot reclaim a byte. Every
 *  write from every user, including an admin, is refused from then on.
 *
 *  Settling still drains the queue: this runs AFTER trimMoveRequests, so the
 *  four bytes between "open" and "approved" are more than paid back by the
 *  settled rows the trimmer then drops. */
function overBudget(draft, before) {
  for (const name of Object.keys(BUDGET)) {
    const now = storeBytes(draft, name);
    if (now <= BUDGET[name]) continue;
    /* Already over, and this request did not add to the problem. Let it through
       so the record can be worked back down rather than frozen. */
    if (now <= storeBytes(before, name)) continue;
    return { name, now, budget: BUDGET[name] };
  }
  return null;
}

/** Apply a batch of ops to the current record.
 *
 *  `record` is the stored {rev, state}; `caps` is the caller's resolved
 *  capability set. Returns { record, error }: on success a new record with the
 *  revision bumped, on refusal the record untouched and the status and body §4
 *  names. The whole batch stands or falls together, which is what lets one user
 *  action be one request.
 *
 *  It never throws: the three host adapters differ enough already without each
 *  of them needing its own try/catch around the write path. */
export function applyOps(record, ops, session, caps) {
  const current = {
    rev: Number.isInteger(record && record.rev) ? record.rev : 0,
    state: record && record.state && typeof record.state === 'object' ? record.state : { ...EMPTY_STATE }
  };
  const refuse = (status, body) => ({ record: current, error: { status, body } });

  if (!session || !session.uid) return refuse(401, { error: 'no-session' });
  if (!Array.isArray(ops)) return refuse(400, { error: 'bad-op', index: 0, detail: 'ops must be a list' });
  if (ops.length > MAX_OPS) return refuse(413, { error: 'too-large' });

  /* An empty batch is not an error and must not bump the revision: every
     watching browser wakes on a revision change. */
  if (!ops.length) return { record: current, error: null };

  const nextRev = current.rev + 1;
  const name = String(session.name || '');
  const uid = String(session.uid);
  const context = {
    caps,
    name,
    uid,
    /* What this caller's own rows compare equal to. The uid is the identity;
       the name is carried too, because rows written before uids were recorded
       have nothing else to compare, and '' is never anybody. */
    owner: 'uid:' + uid,
    ownerByName: name ? 'name:' + name : null,
    rev: nextRev,
    /* One time for the whole batch, so a file and the trail entry about it do
       not land a minute apart. */
    stamp: clockStamp(Date.now()),
    minted: 0,
    /* Fixed for the whole batch: ownership is decided against the stored record,
       never against what this request has written so far. */
    before: completionsAt(current.state),
    added: { workLog: 0, trail: 0, assignments: 0, contact: 0, moveRequests: 0, files: 0 }
  };

  const draft = draftFrom(current.state);

  for (let index = 0; index < ops.length; index += 1) {
    const op = ops[index];
    const opName = op && typeof op === 'object' ? op.op : null;
    const handler = typeof opName === 'string' ? OPS.get(opName) : undefined;

    if (!handler) return refuse(400, { error: 'bad-op', index, detail: 'unknown op' });
    if (!hasCap(caps, handler.cap)) {
      return refuse(403, { error: 'forbidden', index, op: opName, cap: handler.cap });
    }

    const outcome = handler.apply(draft, op, context);
    if (outcome && outcome.cap) {
      return refuse(403, { error: 'forbidden', index, op: opName, cap: outcome.cap });
    }
    if (outcome && outcome.full) {
      return refuse(413, { error: 'too-large', index, op: opName, detail: outcome.full });
    }
    if (outcome && outcome.conflict) {
      return refuse(409, { error: 'conflict', index, op: opName, detail: outcome.conflict });
    }
    if (outcome && outcome.detail) {
      return refuse(400, { error: 'bad-op', index, detail: outcome.detail });
    }
  }

  trimLists(draft);
  fitJournals(draft);

  /* Last line of defence, and the one that decides who pays for growth.
     Whichever store this request pushed past its own share is the store named
     in the refusal, and no other store is touched to make room for it.

     What it does not do is make the record unfillable. An authenticated person
     can still push any one store to its share, and once there, writes that
     would grow that store are refused until somebody prunes the record by hand,
     because no op in §4 deletes. The difference is that the damage is now
     bounded to the store they filled and stops there — it can no longer be
     spent on the trail, which is the one thing here that cannot be rebuilt.
     §9.4's rolling snapshot is what covers the rest, not this file. */
  const spilled = overBudget(draft, current.state);
  if (spilled) {
    return refuse(413, {
      error: 'too-large',
      detail: spilled.name + ' would pass its share of the record (' +
        spilled.now + ' bytes of ' + spilled.budget + ')'
    });
  }

  /* The shares add up to less than the ceiling, so this can only fire on a
     record carrying fields this file does not know about — and then only if
     this request made it bigger. */
  const drafted = JSON.stringify(draft);
  const bytes = utf8Bytes(drafted);
  if (bytes > MAX_RECORD_BYTES && bytes > jsonBytes(current.state)) {
    return refuse(413, { error: 'too-large', detail: 'the record would pass its size ceiling' });
  }

  /* A batch that changed nothing must not bump the revision, for the same
     reason an empty one does not: every watching browser wakes on a revision
     change and refetches the whole record. Several ops succeed by doing nothing
     — re-ticking your own completion, re-filing your own move request, settling
     an id that is not there — so "the client sent ops" is not the same question
     as "the record moved". */
  if (drafted === JSON.stringify(current.state)) return { record: current, error: null };

  return { record: { rev: nextRev, state: draft }, error: null };
}
