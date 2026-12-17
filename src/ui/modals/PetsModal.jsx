// 🐾 신비의 펫 둥지 (원본 petsHtml)
import { S, PET_TYPES, GRADE_CLASS, fmt, pick, save, unlockCodex, getChestMultiPulls, drawPet, petAwaken } from '../../engine/core.js';
import { refresh, openModal, closeModal } from '../../engine/store.js';
import { Modal, Canvas } from '../common.jsx';

// 펫 1마리 뽑기: 전설 2.5% · 영웅 10.5% · 희귀 29% · 일반 58%, 등급이 정해지면 그 등급 펫 중 무작위.
function rollPet() {
  const r = Math.random() * 100;
  let g = '일반';
  if (r < 2.5) g = '전설';
  else if (r < 13) g = '영웅';
  else if (r < 42) g = '희귀';
  const pool = PET_TYPES.filter(p => p.grade === g);
  return pick(pool);
}
// 펫 알 n개 부화 (알 1개 = 열쇠 3개). 새 펫은 Lv.1 로 등록 + 도감 해금,
// 동행 펫이 없으면 첫 펫을 자동 동행. 중복은 count 만 증가. 끝나면 결과 모달(pethatch)을 연다.
function hatchPet(n) {
  const cost = n * 3;
  if (S.hero.keys < cost) return alert(`소환 열쇠가 부족합니다! (필요: 🗝️${cost}개 / 현재 보유: 🗝️${S.hero.keys}개)`);
  S.hero.keys -= cost;
  const res = [];
  for (let i = 0; i < n; i++) {
    const p = rollPet();
    res.push(p);
    const owned = S.hero.pets.owned[p.id];
    if (!owned) {
      S.hero.pets.owned[p.id] = { level: 1, count: 1 };
      if (!S.hero.pets.equipped) S.hero.pets.equipped = p.id;
      unlockCodex('pets', p.id);
    } else {
      owned.count++;
    }
  }
  save(); refresh();
  openModal('pethatch', { n, res });
}
function equipPet(id) {
  S.hero.pets.equipped = id;
  save(); refresh();
}
// 펫 레벨업: 비용 = 현재 레벨 × 2500G, 최대 Lv.30.
function levelUpPet(id) {
  const p = S.hero.pets.owned[id];
  if (!p || p.level >= 30) return;
  const cost = p.level * 2500;
  if (S.hero.gold < cost) return alert(`골드가 부족합니다! (필요 골드: ${fmt(cost)}G)`);
  S.hero.gold -= cost;
  S.achievements.goldSpent = (S.achievements.goldSpent || 0) + cost;
  p.level++;
  save(); refresh();
}
// 🌈 펫 각성 ★1~5: 무지개별 조각 + 같은 펫 중복(알에서 또 나온 개수)을 쓴다. 별 하나당 동행 효과·지원 스킬 위력 +6%.
const PET_AWAKEN = [{ shards: 2, dupes: 1 }, { shards: 3, dupes: 1 }, { shards: 4, dupes: 2 }, { shards: 5, dupes: 2 }, { shards: 6, dupes: 3 }];
function awakenPet(id) {
  const p = S.hero.pets.owned[id], need = p && PET_AWAKEN[p.star | 0];
  if (!need) return;
  if ((S.hero.rainbowShards || 0) < need.shards || (p.count || 1) - 1 < need.dupes) return;
  S.hero.rainbowShards -= need.shards; p.count -= need.dupes; p.star = (p.star | 0) + 1;
  save(); refresh();
}
function goPets() { closeModal('pethatch'); openModal('pets'); }

