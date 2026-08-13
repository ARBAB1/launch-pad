/* Office modals: the generic record editor, the task form, the new client /
   project form, the call scheduler and the command palette. */

import { React, html } from '../ui.js';
import { CALL_SLOTS, CALL_PURPOSES, OWNER_OPTIONS,
  PRI_OPTIONS, SERVICE_OPTIONS, PKG_OPTIONS, TERM_OPTIONS,
  ENTITY_OWNER_OPTIONS } from './data.js';
import { allClients, projectOptions, contactFor, chosenSlot, isCustomSlot,
  CLOSE_REASONS, reasonOf } from './model.js';
import { Pill, Field } from './kit.js';
import { dateValue, timeValue, toDueAt, dueLabel } from '../shared/deadline.js';
import { can, canSeeScreen } from './permissions.js';

/* -------------------------------------------------------------- modal shell */

function Sheet({ t, title, sub, width = 520, top = 80, onClose, footer, children }) {
  const box = React.useRef(null);
  const returnTo = React.useRef(null);

  React.useEffect(() => {
    returnTo.current = document.activeElement;
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    if (box.current) {
      const f = box.current.querySelector('input, button, [tabindex]');
      if (f) f.focus();
    }
    return () => {
      document.removeEventListener('keydown', onKey);
      if (returnTo.current && returnTo.current.focus) returnTo.current.focus();
    };
  }, [onClose]);

  return html`
    <div class="lp-scrim" role="dialog" aria-modal="true" aria-label=${title}
      onMouseDown=${e => { if (e.target === e.currentTarget) onClose(); }}
      style=${{
        position: 'absolute', inset: 0, background: 'rgba(10,20,38,.45)',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
        padding: top + 'px 16px 40px', zIndex: 12, overflow: 'auto'
      }}>
      <div class="lp-sheet" ref=${box} style=${{
        width: '100%', maxWidth: width, background: t.panel, color: t.ink,
        borderRadius: 'var(--r-xl)', boxShadow: '0 24px 60px rgba(14,37,71,.28)', overflow: 'hidden'
      }}>
        <div style=${{
          padding: '15px 18px', borderBottom: '1px solid ' + t.border, display: 'flex',
          alignItems: 'flex-start', justifyContent: 'space-between', gap: 12
        }}>
          <div>
            <div style=${{ font: '600 14px/1.2 var(--font-brand)' }}>${title}</div>
            ${sub && html`
              <div style=${{ font: '400 11px/1.45 var(--font-brand)', color: t.n55, marginTop: 3 }}>${sub}</div>`}
          </div>
          <button type="button" onClick=${onClose} style=${{
            font: '600 11px/1.25 var(--font-brand)', color: t.n4, cursor: 'pointer',
            background: 'none', border: 'none'
          }}>Close</button>
        </div>

        ${children}

        ${footer && html`
          <div style=${{
            padding: '12px 18px', borderTop: '1px solid ' + t.border, background: t.panelAlt,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: 14, flexWrap: 'wrap'
          }}>${footer}</div>`}
      </div>
    </div>`;
}

/* Native date/time/select controls, dressed to match Field. They are native on
   purpose: the platform pickers handle locale, keyboard and mobile better than
   anything worth writing here. */
const INPUT = (t) => ({
  width: '100%', boxSizing: 'border-box',
  font: '400 12px/1.3 var(--font-brand)', padding: '8px 11px',
  border: '1px solid ' + t.border, borderRadius: 'var(--r-pill)',
  background: t.panel, color: t.ink, outline: 'none'
});

/**
 * A deadline: quick presets, and a real date and time behind them.
 *
 * Both, because they answer different needs. "Tomorrow" is how a deadline is
 * actually set in conversation, and making someone open a date picker to say it
 * is friction that ends with everything due "this week". But the row has to
 * carry a real instant or nothing can tell whether it has passed — which is
 * what the presets quietly write for you.
 */
