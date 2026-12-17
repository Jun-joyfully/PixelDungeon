// 🎡 일일 룰렛 (id 'roulette'). 보상은 spin() 이 먼저 확정·저장하고, 여기서는 바퀴가 그 칸에 멈추는 연출만 한다.
// 잭팟이 나오면 바퀴가 4칸 잭팟 룰렛으로 바뀌어 한 번 더 돈다. 돌아가는 중에는 버튼이 잠긴다.
import { useRef, useState } from 'react';
import { S, fmt } from '../../engine/core.js';
import { refresh, openModal } from '../../engine/store.js';
import { wait } from '../../engine/battle.js';
import { sfx } from '../../engine/sfx.js';
import { SLOTS, JACKPOT_SLOTS, EXTRA_COST, spin, spinInfo } from '../../engine/roulette.js';
import { Modal, CloseBtn } from '../common.jsx';

const SPIN_MS = 3800;
// 바퀴: conic-gradient 로 칸을 칠하고 칸 아이콘을 둘레에 놓는다. rot(도)만큼 돌아간다.
function Wheel({ slots, rot, anim }) {
  const n = slots.length, per = 360 / n, size = 270;
  const bg = `conic-gradient(${slots.map((s, i) => `${s.color} ${i * per}deg ${(i + 1) * per}deg`).join(',')})`;
  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '6px auto 10px' }}>
      <div style={{ position: 'absolute', left: '50%', top: -8, transform: 'translateX(-50%)', zIndex: 3, fontSize: '1.7rem', textShadow: '0 2px 0 #000', color: '#fff' }}>▼</div>
      <div style={{ width: size, height: size, borderRadius: '50%', border: '4px solid #f5b942', background: bg, boxShadow: '0 0 18px rgba(245,185,66,.5), inset 0 0 22px rgba(0,0,0,.45)', position: 'relative', transform: `rotate(${rot}deg)`, transition: anim ? `transform ${SPIN_MS}ms cubic-bezier(.12,.6,.1,1)` : 'none' }}>
        {slots.map((s, i) => (
          <div key={s.id} style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, transform: `rotate(${(i + 0.5) * per}deg)` }}>
            <div style={{ position: 'absolute', left: -32, top: -size / 2 + 12, width: 64, textAlign: 'center', lineHeight: 1.15, color: '#fff', textShadow: '0 1px 2px #000' }}>
              <div style={{ fontSize: n > 4 ? '1.5rem' : '1.9rem' }}>{s.icon}</div>
              <div style={{ fontSize: '.62rem', fontWeight: 'bold' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: 34, height: 34, margin: '-17px 0 0 -17px', borderRadius: '50%', background: '#1a1c26', border: '3px solid #f5b942', zIndex: 2 }} />
    </div>
  );
}

