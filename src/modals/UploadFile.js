/* Send a file to the office. Real file picking and drag-and-drop — the office
   only ever needs the name, kind and note, so nothing is uploaded anywhere. */

import { React, html, Button, Chip, T } from '../ui.js';
import { Modal, Field, PillInput } from './Modal.js';
import { FILE_KINDS } from '../data.js';
import { placeholderFileName } from '../model.js';

const MAX_BYTES = 50 * 1024 * 1024;

function humanSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function UploadFile({ state, set, onSend }) {
  const [over, setOver] = React.useState(false);
  const [error, setError] = React.useState('');
  const picker = React.useRef(null);

  function accept(file) {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError(file.name + ' is ' + humanSize(file.size) + ' — the limit is 50 MB.');
      return;
    }
    setError('');
    set({ dropped: file.name + ' · ' + humanSize(file.size) + ' · ready to send' });
  }

  /* No file chosen is still a valid send: the office gets a placeholder named
     after the kind, exactly as the design specifies. */
  function useSuggestedName() {
    setError('');
    set({ dropped: placeholderFileName(state.uploadKind) + ' · ready to send' });
  }

  const forTask = !!state.uploadTaskName;

  return html`
    <${Modal}
      title=${forTask ? 'Attach the work you finished' : 'Add a file to the project'}
      subtitle=${forTask ? state.uploadTaskName + ' · ' + state.uploadTarget : state.uploadTarget}
      width=${540}
      onClose=${() => set({ uploadOpen: false })}
      footer=${html`
        <div style=${{ ...T.note, flex: '1 1 240px' }}>
          ${forTask
            ? 'This is filed against the deliverable, so the office can see what you produced for it. You cannot delete a file once it is sent.'
            : "The office attaches this to the client's month and to the report. You cannot delete a file once it is sent."}
        </div>
        <${Button} variant="primary" size="md" onClick=${onSend}>Send file</${Button}>`}>

      <${Field} label="What kind of file">
        <div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          ${FILE_KINDS.map(k => html`
            <${Chip} key=${k}
              selected=${state.uploadKind === k}
              onClick=${() => { setError(''); set({ uploadKind: k, dropped: '' }); }}>
              ${k}
            </${Chip}>`)}
        </div>
      </${Field}>

      <div style=${{ padding: '14px 18px 4px' }}>
        <input ref=${picker} type="file" style=${{ display: 'none' }}
          onChange=${e => { accept(e.target.files && e.target.files[0]); e.target.value = ''; }} />

        <div
          class=${'lp-drop' + (over ? ' is-over' : '')}
          role="button" tabindex="0"
          onClick=${() => picker.current && picker.current.click()}
          onKeyDown=${e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); picker.current.click(); } }}
          onDragOver=${e => { e.preventDefault(); setOver(true); }}
          onDragLeave=${() => setOver(false)}
          onDrop=${e => {
            e.preventDefault();
            setOver(false);
            accept(e.dataTransfer.files && e.dataTransfer.files[0]);
          }}
          style=${{
            border: '1px dashed rgba(20,33,58,.25)', borderRadius: 'var(--r-xl)',
            padding: 22, textAlign: 'center', cursor: 'pointer', background: 'var(--grey-50)'
          }}>
          <div style=${{ font: '600 12.5px/1.35 var(--font-brand)' }}>Drop the file here, or click to choose</div>
          <div style=${{
            font: '400 11px/1.5 var(--font-brand)',
            color: state.dropped ? 'var(--blue-600)' : 'rgba(20,33,58,.5)', marginTop: 4
          }}>
            ${state.dropped || 'Sheets, docs, PDFs, CSV exports — up to 50 MB'}
          </div>
        </div>

        ${error && html`
          <div role="alert" style=${{
            marginTop: 8, font: '500 11px/1.4 var(--font-brand)', color: 'var(--danger-500)'
          }}>${error}</div>`}

        ${!state.dropped && html`
          <div style=${{ marginTop: 8, textAlign: 'center' }}>
            <div role="button" tabindex="0"
              onClick=${useSuggestedName}
              onKeyDown=${e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); useSuggestedName(); } }}
              style=${{
                display: 'inline-block', font: '600 10.5px/1.2 var(--font-brand)',
                color: 'var(--blue-600)', cursor: 'pointer'
              }}>
              Send without attaching — name it ${placeholderFileName(state.uploadKind)} ›
            </div>
          </div>`}
      </div>

      <${Field} label="Note for the office" style=${{ padding: '12px 18px 4px' }}>
        <${PillInput}
          value=${state.uploadNote}
          onChange=${v => set({ uploadNote: v })}
          placeholder="e.g. 20 links, all DA 30+, live and indexed" />
      </${Field}>
    </${Modal}>`;
}
