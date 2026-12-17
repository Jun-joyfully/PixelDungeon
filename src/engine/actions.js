// 여러 화면에서 쓰는 행동들 (원본 game.js 화면 코드의 핸들러 이식)
// UI 컴포넌트의 버튼 onClick 이 부르는 얇은 층. 실제 공식·확률은 core.js 에 있고,
// 여기서는 core 함수 호출 → save() → refresh()/모달 열기/대장간 배너·기록 갱신을 묶는다.
import {
  S, save, fmt, rankOf, enhanceInfo, enhanceTry, isMaxed, enhanceStatus, doRankUp, doInfuseRainbow, buyTrain,
  openOne, addChestExp, ownedSkill, rollOption, REROLL_COST, FX, fxForgeTap, fxForgeSuccess, fxForgeFail,
} from './core.js';
import { UI, refresh, openModal, closeModal, setBanner, ticker } from './store.js';
import { switchScene, setStage, stageKind, wait } from './battle.js';
import { sfx } from './sfx.js';

// ----- 층 선택 -----
// 층 목록에 보여줄 이름 (종류 아이콘 + 최고층 표시). 검색(stageSearchGo)에도 쓰인다.
export function stageLabel(s) {
  const k = stageKind(s);
  const t = k === 'b50' ? `Stage ${s} 🔥 [50층 심연 대군주 보스!]` : k === 'boss' ? `Stage ${s} 👑 [보스전]` : k === 'elite' ? `Stage ${s} ⭐ [엘리트 정예 + 일반 룬]` : `Stage ${s} ⚔️ [일반 층]`;
  return t + (s === S.maxStage ? ' (최고층)' : '');
}
// 검색어(UI.query)로 층 이동. 1) 숫자만 뽑아 해금 범위면 그 층 2) 아니면 최고층부터 내려가며 번호·이름 부분 일치 3) 없으면 alert
export function stageSearchGo() {
  const q = UI.query.trim(); if (!q) return;
  const n = parseInt(q.replace(/\D/g, ''), 10);
  if (/\d/.test(q) && n >= 1 && n <= S.maxStage) return setStage(n);
  for (let s = S.maxStage; s >= 1; s--) if (String(s).includes(q) || stageLabel(s).toLowerCase().includes(q.toLowerCase())) return setStage(s);
  alert(`해금된 최고층(Stage ${S.maxStage}) 내에서 '${q}'에 해당하는 층을 찾지 못했습니다.`);
}

// ----- 훈련소 · 배속 -----
// train: 훈련 항목 k 를 n 회 구매 (골드 검사·저장은 core.buyTrain) / setSpeed: 배속 선택 모달에서 값 지정 후 모달 닫기
export function train(k, n) { buyTrain(k, n); refresh(); }
export function setSpeed(v) { S.battleSpeed = v; save(); closeModal('speed'); }

// ----- 상자: 50회 미만은 카드로, 이상은 요약으로 보여준다 -----
const CHEST_HEAD = { sword: '🗡️ 검 상자', armor: '🛡️ 방어구 상자', skill: '✨ 스킬 상자' };
// 상자 n 개 개봉. type: 'sword' | 'armor' | 'skill'. 열쇠 n 개 소모 (부족하면 alert 후 종료).
// 상자마다 상자 경험치 추가, 한 번이라도 레벨업하면 leveled=true 로 모달에 알림.
// 1개 → 'gacha' 모달, 2~49개 → 'multi' 모달(최고 등급 best 강조), 50개 이상 → 'multi' 요약(batch)
export function openChest(type, n) {
  if (S.hero.keys < n) return alert(`소환 열쇠가 부족합니다! (${fmt(n)}회 개봉 필요: 🗝️${fmt(n)}개 / 현재 보유: 🗝️${S.hero.keys}개)`);
  S.hero.keys -= n;
  let leveled = false;
  const head = CHEST_HEAD[type] || '상자';
  if (n < 50) {
    const res = [];
    for (let i = 0; i < n; i++) { res.push(openOne(type)); if (addChestExp()) leveled = true; }
    save();
    if (n === 1) return openModal('gacha', { head, r: res[0], leveled });
    const best = res.reduce((b, r) => (rankOf(r.grade) > rankOf(b.grade) ? r : b), res[0]);
    return openModal('multi', { head, n, res, best, leveled });
  }
  // 50회 이상 대량 오픈: 일괄 연산 후 요약만 (브라우저 렉 방지)
  const counts = { '일반': 0, '희귀': 0, '영웅': 0, '전설': 0, '신화': 0 }, highlights = [];
  let gold = 0, keys = 0;
  for (let i = 0; i < n; i++) {
    const r = openOne(type);
    counts[r.grade] = (counts[r.grade] || 0) + 1; gold += r.gold || 0; keys += r.keys || 0;
    // 하이라이트: 장비이거나 등급 순위 3 이상, 이름 중복 없이 최대 8개
    if ((r.tagType === 'equip' || rankOf(r.grade) >= 3) && highlights.length < 8 && !highlights.some(h => h.name === r.name)) highlights.push(r);
    if (addChestExp()) leveled = true;
  }
  save();
  openModal('multi', { head, n, counts, highlights, gold, keys, leveled, batch: true });
}