function DeadlineField({ t, value, onChange, label = 'Deadline' }) {
  const date = dateValue(value);
  const time = timeValue(value);

  const presets = [
    ['Today', 0], ['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7]
  ];
  const inDays = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return toDueAt(
      d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'),
      time || '17:00'
    );
  };

  return html`
    <div style=${{ padding: '10px 18px 4px' }}>
      <div style=${{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
        <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>${label}</div>
        <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: value ? t.solid : t.n4 }}>
          ${value ? dueLabel({ dueAt: value }) : 'not set'}
        </div>
      </div>

      <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
        ${presets.map(([name, n]) => {
          const at = inDays(n);
          const on = dateValue(value) === dateValue({ dueAt: at });
          return html`
            <${Pill} key=${name} t=${t} solid=${on} onClick=${() => onChange(at)}
              style=${{ font: '500 11px/1.2 var(--font-brand)', padding: '6px 11px' }}>${name}</${Pill}>`;
        })}
      </div>

      <div style=${{
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8
      }}>
        <label style=${{ display: 'block' }}>
          <span style=${{ display: 'block', font: '600 10px/1.3 var(--font-brand)', color: t.n5, marginBottom: 4 }}>Date</span>
          <input type="date" value=${date}
            onInput=${e => onChange(toDueAt(e.target.value, time))}
            style=${INPUT(t)} />
        </label>
        <label style=${{ display: 'block' }}>
          <span style=${{ display: 'block', font: '600 10px/1.3 var(--font-brand)', color: t.n5, marginBottom: 4 }}>Time</span>
          <input type="time" value=${time}
            onInput=${e => onChange(toDueAt(date, e.target.value))}
            disabled=${!date}
            style=${{ ...INPUT(t), opacity: date ? 1 : .5 }} />
        </label>
      </div>
      <div style=${{ font: '400 10px/1.4 var(--font-brand)', color: t.n45, marginTop: 6 }}>
        No time means end of the working day — “due Friday” should not be late at
        one minute past midnight.
      </div>
    </div>`;
}

/** Row of selectable option pills. */
function Choices({ t, options, value, onPick, label }) {
  return html`
    <div style=${{ padding: '10px 18px 4px' }}>
      <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>${label}</div>
      <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
        ${options.map(o => html`
          <${Pill} key=${o} t=${t} solid=${value === o} onClick=${() => onPick(o)}
            style=${{ font: '500 11px/1.2 var(--font-brand)', padding: '6px 11px' }}>${o}</${Pill}>`)}
      </div>
    </div>`;
}

/* ------------------------------------------------------------ record editor */

export function RecordModal({ t, form, setValue, onSave, onRemove, onClose }) {
  return html`
    <${Sheet} t=${t} title=${'Edit ' + form.section.replace(/s$/, '')} sub=${form.title}
      width=${520} onClose=${onClose}
      footer=${html`
        <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n55, flex: '1 1 200px' }}>
          Every change is written to the activity trail with your name and the time.
        </div>
        <div style=${{ display: 'flex', gap: 6 }}>
          <${Pill} t=${t} onClick=${onRemove}
            style=${{ padding: '9px 13px', color: 'var(--danger-500)' }}>Remove</${Pill}>
          <${Pill} t=${t} solid onClick=${onSave} style=${{ padding: '9px 15px' }}>Save</${Pill}>
        </div>`}>

      <div style=${{
        padding: '14px 18px 6px', display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12
      }}>
        ${form.fields.map((fl, i) => html`
          <div key=${fl.key}>
            <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>${fl.label}</div>
            <${Field} t=${t} value=${form.values[i]} onChange=${v => setValue(i, v)} style=${{ marginTop: 7 }} />
          </div>`)}
      </div>
    </${Sheet}>`;
}

/* ---------------------------------------------------------------- task form */