function RouletteModal() {
  const [wheel, setWheel] = useState('main');
  const [rot, setRot] = useState(0);
  const [anim, setAnim] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const rotRef = useRef(0);
  const info = spinInfo();
  const slots = wheel === 'main' ? SLOTS : JACKPOT_SLOTS;

  // 한 칸에 멈추도록 돌린다: 현재 각도에서 5바퀴 + (칸 중심이 위쪽 화살표에 오는 각도) ± 약간의 흔들림
  async function turnTo(list, idx) {
    const per = 360 / list.length, jitter = (Math.random() - 0.5) * per * 0.6;
    const target = Math.ceil(rotRef.current / 360) * 360 + 5 * 360 + (360 - (idx + 0.5) * per) + jitter;
    rotRef.current = target; setAnim(true); setRot(target);
    for (let k = 0; k < 6; k++) sfx('step', k * 500);
    await wait(SPIN_MS + 250);
  }
  async function go() {
    if (busy) return;
    const res = spin(); if (!res) return;
    setBusy(true); setMsgs([]);
    let cur = wheel; // 지금 보이는 바퀴 (이전 회전이 잭팟 바퀴로 끝났으면 일반 바퀴로 되돌린다)
    if (cur !== 'main') { setAnim(false); rotRef.current = 0; setRot(0); setWheel('main'); cur = 'main'; await wait(300); }
    for (const st of res.steps) {
      const list = st.wheel === 'main' ? SLOTS : JACKPOT_SLOTS;
      if (st.wheel === 'jackpot' && cur !== 'jackpot') { // 잭팟 바퀴로 교체
        sfx('fanfare'); await wait(500); setAnim(false); rotRef.current = 0; setRot(0); setWheel('jackpot'); cur = 'jackpot'; await wait(700);
      }
      await turnTo(list, st.slot);
      setMsgs(m => [...m, st.text]); sfx(st.wheel === 'jackpot' ? 'fanfare' : 'coin');
      await wait(700);
    }
    if (res.bonus) { setMsgs(m => [...m, `🎁 7일 연속 출석 보너스! ${res.bonus}`]); sfx('fanfare'); }
    setBusy(false); refresh();
  }

  const days = Array.from({ length: 7 }, (_, i) => i + 1);
  const btn = info.free ? <button className="btn orange full" style={{ padding: 14, fontSize: '1rem' }} disabled={busy} onClick={go}>🎡 돌리기 (오늘 무료)</button>
    : <button className="btn gold full" style={{ padding: 14 }} disabled={busy || !info.canExtra} onClick={go}>
      {info.extraLeft <= 0 ? '오늘 회전을 모두 사용했습니다 (내일 다시)' : `🎡 열쇠 ${EXTRA_COST}개로 추가 회전 (오늘 남은 ${info.extraLeft}회)`}
    </button>;
  return (
    <Modal id="roulette" width={460} title="🎡 일일 룰렛">
      <div className="strip" style={{ flexWrap: 'wrap', gap: 6 }}>
        <span>🗝️ 열쇠 <b style={{ color: '#70a1ff' }}>{fmt(S.hero.keys)}</b>개 · 🎫 강화권 <b style={{ color: 'var(--cyan)' }}>{fmt(S.hero.tickets || 0)}</b>장</span>
        <span style={{ color: 'var(--sub)', fontSize: '.75rem' }}>{info.free ? '오늘 무료 회전 가능!' : '무료 회전 완료 · 내일 다시'}</span>
      </div>
      <div style={{ display: 'flex', gap: 4, justifyContent: 'center', margin: '8px 0 2px' }}>
        {days.map(d => (
          <div key={d} style={{ width: 52, padding: '4px 0', textAlign: 'center', fontSize: '.68rem', border: `1px solid ${d <= info.streak ? 'var(--gold)' : '#2e3344'}`, background: d <= info.streak ? 'rgba(245,185,66,.18)' : '#0d0e14', color: d <= info.streak ? 'var(--gold)' : 'var(--sub)' }}>
            {d <= info.streak ? '✔' : d}일{d === 7 ? ' 🎁' : ''}
          </div>
        ))}
      </div>
      <div style={{ fontSize: '.7rem', color: 'var(--sub)', textAlign: 'center' }}>연속 출석 {info.streak}일 · 7일째 보너스: 🗝️30 + 🎫20 + 💎10</div>
      <div style={{ textAlign: 'center', fontSize: '.8rem', color: wheel === 'jackpot' ? 'var(--pink)' : 'var(--gold)', fontWeight: 'bold', marginTop: 8 }}>{wheel === 'jackpot' ? '🎰 잭팟 룰렛!' : '일일 룰렛'}</div>
      <Wheel key={wheel} slots={slots} rot={rot} anim={anim} />
      <div style={{ minHeight: 56, textAlign: 'center', fontSize: '.88rem', lineHeight: 1.7, margin: '4px 0 8px' }}>
        {msgs.map((m, i) => <div key={i} style={{ color: i === msgs.length - 1 && !busy ? 'var(--gold)' : 'var(--text)' }}>{m}</div>)}
      </div>
      {btn}
      <CloseBtn id="roulette" />
    </Modal>
  );
}
// 마을 화면 오른쪽 가장자리에 튀어나온 작은 바퀴. 무료 회전이 남았으면 빛나며 흔들린다.
export function RouletteTab() {
  const free = spinInfo().free, per = 360 / SLOTS.length;
  const bg = `conic-gradient(${SLOTS.map((s, i) => `${s.color} ${i * per}deg ${(i + 1) * per}deg`).join(',')})`;
  return (
    <button className={`roulette-tab${free ? ' free' : ''}`} aria-label="일일 룰렛" title="일일 룰렛" onClick={() => openModal('roulette')}>
      <span className="rt-wheel" style={{ background: bg }}><span className="rt-hub">🎡</span></span>
      {free && <span className="rt-badge">FREE</span>}
    </button>
  );
}

export const modals = { roulette: RouletteModal };
