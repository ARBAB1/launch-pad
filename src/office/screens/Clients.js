/* Client directory, and the client profile behind it. */

import { html } from '../../ui.js';
import { RED, mapColor, toneChip } from '../theme.js';
import {
  clientDirectory, clientName, detailFor, planFor, planProgress, isMonthClosed
} from '../model.js';
import { filtering } from '../filters.js';
import { allFilesFor, isDelivered } from '../../shared/actions.js';
import { Pill, TableHead, Row, FootNote, CardTitle, SectionLabel, Bar, Tick, Field, GhostButton, FilterBar } from '../kit.js';
import { can } from '../permissions.js';

const LIST_COLS = '1.5fr 1.2fr .7fr .7fr .8fr .9fr';

export function Clients({ t, state, actions, openClient, openEntityForm }) {
  const all = clientDirectory(state);
  const f = filtering(state, actions, 'clients', all);
  const rows = f.rows;

  return html`
    <div>
      <div style=${{
        display: 'flex', gap: 6, padding: '12px 20px', background: t.panel,
        borderBottom: '1px solid ' + t.border, flexWrap: 'wrap', alignItems: 'center'
      }}>
        <div style=${{ font: '600 12px/1.2 var(--font-brand)' }}>
          ${all.length} clients
        </div>
        <${Pill} t=${t} solid onClick=${() => openEntityForm('client')}
          style=${{ marginLeft: 'auto', font: '600 11px/1.25 var(--font-brand)', padding: '8px 13px' }}>
          + New client
        </${Pill}>
      </div>

      <${FilterBar} t=${t} ...${f.bar} />

      <div class="of-scroll">
        <div style=${{ minWidth: 760 }}>
          <${TableHead} t=${t} cols=${LIST_COLS}
            labels=${['Client', 'Services', 'MRR', 'Health', 'Last contact', 'Owner']} />
          ${rows.length === 0 && html`
            <${FootNote} t=${t}>No clients match those filters.</${FootNote}>`}
          ${rows.map(c => html`
            <${Row} key=${c.id} t=${t} cols=${LIST_COLS} onClick=${() => openClient(c.id)}
              bg=${c.risk ? t.tintRed : t.panel}>
              <div style=${{ font: '600 12.5px/1.2 var(--font-brand)' }}>${c.name}</div>
              <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${c.services}</div>
              <div style=${{ font: '700 12px/1 var(--font-sans)' }}>${c.mrr}</div>
              <div style=${{ fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 12, color: mapColor(t, c.healthColor) }}>${c.health}</div>
              <div style=${{ fontSize: 11, fontWeight: 500, color: mapColor(t, c.contactColor) }}>${c.contact}</div>
              <div style=${{ font: '400 11px/1.2 var(--font-brand)', color: t.n6 }}>${c.owner}</div>
            </${Row}>`)}
        </div>
      </div>
    </div>`;
}

/* ------------------------------------------------------------ client detail */

const FILE_COLS = '1.7fr .7fr .8fr';
const DELIV_COLS = '1.9fr .5fr .8fr .9fr';