export function TaskModal({ t, state, form, setField, onSave, onDelete, onClose }) {
  const projects = projectOptions(state).slice(0, 12);
  return html`
    <${Sheet} t=${t} title=${form.id ? 'Edit task' : 'New task'} width=${560} top=${76} onClose=${onClose}
      footer=${html`
        <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n55, flex: '1 1 220px' }}>
          Assigned work notifies the owner and lands in their queue with the deadline attached.
        </div>
        <div style=${{ display: 'flex', gap: 6 }}>
          ${form.id && html`
            <${Pill} t=${t} onClick=${onDelete}
              style=${{ padding: '9px 13px', color: 'var(--danger-500)' }}>Remove</${Pill}>`}
          <${Pill} t=${t} solid onClick=${onSave} style=${{ padding: '9px 15px' }}>Save task</${Pill}>
        </div>`}>

      <div style=${{ padding: '14px 18px 6px' }}>
        <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>What needs doing</div>
        <${Field} t=${t} value=${form.name}
          onChange=${v => setField('name', v)}
          onKeyDown=${e => { if (e.key === 'Enter') onSave(); }}
          placeholder="e.g. Send Halcyon the keyword list"
          style=${{ marginTop: 8, font: '400 13px/1.3 var(--font-brand)', padding: '10px 13px' }} />
      </div>

      <div style=${{ padding: '12px 18px 4px' }}>
        <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>Who owns it</div>
        <div style=${{ display: 'flex', gap: 6, marginTop: 8 }}>
          ${[['Me', true], ['A team member', false]].map(([label, mine]) => html`
            <${Pill} key=${label} t=${t} solid=${form.mine === mine} onClick=${() => setField('mine', mine)}
              style=${{ font: '500 11px/1.2 var(--font-brand)', padding: '7px 12px' }}>${label}</${Pill}>`)}
        </div>
      </div>

      ${!form.mine && html`
        <${Choices} t=${t} label="Team member" options=${OWNER_OPTIONS} value=${form.owner}
          onPick=${v => setField('owner', v)} />`}

      <${Choices} t=${t} label="Project" options=${projects} value=${form.project}
        onPick=${v => setField('project', v)} />

      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 14, padding: '0 0 10px'
      }}>
        <${DeadlineField} t=${t} value=${form.dueAt}
          onChange=${v => setField('dueAt', v)} />
        <${Choices} t=${t} label="Priority" options=${PRI_OPTIONS} value=${form.pri}
          onPick=${v => setField('pri', v)} />
      </div>
    </${Sheet}>`;
}

/* -------------------------------------------------------------- entity form */

