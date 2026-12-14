// 📖 모험가 도감 (원본 codexHtml)
import { S, CODEX, CODEX_REWARDS, STAT_DESC, STAT_SHORT, r1, fmt, save, engraveCost, engrave, engraveAll, codexCount, codexTotal } from '../../engine/core.js';
import { UI, refresh, closeModal } from '../../engine/store.js';
import { Modal, gcol } from '../common.jsx';

const CODEX_T = '📖 모험가 도감 & 수집 달성 보상';

// doEngrave: 도감 항목 하나 각인(영구 스탯). engrave() 가 숫자를 돌려주면 골드 부족(=필요 골드)
// doEngraveAll: 보유 골드로 가능한 만큼 일괄 각인, 각인한 단계 수를 알림
function doEngrave(cat, id) { const r = engrave(cat, id); if (typeof r === 'number') alert(`골드가 부족합니다! (필요 골드: ${fmt(r)}G)`); refresh(); }
function doEngraveAll() { const n = engraveAll(); alert(n ? `✨ 총 ${n}단계의 도감 영구 각인이 완료되었습니다!` : '현재 보유 골드로 각인할 수 있는 해금된 도감 항목이 없습니다.'); save(); refresh(); }
// 수집률 pct% 구간 보상 수령. 이미 받았거나 달성률이 모자라면 무시/안내.
// 재화는 여기서 바로 더하고, r.bonus(영구 스탯 %)는 S.codexRewards 기록을 보고 스탯 계산 쪽에서 반영된다.
function claimCodexReward(pct) {
  const r = CODEX_REWARDS.find(x => x.pct === pct);
  if (!r || S.codexRewards[pct]) return;
  const curPct = Math.floor(codexCount() / codexTotal() * 100);
  if (curPct < pct) return alert('아직 수집 달성률이 부족합니다!');
  S.codexRewards[pct] = true;
  if (r.gold) S.hero.gold += r.gold;
  if (r.keys) S.hero.keys += r.keys;
  if (r.shards) S.hero.rainbowShards = (S.hero.rainbowShards || 0) + r.shards;
  save(); refresh();
  alert(`🎉 도감 ${pct}% 달성 보상 수령 완료!\n${Object.entries(r.bonus).map(([k, v]) => `• ${STAT_SHORT[k] || k} +${v}% 영구 적용`).join('\n')}\n• 보상: +${fmt(r.gold)}G, 🗝️+${r.keys || 0}개, 🌈조각+${r.shards || 0}개`);
}