// ----- 스킬 장착 -----
// 장착 슬롯은 최대 4개 (S.hero.equippedSkills = 스킬 이름 배열, 순서 = 자동 전투 우선순위)
// equipSkill: 빈 슬롯이 있으면 뒤에 추가 / startReplace: 슬롯이 꽉 찼을 때 교체할 스킬을 UI.pending 에 두고 스킬 모달 열기
export function equipSkill(n) { const eq = S.hero.equippedSkills; if (eq.length < 4 && !eq.includes(n)) eq.push(n); save(); refresh(); }
export function startReplace(n) { UI.pending = n; openModal('skills'); }
// 대기 중인 스킬(UI.pending)을 슬롯 i 에 넣는다. 이미 다른 슬롯에 있으면 그 자리에서 빼고 옮김.
export function assignSlot(i) {
  const eq = S.hero.equippedSkills, n = UI.pending; if (!n) return;
  const j = eq.indexOf(n); if (j >= 0) eq.splice(j, 1);
  if (i < eq.length) eq[i] = n; else eq.push(n);
  UI.pending = null; save(); refresh();
}
// unequip: 슬롯 i 해제 / moveSlot: 슬롯 i 를 d(-1 위, +1 아래) 칸 이동 — 범위 밖이면 무시
export function unequip(i) { S.hero.equippedSkills.splice(i, 1); save(); refresh(); }
export function moveSlot(i, d) { const eq = S.hero.equippedSkills, j = i + d; if (j < 0 || j >= eq.length) return; [eq[i], eq[j]] = [eq[j], eq[i]]; save(); refresh(); }
// 스킬 특수 옵션 재조정. 비용은 등급별 REROLL_COST, 골드 부족 시 alert
export function doReroll(name) {
  const sk = ownedSkill(name), cost = REROLL_COST[sk.grade];
  if (S.hero.gold < cost) return alert(`골드가 부족합니다! (옵션 재조정 비용: ${fmt(cost)}G)`);
  S.hero.gold -= cost; S.achievements.goldSpent = (S.achievements.goldSpent || 0) + cost; sk.specialOption = rollOption(); save(); refresh();
}
// 🌈 무지개별 조각 2개로 S 이상 옵션 확정 재조정 (S 75% / SS 25%)
export const GUARANTEED_REROLL_SHARDS = 2;
export function doRerollGuaranteed(name) {
  const sk = ownedSkill(name);
  if ((S.hero.rainbowShards || 0) < GUARANTEED_REROLL_SHARDS) return alert(`무지개별 조각이 부족합니다! (필요: ${GUARANTEED_REROLL_SHARDS}개 / 보유: ${S.hero.rainbowShards || 0}개)`);
  S.hero.rainbowShards -= GUARANTEED_REROLL_SHARDS; sk.specialOption = rollOption('S'); save(); refresh();
}