export function ClientDetail({ t, state, set, go, actions }) {
  const name = clientName(state, state.client);
  const detail = detailFor(state);
  const pack = detail.months[state.month] || { summary: '', files: [] };
  const steps = planFor(state, state.client);
  const pct = planProgress(steps);
  const closed = isMonthClosed(state, state.client, state.month);
  const closedInfo = state.closedMonths[(state.client || 'none') + ':' + state.month];

  return html`
    <div>
      <div style=${{ padding: '12px 20px', background: t.panel, borderBottom: '1px solid ' + t.border }}>
        <div style=${{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" onClick=${() => go('clients')} style=${{
            font: '400 10.5px/1 var(--font-sans)', color: t.n45, cursor: 'pointer',
            background: 'none', border: 'none', padding: 0
          }}>‹ BACK TO CLIENTS</button>
          <div style=${{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            ${can(state, 'billing') && html`
              <${Pill} t=${t} onClick=${() => actions.openCloseForm('client', state.client, name)}
                style=${{ color: 'var(--danger-500)' }}>Close client</${Pill}>`}
            <${Pill} t=${t} onClick=${() => actions.openCall(name)}>Schedule a call</${Pill}>
            <${Pill} t=${t} solid onClick=${() => go('builder')}>Build monthly report</${Pill}>
          </div>
        </div>
      </div>

      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        background: t.panel, borderBottom: '1px solid ' + t.border
      }}>
        ${[
          { label: 'Monthly value', value: detail.mrr },
          { label: 'Health', value: detail.health, color: mapColor(t, detail.healthColor), small: true },
          { label: 'Last contact', value: detail.contact },
          { label: 'Renews', value: detail.renews }
        ].map((c, i) => html`
          <div key=${c.label} style=${{ padding: '14px 20px', borderRight: i === 3 ? 'none' : '1px dashed ' + t.borderDash }}>
            <${SectionLabel} t=${t}>${c.label}</${SectionLabel}>
            <div style=${c.small
              ? { fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 22, marginTop: 6, color: c.color }
              : { font: '300 32px/1.05 var(--font-display)', letterSpacing: '-.03em', marginTop: 6 }}>${c.value}</div>
          </div>`)}
      </div>

      <div class="of-two-col" style=${{ display: 'grid', gridTemplateColumns: '1.2fr 1fr' }}>
        <div style=${{ borderRight: '1px solid ' + t.border, minWidth: 0 }}>
          <${CardTitle} style=${{ padding: '14px 20px 10px' }}>Work this month</${CardTitle}>

          <div style=${{ display: 'flex', gap: 6, padding: '0 20px 12px', flexWrap: 'wrap' }}>
            ${[1, 2, 3].map(m => html`
              <${Pill} key=${m} t=${t} solid=${state.month === m} onClick=${() => set({ month: m })}
                style=${{ padding: '7px 12px' }}>Month ${m}</${Pill}>`)}
          </div>

          <div style=${{ padding: '0 20px 10px', font: '400 11.5px/1.5 var(--font-brand)', color: t.n6 }}>
            ${pack.summary}
          </div>

          ${closed && html`
            <div style=${{
              margin: '0 20px 14px', padding: '11px 13px', border: '1px solid ' + t.border,
              borderRadius: 'var(--r-xl)', background: t.panelAlt, display: 'flex',
              alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
            }}>
              <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: t.n65 }}>
                Month ${state.month} closed ${closedInfo.closedOn} — ${closedInfo.note}
              </div>
              <${GhostButton} t=${t} onClick=${() => actions.reopenMonth(state.client, state.month)}>Reopen</${GhostButton}>
            </div>`}

          ${!closed && html`
            <div style=${{
              margin: '0 20px 14px', border: '1px solid ' + t.border, borderRadius: 'var(--r-xl)',
              background: t.panel, boxShadow: t.shadow, overflow: 'hidden'
            }}>
              <div style=${{
                padding: '12px 14px', display: 'flex', alignItems: 'flex-start',
                justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
              }}>
                <div>
                  <div style=${{ font: '600 12.5px/1.25 var(--font-brand)' }}>
                    Month ${state.month} plan — ${steps.filter(x => x.done).length} of ${steps.length} done
                  </div>
                  <div style=${{ font: '400 10.5px/1.35 var(--font-brand)', color: t.n45, marginTop: 3 }}>
                    ${state.month > 1 ? 'Recurring deliverables' : 'Month one setup'} · ${name}
                  </div>
                </div>
                <div style=${{ display: 'flex', gap: 6 }}>
                  <${GhostButton} t=${t} onClick=${() => actions.resetPlan(state.client)}>Rebuild plan</${GhostButton}>
                  <${Pill} t=${t} solid onClick=${() => actions.closeMonth(state.client, state.month)}
                    style=${{ font: '600 10px/1.2 var(--font-brand)', padding: '5px 9px' }}>Close month</${Pill}>
                </div>
              </div>

              <${Bar} t=${t} pct=${pct + '%'} color=${t.gradient} height=${6}
                style=${{ margin: '0 14px 10px' }} />

              ${steps.map((st, i) => html`
                <div key=${i} style=${{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px',
                  borderTop: '1px dashed ' + t.borderDash
                }}>
                  <${Tick} t=${t} done=${st.done} onClick=${() => actions.togglePlanStep(state.client, i)} />
                  <div style=${{
                    flex: 1, font: '500 12px/1.35 var(--font-brand)',
                    color: st.done ? t.n45 : t.ink, textDecoration: st.done ? 'line-through' : 'none'
                  }}>${st.text}</div>
                  <div style=${{
                    font: '600 10px/1.2 var(--font-sans)', color: t.n5, whiteSpace: 'nowrap',
                    padding: '4px 8px', borderRadius: 'var(--r-pill)', background: t.panelAlt
                  }}>${st.date}</div>
                  <button type="button" onClick=${() => actions.removePlanStep(state.client, i)}
                    aria-label=${'Remove ' + st.text}
                    style=${{
                      font: '600 11px/1 var(--font-sans)', color: t.n35, cursor: 'pointer',
                      padding: '2px 4px', background: 'none', border: 'none'
                    }}>✕</button>
                </div>`)}

              <div style=${{
                display: 'flex', gap: 6, padding: '11px 14px',
                borderTop: '1px solid ' + t.border, background: t.panelAlt, flexWrap: 'wrap'
              }}>
                <${Field} t=${t} value=${state.planDraft}
                  onChange=${v => set({ planDraft: v })}
                  onKeyDown=${e => { if (e.key === 'Enter') actions.addPlanStep(state.client); }}
                  placeholder="Add a step… (enter to save)"
                  style=${{ flex: '1 1 160px', minWidth: 0, width: 'auto', background: t.panel, padding: '8px 12px' }} />
                <${Field} t=${t} value=${state.planDate} mono
                  onChange=${v => set({ planDate: v })}
                  style=${{ width: 78, flex: 'none', background: t.panel, padding: '8px 10px' }} />
                <${Pill} t=${t} solid onClick=${() => actions.addPlanStep(state.client)}
                  style=${{ font: '600 11px/1.2 var(--font-brand)', padding: '8px 13px' }}>Add</${Pill}>
              </div>
            </div>`}

          ${(state.shared ? allFilesFor(state.shared, state.client).filter(f => f.month === state.month) : [])
            .map((f, i) => {
              /* Two routes land in this list. One is work waiting on the office,
                 the other has already gone out; calling both "from the team"
                 read as delivered when it was not. */
              const sent = isDelivered(f);
              return html`
              <div key=${'sent' + i} style=${{
                display: 'grid', gridTemplateColumns: FILE_COLS, padding: '10px 20px',
                borderTop: '1px dashed ' + t.borderDash, alignItems: 'center', gap: 10,
                /* Amber until it has actually gone out. Painting an unsent
                   attachment the same green as a delivery made the row say
                   "done" while the chip said the opposite. */
                background: sent ? t.tintGreen : t.tintAmber
              }}>
                <div>
                  <div style=${{ font: '500 12px/1.3 var(--font-brand)' }}>${f.name}</div>
                  <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: t.n45, marginTop: 3 }}>
                    ${f.meta} · from ${f.sentBy}
                  </div>
                  ${f.taskName && html`
                    <div style=${{ font: '600 10px/1.3 var(--font-brand)', color: 'var(--success-500)', marginTop: 3 }}>
                      Evidence for “${f.taskName}”
                    </div>`}
                </div>
                <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${f.when}</div>
                <div style=${{
                  fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px',
                  padding: '4px 7px', borderRadius: 'var(--r-pill)', justifySelf: 'start',
                  whiteSpace: 'nowrap',
                  background: sent ? 'var(--success-500)' : 'var(--warning-500)', color: '#fff'
                }}>${sent ? 'Sent to the client' : 'From the team · not sent'}</div>
              </div>`;
            })}

          ${pack.files.map((f, i) => {
            const chip = f.ok === true ? toneChip(t, 'green') : f.ok === false ? toneChip(t, 'red') : toneChip(t, 'plain');
            return html`
              <div key=${i} style=${{
                display: 'grid', gridTemplateColumns: FILE_COLS, padding: '10px 20px',
                borderTop: '1px dashed ' + t.borderDash, alignItems: 'center', gap: 10
              }}>
                <div>
                  <div style=${{ font: '500 12px/1.3 var(--font-brand)' }}>${f.name}</div>
                  <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: t.n45, marginTop: 3 }}>${f.meta}</div>
                </div>
                <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n6 }}>${f.sent}</div>
                <div style=${{
                  fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '9.5px',
                  padding: '4px 7px', borderRadius: 'var(--r-pill)', justifySelf: 'start',
                  whiteSpace: 'nowrap', background: chip.bg, color: chip.fg
                }}>${f.status}</div>
              </div>`;
          })}
        </div>

        <div style=${{ minWidth: 0 }}>
          <${CardTitle} style=${{ padding: '14px 20px 10px' }}>Communication</${CardTitle}>
          ${detail.comms.map((c, i) => html`
            <div key=${i} style=${{ padding: '10px 20px', borderTop: '1px dashed ' + t.borderDash }}>
              <div style=${{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <span style=${{ font: '600 11.5px/1.3 var(--font-brand)' }}>${c.title}</span>
                <span style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4, whiteSpace: 'nowrap' }}>${c.when}</span>
              </div>
              <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n6, marginTop: 3 }}>${c.body}</div>
            </div>`)}

          <div style=${{
            margin: '14px 20px', padding: 12, border: '1px solid ' + t.edgeGreen,
            borderRadius: 'var(--r-xl)', background: t.tintGreen
          }}>
            <div style=${{ font: '600 11.5px/1.35 var(--font-brand)' }}>${detail.upsellTitle}</div>
            <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n6, marginTop: 4 }}>${detail.upsellBody}</div>
          </div>

          <div style=${{
            padding: '14px 20px 10px', borderTop: '1px solid ' + t.border,
            display: 'flex', alignItems: 'baseline', justifyContent: 'space-between'
          }}>
            <${CardTitle}>Deliverables</${CardTitle}>
            <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4 }}>Editable</div>
          </div>
          <${TableHead} t=${t} cols=${DELIV_COLS} labels=${['Item', 'Qty', 'Due', 'Owner']} />
          ${state.deliverables.map((d, i) => html`
            <${Row} key=${i} t=${t} cols=${DELIV_COLS} style=${{ padding: '9px 20px' }}
              onClick=${() => actions.openRecord('deliverables', i, d.name, [
                { key: 'name', label: 'Item', value: d.name },
                { key: 'qty', label: 'Qty', value: d.qty },
                { key: 'due', label: 'Due', value: d.due },
                { key: 'owner', label: 'Owner', value: d.owner }
              ])}>
              <div style=${{ font: '500 12px/1.35 var(--font-brand)' }}>${d.name}</div>
              <div style=${{ font: '700 12px/1 var(--font-sans)' }}>${d.qty}</div>
              <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n65 }}>${d.due}</div>
              <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n65 }}>${d.owner}</div>
            </${Row}>`)}

          <div style=${{ padding: '12px 20px', borderTop: '1px solid ' + t.border, background: t.panelAlt }}>
            <div style=${{ font: '600 11.5px/1.35 var(--font-brand)' }}>Add deliverables with the assistant</div>
            <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n6, marginTop: 3 }}>
              Paste straight from an email, or just describe them. You get a review screen before anything is added.
            </div>
            <textarea
              value=${state.pasteText}
              onInput=${e => set({ pasteText: e.target.value })}
              placeholder=${'e.g.\n20 backlinks from DR30+ sites — day 24, Hamza\n4 blog posts 900 words, content team, by day 26\nMonthly report and review call — day 28'}
              style=${{
                width: '100%', boxSizing: 'border-box', marginTop: 10, minHeight: 76, resize: 'vertical',
                font: '400 11.5px/1.6 var(--font-brand)', padding: '10px 11px',
                border: '1px solid ' + t.border, borderRadius: 'var(--r-xl)',
                background: t.panel, color: t.ink, outline: 'none'
              }}></textarea>
            <div style=${{ display: 'flex', gap: 6, marginTop: 9 }}>
              <${Pill} t=${t} solid onClick=${actions.parseDeliverables} style=${{ padding: '8px 12px' }}>
                Read this and draft deliverables
              </${Pill}>
            </div>
          </div>

          ${state.parsed && state.parsed.length > 0 && html`
            <div style=${{ borderTop: '1px solid ' + t.border }}>
              <div style=${{
                padding: '12px 20px 8px', display: 'flex',
                alignItems: 'baseline', justifyContent: 'space-between'
              }}>
                <${CardTitle}>Review before adding</${CardTitle}>
                <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n4 }}>Nothing is saved yet</div>
              </div>
              <${TableHead} t=${t} cols=${DELIV_COLS} labels=${['Item', 'Qty', 'Due', 'Owner']} />
              ${state.parsed.map((p, i) => html`
                <${Row} key=${i} t=${t} cols=${DELIV_COLS} bg=${t.tintGreen} style=${{ padding: '9px 20px' }}>
                  <div style=${{ font: '500 12px/1.35 var(--font-brand)' }}>${p.name}</div>
                  <div style=${{ font: '700 12px/1 var(--font-sans)' }}>${p.qty}</div>
                  <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n65 }}>${p.due}</div>
                  <div style=${{ font: '400 11px/1.3 var(--font-brand)', color: t.n65 }}>${p.owner}</div>
                </${Row}>`)}
              <div style=${{ display: 'flex', gap: 6, padding: '12px 20px' }}>
                <${Pill} t=${t} solid onClick=${actions.confirmParsed} style=${{ padding: '8px 12px' }}>Add to project</${Pill}>
                <${Pill} t=${t} onClick=${() => set({ parsed: null })} style=${{ padding: '8px 12px' }}>Discard</${Pill}>
              </div>
            </div>`}
        </div>
      </div>

      <${FootNote} t=${t}>
        Everything sent to this client is listed with the date and whether they answered.
        The reply clock is what feeds their health and renewal scores.
      </${FootNote}>
    </div>`;
}