// 도감 모달(id 'codex'): 위쪽 수집률 막대 + 구간 보상 카드, 아래쪽 탭별 항목 목록.
// 선택 탭은 UI.codexTab 에 보관. 항목은 미발견(???) → 해금 → 각인 Lv.1~10 순으로 진행.
function CodexModal() {
  const tabs = [
    ['swords', `🗡️ 검 (${CODEX.swords.length})`],
    ['armors', `🛡️ 방어구 (${CODEX.armors.length})`],
    ['skills', `✨ 스킬 (${CODEX.skills.length})`],
    ['monsters', `👹 몬스터 (${CODEX.monsters.length})`],
    ['pets', `🐾 펫 (${CODEX.pets.length})`],
    ['costumes', `🎭 코스튬 (${CODEX.costumes.length})`],
  ];
  const curTab = UI.codexTab || 'swords';
  const pct = Math.floor(codexCount() / codexTotal() * 100);
  return (
    <Modal id="codex" width={700} title={CODEX_T}>
      <div className="codex-prog-wrap">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '.78rem', fontWeight: 'bold' }}>
          <span>📖 도감 수집률: <b style={{ color: 'var(--gold)' }}>{codexCount()} / {codexTotal()} ({pct}%)</b></span>
          <span style={{ color: 'var(--cyan)' }}>수집 달성률 구간별 영구 스탯 & 재화 보상</span>
        </div>
        <div className="codex-prog-bar">
          <div className="codex-prog-fill" style={{ width: `${pct}%` }}></div>
          <div className="codex-prog-txt">{pct}% 수집 완료</div>
        </div>
        <div className="reward-tier-grid">
          {CODEX_REWARDS.map(r => {
            const claimed = !!S.codexRewards[r.pct];
            const ready = pct >= r.pct && !claimed;
            const btn = claimed ? <span style={{ color: 'var(--green)', fontWeight: 'bold' }}>✓ 수령완료</span>
              : ready ? <button className="btn mini gold" onClick={() => claimCodexReward(r.pct)}>🎁 보상 수령</button>
                : <small style={{ color: 'var(--dim)' }}>{r.pct}% 달성 시</small>;
            return (
              <div key={r.pct} className={`reward-tier-card ${claimed ? 'claimed' : ready ? 'ready' : ''}`}>
                <b style={{ color: ready ? 'var(--gold-b)' : 'var(--text)' }}>{r.pct}% [{r.label}]</b>
                <div style={{ color: 'var(--cyan)', fontSize: '.65rem', margin: '2px 0' }}>{Object.entries(r.bonus).map(([k, v]) => `${STAT_SHORT[k] || k} +${v}%`).join(', ')}</div>
                <div style={{ color: 'var(--gold)', fontSize: '.65rem' }}>+{fmt(r.gold)}G{r.keys ? ` · 🗝️${r.keys}개` : ''}{r.shards ? ` · 🌈${r.shards}개` : ''}</div>
                <div style={{ marginTop: 3 }}>{btn}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="strip" style={{ borderColor: 'var(--gold)' }}>
        <span>보유 골드: <b style={{ color: 'var(--gold)' }}>{fmt(S.hero.gold)}G</b></span>
        <button className="btn mini gold" onClick={doEngraveAll}>⚡ 가능한 도감 일괄 각인</button>
      </div>
      <div className="tabs4" style={{ margin: '6px 0' }}>{tabs.map(([k, l]) => <button key={k} className={`btn mini ${curTab === k ? 'orange' : ''}`} onClick={() => { UI.codexTab = k; refresh(); }}>{l}</button>)}</div>
      <div className="mlist" style={{ maxHeight: 300 }}>
        {(CODEX[curTab] || []).map(e => {
          const c = S.codex[curTab]?.[e.id] || {}, lv = c.engraveLv || 0, un = !!c.unlocked;
          const desc = (e.fx || []).map(([k, v]) => STAT_DESC[k] ? STAT_DESC[k].replace('{v}', v) : `${k} +${v}`).join(' · ');
          const title = un ? `${e.icon ? e.icon + ' ' : ''}${e.name}` : <span style={{ color: 'var(--dim)' }}>??? (미발견)</span>;
          const cost = engraveCost(e.grade || '일반', lv);
          const right = !un ? <span style={{ color: 'var(--dim)' }}>🔒 미해금</span> : lv >= 10 ? <b style={{ color: 'var(--gold)' }}>★ 각인 MAX</b>
            : <button className="btn mini gold" disabled={S.hero.gold < cost} onClick={() => doEngrave(curTab, e.id)}>✨ 각인 ({fmt(cost)}G)</button>;
          return (
            <div key={e.id} className={`ccard${lv ? ' en' : un ? ' un' : ''}`}>
              <div className="l" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span><span style={{ color: gcol(e.grade || '일반') }}>[{e.grade || '기본'}]</span> <b>{title}</b> <span style={{ color: 'var(--gold-b)' }}>각인 Lv.{lv}/10</span></span>
                <small style={{ color: 'var(--sub)' }}>{desc}</small>
                {lv ? <small style={{ color: 'var(--green)' }}>현재 영구 적용중: {(e.fx || []).map(([k, v]) => `+${r1(v * lv)}%`).join(' · ')}</small> : null}
              </div>
              {right}
            </div>
          );
        })}
      </div>
      <button className="btn full" style={{ marginTop: 6 }} onClick={() => closeModal('codex')}>닫기 [ESC]</button>
    </Modal>
  );
}

export const modals = { codex: CodexModal };