export function EntityModal({ t, form, setField, toggleService, onCreate, onClose }) {
  const isClient = form.kind === 'client';
  const isLead = form.kind === 'lead';
  const services = form.services.length ? form.services : ['SEO'];
  const creates = isLead
    ? 'A lead in the lead inbox with the package you picked as the suggestion. Nothing is ' +
      'billed and no project is created until you win it.'
    : isClient
      ? 'A client in the directory, a retainer on ' + form.pkg + ' for ' + form.term.toLowerCase() +
        ', and ' + services.length + ' month-one project' + (services.length === 1 ? '' : 's') +
        ' — one per service.'
      : services.length + ' project' + (services.length === 1 ? '' : 's') + ' on the ' +
        services.join(' and ') + ' process, owned by ' + form.owner + '.';

  const title = isLead ? 'New lead' : isClient ? 'New client' : 'New project';

  return html`
    <${Sheet} t=${t}
      title=${title}
      sub=${isLead
        ? 'Just enough to track it. Qualify it properly on the lead screen.'
        : isClient
          ? 'The package and term you pick here are what the retainers screen and the renewal board read from.'
          : 'Pick the service and the process template creates the month automatically.'}
      width=${620} top=${66} onClose=${onClose}
      footer=${html`
        <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n55, flex: '1 1 200px' }}>
          You get a review screen before anything is written.
        </div>
        <div style=${{ display: 'flex', gap: 6 }}>
          <${Pill} t=${t} onClick=${onClose} style=${{ padding: '9px 13px' }}>Cancel</${Pill}>
          <${Pill} t=${t} solid onClick=${onCreate} style=${{ padding: '9px 15px' }}>
            Create ${title.replace('New ', '')}
          </${Pill}>
        </div>`}>

      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 12, padding: '14px 18px 4px'
      }}>
        <div>
          <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>Business name</div>
          <${Field} t=${t} value=${form.name} onChange=${v => setField('name', v)}
            placeholder="e.g. Northgate Roofing" style=${{ marginTop: 8 }} />
        </div>
        <div>
          <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>Main contact</div>
          <${Field} t=${t} value=${form.contact} onChange=${v => setField('contact', v)}
            placeholder="Name, email or number" style=${{ marginTop: 8 }} />
        </div>
      </div>

      <div style=${{ padding: '12px 18px 4px' }}>
        <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>Services availed</div>
        <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          ${SERVICE_OPTIONS.map(sv => html`
            <${Pill} key=${sv} t=${t} solid=${form.services.indexOf(sv) >= 0} onClick=${() => toggleService(sv)}
              style=${{ font: '500 11px/1.2 var(--font-brand)', padding: '6px 11px' }}>${sv}</${Pill}>`)}
        </div>
      </div>

      <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <${Choices} t=${t} label="Package" options=${PKG_OPTIONS} value=${form.pkg}
          onPick=${v => setField('pkg', v)} />
        <${Choices} t=${t} label="Term" options=${TERM_OPTIONS} value=${form.term}
          onPick=${v => setField('term', v)} />
      </div>

      <${Choices} t=${t} label="Project manager" options=${ENTITY_OWNER_OPTIONS} value=${form.owner}
        onPick=${v => setField('owner', v)} />

      <div style=${{
        margin: '14px 18px', padding: '12px 13px', border: '1px solid ' + t.border,
        borderRadius: 'var(--r-xl)', background: t.panelAlt
      }}>
        <div style=${{ font: '600 11px/1.3 var(--font-brand)' }}>What gets created</div>
        <div style=${{ font: '400 11.5px/1.55 var(--font-brand)', color: t.n65, marginTop: 5 }}>${creates}</div>
        <div style=${{ font: '400 10.5px/1.4 var(--font-brand)', color: t.n45, marginTop: 6 }}>
          ${(form.name || 'Unnamed') + ' · ' + services.join(', ') +
            ' · ' + form.pkg + ' · ' + form.term + ' · ' + form.owner}
        </div>
        ${!form.name.trim() && html`
          <div style=${{ font: '600 10.5px/1.4 var(--font-brand)', color: 'var(--danger-500)', marginTop: 6 }}>
            A business name is needed before anything can be created.
          </div>`}
      </div>
    </${Sheet}>`;
}

/* ------------------------------------------------------------ call scheduler */

