/* Turning a client's reply into the next piece of work.

   The gap this closes: a client emails "yes, looks great", it sits in the
   inbox, and the person whose job was blocked on that sign-off carries on
   waiting — sometimes for days — because nobody joined the two up. The reply,
   the blocked deliverable and the next step are three things the system already
   knows about separately.

   Detection is deterministic and runs whether or not the assistant has a key:
   the wording below is matched against the reply, and the reply's client is
   matched against work that is actually waiting on that client. The assistant,
   when it is available, writes the summary and can raise the ask — it does not
   decide. Nothing is ever applied without somebody saying yes, because "looks
   great" about the wrong thing is a mistake that reaches the client.

   The confirmation is deliberately a question rather than a notification: only
   a person can tell whether "happy with that" meant the keyword list or the
   invoice. */

import { PROCESSES } from './data.js';
import { allWork } from '../shared/work.js';
import { serviceFor, clientById, allClients } from './model.js';

/* Wording that means somebody said yes. Kept narrow on purpose: a false
   positive puts an approval in front of you that was never given, and the cost
   of missing one is that you read the email yourself, which you were going to
   do anyway. */
const YES = [
  /\b(approved?|approval)\b/i,
  /\b(sign(ed)?[ -]?off|signoff)\b/i,
  /\bgo ahead\b/i,
  /\bhappy (with|to proceed)\b/i,
  /\blooks? (great|good|fine|perfect)\b/i,
  /\ball good\b/i,
  /\byes,? (please|go|do)\b/i,
  /\bcrack on\b/i,
  /\bproceed\b/i
];

/* And wording that takes it back, which usually sits in the same sentence:
   "looks great, but can we change the header" is not a sign-off. */
const BUT = [
  /\bbut\b/i, /\bhowever\b/i, /\bexcept\b/i,
  /\bcan we (change|add|tweak|move|swap)\b/i,
  /\bone (change|tweak|thing)\b/i,
  /\bnot quite\b/i, /\bbefore we\b/i,
  /\?\s*$/
];

/** Does this read like a client saying yes? */
export function looksLikeApproval(text) {
  const s = String(text || '');
  if (!YES.some(r => r.test(s))) return false;
  return !BUT.some(r => r.test(s));
}

/** Work on this client that is sitting waiting for them. */
export function waitingOnClient(state, clientName) {
  if (!state.shared) return [];
  const needle = String(clientName || '').toLowerCase();
  return allWork(state.shared, [], state.removed || {})
    .filter(w =>
      String(w.client || '').toLowerCase() === needle &&
      /waiting on client|gated|approval/i.test(String(w.state || '')) &&
      !(state.shared.assignments[w.id] || {}).done);
}

/**
 * The step that follows the one just approved.
 *
 * Read off the service's own template, so the follow-on task is the one the
 * process says comes next and is owned by whoever the process says owns it —
 * rather than something invented here. Returns null at the end of a template,
 * where the honest answer is that there is no next step.
 */
export function nextStepAfter(service, stepName) {
  const steps = PROCESSES[service] || PROCESSES.SEO || [];
  const needle = String(stepName || '').toLowerCase();

  /* Match on the words the two share: a deliverable is "Send keyword list" and
     the template step is "Keyword map and cluster plan", so an exact match
     would never fire. */
  const at = steps.findIndex(([, label]) => {
    const a = String(label).toLowerCase();
    return a.indexOf(needle) !== -1 || needle.indexOf(a) !== -1 ||
      overlap(a, needle) >= 2;
  });
  if (at === -1 || at + 1 >= steps.length) return null;

  const [, label, owner, day, gate] = steps[at + 1];
  return { label, owner, day, gate };
}

/** How many meaningful words two labels share. */
function overlap(a, b) {
  const skip = new Set(['and', 'the', 'a', 'of', 'for', 'to', 'send', 'plan']);
  const words = s => new Set(String(s).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !skip.has(w)));
  const one = words(a);
  let n = 0;
  words(b).forEach(w => { if (one.has(w)) n += 1; });
  return n;
}

/**
 * Everything needed to put the question in front of somebody: the reply, the
 * deliverable it appears to unblock, and what happens next if they say yes.
 *
 * Returns null when there is nothing to ask about — no matching client, no work
 * waiting on them, or a reply that does not read like a yes. Silence is the
 * right answer far more often than a card is.
 */
export function approvalMatch(state, thread) {
  if (!thread || !thread.client) return null;
  if (!looksLikeApproval(thread.preview)) return null;

  const waiting = waitingOnClient(state, thread.client);
  if (!waiting.length) return null;

  /* The oldest thing waiting is the likeliest subject of a reply. */
  const work = waiting[waiting.length - 1];
  const client = allClients(state).find(c => c.name === thread.client);
  const service = client ? serviceFor(state, client.id) : 'SEO';

  return {
    threadClient: thread.client,
    clientId: client ? client.id : null,
    who: thread.who,
    quote: thread.preview,
    work,
    service,
    next: nextStepAfter(service, work.what)
  };
}

/** Every thread that has something to ask about, keyed by its index. */
export function approvalMatches(state, threads) {
  const out = {};
  (threads || []).forEach((th, i) => {
    const m = approvalMatch(state, th);
    if (m) out[i] = m;
  });
  return out;
}
