/* Lead inbox and the proposal built from a qualification. */

import { html } from '../../ui.js';
import { PROPOSAL_LINES } from '../data.js';
import { allLeads, leadDetailFor } from '../model.js';
import { filtering } from '../filters.js';
import { Pill, TableHead, Row, CardTitle, SectionLabel, FootNote, FilterBar } from '../kit.js';

export function Leads({ t, state, set, go, actions }) {
  const open = allLeads(state).filter(l => !(state.lostLeads || {})[l.id]);
  const f = filtering(state, actions, 'leads', open);
  const leads = f.rows;
  const lead = leadDetailFor(state, state.lead);

  return html`
    <div style=${{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <${FilterBar} t=${t} ...${f.bar} />

      <div class="of-two-col" style=${{ display: 'grid', gridTemplateColumns: '320px 1fr', flex: 1, minHeight: 0 }}>
      <div style=${{ borderRight: '1px solid ' + t.border, overflow: 'auto', minWidth: 0 }}>
        ${leads.length === 0 && html`
          <${FootNote} t=${t}>
            ${open.length ? 'No leads match those filters.' : 'No open leads. Add one from ⌘K.'}
          </${FootNote}>`}
        ${leads.map(l => {
          const on = state.lead === l.id;
          return html`
            <div key=${l.id} class="of-row" role="button" tabindex="0"
              onClick=${() => set({ lead: l.id })}
              onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); set({ lead: l.id }); } }}
              style=${{
                padding: '12px 16px', borderBottom: '1px dashed ' + t.borderDash, cursor: 'pointer',
                background: on ? t.panel : 'transparent', borderLeft: '2px solid ' + (on ? t.solid : 'transparent')
              }}>
              <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <div style=${{ font: '600 12.5px/1.3 var(--font-brand)' }}>${l.name}</div>
                <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>${l.when}</div>
              </div>
              <div style=${{ font: '400 11px/1.45 var(--font-brand)', color: t.n6, marginTop: 3 }}>${l.blurb}</div>
              <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4, marginTop: 7 }}>${l.src}</div>
            </div>`;
        })}
      </div>

      <div style=${{ overflow: 'auto', background: t.panel, minWidth: 0 }}>
        <div style=${{
          padding: '16px 20px', borderBottom: '1px solid ' + t.border, display: 'flex',
          alignItems: 'flex-end', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap'
        }}>
          <div>
            <div style=${{ font: '700 18px/1.1 var(--font-brand)' }}>${lead.name}</div>
            <div style=${{ font: '400 11.5px/1.4 var(--font-brand)', color: t.n55, marginTop: 4 }}>${lead.contact}</div>
          </div>
          <div style=${{ display: 'flex', gap: 8 }}>
            <${Pill} t=${t} onClick=${() => actions.markLeadLost(state.lead, lead.name)}>Mark lost</${Pill}>
            <${Pill} t=${t} solid onClick=${() => actions.qualifyLead(lead.name)}>Move to qualified</${Pill}>
          </div>
        </div>

        <div style=${{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          background: t.panelAlt, borderBottom: '1px solid ' + t.border
        }}>
          ${[
            ['Est. value', lead.value], ['Fit score', lead.fit],
            ['Source', lead.source], ['Owner', lead.owner]
          ].map(([label, value], i) => html`
            <div key=${label} style=${{
              padding: '12px 20px', borderRight: i === 3 ? 'none' : '1px dashed ' + t.borderDash
            }}>
              <${SectionLabel} t=${t}>${label}</${SectionLabel}>
              <div style=${i < 2
                ? { font: '700 19px/1.2 var(--font-sans)', marginTop: 5 }
                : { font: '600 13px/1.4 var(--font-brand)', marginTop: 7 }}>${value}</div>
            </div>`)}
        </div>

        <${CardTitle} style=${{ padding: '14px 20px 10px' }}>Qualification</${CardTitle}>
        <div style=${{
          padding: '0 20px 14px', display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8
        }}>
          ${lead.quals.map(([label, body]) => html`
            <div key=${label} style=${{ border: '1px solid ' + t.border, borderRadius: 'var(--r-xl)', padding: 10 }}>
              <${SectionLabel} t=${t}>${label}</${SectionLabel}>
              <div style=${{ font: '500 12px/1.4 var(--font-brand)', marginTop: 5 }}>${body}</div>
            </div>`)}
        </div>

        <div style=${{ padding: '12px 20px', borderTop: '1px solid ' + t.border, background: t.tintGreen }}>
          <div style=${{ font: '600 12px/1.35 var(--font-brand)' }}>
            Suggested package — from skyhighdesigns.com/packages
          </div>
          <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: t.n6, marginTop: 4 }}>${lead.suggestion}</div>
          <div style=${{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
            <${Pill} t=${t} solid onClick=${() => go('proposal')}>Build proposal</${Pill}>
            <${Pill} t=${t} onClick=${() => actions.customisePackage(lead.name)}>Customise package</${Pill}>
          </div>
        </div>

        <${CardTitle} style=${{ padding: '14px 20px 10px', borderTop: '1px solid ' + t.border }}>
          Intake responses
        </${CardTitle}>
        <div style=${{ padding: '0 20px 20px' }}>
          ${lead.intake.map((i, n) => html`
            <div key=${n} style=${{ font: '400 11.5px/1.8 var(--font-brand)', color: t.n65 }}>${i}</div>`)}
        </div>
      </div>
      </div>
    </div>`;
}