export function CallModal({ t, state, set, onBook, onCallNow, onClose }) {
  const name = state.callClient;
  const contact = contactFor(state, name);
  const purpose = CALL_PURPOSES.find(p => p.label === state.callPurpose) || CALL_PURPOSES[1];
  const custom = isCustomSlot(state);
  const slot = chosenSlot(state);

  return html`
    <${Sheet} t=${t} title="Schedule a call"
      sub=${name ? name + (contact.who ? ' · ' + contact.who + (contact.phone ? ' · ' + contact.phone : '') : '') : 'Pick a client below'}
      width=${640} top=${70} onClose=${onClose}
      footer=${html`
        <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n6, flex: '1 1 260px' }}>
          Invite goes out from Outlook with the agenda in the body, and the call dials through
          OpenPhone so it lands in the client timeline.
        </div>
        <div style=${{ display: 'flex', gap: 6 }}>
          <${Pill} t=${t} onClick=${onCallNow} style=${{ padding: '9px 13px' }}>Call now</${Pill}>
          <${Pill} t=${t} solid=${!!slot} onClick=${() => slot && onBook()}
            aria-disabled=${!slot}
            style=${{ padding: '9px 13px', opacity: slot ? 1 : .5, cursor: slot ? 'pointer' : 'not-allowed' }}>
            ${slot ? 'Add ' + slot.when : 'Pick a date and time'}
          </${Pill}>
        </div>`}>

      ${!name && html`
        <div style=${{ padding: '13px 18px 14px', borderBottom: '1px dashed ' + t.borderDash }}>
          <div style=${{ font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>Who are you calling</div>
          <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 9 }}>
            ${allClients(state).map(c => html`
              <${Pill} key=${c.id} t=${t} onClick=${() => set({ callClient: c.name })}
                style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>${c.name}</${Pill}>`)}
          </div>
        </div>`}

      <div style=${{ padding: '13px 18px 6px', font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>
        Pick a slot — checked against your calendar
      </div>
      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: 8, padding: '8px 18px 14px'
      }}>
        ${CALL_SLOTS.map((c, i) => {
          const on = state.callSlot === i;
          return html`
            <div key=${c.when} role="button" tabindex="0"
              onClick=${() => set({ callSlot: i })}
              onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); set({ callSlot: i }); } }}
              style=${{
                borderRadius: 'var(--r-xl)', padding: '10px 11px', cursor: 'pointer',
                border: '1px solid ' + (on ? t.solid : c.tag === 'Clash' ? t.edgeRed : t.border),
                background: on ? t.tint : t.panel
              }}>
              <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <div style=${{ font: '600 12px/1.3 var(--font-brand)' }}>${c.when}</div>
                <div style=${{
                  fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 9, whiteSpace: 'nowrap',
                  color: c.tag === 'Clash' ? 'var(--danger-500)' : c.tag === 'Best odds' ? 'var(--success-500)' : t.n5
                }}>${c.tag}</div>
              </div>
              <div style=${{ font: '400 10.5px/1.4 var(--font-brand)', color: t.n55, marginTop: 4 }}>
                ${c.len} · ${c.note}
              </div>
            </div>`;
        })}

        <div role="button" tabindex="0"
          onClick=${() => set({ callSlot: 'custom' })}
          onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); set({ callSlot: 'custom' }); } }}
          style=${{
            borderRadius: 'var(--r-xl)', padding: '10px 11px', cursor: 'pointer',
            border: '1px solid ' + (custom ? t.solid : t.border),
            background: custom ? t.tint : t.panel
          }}>
          <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
            <div style=${{ font: '600 12px/1.3 var(--font-brand)' }}>Another time</div>
            <div style=${{ fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 9, color: t.n5 }}>Custom</div>
          </div>
          <div style=${{ font: '400 10.5px/1.4 var(--font-brand)', color: t.n55, marginTop: 4 }}>
            Any date and time — not checked against the calendar
          </div>
        </div>
      </div>

      ${custom && html`
        <div style=${{
          margin: '0 18px 14px', padding: '11px 13px', border: '1px solid ' + t.solid,
          borderRadius: 'var(--r-xl)', background: t.panelAlt,
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10
        }}>
          <label style=${{ display: 'block' }}>
            <span style=${{ display: 'block', font: '600 10px/1.3 var(--font-brand)', color: t.n5, marginBottom: 5 }}>Date</span>
            <input type="date" value=${state.callDate || ''}
              onInput=${e => set({ callDate: e.target.value })}
              style=${INPUT(t)} />
          </label>
          <label style=${{ display: 'block' }}>
            <span style=${{ display: 'block', font: '600 10px/1.3 var(--font-brand)', color: t.n5, marginBottom: 5 }}>Time</span>
            <input type="time" value=${state.callTime || ''}
              onInput=${e => set({ callTime: e.target.value })}
              style=${INPUT(t)} />
          </label>
          <label style=${{ display: 'block' }}>
            <span style=${{ display: 'block', font: '600 10px/1.3 var(--font-brand)', color: t.n5, marginBottom: 5 }}>Length</span>
            <select value=${state.callLen || '30 min'}
              onChange=${e => set({ callLen: e.target.value })}
              style=${INPUT(t)}>
              ${['15 min', '20 min', '30 min', '45 min', '60 min'].map(v => html`
                <option key=${v} value=${v}>${v}</option>`)}
            </select>
          </label>
        </div>`}

      <div style=${{ padding: '0 18px 6px', font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>
        What the call is for
      </div>
      <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '8px 18px 12px' }}>
        ${CALL_PURPOSES.map(p => html`
          <${Pill} key=${p.label} t=${t} solid=${state.callPurpose === p.label}
            onClick=${() => set({ callPurpose: p.label })}
            style=${{ font: '500 10.5px/1.2 var(--font-brand)', padding: '6px 10px' }}>${p.label}</${Pill}>`)}
      </div>

      <div style=${{
        margin: '0 18px 14px', padding: '11px 13px', border: '1px solid ' + t.border,
        borderRadius: 'var(--r-xl)', background: t.panelAlt
      }}>
        <div style=${{ font: '600 11px/1.3 var(--font-brand)' }}>Agenda — drafted for you</div>
        <div style=${{ font: '400 11.5px/1.55 var(--font-brand)', color: t.n65, marginTop: 5 }}>${purpose.agenda}</div>
      </div>
    </${Sheet}>`;
}

