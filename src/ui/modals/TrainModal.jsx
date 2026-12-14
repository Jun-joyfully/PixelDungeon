// 💪 영웅 훈련소 (원본 statsHtml)
import { S, stats, fmt, TRAIN, trainCost } from '../../engine/core.js';
import { train } from '../../engine/actions.js';
import { Modal, CloseBtn } from '../common.jsx';

// 훈련 항목 t 의 "현재 값" 문구. 괄호 안은 훈련 레벨로 얻은 몫 (표시용 계산).
function trainValue(t, st) {
  const lv = S.hero.statLevels[t.key];
  return {
    atk: `총 공격력 ${fmt(st.atk)} (+${lv * 13})`, def: `총 방어력 ${fmt(st.def)} (+${lv * 13})`, maxHp: `최대 체력 ${fmt(st.maxHp)} (+${lv * 75})`,
    critRate: `${st.critRate.toFixed(1)}% (기본 20% + ${(lv * 1.5).toFixed(1)}%)`, critDmg: `${st.critDmg}% (기본 150% + ${lv * 8}%)`,
    bossDmg: `+${st.bossDmg}% (훈련 Lv.${lv}/1000)`, dropRate: `+${st.dropRate}% (훈련 Lv.${lv}/50)`,
  }[t.key];
}

// 훈련소 모달(id 'stats', CoreModals 의 modals 표에 등록): TRAIN 항목마다 +1 / +5 / MAX 버튼.
// actions.js train(key, 횟수) 를 부른다. MAX 는 9999회를 요청한다 (실제 횟수 제한은 buyTrain 쪽).
export default function TrainModal() {
  const st = stats(), g = S.hero.gold;
  return (
    <Modal id="stats" width={580} title="💪 영웅 훈련소 (골드 스탯 강화)">
      <div className="strip"><span>보유 골드: <b style={{ color: 'var(--gold)' }}>{fmt(g)}G</b></span><small style={{ color: 'var(--sub)' }}>+1 / +5 / MAX(보유 골드 최대치)</small></div>
      <div className="mlist">
        {TRAIN.map(t => {
          const lv = S.hero.statLevels[t.key], maxed = t.max && lv >= t.max, c = trainCost(t, lv), dis = !!maxed || g < c;
          return (
            <div className="mrow" key={t.key}>
              <div className="l">
                <b>{t.icon} {t.label} <span style={{ color: 'var(--cyan)' }}>Lv.{lv}{t.max ? '/' + t.max : ''}</span></b>
                <span style={{ color: 'var(--green)' }}>현재: {trainValue(t, st)}</span>
                <span style={{ color: 'var(--gold)' }}>{maxed ? '최대 레벨 도달 (MAX)' : `다음 강화 비용: ${fmt(c)}G (+${t.inc}${t.unit})`}</span>
              </div>
              <div className="bts">
                <button className="btn mini orange" disabled={dis} onClick={() => train(t.key, 1)}>+1</button>
                <button className="btn mini gold" disabled={dis} onClick={() => train(t.key, 5)}>+5</button>
                <button className="btn mini cyan" disabled={dis} onClick={() => train(t.key, 9999)}>MAX</button>
              </div>
            </div>
          );
        })}
      </div>
      <CloseBtn id="stats" />
    </Modal>
  );
}
