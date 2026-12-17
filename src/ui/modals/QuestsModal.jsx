// 📋 일일·주간 퀘스트 (id 'quests')
import { S, fmt } from '../../engine/core.js';
import { UI, refresh } from '../../engine/store.js';
import { QUESTS, BONUS, hasClaimableQuest, syncQuests, questProgress, periodQuests, bonusReady, claimQuest } from '../../engine/quests.js';
import { Modal, CloseBtn } from '../common.jsx';

function Row({ id, name, rewTxt, prog, goal, ready, unit = '' }) {
  const claimed = !!S.quests.claimed[id];
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '5px 8px', marginTop: 3, background: ready ? 'rgba(245,185,66,.1)' : '#10131c', border: `1px solid ${ready ? 'var(--gold)' : '#232838'}` }}>
      <span style={{ flex: 1 }}>
        <b>{name}</b>{goal != null && <small style={{ color: 'var(--sub)' }}> {fmt(Math.min(prog, goal))}/{fmt(goal)}{unit}</small>}
        {goal != null && <div style={{ height: 4, background: '#232838', marginTop: 3 }}><div style={{ height: 4, width: `${Math.min(100, prog / goal * 100)}%`, background: 'var(--cyan)' }} /></div>}
      </span>
      <span style={{ color: 'var(--gold)', fontSize: '.72rem' }}>{rewTxt}</span>
      {claimed ? <span style={{ color: 'var(--green)', fontSize: '.72rem' }}>✓ 수령완료</span>
        : ready ? <button className="btn mini gold" onClick={() => { const r = claimQuest(id); if (r) alert(`🎁 ${r}`); refresh(); }}>🎁 받기</button>
          : <small style={{ color: 'var(--dim)' }}>진행중</small>}
    </div>
  );
}

function Section({ p, title, reset }) {
  const b = BONUS[p];
  return (
    <div className="panel" style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><b>{title}</b><small style={{ color: 'var(--sub)' }}>{reset}</small></div>
      {periodQuests(p).map(q => { const prog = questProgress(q); return <Row key={q.id} id={q.id} name={q.name} unit={q.unit} rewTxt={q.rewTxt} prog={prog} goal={q.goal} ready={prog >= q.goal && !S.quests.claimed[q.id]} />; })}
      <Row id={b.id} name={`⭐ 전부 완료 보너스`} rewTxt={b.rewTxt} ready={bonusReady(p)} />
    </div>
  );
}

function QuestsModal() {
  syncQuests();
  return (
    <Modal id="quests" width={560} title="📋 일일 · 주간 퀘스트">
      <div style={{ maxHeight: 460, overflowY: 'auto', paddingRight: 4 }}>
        <Section p="daily" title="📅 일일 퀘스트" reset="매일 자정 초기화" />
        <Section p="weekly" title="🗓️ 주간 퀘스트" reset="매주 월요일 자정 초기화" />
      </div>
      <CloseBtn id="quests" />
    </Modal>
  );
}

export const modals = { quests: QuestsModal };

// 전투 화면 왼쪽 가장자리 탭 + 누르면 어두운 막과 함께 뜨는 작은 미션 창. 전투는 멈추지 않는다.
export function QuestPeek() {
  syncQuests();
  const hot = hasClaimableQuest(), set = (v) => { UI.questPeek = v; refresh(); };
  return (
    <>
      <button className={`quest-tab${hot ? ' hot' : ''}`} aria-label="일일·주간 미션" onClick={() => set(true)}>📋 미션{hot && <span className="red-dot">!</span>}</button>
      {UI.questPeek && <>
        <div className="quest-peek-dim" onClick={() => set(false)} />
        <div className="quest-peek">
          <div className="mtitle"><span>📋 미션</span><button className="btn mini" onClick={() => set(false)}>X</button></div>
          <Section p="daily" title="📅 일일" reset="자정 초기화" />
          <Section p="weekly" title="🗓️ 주간" reset="월요일 초기화" />
        </div>
      </>}
    </>
  );
}