/* -------------------------------------------------------------- closing off */

export function CloseModal({ t, form, setField, onConfirm, onClose }) {
  const reason = reasonOf(form.reason);
  const isClient = form.kind === 'client';

  return html`
    <${Sheet} t=${t} title=${isClient ? 'Close this client off' : 'Close this project off'}
      sub=${form.name} width=${560} onClose=${onClose}
      footer=${html`
        <div style=${{ font: '400 11px/1.5 var(--font-brand)', color: t.n6, flex: '1 1 220px' }}>
          Nothing is deleted. It moves to the archive, drops out of every live
          count and total, and can be reopened from there.
        </div>
        <${Pill} t=${t} solid onClick=${onConfirm} style=${{ padding: '9px 15px' }}>
          Close ${isClient ? 'client' : 'project'}
        </${Pill}>`}>

      <div style=${{ padding: '13px 18px 6px', font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>
        What happened
      </div>
      <div style=${{ padding: '4px 18px 12px' }}>
        ${CLOSE_REASONS.map(r => {
          const on = form.reason === r.key;
          return html`
            <div key=${r.key} role="button" tabindex="0"
              onClick=${() => setField('reason', r.key)}
              onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); setField('reason', r.key); } }}
              style=${{
                display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer',
                padding: '9px 11px', marginTop: 6, borderRadius: 'var(--r-xl)',
                border: '1px solid ' + (on ? t.solid : t.border),
                background: on ? t.tint : 'transparent'
              }}>
              <span style=${{
                width: 13, height: 13, borderRadius: '50%', flex: 'none', marginTop: 2,
                border: '2px solid ' + (on ? t.solid : t.n3),
                background: on ? t.solid : 'transparent',
                boxShadow: on ? 'inset 0 0 0 2px ' + t.panel : 'none'
              }}></span>
              <span>
                <span style=${{ display: 'block', font: '600 12px/1.3 var(--font-brand)' }}>${r.label}</span>
                <span style=${{ display: 'block', font: '400 11px/1.45 var(--font-brand)', color: t.n55, marginTop: 2 }}>
                  ${r.hint}
                </span>
              </span>
            </div>`;
        })}
      </div>

      <div style=${{ padding: '0 18px 6px', font: '600 11px/1.25 var(--font-brand)', color: t.n45 }}>
        Anything worth remembering
      </div>
      <div style=${{ padding: '6px 18px 14px' }}>
        <${Field} t=${t} value=${form.note} onChange=${v => setField('note', v)}
          placeholder=${reason.key === 'lost' ? 'Who to, and why, if you know'
            : reason.key === 'cancelled' ? 'The reason they gave'
            : reason.key === 'paused' ? 'When to pick it back up'
            : 'What was delivered'} />
        <div style=${{ font: '400 10.5px/1.5 var(--font-brand)', color: t.n5, marginTop: 8 }}>
          ${isClient
            ? 'Their projects and retainers close with them, and the team stops seeing the work.'
            : 'Only this project closes. The client stays live.'}
        </div>
      </div>
    </${Sheet}>`;
}

