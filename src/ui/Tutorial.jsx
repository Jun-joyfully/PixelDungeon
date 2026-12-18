// 튜토리얼 카드: 화면 위쪽(상단 바 아래)에 떠 있는 안내 말풍선 (모달보다 위). 단계 안내 중이면 단계 글 + 건너뛰기,
// 안내가 끝났으면 기능을 처음 열었을 때의 팁 + 알겠어요. 단계 조건은 그릴 때마다 확인해 넘긴다.
import { useEffect } from 'react';
import { STEPS, tutStep, tutTip, tutNext, tutCheck, tutSkip, tutSeen } from '../engine/tutorial.js';
import { S } from '../engine/core.js';

export default function Tutorial() {
  useEffect(tutCheck);
  const step = tutStep(), tip = !step && tutTip();
  if (!step && !tip) return null;
  return (
    <div className="tut-card" role="status">
      <div className="tut-head">{step ? `📘 튜토리얼 ${S.tutorial.step + 1} / ${STEPS.length}` : '💡 처음 오셨네요'}</div>
      <div className="tut-text">{step ? step.text : tip.text}</div>
      <div className="tut-btns">
        {step ? <>
          {step.ok && <button className="btn mini orange" onClick={tutNext}>{step.ok}</button>}
          {!step.ok && <button className="btn mini" onClick={tutSkip}>건너뛰기</button>}
        </> : <button className="btn mini cyan" onClick={() => tutSeen(tip.key)}>알겠어요</button>}
      </div>
    </div>
  );
}
