/* Sales — the month's money, the renewal board, and both pipelines. */

import { html } from '../../ui.js';
import { RED, AMBER, GREEN, scoreColor } from '../theme.js';
import { RENEWALS, FRONT_STAGES } from '../data.js';
import { upsellStages } from '../model.js';
import { Pill, Bar, SectionLabel, FootNote } from '../kit.js';

function Stage({ t, stage, columns }) {
  return html`
    <div>
      <div style=${{
        display: 'flex', justifyContent: 'space-between',
        font: '600 10.5px/1 var(--font-brand)', paddingBottom: 8
      }}>
        <span>${stage.label}</span>
        <span style=${{ fontFamily: 'var(--font-sans)', color: t.n4 }}>${stage.cards.length}</span>
      </div>
      ${stage.cards.map(c => html`
        <div key=${c.name + '·' + c.sub} style=${{
          background: t.panel, borderRadius: 'var(--r-xl)', padding: 9, marginBottom: 6,
          border: '1px solid ' + (c.alert ? t.edgeRed : c.win ? t.edgeGreen : t.border)
        }}>
          <div style=${{ font: '600 11.5px/1.3 var(--font-brand)' }}>${c.name}</div>
          <div style=${{ font: '400 10.5px/1.35 var(--font-brand)', color: t.n55, marginTop: 3 }}>${c.sub}</div>
          <div style=${{
            fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 10, marginTop: 7,
            color: c.alert ? RED : c.win ? GREEN : t.n5
          }}>${c.tag}</div>
        </div>`)}
    </div>`;
}

export function Sales({ t, state, openCall, actions }) {
  return html`
    <div style=${{ padding: '16px 20px' }}>
      <div style=${{
        border: '1px solid ' + t.border, borderRadius: 'var(--r-xl)',
        background: t.panel, overflow: 'hidden'
      }}>
        <div style=${{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          borderBottom: '1px dashed ' + t.borderDash
        }}>
          <div style=${{ padding: '14px 18px', borderRight: '1px dashed ' + t.borderDash }}>
            <${SectionLabel} t=${t}>This month so far</${SectionLabel}>
            <div style=${{ font: '300 34px/1.05 var(--font-display)', letterSpacing: '-.03em', marginTop: 6 }}>$4,200</div>
            <${Bar} t=${t} pct="21%" color=${t.solid} height=${5} style=${{ marginTop: 9 }} />
            <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 6 }}>
              21% of the $20,000 target
            </div>
          </div>
          <div style=${{ padding: '14px 18px', borderRight: '1px dashed ' + t.borderDash }}>
            <${SectionLabel} t=${t}>In renewals this month</${SectionLabel}>
            <div style=${{ font: '300 34px/1.05 var(--font-display)', letterSpacing: '-.03em', marginTop: 6 }}>$1,050</div>
            <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 6 }}>
              Copperline $650 · Meridian $400
            </div>
          </div>
          <div style=${{ padding: '14px 18px', borderRight: '1px dashed ' + t.borderDash }}>
            <${SectionLabel} t=${t}>Upsell potential</${SectionLabel}>
            <div style=${{ font: '300 34px/1.05 var(--font-display)', letterSpacing: '-.03em', color: GREEN, marginTop: 6 }}>$4,310</div>
            <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 6 }}>if every open ask lands</div>
          </div>
          <div style=${{ padding: '14px 18px' }}>
            <${SectionLabel} t=${t}>Projected close</${SectionLabel}>
            <div style=${{ font: '300 34px/1.05 var(--font-display)', letterSpacing: '-.03em', color: AMBER, marginTop: 6 }}>$11,800</div>
            <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 6 }}>
              $8,200 short — needs two more wins
            </div>
          </div>
        </div>
        <div style=${{
          padding: '12px 18px', background: t.panelAlt,
          font: '400 11.5px/1.5 var(--font-brand)', color: t.n6
        }}>
          Target holds at $20,000 a month. Hit it three months running and it moves up.
        </div>
      </div>

      <${SectionLabel} t=${t} style=${{ marginTop: 24 }}>Renewals — this month and next</${SectionLabel}>
      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: 10, marginTop: 10
      }}>
        ${RENEWALS.map(r => html`
          <div key=${r.client} style=${{
            borderRadius: 'var(--r-xl)', padding: '13px 14px',
            border: '1px solid ' + (r.level === 'red' ? t.edgeRed : r.level === 'green' ? t.edgeGreen : t.edgeAmber),
            background: r.level === 'red' ? t.tintRed : r.level === 'green' ? t.tintGreen : t.tintAmber
          }}>
            <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <div>
                <div style=${{ font: '600 13px/1.3 var(--font-brand)' }}>${r.client}</div>
                <div style=${{ font: '400 11px/1.4 var(--font-brand)', color: t.n55, marginTop: 2 }}>
                  ${r.plan} · ${r.value} · due ${r.due}
                </div>
              </div>
              <div style=${{ textAlign: 'right' }}>
                <div style=${{
                  fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 20, lineHeight: 1,
                  color: scoreColor(r.score)
                }}>${r.score}</div>
                <div style=${{ font: '400 9px/1 var(--font-sans)', color: t.n4, marginTop: 4 }}>Renewal score</div>
              </div>
            </div>

            <div style=${{
              marginTop: 10, display: 'grid', gridTemplateColumns: 'auto 1fr',
              gap: '4px 10px', font: '400 11px/1.5 var(--font-brand)'
            }}>
              ${[['Results', r.results], ['Tone', r.tone], ['ASK', r.ask]].flatMap(([k, v]) => [
                html`<div key=${k + 'k'} style=${{ fontFamily: 'var(--font-sans)', fontSize: '9.5px', color: t.n4, paddingTop: 3 }}>${k}</div>`,
                html`<div key=${k + 'v'} style=${{ color: t.n7 }}>${v}</div>`
              ])}
            </div>

            <div style=${{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 11, gap: 8, flexWrap: 'wrap' }}>
              <div style=${{ font: '600 11px/1.2 var(--font-brand)' }}>${r.verdict}</div>
              <div style=${{ display: 'flex', gap: 6 }}>
                <${Pill} t=${t} onClick=${() => openCall(r.client)}
                  style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>Book call</${Pill}>
                <${Pill} t=${t} solid onClick=${() => actions.openOpportunity(r.client)}
                  style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>
                  Open opportunity
                </${Pill}>
              </div>
            </div>
          </div>`)}
      </div>

      <${FootNote} t=${t} style=${{ padding: '12px 0 0' }}>
        The renewal score blends three things: whether the client's numbers are actually improving,
        how they have been writing and speaking to you lately, and whether we have delivered on time.
        Anything under 50 gets fixed before it gets pitched.
      </${FootNote}>

      <${SectionLabel} t=${t} style=${{ marginTop: 26 }}>Front sale pipeline</${SectionLabel}>
      <div class="of-scroll" style=${{ marginTop: 10 }}>
        <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(150px, 1fr))', gap: 8, minWidth: 900 }}>
          ${FRONT_STAGES.map(s => html`<${Stage} key=${s.label} t=${t} stage=${s} />`)}
        </div>
      </div>

      <${SectionLabel} t=${t} style=${{ marginTop: 24 }}>Upsell pipeline — existing clients</${SectionLabel}>
      <div class="of-scroll" style=${{ marginTop: 10 }}>
        <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(180px, 1fr))', gap: 8, minWidth: 720 }}>
          ${upsellStages(state).map(s => html`<${Stage} key=${s.label} t=${t} stage=${s} />`)}
        </div>
      </div>
    </div>`;
}
