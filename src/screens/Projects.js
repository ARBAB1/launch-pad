/* "Projects" — one card per client showing where the month is, the timeline
   step you are on, and the files already with the office. */

import { html, Badge, Card, Icon, SegmentedProgress, T } from '../ui.js';
import { projectCards } from '../model.js';
import { filtering } from '../filters.js';
import { FilterBar } from '../filterbar.js';

function Timeline({ steps }) {
  return steps.map((st, i) => html`
    <div key=${i} style=${{ display: 'flex', alignItems: 'center', gap: 9, padding: '7px 0', ...T.dashedRow }}>
      <span style=${{ flex: 'none', display: 'flex', color: st.iconColor }}>
        <${Icon} name=${st.icon} size=${15} />
      </span>
      <div style=${{ flex: 1, font: '400 11.5px/1.35 var(--font-brand)', color: st.fg }}>${st.label}</div>
      <div style=${{ font: '600 10px/1 var(--font-sans)', color: st.whenColor, whiteSpace: 'nowrap' }}>${st.when}</div>
    </div>`);
}

export function FileList({ files }) {
  if (!files.length) {
    return html`<div style=${{ ...T.rowMeta, padding: '8px 0' }}>Nothing sent for this client yet.</div>`;
  }
  return files.map((f, i) => html`
    <div key=${i} style=${{ display: 'flex', alignItems: 'center', gap: 9, padding: '8px 0', ...T.dashedRow }}>
      <span style=${{ flex: 'none', display: 'flex', color: 'var(--blue-600)' }}>
        <${Icon} name=${f.icon} size=${15} />
      </span>
      <div style=${{ flex: 1, minWidth: 0 }}>
        <div style=${{ font: '500 11.5px/1.35 var(--font-brand)' }}>${f.name}</div>
        ${f.delivered && html`
          <div style=${{ font: '400 10px/1.3 var(--font-brand)', color: 'var(--success-500)', marginTop: 1 }}>
            Sent on to the client
          </div>`}
      </div>
      <div style=${{ font: '400 10px/1.3 var(--font-sans)', color: 'rgba(20,33,58,.45)', whiteSpace: 'nowrap' }}>${f.meta}</div>
    </div>`);
}

export function Projects({ state, shared, p, actions, onOpenProject, onOpenUpload }) {
  /* Cards keep their original index so opening one still targets the right
     client after the list has been narrowed. */
  const all = projectCards(state, shared, p).map((pr, ci) => ({ ...pr, ci }));
  const f = filtering(state, actions, 'projects', all);

  return html`
    <div style=${{ padding: '16px 0 24px' }}>
      <${FilterBar} ...${f.bar} searchLabel=${f.bar.def.searchLabel} />

      ${f.rows.length === 0 && html`
        <div style=${{ ...T.footNote, borderTop: 'none', background: 'transparent', padding: '0 24px' }}>
          No projects match those filters.
        </div>`}

      <div class="lp-projects-grid" style=${{
        padding: '0 24px', display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, alignItems: 'start'
      }}>
      ${f.rows.map((pr) => { const ci = pr.ci; return html`
        <${Card} key=${ci} class="lp-card-hover">
          <div style=${{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
            <div style=${{ font: '600 13px/1.3 var(--font-brand)' }}>${pr.name}</div>
            <${Badge} tone="tint">${pr.month}</${Badge}>
          </div>
          <div style=${{ font: '400 11.5px/1.5 var(--font-brand)', color: 'rgba(20,33,58,.6)', marginTop: 5 }}>${pr.scope}</div>

          <div role="button" tabindex="0"
            onClick=${() => onOpenProject(ci)}
            onKeyDown=${e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenProject(ci); } }}
            style=${{ font: '600 10.5px/1.2 var(--font-brand)', color: 'var(--blue-600)', cursor: 'pointer', marginTop: 7, display: 'inline-block' }}>
            Open project ›
          </div>

          <div style=${{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 10 }}>
            <div style=${{ flex: 1 }}><${SegmentedProgress} segments=${pr.segments} height=${10} gap=${4} /></div>
            <div style=${T.num}>${pr.count}</div>
          </div>

          <div style=${{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginTop: 14 }}>
            <div style=${T.sectionLabel}>Timeline</div>
            <div style=${{ font: '400 10px/1.3 var(--font-brand)', color: 'rgba(20,33,58,.45)' }}>${pr.phase}</div>
          </div>
          <${Timeline} steps=${pr.steps} />
          <div style=${{ font: '400 10.5px/1.5 var(--font-brand)', color: 'rgba(20,33,58,.45)', marginTop: 10 }}>
            Dates are set by Abdul Ahad or Hamza. You can move the work along, not the deadline.
          </div>

          <div style=${{ ...T.sectionLabel, marginTop: 14 }}>Files with the office</div>
          <${FileList} files=${pr.files} />

          <div role="button" tabindex="0"
            onClick=${() => onOpenUpload(ci)}
            onKeyDown=${e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenUpload(ci); } }}
            style=${{
              marginTop: 10, border: '1px dashed rgba(20,33,58,.25)', borderRadius: 'var(--r-xl)',
              padding: 14, textAlign: 'center', cursor: 'pointer'
            }}>
            <div style=${{ font: '600 11.5px/1.35 var(--font-brand)' }}>Add a file</div>
            <div style=${{ font: '400 10.5px/1.45 var(--font-brand)', color: 'rgba(20,33,58,.5)', marginTop: 3 }}>
              Backlink sheet, content doc, activity report, monthly report
            </div>
          </div>
        </${Card}>`; })}
      </div>
    </div>`;
}
