// 화면 상태 + React 구독. 게임 데이터(S)는 core.js 가 그대로 들고 있고,
// 무엇이든 바꾼 뒤 refresh() 를 부르면 App 전체가 다시 그려진다 (원본의 refreshAll 역할).
//
// 구조 요약:
//   - S  (core.js) : 저장되는 게임 데이터 (영웅, 장비, 골드, 스테이지 ...). save() 로 localStorage 에 기록.
//   - UI (이 파일)  : 저장 안 되는 화면 상태 (현재 화면, 열린 모달, 로그 ...). 새로고침하면 초기화.
//   - 둘 다 평범한 객체라 직접 값을 바꾼다. React 는 이 변경을 모르므로 바꾼 뒤 반드시 refresh() 호출.
import { useSyncExternalStore } from 'react';
import { S, stats } from './core.js';

export const UI = {
  scene: 'scene-title', // 현재 화면 id ('scene-title' · 'scene-menu' · 'scene-battle' ...)
  modals: [],          // [{ id, props }] 위에 쌓인 순서. 마지막 원소가 맨 위(ESC 로 먼저 닫힘)
  log: [],             // 전투 일지 [{ id, text, cls }]. cls 는 CSS 클래스(색상 등)
  banner: { text: '🔨 모루가 준비되었습니다. 강화를 시도해 보세요!', cls: '' }, // 대장간 상단 안내 문구. cls: 'success' | 'fail' | ''
  ticker: [],          // 대장간 기록 [{ id, color, tag, text }]. 최신이 앞(0번)
  sort: 'default',     // 스킬 목록 정렬 기준 (SortBar)
  questPeek: false,    // 전투 화면 미션 창이 열려 있는지
  query: '',           // 목록 검색어
  codexTab: 'swords',  // 도감 모달에서 선택된 탭
  chestType: 'sword',  // 상자 모달에서 선택된 종류 ('sword' | 'armor' | 'skill'). 저장 안 함
  pending: null,       // 스킬 교체 대기 중인 새 스킬 (actions.js startReplace). 스킬 모달 닫으면 취소
  runeBanner: '',      // 룬 모달 안내 문구 (합성 성공 메시지). 모달 열 때 비움
  forgeBusy: false,    // 강화 진행 중 잠금. true 면 강화·탭 전환 버튼 무시 (연타·중복 실행 방지)
  autoTimer: null,     // 자동 전투 다음 행동 setTimeout 핸들 (battle.js clearAuto 로 취소)
};

// ver: 상태 버전 번호. refresh() 마다 1 증가 → React 가 "값이 바뀌었다"고 판단하는 기준
// seq: 로그·기록 항목에 붙이는 고유 id (React key 용)
let ver = 0, seq = 0;
const subs = new Set(); // 구독 중인 React 컴포넌트들의 다시 그리기 콜백
export const nextId = () => ++seq;

// 상태를 바꾼 뒤 호출. 파생 값(최대 HP)을 맞춘 다음 구독자 전체에게 다시 그리라고 알린다.
export function refresh() {
  const st = stats(), h = S.hero;
  // 장비·룬 변경으로 최대 HP 가 줄면 현재 HP 가 최대치를 넘지 않게 자른다
  h.maxHp = st.maxHp; h.hp = Math.min(h.hp, st.maxHp);
  ver++;
  subs.forEach(f => f());
}
// 컴포넌트에서 useGame() 을 부르면 refresh() 때마다 그 컴포넌트가 다시 렌더링된다.
// useSyncExternalStore(구독함수, 현재값함수): 구독함수는 해제 함수를 돌려줘야 하고,
// 현재값(ver)이 이전과 다를 때만 React 가 다시 그린다.
export const useGame = () => useSyncExternalStore(cb => (subs.add(cb), () => subs.delete(cb)), () => ver);

// ----- 모달 -----
// 같은 id 모달이 이미 열려 있으면 새로 쌓지 않고 props 만 바꾼다 (중복 열림 방지)
export function openModal(id, props = {}) {
  const m = UI.modals.find(x => x.id === id);
  if (m) m.props = props; else UI.modals.push({ id, props });
  refresh();
}
export function closeModal(id) {
  UI.modals = UI.modals.filter(m => m.id !== id);
  if (id === 'skills') UI.pending = null; // 스킬 모달을 그냥 닫으면 교체 대기 취소
  refresh();
}
export const isOpen = (id) => UI.modals.some(m => m.id === id);
export const topModal = () => UI.modals[UI.modals.length - 1]?.id; // 맨 위 모달 id (없으면 undefined)

// ----- 전투 일지 · 대장간 배너 -----
// 전투 일지에 한 줄 추가. 메모리·렌더링 부담을 막으려고 최근 80줄만 유지
export function log(text, cls = '') {
  UI.log.push({ id: nextId(), text, cls });
  if (UI.log.length > 80) UI.log.shift();
  refresh();
}
export function setBanner(text, cls = '') { UI.banner = { text, cls }; refresh(); }
// 대장간 기록에 한 줄 추가 (최근 20개 유지).
// refresh() 를 부르지 않는다: 호출하는 쪽(actions.js)이 곧바로 setBanner·refresh 를 부르기 때문
export function ticker(color, tag, text) {
  UI.ticker.unshift({ id: nextId(), color, tag, text });
  UI.ticker.length = Math.min(UI.ticker.length, 20);
}
