// 타이틀 화면의 패치노트 창 (id 'patchnotes'). 버전별 변경 요약, 최신 버전 강조. 내용은 src/patchnotes.js.
import { Modal, CloseBtn } from '../common.jsx';
import { PATCH_NOTES } from '../../patchnotes.js';

function PatchNotesModal() {
  return (
    <Modal id="patchnotes" width={560} title="📜 패치노트">
      <div style={{ maxHeight: '62vh', overflowY: 'auto', paddingRight: 4 }}>
        {PATCH_NOTES.map((p, n) => (
          <div key={p.ver} style={{ marginBottom: 14, padding: 10, background: '#0d0e14', border: `1px solid ${n === 0 ? 'var(--gold)' : '#2e3344'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
              <b style={{ color: n === 0 ? 'var(--gold)' : 'var(--cyan)' }}>{p.ver} · {p.title}{n === 0 && <span style={{ marginLeft: 8, padding: '1px 6px', background: 'var(--red)', color: '#fff', fontSize: '.7rem', borderRadius: 8 }}>NEW</span>}</b>
              <small style={{ color: 'var(--sub)' }}>{p.date}</small>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '.84rem', lineHeight: 1.65 }}>{p.items.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </div>
        ))}
      </div>
      <CloseBtn id="patchnotes" />
    </Modal>
  );
}
export const modals = { patchnotes: PatchNotesModal };