/* --------------------------------------------------------- the upsell nudge */

export function UpsellModal({ t, offer, onTake, onCall, onDismiss, onClose }) {
  return html`
    <${Sheet} t=${t} title=${offer.hold ? 'Hold off on the upsell' : 'Good moment to ask'}
      sub=${offer.client + ' · ' + offer.service} width=${560} onClose=${onClose}
      footer=${html`
        <button type="button" onClick=${() => onDismiss(offer, true)} style=${{
          font: '500 11px/1.3 var(--font-brand)', color: t.n5, background: 'none',
          border: 'none', cursor: 'pointer', flex: '1 1 auto', textAlign: 'left', padding: 0
        }}>Not this time</button>
        <div style=${{ display: 'flex', gap: 6 }}>
          <${Pill} t=${t} onClick=${() => onCall(offer)} style=${{ padding: '9px 13px' }}>
            ${offer.hold ? 'Book that call' : 'Book the call'}
          </${Pill}>
          ${!offer.hold && html`
            <${Pill} t=${t} solid onClick=${() => onTake(offer)} style=${{ padding: '9px 13px' }}>
              Add to pipeline
            </${Pill}>`}
        </div>`}>

      <div style=${{ padding: '15px 18px 4px' }}>
        <div style=${{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <div style=${{ font: '600 14px/1.35 var(--font-brand)' }}>${offer.title}</div>
          ${!offer.hold && html`
            <div style=${{
              fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 15,
              color: 'var(--success-500)', whiteSpace: 'nowrap'
            }}>${offer.valueLabel}</div>`}
        </div>
        <div style=${{ font: '400 12px/1.65 var(--font-brand)', color: t.n65, marginTop: 8 }}>
          ${offer.body}
        </div>
      </div>

      <div style=${{
        margin: '14px 18px 16px', padding: '10px 13px', borderRadius: 'var(--r-xl)',
        background: t.panelAlt, border: '1px solid ' + t.border,
        display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 12px',
        font: '400 11px/1.5 var(--font-brand)'
      }}>
        <div style=${{ fontFamily: 'var(--font-sans)', fontSize: '9.5px', color: t.n4, paddingTop: 2 }}>WHY NOW</div>
        <div style=${{ color: t.n7 }}>
          ${offer.context.kind === 'build'
            ? 'The build just went out. They are as pleased with the work as they will ever be.'
            : 'Month ' + offer.context.month + ' just closed, so the proof is in front of them.'}
        </div>
        <div style=${{ fontFamily: 'var(--font-sans)', fontSize: '9.5px', color: t.n4, paddingTop: 2 }}>HEALTH</div>
        <div style=${{ color: t.n7 }}>
          ${offer.health === null ? 'Not scored yet' : offer.health + ' out of 100'}
        </div>
      </div>
    </${Sheet}>`;
}

/* ------------------------------------------------------------ command palette */

