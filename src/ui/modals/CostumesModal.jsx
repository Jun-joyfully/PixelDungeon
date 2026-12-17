// 🎭 영웅 코스튬 상점 (원본 costumesHtml)
import { S, COSTUMES, GRADE_CLASS, STAT_SHORT, fmt, save, unlockCodex, heroViews, mountCostumePreview } from '../../engine/core.js';
import { UI, refresh, closeModal } from '../../engine/store.js';
import { Modal, gcol } from '../common.jsx';

// 코스튬 구매: 골드 차감(업적용 사용 골드 누적), 보유 목록에 추가, 바로 장착, 도감 해금.
// type: 'skins' | 'auras' | 'circles'
function buyCostume(type, id) {
  const item = COSTUMES[type].find(x => x.id === id);
  if (!item) return;
  if (item.shardCost) { // 🌈 무지개별 조각으로만 사는 한정품
    if ((S.hero.rainbowShards || 0) < item.shardCost) return alert(`무지개별 조각이 부족합니다! (필요: ${item.shardCost}개)`);
    S.hero.rainbowShards -= item.shardCost;
  } else {
    if (S.hero.gold < item.cost) return alert('골드가 부족합니다!');
    S.hero.gold -= item.cost;
    S.achievements.goldSpent = (S.achievements.goldSpent || 0) + item.cost;
  }
  S.hero.costumes.owned.push(id);
  equipCostume(type, id);
  unlockCodex('costumes', id);
  save(); refresh();
}
// 코스튬 장착. 영웅 캔버스는 React 밖에서 그려지므로 heroViews 전부에 직접 다시 그리라고 한다.
function equipCostume(type, id) {
  if (type === 'skins') S.hero.costumes.skin = id;
  if (type === 'auras') S.hero.costumes.aura = id;
  if (type === 'circles') S.hero.costumes.circle = id;
  save(); refresh();
  heroViews.forEach(v => v.draw());
}

// 코스튬 상점 모달(id 'costumes'): 탭(스킨·오라·마법진)별 카드 목록.
// 카드 버튼: 장착 중 / 장착하기(보유) / 구매(미보유, 골드 부족 시 비활성). 선택 탭은 UI.costumeTab.
function CostumesModal() {
  const c = S.hero.costumes || {};
  const currentSkin = COSTUMES.skins.find(x => x.id === c.skin) || COSTUMES.skins[0];
  const currentAura = COSTUMES.auras.find(x => x.id === c.aura) || COSTUMES.auras[0];
  const currentCircle = COSTUMES.circles.find(x => x.id === c.circle) || COSTUMES.circles[0];
  const tabs = [['skins', '👔 스킨 의상'], ['auras', '✨ 무기 오라'], ['circles', '🌀 발밑 마법진']];
  const curTab = UI.costumeTab || 'skins';
  return (
    <Modal id="costumes" width={720} title="🎭 영웅 코스튬 상점 & 외형 변경">
      <div className="strip">
        <span>보유 골드: <b style={{ color: 'var(--gold)' }}>{fmt(S.hero.gold)}G</b> · 🌈 조각 <b style={{ color: 'var(--pink)' }}>{S.hero.rainbowShards || 0}개</b> · 장착: <span style={{ color: 'var(--cyan)' }}>[{currentSkin.name}] / [{currentAura.name}] / [{currentCircle.name}]</span></span>
        <small style={{ color: 'var(--sub)' }}>보유한 모든 코스튬은 컬렉션 패시브(스탯+)가 영구 적용됩니다!</small>
      </div>
      <div className="tabs4" style={{ margin: '8px 0' }}>
        {tabs.map(([k, l]) => <button key={k} className={`btn mini ${curTab === k ? 'orange' : ''}`} onClick={() => { UI.costumeTab = k; refresh(); }}>{l}</button>)}
      </div>
      <div className="costume-grid">
        {COSTUMES[curTab].map(item => {
          const owned = c.owned.includes(item.id);
          const equipped = (curTab === 'skins' && c.skin === item.id) ||
            (curTab === 'auras' && c.aura === item.id) ||
            (curTab === 'circles' && c.circle === item.id);
          const bonusTxt = Object.entries(item.bonus || {}).map(([k, v]) => `${STAT_SHORT[k] || k} +${v}%`).join(' · ') || '기본 외형';
          const actBtn = equipped ? <button className="btn mini gold" disabled>장착 중</button>
            : owned ? <button className="btn mini cyan" onClick={() => equipCostume(curTab, item.id)}>장착하기</button>
              : <button className="btn mini orange" disabled={item.shardCost ? (S.hero.rainbowShards || 0) < item.shardCost : S.hero.gold < item.cost} onClick={() => buyCostume(curTab, item.id)}>{item.shardCost ? `구매 (🌈 ${item.shardCost}개)` : `구매 (${fmt(item.cost)}G)`}</button>;
          // 미리보기: 스킨 탭은 그 스킨만, 오라·마법진 탭은 지금 스킨에 그 효과만 입혀서 보여줌
          const pv = { skin: curTab === 'skins' ? item.id : c.skin, aura: curTab === 'auras' ? item.id : 'aura_none', circle: curTab === 'circles' ? item.id : 'circle_none' };
          return (
            <div key={item.id} className={`costume-card ${equipped ? 'eq' : ''}`}>
              <canvas className="costume-prev" ref={cv => mountCostumePreview(cv, pv)} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ color: gcol(item.grade || '일반') }}>{item.name}</b>
                <span className={`tag ${GRADE_CLASS[item.grade || '일반']}`}>{item.grade || '기본'}</span>
              </div>
              <small style={{ color: 'var(--sub)', minHeight: 28 }}>{item.desc}</small>
              <div style={{ color: 'var(--green)', fontSize: '.72rem', fontWeight: 'bold' }}>효과: {bonusTxt}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                <span style={{ color: 'var(--gold)', fontSize: '.76rem' }}>{item.shardCost ? `🌈 조각 ${item.shardCost}개` : item.cost > 0 ? fmt(item.cost) + 'G' : '기본'}</span>
                {actBtn}
              </div>
            </div>
          );
        })}
      </div>
      <button className="btn full" style={{ marginTop: 8 }} onClick={() => closeModal('costumes')}>닫기 [ESC]</button>
    </Modal>
  );
}

export const modals = { costumes: CostumesModal };
