// 층 사이 랜덤 이벤트 선택 창 (id 'event'). 선택지 버튼 + (스킵 모드면) 5초 카운트다운.
// 닫기 버튼은 없다: 고르거나, 스킵 모드에서 시간이 다 되면 기본 선택(★)으로 처리된다. Enter/ESC = 기본 선택, 1·2 = 번호 선택 (App.jsx onKey).
import { useEffect, useState } from 'react';
import { Modal } from '../common.jsx';
import { chooseEvent, EVT } from '../../engine/events.js';

function EventModal({ ev, deadline }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!deadline) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [deadline]);
  const left = deadline ? Math.max(0, deadline - now) : 0;
  return (
    <Modal id="event" width={460} title={`${ev.icon} ${ev.name}`} noX>
      <div style={{ fontSize: '.9rem', lineHeight: 1.6, margin: '6px 0 14px', minHeight: 54 }}>{ev.desc}</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {ev.choices.map((label, i) => (
          <button key={i} className={`btn ${i === ev.def ? 'orange' : ''}`} style={{ flex: 1, minWidth: 150, padding: '12px 10px' }} onClick={() => chooseEvent(i)}>
            {i === ev.def ? '★ ' : ''}{label} [{i + 1}]
          </button>
        ))}
      </div>
      {deadline > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ height: 6, background: '#0d0e14', border: '1px solid #2e3344' }}><div style={{ height: '100%', width: (left / (EVT.skipSeconds * 1000) * 100) + '%', background: 'var(--orange, #ff7924)' }} /></div>
          <div style={{ fontSize: '.78rem', color: 'var(--sub)', marginTop: 4, textAlign: 'center' }}>⏳ {Math.ceil(left / 1000)}초 뒤 자동 선택: {ev.choices[ev.def]}</div>
        </div>
      )}
    </Modal>
  );
}
export const modals = { event: EventModal };