const JUMPS = [
  { label: 'Meridian Dental', sub: 'Client · SEO retainer, month 3', screen: 'client', client: 'meridian' },
  { label: 'Copperline Roofing', sub: 'Client · at risk, 12 days silent', screen: 'client', client: 'copperline' },
  { label: 'Halcyon Dental — SEO month 1', sub: 'Live project workspace', screen: 'project' },
  { label: 'SEO process', sub: 'Template · 8 steps', screen: 'processes' },
  { label: 'Upsell pipeline', sub: 'Sales · 5 open opportunities', screen: 'sales' },
  { label: 'Waiting on me', sub: 'Approvals · 6 open', screen: 'approvals' }
];

export function CommandModal({ t, state, onClose, go, openEntityForm, openTaskForm }) {
  const [q, setQ] = React.useState('');
  const needle = q.trim().toLowerCase();
  /* The palette is a second door into every screen, so it obeys the same
     permissions as the nav — otherwise a search box routes around them. */
  const open = JUMPS.filter(j => canSeeScreen(state, j.screen));
  const hits = needle
    ? open.filter(j => (j.label + ' ' + j.sub).toLowerCase().indexOf(needle) !== -1)
    : open;

  const quick = [
    can(state, 'sales') && { label: 'New client', run: () => openEntityForm('client') },
    can(state, 'sales') && { label: 'New lead', run: () => openEntityForm('lead') },
    can(state, 'sales') && { label: 'New project', run: () => openEntityForm('project') },
    { label: 'New task', run: () => openTaskForm(null) }
  ].filter(Boolean);

  return html`
    <${Sheet} t=${t} title="Search, or type what you want done…" width=${620} top=${90} onClose=${onClose}>
      <div style=${{ padding: '14px 18px 6px' }}>
        <${Field} t=${t} value=${q} onChange=${setQ}
          onKeyDown=${e => { if (e.key === 'Enter' && hits[0]) go(hits[0].screen, hits[0].client); }}
          placeholder="Jump to a client, project or screen"
          style=${{ font: '400 14px/1.3 var(--font-brand)', padding: '11px 14px' }} />
      </div>

      <div style=${{ padding: '10px 18px 6px', font: '600 11px/1.25 var(--font-brand)', color: t.n4 }}>Quick add</div>
      <div style=${{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
        gap: 8, padding: '8px 18px 14px'
      }}>
        ${quick.map(k => html`
          <button key=${k.label} type="button" onClick=${k.run} style=${{
            border: '1px solid ' + t.border, borderRadius: 'var(--r-xl)', padding: '11px 10px',
            font: '500 11.5px/1.3 var(--font-brand)', background: 'transparent', color: t.ink,
            cursor: 'pointer', textAlign: 'left'
          }}>${k.label}</button>`)}
      </div>

      <div style=${{
        padding: '10px 18px 6px', borderTop: '1px dashed ' + t.borderDash,
        font: '600 11px/1.25 var(--font-brand)', color: t.n4
      }}>Jump to</div>

      ${hits.length === 0
        ? html`<div style=${{ padding: '10px 18px 14px', font: '400 11.5px/1.4 var(--font-brand)', color: t.n5 }}>
            Nothing matches “${q}”.
          </div>`
        : hits.map(j => html`
          <button key=${j.label} type="button" onClick=${() => go(j.screen, j.client)} class="of-row"
            style=${{
              padding: '10px 18px', display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', cursor: 'pointer', width: '100%', textAlign: 'left',
              background: 'none', border: 'none', color: t.ink
            }}>
            <div>
              <div style=${{ font: '500 12.5px/1.3 var(--font-brand)' }}>${j.label}</div>
              <div style=${{ font: '400 10.5px/1.3 var(--font-brand)', color: t.n5, marginTop: 2 }}>${j.sub}</div>
            </div>
          </button>`)}

      <div style=${{
        padding: '11px 18px', background: t.panelAlt, borderTop: '1px solid ' + t.border,
        font: '400 11.5px/1.4 var(--font-brand)', color: t.n6
      }}>
        Or say it: "Hamza, 20 backlinks for Meridian by Friday" — the assistant creates the task and assigns it.
      </div>
    </${Sheet}>`;
}
