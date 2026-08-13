/* What to sell a client next, and when to keep quiet.

   The moment a month closes or a build finishes is the only moment a client has
   fresh proof in front of them, so it is the moment worth asking. This works out
   what the ask should be from what they already buy, what they pay and how well
   the work has actually gone — and says "not yet" when the answer is not yet,
   because pitching on the back of a late, silent month is how a renewal is lost.

   The office prompts; nothing is ever sent from here. */

import { clientById, clientName, serviceFor, allProjects, allRetainers } from './model.js';

/* What each service naturally leads on to. The first entry the client does not
   already buy wins. `match` is what to look for in what they buy — the display
   name is not it, because a client whose services read "SEO, Social" does buy
   social media. */
const NEXT_SERVICE = {
  SEO: [
    { name: 'Social media', match: 'social', price: 300, why: 'the traffic is there and nothing is being said to it' },
    { name: 'PPC', match: 'ppc', price: 500, why: 'paid can cover the terms the rankings have not reached yet' }
  ],
  Social: [
    { name: 'SEO', match: 'seo', price: 400, why: 'the audience is warm but nothing is being found on search' },
    { name: 'PPC', match: 'ppc', price: 500, why: 'the creative already exists — it just needs spend behind it' }
  ],
  Website: [
    { name: 'SEO', match: 'seo', price: 400, why: 'a new site with no search plan flattens out inside a quarter' },
    { name: 'Care plan', match: 'care', price: 150, why: 'updates, backups and fixes, so the build does not rot' }
  ],
  Logo: [
    { name: 'Website', match: 'web', price: 1200, why: 'the brand needs somewhere to live' },
    { name: 'Social media', match: 'social', price: 300, why: 'a new identity is worth rolling out properly' }
  ],
  PPC: [
    { name: 'SEO', match: 'seo', price: 400, why: 'to stop renting every click' },
    { name: 'Landing pages', match: 'landing', price: 400, why: 'the spend converts better than the pages do' }
  ]
};

const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const monthlyOf = (text) => parseInt(String(text || '').replace(/[^0-9]/g, ''), 10) || 0;

/** Mid-sentence form of a service name. SEO and PPC keep their capitals. */
const midSentence = (name) => /^[A-Z]+$/.test(name) ? name : name.toLowerCase();

/** Everything the client already buys, lower-cased, for the "do they have it" test. */
function buying(s, id) {
  const row = clientById(s, id) || {};
  const fromProjects = allProjects(s).filter(p => p.client === id).map(p => p.service);
  return (String(row.services || '') + ' ' + fromProjects.join(' ')).toLowerCase();
}

/**
 * The offer to put in front of whoever just finished the work.
 *
 * `context` is what completed — `{ kind: 'month', month: n }` or
 * `{ kind: 'build' }` — because a finished website and a closed retainer month
 * lead to different asks.
 *
 * Returns null when there is no client to sell to. Otherwise always returns an
 * offer; `hold` is true when the honest answer is to wait, and the reason says
 * why.
 */
export function upsellOffer(s, clientId, context) {
  const row = clientById(s, clientId);
  if (!row) return null;

  const name = clientName(s, clientId);
  const service = serviceFor(s, clientId);
  const health = typeof row.health === 'number' ? row.health : null;
  const mrr = monthlyOf(row.mrr);
  const deal = allRetainers(s).filter(r => r.client === name).sort((a, b) => a.daysLeft - b.daysLeft)[0];
  const prepaid = !!(deal && /prepaid|upfront/i.test(deal.term));
  const has = buying(s, clientId);

  const base = { clientId, client: name, service, health, context };

  /* Do not pitch on top of a bad month. The client's own experience contradicts
     the ask, and asking anyway is what turns a wobble into a cancellation. */
  if (health !== null && health < 60) {
    return {
      ...base,
      hold: true,
      title: 'Not yet — fix the relationship first',
      body: name + ' is at ' + health + ' health. Clear whatever is stuck, land one '
        + 'month cleanly, then ask. Pitching now spends goodwill that is not there.',
      action: 'Book a call to clear the hold-up',
      purpose: 'Get the proof moving',
      value: 0,
      valueLabel: '—'
    };
  }

  /* A finished build has no recurring revenue behind it at all — the ask is to
     turn a one-off into a retainer, which is worth more than any add-on. */
  if (context.kind === 'build' && !mrr) {
    const seo = { name: 'SEO', price: 400 };
    return {
      ...base,
      hold: false,
      title: 'The build is done — sell the month after it',
      body: 'A site with nobody sending traffic at it goes quiet in a quarter. '
        + 'Offer ' + name + ' ' + money(seo.price) + '/month on three months upfront, '
        + 'starting the week they go live, while the launch is still exciting.',
      action: 'Add to the upsell pipeline',
      purpose: 'Renewal and upsell',
      value: seo.price * 12,
      valueLabel: money(seo.price) + '/mo',
      offer: { kind: 'service', name: seo.name, price: seo.price }
    };
  }

  /* On a rolling monthly deal, commitment beats a bigger basket: it is easier to
     say yes to, and it is cash now. */
  if (mrr && !prepaid) {
    const total = mrr * 6;
    const discounted = Math.round(total * 0.9);
    return {
      ...base,
      hold: false,
      title: 'Ask for the commitment while the proof is fresh',
      body: name + ' is on ' + money(mrr) + '/month rolling'
        + (health !== null ? ' and sitting at ' + health + ' health' : '')
        + '. Offer six months upfront at 10% off — ' + money(discounted)
        + ' now instead of ' + money(total) + ' collected a month at a time.',
      action: 'Add to the upsell pipeline',
      purpose: 'Renewal and upsell',
      value: discounted,
      valueLabel: '+' + money(discounted),
      offer: { kind: 'term', name: 'Six months upfront', price: discounted, saving: total - discounted }
    };
  }

  /* Already committed, or no retainer to extend: widen the service instead. */
  const options = NEXT_SERVICE[service] || NEXT_SERVICE.SEO;
  const add = options.find(o => has.indexOf(o.match) === -1);

  /* They already buy everything the ladder offers. Say so rather than pitching
     something they are paying for. */
  if (!add) {
    return {
      ...base,
      hold: true,
      title: 'Nothing left to add',
      body: name + ' already buys ' + (row.services || service)
        + '. The next move is a longer term or a bigger package, not another service — '
        + 'worth raising on the review call.',
      action: 'Book the review call',
      purpose: 'Renewal and upsell',
      value: 0,
      valueLabel: '—'
    };
  }

  return {
    ...base,
    hold: false,
    title: 'Add ' + midSentence(add.name) + ' while the month is fresh',
    body: name + ' buys ' + (row.services || service) + '. ' + add.name + ' is the next one — '
      + add.why + '. ' + money(add.price) + '/month'
      + (prepaid && deal ? ', added onto the term ending ' + deal.ends + '.' : '.'),
    action: 'Add to the upsell pipeline',
    purpose: 'Renewal and upsell',
    value: add.price * 12,
    valueLabel: '+' + money(add.price) + '/mo',
    offer: { kind: 'service', name: add.name, price: add.price }
  };
}

/** One key per completion, so a dismissed prompt does not come back on reload. */
export const offerKey = (clientId, context) =>
  clientId + ':' + context.kind + ':' + (context.month || 0);

/** The pipeline card a taken offer becomes. `win` gives it the green edge the
    board already uses for the opportunities worth chasing. */
export function offerCard(offer) {
  return {
    name: offer.client,
    sub: offer.offer ? offer.offer.name + ' · ' + offer.service : offer.service,
    tag: offer.valueLabel,
    win: true
  };
}