// 펫 둥지 모달(id 'pets'): 부화 버튼들 + 전체 펫 카드(미획득은 잠금 표시).
// 부화 버튼 수는 열쇠/3(부화 가능한 알 개수)을 기준으로 getChestMultiPulls 가 정한다.
// 카드의 '동행 효과' 수치는 표시용 문구이며 실제 적용은 엔진 스탯 계산에서 한다.
function PetsModal() {
  const h = S.hero;
  const pets = h.pets || { owned: {}, equipped: null };
  const pulls = getChestMultiPulls(Math.floor(h.keys / 3));
  return (
    <Modal id="pets" width={740} title="🐾 신비의 펫 둥지 & 동행 육성">
      <div className="strip">
        <div>보유 열쇠: <b style={{ color: '#70a1ff' }}>🗝️ {h.keys}개</b> · 골드: <b style={{ color: 'var(--gold)' }}>{fmt(h.gold)}G</b> · 무지개별 조각: <b style={{ color: 'var(--pink)' }}>🌈 {h.rainbowShards || 0}개</b></div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {pulls.map(p => {
            const cls = p === 1 ? '' : p === 10 ? 'cyan' : p === 100 ? 'gold' : p === 1000 ? 'orange' : 'purple';
            return <button key={p} className={`btn ${cls}`} onClick={() => hatchPet(p)}>🥚 {fmt(p)}개 부화 (🗝️{fmt(p * 3)})</button>;
          })}
        </div>
      </div>
      <div style={{ fontSize: '.76rem', color: 'var(--sub)', margin: '4px 0' }}>동행 중인 펫은 전투 중 3턴마다 고유 지원 스킬을 발동하며, 영웅의 스탯을 지속 강화합니다!</div>
      <div className="pet-grid">
        {PET_TYPES.map(p => {
          const info = pets.owned[p.id];
          const owned = !!info;
          const equipped = pets.equipped === p.id;
          const lv = info?.level || 1;
          const upCost = lv * 2500;
          const star = info?.star | 0, dupes = Math.max(0, (info?.count || 1) - 1), need = PET_AWAKEN[star], am = petAwaken(info);
          const maxed = lv >= 30;
          return (
            <div key={p.id} className={`pet-card ${equipped ? 'eq' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ color: p.col }}><span style={{ fontSize: '1.2rem' }}>{p.icon}</span> {p.name}{star > 0 && <span style={{ color: 'var(--pink)', fontSize: '.8rem' }}> {'★'.repeat(star)}</span>}</b>
                <span className={`tag ${GRADE_CLASS[p.grade]}`}>{p.grade}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Canvas draw={cv => drawPet(cv, p.id)} id={`pet-card-${p.id}`} width="32" height="32" style={{ background: '#090b10', border: '1px solid #232736' }} />
                <div style={{ fontSize: '.74rem' }}>
                  <div>레벨: <b style={{ color: owned ? 'var(--cyan)' : 'var(--dim)' }}>{owned ? `Lv.${lv} / 30` : '-'}</b></div>
                  <div style={{ color: 'var(--gold)', fontSize: '.68rem' }}>역할: {p.role}</div>
                </div>
              </div>
              <small style={{ color: 'var(--sub)', fontSize: '.7rem' }}>{p.desc}</small>
              {owned && <small style={{ color: 'var(--green)' }}>동행 효과: 공격력 +{(lv * 1.5 * am).toFixed(1)}% · 체력 +{(lv * 2 * am).toFixed(1)}%{star > 0 ? ` (각성 ×${am.toFixed(2)})` : ''}</small>}
              {owned && <small style={{ color: 'var(--sub)' }}>중복 펫 {dupes}마리 (각성 재료)</small>}
              {!owned ? <small style={{ color: 'var(--dim)' }}>🔒 미획득 (펫 알 부화 필요)</small> : (
                <div style={{ display: 'flex', gap: 4, width: '100%', alignItems: 'center', marginTop: 'auto' }}>
                  <button className={`btn mini ${equipped ? 'gold' : 'cyan'}`} style={{ flex: 1 }} disabled={equipped} onClick={() => equipPet(p.id)}>{equipped ? '동행 중' : '동행 장착'}</button>
                  <button className="btn mini green" style={{ flex: 1 }} disabled={maxed || h.gold < upCost} onClick={() => levelUpPet(p.id)}>{maxed ? 'MAX' : `Lv.UP (${fmt(upCost)}G)`}</button>
                </div>
              )}
              {owned && (
                <button className="btn mini rainbow" style={{ width: '100%' }} disabled={!need || (h.rainbowShards || 0) < need.shards || dupes < need.dupes} onClick={() => awakenPet(p.id)}>{need ? `🌈 각성 ★${star + 1} (조각 ${need.shards} + 중복 ${need.dupes})` : '🌟 각성 MAX (★5)'}</button>
              )}
            </div>
          );
        })}
      </div>
      <button className="btn full" style={{ marginTop: 8 }} onClick={() => closeModal('pets')}>닫기 [ESC]</button>
    </Modal>
  );
}

// 부화 결과 모달(id 'pethatch'). props: n = 부화 수, res = 나온 펫 목록.
// 1개면 큰 공개 화면, 여러 개면 카드 묶음. 버튼은 펫 둥지로 돌아간다(goPets).
function PetHatchModal({ n, res }) {
  if (n === 1) {
    const p = res[0];
    return (
      <Modal id="pethatch" width={460} title="🥚 펫 알 부화 성공!">
        <div className="reveal" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '3rem' }}>{p.icon}</div>
          <div style={{ color: p.col, fontWeight: 'bold', fontSize: '1.1rem' }}>[{p.grade}] {p.name}</div>
          <div style={{ color: 'var(--cyan)', fontSize: '.82rem' }}>{p.role}: {p.desc}</div>
          <div className="decision equip">새로운 펫 동료를 얻었습니다!</div>
        </div>
        <button className="btn orange full" onClick={goPets}>펫 둥지로 가기 [Enter]</button>
      </Modal>
    );
  }
  return (
    <Modal id="pethatch" width={560} title={`🥚 펫 알 ${n}회 부화 완료!`}>
      <div className="finfo" style={{ textAlign: 'center' }}>총 {n}개의 펫 알이 부화했습니다! (중복 펫은 🌈 각성 재료로 쓰입니다)</div>
      <div className="batch-highlights">{res.map((p, i) => <div key={i} className="batch-highlight-card" style={{ borderColor: p.col }}><span style={{ fontSize: '1.4rem' }}>{p.icon}</span><span style={{ color: p.col }}>[{p.grade}] {p.name}</span></div>)}</div>
      <button className="btn orange full" onClick={goPets}>확인 [Enter]</button>
    </Modal>
  );
}

export const modals = { pets: PetsModal, pethatch: PetHatchModal };
