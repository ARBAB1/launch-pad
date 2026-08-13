/* "Clients" — read only. Contacts, pricing and contracts sit with the office. */

import { html, Card, SegmentedProgress, T, FLUSH_CARD } from '../ui.js';
import { clientRows } from '../model.js';
import { filtering } from '../filters.js';
import { FilterBar } from '../filterbar.js';

const COLS = '1.4fr .7fr 1.6fr 1fr';

export function Clients({ state, p, actions }) {
  const f = filtering(state, actions, 'clients', clientRows(p));
  const rows = f.rows;

  return html`
    <div style=${{ padding: '16px 0 24px' }}>
      <${FilterBar} ...${f.bar} searchLabel=${f.bar.def.searchLabel} />

      <div style=${{ padding: '0 24px' }}>
      <${Card} ...${FLUSH_CARD}>
        <div class="lp-table-scroll">
          <div>
            <div style=${{ display: 'grid', gridTemplateColumns: COLS, ...T.tableHead }}>
              <div>Client</div><div>Month</div><div>What is next for you</div><div>Your progress</div>
            </div>

            ${rows.length === 0 && html`
              <div style=${{ ...T.footNote, borderTop: 'none', background: 'transparent' }}>
                No clients match those filters.
              </div>`}

            ${rows.map(c => html`
              <div key=${c.name} style=${{
                display: 'grid', gridTemplateColumns: COLS, padding: '12px 16px',
                borderBottom: '1px dashed var(--grey-300)', alignItems: 'center', gap: 10
              }}>
                <div style=${{ font: '600 12.5px/1.25 var(--font-brand)' }}>${c.name}</div>
                <div style=${{ font: '400 11.5px/1.3 var(--font-brand)', color: 'rgba(20,33,58,.6)' }}>${c.month}</div>
                <div style=${{ font: '400 11.5px/1.4 var(--font-brand)', color: 'rgba(20,33,58,.65)' }}>${c.next}</div>
                <div style=${{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <div style=${{ flex: 1 }}><${SegmentedProgress} segments=${c.segments} height=${10} gap=${4} /></div>
                  <span style=${T.num}>${c.count}</span>
                </div>
              </div>`)}
          </div>
        </div>

        <div style=${{ ...T.footNote, borderTop: 'none', padding: '12px 16px' }}>
          Read only. Contacts, pricing and contracts sit with the office — if a client asks
          you about money, pass it to Hamza.
        </div>
      </${Card}>
      </div>
    </div>`;
}
