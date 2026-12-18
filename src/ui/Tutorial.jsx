// 튜토리얼 카드: 화면 위쪽(상단 바 아래)에 떠 있는 안내 말풍선 (모달보다 위). 단계 안내 중이면 단계 글 + 건너뛰기,
// 안내가 끝났으면 기능을 처음 열었을 때의 팁 + 알겠어요. 단계 조건은 그릴 때마다 확인해 넘긴다.
// 가리키는 버튼이 바뀌면 그 버튼을 화면 가운데로 스크롤 (모바일에선 버튼이 화면 밖 아래에 있기 쉬움).
import { useEffect } from 'react';
import { STEPS, tutStep, tutTip, tutTarget, tutNext, tutCheck, tutSkip, tutSeen } from '../engine/tutorial.js';
import { UI } from '../engine/store.js';
import { S } from '../engine/core.js';

export default function Tutorial() {
  useEffect(tutCheck);
  const target = tutTarget();
  // 잠깐 뒤에: 화면이 바뀔 때 App 이 맨 위로 되돌리는 스크롤(부모 effect 라 이것보다 늦게 돎)을 지난 다음
  useEffect(() => {
    if (!target) return;
    const id = setTimeout(() => document.querySelector('.tut-glow')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 120);
    return () => clearTimeout(id);
  }, [target, UI.scene]);
  const step = tutStep(), tip = !step && tutTip();
  if (!step && !tip) return null;
  return (
    <div className="tut-card" role="status">
      <div className="tut-head">
        <span>{step ? `📘 튜토리얼 ${S.tutorial.step + 1} / ${STEPS.length}` : '💡 처음 오셨네요'}</span>
        {step ? (step.ok ? <button className="btn mini orange" onClick={tutNext}>{step.ok}</button> : <button className="btn mini" onClick={tutSkip}>건너뛰기</button>)
          : <button className="btn mini cyan" onClick={() => tutSeen(tip.key)}>알겠어요</button>}
      </div>
      <div className="tut-text">{step ? step.text : tip.text}</div>
    </div>
  );
}
