// 🏺 고대 유물 발굴소 (원본 relicsHtml)
import { S, fmt, r1, RELICS, excavate, drawRelicIcon } from '../../engine/core.js';
import { refresh } from '../../engine/store.js';
import { Modal, CloseBtn, Canvas, gcol } from '../common.jsx';

// 유물 n회 발굴. 실제 계산은 core.js excavate() 가 하고, 여기서는 오류(err)·결과를 alert 로 보여 준다.
// r.lines = { 유물id: 오른 레벨 }, r.refund = 이미 만렙인 유물이 나와 돌려받은 골드.
function doDig(n) {
  const r = excavate(n);
  if (r.err === 'max') return alert('모든 고대 유물이 이미 최대 레벨(Lv.100)에 도달했습니다!');
  if (r.err === 'gold') return alert(`골드가 부족합니다! (${n}회 발굴 필요 골드: ${fmt(r.cost)}G)`);
  const lines = Object.entries(r.lines).map(([id, k]) => { const x = RELICS.find(q => q.id === id); return `• [${x.grade}] ${x.name} +${k}Lv (현재 Lv.${S.relics[id]})`; });
  if (r.refund) lines.push(`• 만렙 유물 중복 환급: +${fmt(r.refund)}G`);
  refresh();
  alert(`🏺 고대 유물 ${n}회 발굴 결과!\n` + lines.join('\n'));
}

// 유물 발굴소 모달(id 'relics'): 발굴 버튼 + 유물 카드(레벨·효과).
// stat 이 'flat' 으로 시작하는 유물은 고정 수치, 나머지는 % 로 표시한다.
function RelicsModal() {
  return (
    <Modal id="relics" width={700} title="🏺 고대 유물 발굴소 (최대 Lv.100)">
      <div className="strip">
        <span>보유 골드: <b style={{ color: 'var(--gold)' }}>{fmt(S.hero.gold)}G</b><br /><small style={{ color: 'var(--sub)' }}>발굴 시 고대 유물을 획득하여 즉시 레벨업(최대 Lv.100)!</small></span>
        <span style={{ display: 'flex', gap: 6 }}><button className="btn mini cyan" onClick={() => doDig(1)}>⛏️ 1회 발굴 (1,000G)</button><button className="btn mini gold" onClick={() => doDig(10)}>🏛️ 10회 발굴 (10,000G)</button></span>
      </div>
      <div className="rgrid">
        {RELICS.map(r => {
          const lv = S.relics[r.id] || 0, unit = r.stat.startsWith('flat') ? '' : '%';
          return (
            <div key={r.id} className={`relic${lv >= 100 ? ' max' : lv ? ' own' : ''}`}>
              <div className="ib" style={{ borderColor: gcol(r.grade) }}><Canvas draw={cv => drawRelicIcon(cv, r.id)} /></div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <b><span style={{ color: gcol(r.grade) }}>[{r.grade}]</span> {r.name}</b>
                <span style={{ color: lv >= 100 ? 'var(--gold-b)' : 'var(--cyan)' }}>Lv.{lv} / 100{lv >= 100 ? ' (MAX)' : ''}</span>
                <small style={{ color: 'var(--sub)' }}>{r.desc}</small>
                <small style={{ color: 'var(--green)' }}>적용 효과: +{r1(r.val * lv)}{unit}</small>
              </div>
            </div>
          );
        })}
      </div>
      <CloseBtn id="relics" />
    </Modal>
  );
}

export const modals = { relics: RelicsModal };
