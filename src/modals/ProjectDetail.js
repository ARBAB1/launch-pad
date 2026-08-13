/* The project sheet: where the month is, the steps you own, and what you sent. */

import { html, Button, Icon, SegmentedProgress, T } from '../ui.js';
import { Modal } from './Modal.js';
import { FileList } from '../screens/Projects.js';

export function ProjectDetail({ proj, onClose, onOpenUpload, onLogWork }) {
  return html`
    <${Modal}
      title=${proj.name}
      subtitle=${proj.month + ' · ' + proj.phase}
      width=${660}
      top=${70}
      onClose=${onClose}
      footer=${html`
        <div style=${{ ...T.note, flex: '1 1 240px' }}>
          Deadlines are set by Abdul Ahad or Hamza. Ask to move one from the Deliverables tab.
        </div>
        <div style=${{ display: 'flex', gap: 6 }}>
          <${Button} variant="secondary" size="md" onClick=${onOpenUpload}>Add a file</${Button}>
          <${Button} variant="primary" size="md" onClick=${onLogWork}>Log work</${Button}>
        </div>`}>

      <div style=${{ padding: '14px 18px 6px' }}>
        <div style=${T.sectionLabel}>Where the month is</div>
        <div style=${{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 9 }}>
          <div style=${{ flex: 1 }}><${SegmentedProgress} segments=${proj.segments} height=${12} gap=${4} /></div>
          <div style=${{ font: '600 11px/1 var(--font-sans)', color: 'rgba(20,33,58,.5)', whiteSpace: 'nowrap' }}>${proj.count}</div>
        </div>
      </div>

      <div style=${{ padding: '12px 18px 4px' }}>
        <div style=${T.sectionLabel}>Your steps this month</div>
        ${proj.steps.map((ps, i) => html`
          <div key=${i} style=${{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', ...T.dashedRow }}>
            <span style=${{ flex: 'none', display: 'flex', color: ps.iconColor }}>
              <${Icon} name=${ps.icon} size=${16} />
            </span>
            <div style=${{ flex: 1, font: '500 12px/1.35 var(--font-brand)', color: ps.fg }}>${ps.label}</div>
            <div style=${{ font: '600 10px/1 var(--font-sans)', color: ps.whenColor, whiteSpace: 'nowrap' }}>${ps.when}</div>
          </div>`)}
      </div>

      <div style=${{ padding: '12px 18px 4px' }}>
        <div style=${T.sectionLabel}>Files with the office</div>
        <${FileList} files=${proj.files} />
      </div>
    </${Modal}>`;
}