/* -------------------------------------------------------------- proposal */

const LINE_COLS = '1.8fr .8fr .8fr';

export function Proposal({ t, state, go, actions }) {
  const sent = state.proposalSent;
  return html`
    <div>
      <div style=${{
        padding: '12px 20px', background: t.panel, borderBottom: '1px solid ' + t.border,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
      }}>
        <button type="button" onClick=${() => go('leads')} style=${{
          font: '400 10.5px/1 var(--font-sans)', color: t.n45, cursor: 'pointer',
          background: 'none', border: 'none', padding: 0
        }}>‹ LEADS / DELTA PLUMBING</button>
        <div style=${{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          ${sent && html`
            <span role="status" style=${{ font: '600 11px/1.2 var(--font-brand)', color: 'var(--success-500)' }}>
              ${sent}
            </span>`}
          <${Pill} t=${t} onClick=${actions.saveProposalDraft}>Save draft</${Pill}>
          <${Pill} t=${t} solid onClick=${actions.sendProposal}>
            ${sent ? 'Send again' : 'Send proposal'}
          </${Pill}>
        </div>
      </div>

      <div class="of-two-col" style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
        <div style=${{ borderRight: '1px solid ' + t.border, minWidth: 0 }}>
          <${CardTitle} style=${{ padding: '14px 20px 10px' }}>What we are proposing</${CardTitle}>
          <${TableHead} t=${t} cols=${LINE_COLS} labels=${['Line', 'Type', 'Price']} />
          ${PROPOSAL_LINES.map(l => html`
            <${Row} key=${l.item} t=${t} cols=${LINE_COLS}>
              <div>
                <div style=${{ font: '500 12px/1.3 var(--font-brand)' }}>${l.item}</div>
                <div style=${{ font: '400 10.5px/1.4 var(--font-brand)', color: t.n55, marginTop: 3 }}>${l.detail}</div>
              </div>
              <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${l.type}</div>
              <div style=${{ font: '700 12px/1 var(--font-sans)' }}>${l.price}</div>
            </${Row}>`)}

          <div style=${{
            padding: '12px 20px', background: t.panelAlt, borderBottom: '1px solid ' + t.border,
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10
          }}>
            <div style=${{ font: '600 12px/1.3 var(--font-brand)' }}>First invoice · then $500 monthly</div>
            <div style=${{ font: '700 17px/1 var(--font-sans)' }}>$800</div>
          </div>

          <${CardTitle} style=${{ padding: '14px 20px 10px' }}>Pulled from the qualification</${CardTitle}>
          <div style=${{ padding: '0 20px 16px', font: '400 11.5px/1.75 var(--font-brand)', color: t.n65 }}>
            <div>Budget confirmed on call: $500/mo</div>
            <div>Start: immediately</div>
            <div>Decision maker: Sam, owner-operator</div>
            <div>Risk: burned by a previous PPC agency</div>
          </div>

          <div style=${{ padding: '12px 20px', borderTop: '1px solid ' + t.border, background: t.tintGreen }}>
            <div style=${{ font: '600 11.5px/1.35 var(--font-brand)' }}>Assistant note</div>
            <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n6, marginTop: 4 }}>
              Sam has been let down before, so the weekly spend summary matters more than the price.
              Lead with the tracking setup — it is the thing his last agency never gave him.
            </div>
          </div>
        </div>

        <div style=${{ background: t.deskBg, padding: 22, display: 'flex', justifyContent: 'center', minWidth: 0 }}>
          <div style=${{
            width: '100%', maxWidth: 460, background: t.panel, border: '1px solid ' + t.border,
            padding: '32px 34px', height: 'fit-content'
          }}>
            <div style=${{
              display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
              borderBottom: '2px solid ' + t.border, paddingBottom: 10, gap: 10
            }}>
              <div style=${{ font: '700 12px/1 var(--font-brand)' }}>SKY&nbsp;HIGH&nbsp;DESIGNS</div>
              <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n5 }}>Proposal · 6 aug 2026</div>
            </div>
            <div style=${{ font: '700 18px/1.3 var(--font-brand)', marginTop: 18 }}>
              Google Ads management<br />Delta Plumbing
            </div>
            <div style=${{ font: '400 12px/1.65 var(--font-brand)', color: t.n7, marginTop: 14 }}>
              You are running your own ads with no conversion tracking, so there is no way to know
              which clicks became callouts. We fix the measurement first, then run the campaigns
              around emergency callout searches where the money is.
            </div>
            <${SectionLabel} t=${t} style=${{ marginTop: 22 }}>Scope</${SectionLabel}>
            <div style=${{
              display: 'grid', gridTemplateColumns: '1fr auto', gap: '0 12px', marginTop: 9,
              font: '400 12px/1.9 var(--font-brand)', borderTop: '1px solid ' + t.border
            }}>
              <div style=${{ borderBottom: '1px dashed ' + t.borderDash }}>Conversion tracking setup</div>
              <div style=${{ borderBottom: '1px dashed ' + t.borderDash, fontFamily: 'var(--font-sans)', fontWeight: 700, textAlign: 'right' }}>$300</div>
              <div style=${{ borderBottom: '1px dashed ' + t.borderDash }}>PPC management, 3 month minimum</div>
              <div style=${{ borderBottom: '1px dashed ' + t.borderDash, fontFamily: 'var(--font-sans)', fontWeight: 700, textAlign: 'right' }}>$500/mo</div>
              <div>Landing page review</div>
              <div style=${{ fontFamily: 'var(--font-sans)', fontWeight: 700, textAlign: 'right' }}>Included</div>
            </div>
            <${SectionLabel} t=${t} style=${{ marginTop: 22 }}>How month one runs</${SectionLabel}>
            <div style=${{ font: '400 12px/1.65 var(--font-brand)', color: t.n7, marginTop: 8 }}>
              Account access and billing on day one, tracking live by day five, campaigns launched
              by day fourteen once you have approved the ad copy and budget. A weekly spend and
              lead summary, and a full report at the end of every month.
            </div>
            <div style=${{
              marginTop: 22, paddingTop: 12, borderTop: '1px solid ' + t.border,
              font: '400 10px/1.5 var(--font-sans)', color: t.n4
            }}>VALID 14 DAYS · SKYHIGHDESIGNS.COM/PACKAGES</div>
          </div>
        </div>
      </div>
    </div>`;
}
