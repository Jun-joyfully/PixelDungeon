// 튜토리얼. 처음 시작한 사람에게 단계별 안내(던전 → 전투 → 마을 → 상자 → 대장간 강화)를 보여 주고,
// 끝나면 기능(모달·화면)을 처음 열 때마다 짧은 팁 카드를 한 번씩 보여 준다.
// 진행은 S.tutorial = { step, seen: { 팁 id: true }, off: 팁 끔, mark: 단계 시작 때 강화 횟수 } 에 저장된다.
// 단계는 화면 상태(현재 화면·열린 모달·강화 횟수)를 보고 넘어가므로 게임 동작 코드에는 끼어들지 않는다.
import { S, save } from './core.js';
import { UI, isOpen, topModal, refresh } from './store.js';

// target: 이 단계에서 반짝일 버튼 이름(Scenes.jsx 의 tut 표시와 짝). done: 넘어갈 조건. ok: 조건 대신 누르는 버튼 글자
export const STEPS = [
  { target: 'dungeon', text: '마을 광장에 오신 걸 환영해요! 반짝이는 ⚔️ 던전 입장 버튼(또는 Enter)을 눌러 첫 전투를 시작해 보세요.', done: () => UI.scene === 'scene-battle' },
  { text: '전투는 자동(AUTO)으로 진행돼요. 아래 스킬 칸을 눌러 직접 쓸 수도 있고, 체력이 낮으면 🧪 물약을 마셔요. 몬스터를 쓰러뜨리면 골드와 열쇠를 얻어요.', done: () => isOpen('result') },
  { text: '승리하면 다음 층으로 계속 갈 수 있어요. 이번엔 🏠 마을로 돌아가 정비해 볼까요?', done: () => UI.scene === 'scene-menu' && !isOpen('result') },
  { target: 'chest', text: '모은 🗝️ 열쇠로 📦 소환 상자를 열면 새 검 · 방어구 · 스킬이 나와요. 상자를 열어 보세요.', done: () => isOpen('chest') },
  { tip: 'chest', text: '위에서 종류를 고르고 개봉 버튼을 눌러 보세요. 다 봤으면 창을 닫아요.', done: () => !isOpen('chest') && UI.scene === 'scene-menu' },
  { target: 'forge', text: '🔨 대장간에서는 골드로 장착한 장비를 강화해요. 들어가 보세요.', done: () => UI.scene === 'scene-forge' },
  { target: 'enhance', tip: 'scene-forge', text: '🔨 1회 강화 시도를 눌러 보세요. 실패해도 장비는 그대로이고, 다음 성공 확률이 조금씩 올라가요 (장인의 기운).', done: () => (S.achievements.enhances || 0) > S.tutorial.mark },
  { ok: '모험 시작!', text: '기본은 여기까지예요! 훈련소 · 스킬 · 룬 · 펫 같은 다른 기능은 처음 열 때 짧은 안내가 나와요. 즐거운 모험 되세요!' },
];
// 기능을 처음 열 때 한 번 보여 주는 팁. 키는 모달 id 또는 화면 id
export const TIPS = {
  stats: '💪 골드로 7가지 기본 스탯을 영구히 올려요. 강해질수록 비용도 올라가니 막히는 층이 생기면 들러 보세요.',
  chest: '📦 열쇠로 검 · 방어구 · 스킬을 뽑아요. 많이 열수록 상자 레벨이 올라 좋은 등급이 잘 나와요.',
  skills: '⚡ 스킬은 4개까지 장착해요. AUTO 면 전투에서 알아서 쓰고, 골드로 특수 옵션을 다시 뽑을 수 있어요.',
  codex: '📖 모은 장비 · 스킬 · 몬스터가 도감에 기록돼요. 수집 구간마다 보상을 받고, 각인으로 스탯도 올려요.',
  relics: '🏺 골드로 유물을 발굴하면 무작위 유물의 레벨이 올라 다양한 능력치가 영구히 붙어요.',
  runes: '💎 엘리트와 보스가 룬을 떨어뜨려요. 같은 단계 3개를 합성하면 한 단계 위 룬이 되고, 단계를 맞추면 세트 효과가 생겨요.',
  costumes: '🎭 골드로 의상 · 무기 오라 · 마법진을 사서 영웅을 꾸며요. 입은 코스튬은 스탯도 조금 올려 줘요.',
  pets: '🐾 열쇠 3개로 펫 알을 부화해요. 동행한 펫이 전투를 돕고, 무지개별 조각으로 각성시킬 수 있어요.',
  achievements: '🏆 처치 · 강화 · 수집 같은 기록을 달성하면 열쇠와 골드를 받아요. 빨간 ! 가 뜨면 받을 보상이 있어요.',
  raid: '👹 정해진 턴 안에 거대 보스에게 최대한 피해를 줘요. 무지개별 조각과 많은 골드를 얻는 곳이에요.',
  quests: '📋 매일 · 매주 바뀌는 임무예요. 완료하면 열쇠 · 강화권 · 조각을 받아요.',
  roulette: '🎡 하루 한 번 무료로 돌릴 수 있어요. 매일 출석하면 연속 보너스가 쌓여요.',
  speed: '⏩ 10층을 넘기면 2배속과 스킵(자동 연속 진행)을 고를 수 있어요.',
  'scene-character': '📜 장착 장비 · 룬 · 상세 스탯을 한눈에 보는 곳이에요.',
};

const DONE = STEPS.length;
// 새 게임 기본값은 core.js defaultState 에 같은 모양으로 있음 (튜토리얼 전 저장은 core.js load 가 안내 · 팁 없이 시작시킴)
const fresh = () => ({ step: 0, seen: {}, off: false, mark: 0 });

const T = () => (S.tutorial ||= fresh());
export const tutStep = () => T().step < DONE && UI.scene !== 'scene-title' ? STEPS[T().step] : null;
// 지금 반짝일 버튼 이름 (없으면 undefined)
export const tutTarget = () => tutStep()?.target;
// 지금 보여 줄 팁 { key, text } (안내 중이거나 이미 봤거나 꺼져 있으면 null). 맨 위 모달이 먼저, 없으면 현재 화면
export function tutTip() {
  const t = T(); if (t.step < DONE || t.off || UI.scene === 'scene-title') return null;
  const key = [topModal(), UI.scene].find((k) => k && TIPS[k]);
  return key && !t.seen[key] ? { key, text: TIPS[key] } : null;
}
// 다음 단계로 (지난 단계가 다룬 팁은 본 것으로)
export function tutNext() {
  const t = T(), cur = STEPS[t.step];
  if (cur?.tip) t.seen[cur.tip] = true;
  t.step++; t.mark = S.achievements.enhances || 0;
  save(); refresh();
}
// 렌더 뒤마다 부름: 지금 단계 조건이 채워졌으면 넘어감
export function tutCheck() { const s = tutStep(); if (s?.done && s.done()) tutNext(); }
export function tutSkip() { T().step = DONE; save(); refresh(); }
export function tutSeen(key) { T().seen[key] = true; save(); refresh(); }
export function tutRestart() { S.tutorial = fresh(); save(); }
