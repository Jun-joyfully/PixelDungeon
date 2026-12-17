// 💎 고대 룬 합성소 (원본 runesHtml)
import { S, fmt, RUNE_TYPES, RUNE_TIERS, runeBonus, synthRune, synthAll } from '../../engine/core.js';
import { UI, refresh, openModal } from '../../engine/store.js';
import { Modal, CloseBtn, TierBadge, SetRows } from '../common.jsx';
import { save } from '../../engine/core.js';

// 🌈 룬 공명 Lv.1~10: 룬 스탯(세트 효과 제외) +1.5%/레벨. 레벨마다 무지개별 조각 2,2,3,3,4,4,5,5,6,6개 (총 40)
const RESONANCE_COST = [2, 2, 3, 3, 4, 4, 5, 5, 6, 6];
function doResonance() {
  const lv = S.hero.runeResonance || 0, cost = RESONANCE_COST[lv];
  if (!cost || (S.hero.rainbowShards || 0) < cost) return;
  S.hero.rainbowShards -= cost; S.hero.runeResonance = lv + 1;
  UI.runeBanner = `🌈 룬 공명 Lv.${lv + 1}! 룬 스탯 +${(lv + 1) * 1.5}%`;
  save(); refresh();
}

// runeSum: 룬 전체 합산 스탯 한 줄 문구
// openRunes: 안내 문구를 비우고 룬 모달 열기 (메뉴·캐릭터 화면에서 사용)
// doSynth: 같은 종류·등급 룬으로 한 단계 위 룬 1개 합성 (성공 시 안내 문구 갱신)
// doSynthAll: 가능한 합성을 모두 실행하고 요약을 안내 문구에 표시
function runeSum() { const U = runeBonus(); return `공격력 +${fmt(U.atk)} · 방어력 +${fmt(U.def)} · 최대HP +${fmt(U.hp)}${U.fin ? ` · 최종피해 +${U.fin}%` : ''}`; }
export function openRunes() { UI.runeBanner = ''; openModal('runes'); }
function doSynth(id, i) { if (synthRune(id, i)) { const t = RUNE_TYPES.find(x => x.id === id); UI.runeBanner = `✨ 합성 성공! [${t.name}] ${RUNE_TIERS[i + 1].badge} 1개 획득!`; } refresh(); }
function doSynthAll() { const r = synthAll(); UI.runeBanner = r.total ? `🎉 총 ${r.total}회 일괄 합성 완료! (${r.parts.join(' / ')})` : '⚠️ 합성 가능한 룬(동일 종류·등급 3개 이상)이 아직 없습니다.'; refresh(); }

// 룬 합성소 모달(id 'runes'): 룬 종류별 카드에 등급마다 보유 수와 합성 버튼.
// 3개 이상이면 합성 가능, 마지막 등급(i = 8)은 MAX. can = 일괄 합성할 것이 하나라도 있는지.
function RunesModal() {
  const can = RUNE_TYPES.some(t => S.hero.runeCounts[t.id].slice(0, 8).some(n => n >= 3));
  return (
    <Modal id="runes" width={760} title="💎 고대 룬 합성소 (일반 → 🌈 신화 무지개 별 5개)">
      <div className="strip">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><b style={{ color: 'var(--gold-b)' }}>💎 룬 누적 스탯: {runeSum()}</b><small style={{ color: 'var(--sub)' }}>엘리트·보스 처치 시 일반 룬만 드랍됩니다. 동일 룬 3개를 합성하여 🌈 신화 ★★★★★ (무지개 별 5개)까지 승급하세요!</small></div>
        <button className="btn mini rainbow" disabled={!can} onClick={doSynthAll}>⚡ 전체 일괄 합성</button>
      </div>
      {(() => { const lv = S.hero.runeResonance || 0, cost = RESONANCE_COST[lv]; return (
        <div className="strip"><div><b style={{ color: 'var(--pink)' }}>🌈 룬 공명 Lv.{lv}/10</b> <small style={{ color: 'var(--sub)' }}>룬 스탯 +{lv * 1.5}% (세트 효과 제외) · 보유 조각 {S.hero.rainbowShards || 0}개</small></div>
          <button className="btn mini rainbow" disabled={!cost || (S.hero.rainbowShards || 0) < cost} onClick={doResonance}>{cost ? `공명 강화 (조각 ${cost}개)` : 'MAX'}</button></div>); })()}
      {UI.runeBanner ? <div className="strip" style={{ borderColor: 'var(--gold)' }}>{UI.runeBanner}</div> : null}
      <div className="runegrid">
        {RUNE_TYPES.map(t => (
          <div className="rcard" key={t.id}>
            <b style={{ color: t.color }}>{t.icon} {t.name}</b><small style={{ color: 'var(--sub)' }}>{t.stat}</small>
            {RUNE_TIERS.map((tr, i) => {
              const n = S.hero.runeCounts[t.id][i];
              return (
                <div key={i} className={`rtier${i >= 4 ? ' myth' : ''}`}>
                  <span><TierBadge i={i} /> <small style={{ color: 'var(--sub)' }}>(+{fmt(Math.floor(t.base * tr.mult))})</small></span>
                  <span>{n}개 {i < 8 ? <button className="btn mini green" disabled={n < 3} onClick={() => doSynth(t.id, i)}>합성</button> : <b style={{ color: 'var(--gold)' }}>MAX</b>}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <b style={{ color: 'var(--gold)', fontSize: '.82rem' }}>✨ 3종 세트 완성 보너스 (힘 + 활력 + 수호 모두 해당 등급 이상 보유 시 누적 활성)</b><SetRows />
      <CloseBtn id="runes" />
    </Modal>
  );
}

export const modals = { runes: RunesModal };
