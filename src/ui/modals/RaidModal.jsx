// 👹 차원 레이드 포탈 (원본 raidPortalHtml)
import { S, fmt, RAID_BOSSES, GRADE_CLASS, raidGold } from '../../engine/core.js';
import { closeModal } from '../../engine/store.js';
import { startRaidBattle } from '../../engine/battle.js';
import { Modal } from '../common.jsx';

// 레이드 포탈 모달(id 'raid'): RAID_BOSSES 카드 목록(능력치·패턴·보상·입장 열쇠).
// 도전 버튼은 battle.js startRaidBattle(보스id) 를 부른다. 열쇠가 모자라면 비활성.
function RaidModal() {
  return (
    <Modal id="raid" width={640} title="👹 차원 레이드 포탈 (고가치 거대 보스 토벌)">
      <div className="strip">
        <span>보유 소환 열쇠: <b style={{ color: '#70a1ff' }}>🗝️ {S.hero.keys}개</b> · 보유 무지개별 조각: <b style={{ color: 'var(--pink)' }}>🌈 {S.hero.rainbowShards || 0}개</b></span>
        <small style={{ color: 'var(--sub)' }}>15턴 제한! 강력한 레이드 보스를 격파하여 대장간 무지개별 각성 조각을 모으세요!</small>
      </div>
      <div className="raid-grid" style={{ gridTemplateColumns: '1fr', gap: 10 }}>
        {RAID_BOSSES.map(b => (
          <div className="raid-card" key={b.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ color: b.col, fontSize: '1.05rem' }}>{b.icon} {b.name}</b>
              <span className={`tag ${GRADE_CLASS[b.grade]}`}>{b.grade} 레이드</span>
            </div>
            <div style={{ color: 'var(--sub)', fontSize: '.74rem' }}>{b.desc}</div>
            <div className="finfo" style={{ fontSize: '.72rem', lineHeight: 1.5 }}>
              <div>❤️ 체력: <b style={{ color: 'var(--red)' }}>{fmt(b.hp)}</b> · 공격력: <b>{fmt(b.atk)}</b> · 방어: <b>{fmt(b.def)}</b></div>
              <div style={{ color: 'var(--orange-g)' }}>⚡ 특수 패턴: {b.pattern}</div>
              <div style={{ color: 'var(--gold)' }}>🎁 처치 보상: +{fmt(raidGold(b))}G · 🌈 무지개별 조각 ×{b.shardRew}개 · 🗝️ 펫 소환 열쇠 ×{b.petRew}개</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
              <span style={{ color: '#70a1ff', fontSize: '.8rem', fontWeight: 'bold' }}>입장권: 🗝️ {b.keyReq}개</span>
              <button className="btn orange" disabled={S.hero.keys < b.keyReq} onClick={() => startRaidBattle(b.id)}>⚔️ 레이드 도전 [15턴 제한]</button>
            </div>
          </div>
        ))}
      </div>
      <button className="btn full" style={{ marginTop: 8 }} onClick={() => closeModal('raid')}>닫기 [ESC]</button>
    </Modal>
  );
}

export const modals = { raid: RaidModal };
