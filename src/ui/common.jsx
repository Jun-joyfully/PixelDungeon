// 화면 공용 조각: 등급 색/태그, 캔버스 아이콘, 모달 틀
import { useEffect, useRef } from 'react';
import { GRADE_COLOR, GRADE_CLASS, EQUIP, RUNE_TIERS, RUNE_SETS, runeSetTier, optText, fmt, drawItemIcon } from '../engine/core.js';
import { closeModal } from '../engine/store.js';

// gcol: 등급 → 글자색 (모르는 등급은 회색)
// GradeTag: 등급 배지. text 를 안 주면 등급 이름을 그대로 표시
// OptPill: 스킬 특수 옵션 한 줄 배지 (o.rank 가 CSS 클래스). 옵션이 없으면 아무것도 안 그림
// swordTitle / armorTitle: "등급별 칭호 (아이템 이름)" 형식의 장비 표시 이름
export const gcol = (g) => GRADE_COLOR[g] || '#b2bec3';
export const GradeTag = ({ g, text = g }) => <span className={`tag ${GRADE_CLASS[g] || 'common'}`}>{text}</span>;
export const OptPill = ({ o }) => (o ? <span className={`opt ${o.rank}`}>{optText(o)}</span> : null);
export const swordTitle = (e) => `${EQUIP[e.grade].sTitle} (${e.name})`;
export const armorTitle = (e) => `${EQUIP[e.grade].aTitle} (${e.name})`;

// 캔버스에 그리는 함수: deps 를 주면 그 값이 바뀔 때만, 안 주면 매 렌더 다시 그린다
export function Canvas({ draw, deps, ...rest }) {
  const ref = useRef(null);
  // draw 가 함수를 돌려주면(애니메이션 등) 화면에서 빠질 때 정리 함수로 부른다
  useEffect(() => { const r = ref.current && draw(ref.current); return typeof r === 'function' ? r : undefined; }, deps);
  return <canvas ref={ref} {...rest} />;
}
// 장비 아이콘 캔버스. 종류·등급·이름이 바뀔 때만 다시 그린다.
export const ItemIcon = ({ kind, grade, name, ...rest }) => <Canvas draw={cv => drawItemIcon(cv, kind, grade, name)} deps={[kind, grade, name]} {...rest} />;

// 룬 등급 배지와 3종 세트 목록 (캐릭터 화면 · 룬 합성소 공용)
// TierBadge: 룬 등급 i 의 배지. 4 이상(최상위 등급)은 무지개 글자
// SetRows: runeSetTier() 가 돌려준 현재 세트 단계 T 이하의 줄을 '활성'으로 표시 (세트 효과는 누적)
export const TierBadge = ({ i }) => (i >= 4
  ? <span className="rainbow-text">{RUNE_TIERS[i].badge}</span>
  : <span style={{ color: RUNE_TIERS[i].color }}>{RUNE_TIERS[i].badge}</span>);
export function SetRows() {
  const T = runeSetTier();
  return RUNE_SETS.map((s, i) => (
    <div key={i} className={`set-row${i <= T ? ' on' : ''}${i >= 4 ? ' myth' : ''}`}>
      {i >= 4 ? <span className="rainbow-text">{s.label}</span> : s.label} : HP+{fmt(s.hp)} / 공+{fmt(s.atk)} / 방+{fmt(s.def)}{s.fin ? ` / 최종피해+${s.fin}%` : ''} <b>({i <= T ? '활성!' : '미완성'})</b>
    </div>
  ));
}

// 모달 틀: 바깥 클릭·X·닫기 버튼으로 닫힘 (result 는 바깥 클릭으로 안 닫힘)
// props: id(closeModal 에 넘길 모달 id), width(최대 폭), title, noX(X 버튼 숨김), children(본문)
// e.target === e.currentTarget: 어두운 배경 자체를 눌렀을 때만 닫고, 안쪽 프레임 클릭은 무시
// CloseBtn: 모달 하단의 전체 폭 닫기 버튼
export function Modal({ id, width, title, noX, children }) {
  return (
    <div className="modal open" onClick={e => { if (e.target === e.currentTarget && id !== 'result' && id !== 'event') closeModal(id); }}>
      <div className="mframe" style={{ maxWidth: width }}>
        <div className="mtitle"><span>{title}</span>{!noX && <button className="btn mini" onClick={() => closeModal(id)}>X</button>}</div>
        {children}
      </div>
    </div>
  );
}
export const CloseBtn = ({ id, label = '닫기 [ESC]', cls = '' }) => <button className={`btn full ${cls}`} onClick={() => closeModal(id)}>{label}</button>;
