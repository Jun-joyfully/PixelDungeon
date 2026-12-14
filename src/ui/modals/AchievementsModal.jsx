// 🏆 업적 (원본 achievementsHtml)
import { S, fmt, save, ACHIEVEMENTS, codexCount } from '../../engine/core.js';
import { refresh, closeModal } from '../../engine/store.js';
import { Modal } from '../common.jsx';

// 업적 a 의 현재 진행 값. 층·도감은 기존 게임 데이터에서 바로 읽고, 나머지는 S.achievements 누적 카운터를 쓴다.
// ACHIEVEMENTS 에 새 업적을 추가하면 여기에도 id 분기를 넣어야 한다 (없으면 0).
function achValue(a, ach) {
  if (a.id === 'stage') return S.maxStage;
  if (a.id === 'kills') return ach.kills || 0;
  if (a.id === 'enhances') return ach.enhances || 0;
  if (a.id === 'goldSpent') return ach.goldSpent || 0;
  if (a.id === 'raids') return ach.raids || 0;
  if (a.id === 'codex') return codexCount();
  return 0;
}

// 달성했지만 아직 안 받은 단계가 하나라도 있으면 true. 마을 메뉴 업적 버튼의 빨간 점(!)에 쓴다.
// 수령 기록 키는 `${업적id}_${단계번호}` 형식.
export function hasUnclaimedAchievements() {
  const ach = S.achievements || {};
  const claimed = ach.claimed || {};
  for (const a of ACHIEVEMENTS) {
    const curVal = achValue(a, ach);
    for (let t = 0; t < a.tiers.length; t++) {
      if (curVal >= a.tiers[t] && !claimed[`${a.id}_${t}`]) return true;
    }
  }
  return false;
}

// 업적 id 의 t 단계 보상(골드·열쇠·무지개 조각)을 지급하고 수령 표시 후 저장.
// 달성 여부는 버튼 표시 조건에서 이미 걸렀으므로 여기서는 다시 검사하지 않는다.
function claimAchievement(id, t) {
  const a = ACHIEVEMENTS.find(x => x.id === id);
  if (!a) return;
  const rew = a.rew[t];
  if (rew.gold) S.hero.gold += rew.gold;
  if (rew.keys) S.hero.keys += rew.keys;
  if (rew.shards) S.hero.rainbowShards = (S.hero.rainbowShards || 0) + rew.shards;
  S.achievements.claimed[`${id}_${t}`] = true;
  save(); refresh();
}

// 받을 수 있는 모든 단계 보상을 합산해 한 번에 지급하고 결과를 alert 로 알린다.
function claimAllAchievements() {
  const ach = S.achievements || {};
  let totalGold = 0, totalKeys = 0, totalShards = 0, count = 0;
  for (const a of ACHIEVEMENTS) {
    const curVal = achValue(a, ach);
    for (let t = 0; t < a.tiers.length; t++) {
      if (curVal >= a.tiers[t] && !ach.claimed[`${a.id}_${t}`]) {
        const rew = a.rew[t];
        if (rew.gold) totalGold += rew.gold;
        if (rew.keys) totalKeys += rew.keys;
        if (rew.shards) totalShards += rew.shards;
        ach.claimed[`${a.id}_${t}`] = true;
        count++;
      }
    }
  }
  if (!count) return alert('현재 수령 가능한 업적 보상이 없습니다.');
  S.hero.gold += totalGold;
  S.hero.keys += totalKeys;
  S.hero.rainbowShards = (S.hero.rainbowShards || 0) + totalShards;
  save(); refresh();
  alert(`🏆 총 ${count}건의 업적 보상 일괄 수령 완료!\n• 골드: +${fmt(totalGold)}G\n• 열쇠: +${totalKeys}개\n• 무지개별 조각: +${totalShards}개`);
}

// 업적 모달(id 'achievements'): 업적마다 단계(Tier) 목록을 보여 준다.
// 단계 상태: 수령완료 / 받기 가능(보상 받기 버튼) / 진행중(현재값/목표).
function AchievementsModal() {
  const ach = S.achievements || {};
  const claimed = ach.claimed || {};
  return (
    <Modal id="achievements" width={700} title="🏆 영웅 업적의 전당 & 열쇠/골드 수급">
      <div className="strip">
        <span>업적을 완료하여 대량의 <b style={{ color: '#70a1ff' }}>소환 열쇠</b>와 <b style={{ color: 'var(--gold)' }}>골드</b>, <b style={{ color: 'var(--pink)' }}>무지개별 조각</b>을 획득하세요!</span>
        <button className="btn mini gold" onClick={claimAllAchievements}>⚡ 수령 가능한 보상 일괄 수령</button>
      </div>
      <div style={{ maxHeight: 420, overflowY: 'auto', paddingRight: 4 }}>
        {ACHIEVEMENTS.map(a => {
          const curVal = achValue(a, ach);
          return (
            <div className="panel" style={{ marginBottom: 8 }} key={a.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <b><span style={{ fontSize: '1.1rem' }}>{a.icon}</span> {a.name}</b>
                <span style={{ color: 'var(--cyan)', fontSize: '.75rem' }}>현재 달성: <b>{fmt(curVal)}</b></span>
              </div>
              {a.tiers.map((goal, t) => {
                const isClaimed = !!claimed[`${a.id}_${t}`];
                const isReady = curVal >= goal && !isClaimed;
                const rew = a.rew[t];
                const rewTxt = `${rew.gold ? fmt(rew.gold) + 'G ' : ''}${rew.keys ? '🗝️' + rew.keys + '개 ' : ''}${rew.shards ? '🌈조각' + rew.shards + '개' : ''}`;
                return (
                  <div key={t} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 8px', background: isReady ? 'rgba(245,185,66,0.1)' : '#10131c', border: `1px solid ${isReady ? 'var(--gold)' : '#232838'}`, marginTop: 2 }}>
                    <span>Tier {t + 1}: <b style={{ color: 'var(--text)' }}>{a.desc.replace('{v}', fmt(goal))}</b></span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ color: 'var(--gold)', fontSize: '.72rem' }}>{rewTxt}</span>
                      {isClaimed ? <span style={{ color: 'var(--green)', fontSize: '.72rem' }}>✓ 수령완료</span>
                        : isReady ? <button className="btn mini gold" onClick={() => claimAchievement(a.id, t)}>🎁 보상 받기</button>
                          : <small style={{ color: 'var(--dim)' }}>진행중 ({fmt(curVal)}/{fmt(goal)})</small>}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <button className="btn full" style={{ marginTop: 8 }} onClick={() => closeModal('achievements')}>닫기 [ESC]</button>
    </Modal>
  );
}

export const modals = { achievements: AchievementsModal };