// ----- 대장간 -----
const READY = '🔨 모루가 준비되었습니다. 강화를 시도해 보세요!';
// goForge: 대상(t: 'sword' | 'armor')을 정하고 대장간 화면으로 / forgeTab: 대장간 안에서 대상 전환 (강화 중엔 무시)
// 둘 다 기록(ticker)을 비우고 배너를 준비 문구로 되돌린다.
export function goForge(t = S.forgeTarget) { S.forgeTarget = t; save(); UI.ticker = []; setBanner(READY); switchScene('scene-forge'); }
export function forgeTab(t) { if (UI.forgeBusy) return; S.forgeTarget = t; save(); UI.ticker = []; setBanner(READY); }
// 망치 CSS 애니메이션 재시작(리플로우 트릭) + 망치질 이펙트
function hammerTap() { const hm = document.getElementById('forge-hammer'); hm.classList.remove('tap'); void hm.offsetWidth; hm.classList.add('tap'); fxForgeTap(); }
// 1회 강화. 최대 단계이거나 골드 부족이면 무시. UI.forgeBusy 로 잠근 채
// 망치질 3번(150ms 간격) 연출 → core.enhanceTry(성공 판정·비용 차감·저장) → 결과를 기록·배너·이펙트로 표시 → 잠금 해제
export async function forgeOnce() {
  if (UI.forgeBusy) return; const k = S.forgeTarget, e = S.hero[k], info = enhanceInfo(e);
  if (isMaxed(e) || (!S.hero.tickets && S.hero.gold < info.cost)) return;
  UI.forgeBusy = true; refresh();
  for (const t of ['🔨 땅!', '🔨 땅! 땅!', '🔥 땅! 땅! 땅!']) { setBanner(t, 'tapping'); hammerTap(); await wait(150); }
  const r = enhanceTry(k);
  if (r.ok) { ticker('var(--green)', '✨ [성공]', `${r.status} 달성! (${r.ticket ? '🎫 -1장' : '-' + fmt(r.cost) + 'G'})`); setBanner(`✨ 땅땅땅! 강화 성공! → ${r.status}`, 'success'); fxForgeSuccess(false); FX.shake('forge-altar', 180, 6); }
  else { ticker('var(--red)', '💥 [실패]', `단계 유지 · 보정 +${r.gain}% (누적 +${r.pity}%)`); setBanner(`💥 깡... 강화 실패! (장인의 기운 +${r.gain}% 누적)`, 'fail'); fxForgeFail(false); FX.shake('forge-altar', 140, 4); }
  UI.forgeBusy = false; refresh();
}
// 연속 강화: 최대 60회, 최대 단계 도달 또는 골드 부족 시 중단. 회차마다 짧은 연출(95ms + 75ms).
// 끝나면 총 시도/성공 수를 배너에 표시.
export async function forgeAuto() {
  if (UI.forgeBusy) return; const k = S.forgeTarget; let n = 0, ok = 0;
  UI.forgeBusy = true; refresh();
  while (n < 60) {
    const e = S.hero[k]; if (isMaxed(e) || (!S.hero.tickets && S.hero.gold < enhanceInfo(e).cost)) break;
    n++; setBanner(`🔨 연속 단조 중... (${n}회차) 땅! 땅! 땅!`, 'tapping'); hammerTap(); await wait(95);
    const r = enhanceTry(k);
    if (r.ok) { ok++; ticker('var(--green)', `✨ [${n}회 성공]`, `→ ${r.status}`); setBanner(`✨ [${n}회차] 성공! → ${r.status}`, 'success'); fxForgeSuccess(true); }
    else { ticker('var(--red)', `💥 [${n}회 실패]`, `보정 +${r.gain}% (누적 +${r.pity}%)`); setBanner(`💥 [${n}회차] 실패! (보정 +${r.pity}%)`, 'fail'); fxForgeFail(true); }
    await wait(75);
  }
  UI.forgeBusy = false;
  setBanner(`🏁 연속 단조 완료: 총 ${n}회 시도 / ${ok}회 성공 (${enhanceStatus(S.hero[k])})`, ok ? 'success' : 'fail');
}
// 등급 승급 / 무지개별 각성. 조건 검사와 실제 변경은 core(doRankUp · doInfuseRainbow), 실패하면 아무것도 안 함.
// 성공 시 팡파레 + 기록 + 배너 + 이펙트만 담당.
export function forgeRankUp(kind) {
  if (!doRankUp(kind)) return;
  sfx('fanfare');
  ticker('var(--gold)', '👑 [무료 승급 성공]', `${S.hero[kind].grade} 등급 [${S.hero[kind].name}] 탄생!`);
  setBanner(`👑 축하합니다! ${kind === 'sword' ? '검' : '방어구'}이 상위 등급으로 무료 승급되었습니다!`, 'success');
  fxForgeSuccess(true);
}
export function forgeRainbow(kind) {
  if (!doInfuseRainbow(kind)) return;
  sfx('fanfare');
  ticker('var(--pink)', '🌟 [무지개별 완성]', '신화 장비의 궁극 각성이 활성화되었습니다!');
  setBanner('🌟 축하합니다! 큰 무지개별 초월 각성이 완성되었습니다!', 'success');
  fxForgeSuccess(true);
}
