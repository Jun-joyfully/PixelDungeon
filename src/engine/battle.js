// 전투 진행 (원본 game.js "===== 전투 =====" 이식). 공식은 core.js, 화면 텍스트는 store 로.
// 캐릭터 돌진/피격/데미지 숫자처럼 짧은 연출만 id 로 DOM 을 직접 다룬다.
//
// 흐름 요약:
//   startBattle / startRaidBattle → (플레이어 행동) playerAttack · playerSkill · playerPotion
//   → afterPlayer (펫 지원 판정) → later(enemyTurn) → 다시 플레이어 턴 ... → victory / defeat / raidTimeOver
//   → showResult 로 결과 모달. 스킵 모드는 skipResolve 가 같은 공식으로 한 번에 계산하고, 이기면 결과창 없이 다음 층을 자동 시작한다.
// 게임 데이터(S)를 바꾼 뒤에는 refresh() 로 화면 갱신, 보상·진행이 확정되면 save() 로 저장.
import {
  S, save, stats, makeMonster, basicAttack, castSkill, heroTaken, ownedSkill, unlockCodex, grantRunes, withHpDelta,
  fmt, FX, PET_BY_ID, RAID_BOSSES, raidGold, petAwaken, drawBattleBackdrop, drawMonster, monsterAnim,
  fxHeroSlash, fxSkill, fxSkillCast, fxSkillHit, SKILL_MOTION, skillReleaseMs, fxPotion, fxEnemyHit, fxBossBreath, fxVictory, fxHeroDeath, fxRunIn,
} from './core.js';
import { UI, refresh, log, openModal, closeModal } from './store.js';
import { PD } from './pd.js';
import { sfx } from './sfx.js';
import { bgmForScene } from './bgm.js';
import { rollEvent, openEvent, eventWin, eventFled, clearEventPending, cancelEvent } from './events.js';

const $ = (id) => document.getElementById(id); // 연출용 DOM 요소를 id 로 바로 집는 짧은 도우미
// heroes: 화면별 영웅 스프라이트 제어 객체. play('attack'|'hit'|'skill'|'run'|'guard'|'death'|'drink', opts) · idle() 로 애니메이션 전환
export const heroes = { menu: null, char: null, battle: null }; // HeroView 는 각 화면이 마운트될 때 채운다

// 층 종류 판정. 우선순위: 50의 배수 = 심연 대군주(b50) > 10의 배수 = 보스 > 5의 배수 = 엘리트 > 일반
export const stageKind = (s) => (s % 50 === 0 ? 'b50' : s % 10 === 0 ? 'boss' : s % 5 === 0 ? 'elite' : 'normal');
// 2배속·스킵은 10층 보스를 잡아 최고층이 11 이상이 되면 해금
export const speedUnlocked = () => S.maxStage > 10;
// 행동 사이 대기 시간(ms): 스킵 10 / 2배속 240 / 1배속 480
const actionDelay = () => (S.battleSpeed === 'skip' ? 10 : S.battleSpeed === 2 ? 240 : 480);
// 히트스톱(타격 순간 정지) 길이: 2배속이면 35ms 로 줄여 템포 유지
const hs = (ms) => (S.battleSpeed === 2 ? 35 : ms);
// await wait(ms) 로 쓰는 Promise 지연 (대장간 망치질 연출에서도 사용)
export const wait = (ms) => new Promise(r => setTimeout(r, ms));

// 전투 세션 번호: 귀환/재입장 시 올라가며, 이전 전투의 예약 타이머·await 후속 처리를 무효화한다.
let battleSeq = 0;
// later: setTimeout 과 같지만 예약 시점의 전투가 아직 진행 중일 때만 fn 실행 (귀환 후 유령 턴 방지)
const later = (fn, ms) => { const id = battleSeq; setTimeout(() => { if (id === battleSeq) fn(); }, ms); };
// clearAuto: 예약된 자동 전투 행동 취소 / scheduleAuto: 자동 전투가 켜져 있으면 actionDelay 뒤 runAuto 예약 (스킵 모드 제외)
export function clearAuto() { if (UI.autoTimer) clearTimeout(UI.autoTimer); UI.autoTimer = null; }
function scheduleAuto() { clearAuto(); if (!S.hero.autoCast || S.battleSpeed === 'skip') return; UI.autoTimer = setTimeout(() => { UI.autoTimer = null; runAuto(); }, actionDelay()); }

// ----- 장면 -----
// 화면 전환. 전투 화면을 떠나면 자동 전투 취소 + 전투 종료 처리 + 영웅 대기 자세. UI.scene 변경 후 refresh().
// 배경음악도 화면에 맞게 바꾼다 (전투는 S.battle.monster 가 정해진 뒤 불리므로 보스 여부를 알 수 있다).
export function switchScene(id) {
  if (id !== 'scene-battle') {
    clearAuto();
    S.battle.inBattle = false;
    heroes.battle?.idle();
  }
  bgmForScene(id);
  UI.scene = id;
  refresh();
}
// 도전할 층 선택. 1 ~ 최고층 범위로 자르고 반복 파밍 표시 초기화 후 save() · refresh()
export function setStage(s) { S.stage = Math.max(1, Math.min(S.maxStage, s)); S.repeatStage = null; save(); refresh(); }

// ----- 연출 -----
// 떠오르는 데미지/회복 숫자. onHero=true 면 영웅 머리 위, false 면 적 머리 위. 0.85초 뒤 DOM 에서 제거.
// 전투 화면이 없으면(요소 없음) 조용히 무시 — 모드 API(PD.floatText)에서도 호출된다.
export function floatText(text, onHero, color) {
  const v = $('battle-viewport'), a = $(onHero ? 'hero-actor' : 'enemy-actor'); if (!v || !a) return;
  const vr = v.getBoundingClientRect(), r = a.getBoundingClientRect();
  const d = document.createElement('div'); d.className = 'float-dmg'; d.textContent = text; d.style.color = color;
  d.style.left = (r.left + r.width / 2 - vr.left) + 'px'; d.style.top = Math.max(10, r.top - vr.top - 10) + 'px';
  $('float-layer').appendChild(d); setTimeout(() => d.remove(), 850);
}
// CSS 애니메이션 재시작: 클래스 제거 → offsetWidth 읽어 강제 리플로우 → 다시 추가 (연타 시에도 처음부터 재생)
function restartAnim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
// 돌진 연출. heroSide=true 면 영웅이 적에게, false 면 적이 영웅에게. 110ms 뒤 맞는 쪽 흔들림(hurt).
// 스프라이트 몬스터(core MON_SPRITES)는 공격·피격 동작도 같이 재생한다 (죽는 중이면 무시됨).
function lunge(heroSide) {
  const a = $(heroSide ? 'hero-actor' : 'enemy-actor'), t = $(heroSide ? 'enemy-actor' : 'hero-actor');
  restartAnim(a, heroSide ? 'lunge-r' : 'lunge-l');
  if (heroSide) heroes.battle.play('attack'); else monsterAnim($('monster-battle-canvas'), 'attack');
  setTimeout(() => {
    restartAnim(t, 'hurt');
    if (heroSide) monsterAnim($('monster-battle-canvas'), 'hit');
    else if (S.battle.inBattle) heroes.battle.play('hit');
  }, 110);
}
// 전투 화면 준비: 배경·몬스터·영웅 상태 리셋
function stageArena(bgStage, mon) {
  const ea = $('enemy-actor'), ha = $('hero-actor');
  ea.classList.toggle('boss', mon.isBoss); ea.classList.remove('dead'); ea.style.opacity = '';
  ha.classList.remove('dead', 'hurt'); ha.style.opacity = '';
  drawBattleBackdrop($('battle-bg'), bgStage);
  drawMonster($('monster-battle-canvas'), mon.type, mon.isBoss, true, mon.sprite);
  heroes.battle.idle();
}
// 새 전투 시작 공통 준비: 세션 번호 증가(이전 전투 타이머 무효화), 이펙트 정리, HP 가득·쿨다운 초기화, 로그 비움
function resetHeroForBattle() {
  battleSeq++; clearAuto(); FX.clearAll();
  const h = S.hero; h.hp = stats().maxHp; h.potionCooldown = 0; h.skills.forEach(s => s.cooldown = 0);
  UI.log = [];
}

// 현재 S.stage 의 일반 전투 시작. 최고층보다 낮은 층이면 반복 파밍(골드 80%)으로 표시.
// 몬스터 생성 → 모드 이벤트 'battleStart' → 도감 해금 → save() → 전투 화면 전환 → 입장 연출 → 자동 전투 예약.
// evMon: 이벤트 몬스터(events.js)를 넘기면 그 몬스터와 싸운다 (층·반복 표시·도감은 건드리지 않는다). 클릭 이벤트 객체가 와도 무시.
export function startBattle(evMon) {
  const ev = evMon && evMon.isEventMon ? evMon : null;
  if (!ev) cancelEvent();
  resetHeroForBattle();
  if (!ev) { clearEventPending(); S.repeatStage = S.stage < S.maxStage ? S.stage : null; }
  const mon = ev || makeMonster(S.stage);
  PD.emit('battleStart', { monster: mon, stage: S.stage });
  S.battle = { inBattle: true, isRaid: false, raidTurnsLeft: 0, monster: mon, turn: 1, isPlayerTurn: true };
  if (!ev) { unlockCodex('monsters', mon.type); if (mon.isElite) unlockCodex('monsters', 'elite'); }
  save();
  switchScene('scene-battle');
  stageArena(S.stage, mon);
  // 등장 연출: 왼쪽에서 달려 들어옴
  const ha = $('hero-actor');
  if (S.battleSpeed === 'skip') { ha.style.transition = 'none'; ha.style.transform = ''; }
  else {
    ha.style.transition = 'none'; ha.style.transform = 'translateX(-120px)';
    heroes.battle.play('run', { loop: true });
    // run 애니메이션(20fps × 8프레임 = 0.4초)을 2바퀴(0.8초) 돌며 부드럽게(linear) 이동: 계단식 이동이 걸음과 어긋나 절뚝여 보이던 문제 수정
    [0, 200, 400, 600].forEach(ms => sfx('step', ms)); // 츠츠츳: 반 주기(발 디딤)마다 발소리
    requestAnimationFrame(() => { ha.style.transition = 'transform .8s linear'; ha.style.transform = ''; });
    setTimeout(() => { if (S.battle.inBattle) { heroes.battle.idle(); fxRunIn(); } ha.style.transition = ''; }, 820);
  }
  const m = Math.floor(S.stage / 50); // 심연 각성 단계: 50층마다 1단계
  if (ev) log(`🎲 [이벤트 전투] ${mon.name} 출현!${mon.turnsLeft ? ` (${mon.turnsLeft}턴 안에 처치하세요)` : ''}`, 'info');
  else log(`⚔️ Stage ${S.stage} 입장! 전방에 [${mon.name}] 출현!${S.stage >= 50 ? ` [🔥 심연 각성 ${m}단계]` : ''}${S.repeatStage ? ' [🔁 반복 파밍 모드: 골드 보상 80%]' : ''}`, 'info');
  // 첫 자동 행동은 최소 850ms 뒤: 입장 달리기 연출(약 0.82초)이 끝난 다음 공격하도록
  if (S.battleSpeed === 'skip') scheduleSkip();
  else if (S.hero.autoCast) { clearAuto(); UI.autoTimer = setTimeout(() => { UI.autoTimer = null; runAuto(); }, Math.max(850, actionDelay())); }
}

// 차원 레이드 시작. bossId: RAID_BOSSES 의 id. 소환 열쇠(keyReq)를 소모하고 15턴 제한 전투를 연다.
// 열쇠 부족이면 alert 만 띄우고 끝. 레이드 몬스터는 makeMonster 대신 보스 데이터로 직접 만든다 (배경은 50층 것).
export function startRaidBattle(bossId) {
  const b = RAID_BOSSES.find(x => x.id === bossId);
  if (S.hero.keys < b.keyReq) return alert(`소환 열쇠가 부족합니다! (필요: 🗝️${b.keyReq}개 / 현재 보유: 🗝️${S.hero.keys}개)`);
  S.hero.keys -= b.keyReq;
  closeModal('raid');
  resetHeroForBattle();
  S.repeatStage = null;
  const mon = {
    name: `[차원 레이드] ${b.name}`, icon: b.icon, type: 'raid_' + b.id, isBoss: true, isRaid: true, raidId: b.id,
    hp: b.hp, maxHp: b.hp, atk: b.atk, def: b.def, gold: raidGold(b), shardRew: b.shardRew, petRew: b.petRew,
    bossWeapon: `${b.name}의 유물`, bossArmor: `${b.name}의 각인`,
  };
  S.battle = { inBattle: true, isRaid: true, raidTurnsLeft: 15, monster: mon, turn: 1, isPlayerTurn: true };
  save();
  switchScene('scene-battle');
  const ha = $('hero-actor'); ha.style.transform = '';
  stageArena(50, mon);
  log(`🚨 [차원 레이드 경보] ${b.name}이(가) 차원의 문을 열고 강림했습니다! 15턴 내로 격파해야 합니다!`, 'enemy');
  if (S.battleSpeed === 'skip') scheduleSkip();
  else if (S.hero.autoCast) scheduleAuto();
}

// 자동 전투 on/off. 전투 중 내 턴이면 즉시 예약, 끄면 예약 취소. save() · refresh()
export function toggleAuto() {
  S.hero.autoCast = !S.hero.autoCast; save();
  if (S.battle.inBattle) { if (S.hero.autoCast && S.battle.isPlayerTurn) scheduleAuto(); else if (!S.hero.autoCast) clearAuto(); }
  refresh();
}
// 배속 순환: 1 → 2 → 'skip' → 1. 스킵으로 바뀌면 진행 중인 전투를 바로 결판 예약, 아니면 내 턴일 때 자동 전투 다시 예약
export function cycleSpeed() {
  S.battleSpeed = S.battleSpeed === 1 ? 2 : S.battleSpeed === 2 ? 'skip' : 1; save();
  if (S.battleSpeed === 'skip') { if (S.battle.inBattle) scheduleSkip(); else clearAuto(); }
  else if (S.battle.isPlayerTurn) scheduleAuto();
  refresh();
}
// 스킵 모드: 전장을 0.3초 보여 준 뒤 skipResolve 로 한 번에 결판. 이기면 victory 가 자동으로 다음 층을 시작하므로
// 사용자가 멈출 때까지(또는 패배·레이드 결과창이 뜰 때까지) 층이 계속 올라간다.
function scheduleSkip() { clearAuto(); const id = battleSeq; UI.autoTimer = setTimeout(() => { UI.autoTimer = null; if (id === battleSeq) skipResolve(); }, 300); }
// '스킵 멈추기' 버튼: 1배속으로 돌려 진행 중인 전투는 일반 자동 전투로 이어가고, 층 사이였다면 결과창이 뜬다
export function stopSkip() {
  S.battleSpeed = 1; save(); clearAuto();
  if (S.battle.inBattle && S.battle.isPlayerTurn) scheduleAuto();
  refresh();
}
// '마을로 돌아가기' 버튼 (스킵 중 전용, 확인창 없음): 진행 중인 예약을 모두 끊고 마을로. 이미 깬 층은 저장돼 있다.
export function skipHome() {
  battleSeq++; clearAuto(); closeModal('result');
  S.battle.inBattle = false; S.hero.hp = stats().maxHp;
  FX.clearAll(); heroes.battle?.idle(); switchScene('scene-menu');
}
// 전투 포기 후 마을로 귀환 (확인창). 패널티 없음, HP 회복. battleSeq 증가로 진행 중인 턴 처리 무효화.
export function retreat() {
  if (!confirm('전투를 중단하고 마을 광장으로 귀환하시겠습니까?')) return;
  S.battle.inBattle = false; battleSeq++; clearAuto(); heroes.battle?.idle(); S.hero.hp = stats().maxHp; FX.clearAll(); switchScene('scene-menu');
}
// 최고층으로 바로 도전
export function nextFloor() { S.stage = S.maxStage; S.repeatStage = null; save(); startBattle(); }

// 자동 전투 AI: HP 45% 이하 + 물약 사용 가능 → 물약, 아니면 장착 순서상 첫 쿨다운 0 스킬, 없으면 기본 공격
function runAuto() {
  if (!S.battle.inBattle || !S.battle.isPlayerTurn || !S.hero.autoCast || S.battleSpeed === 'skip') return;
  const h = S.hero, st = stats();
  if (h.hp <= st.maxHp * 0.45 && h.potionCooldown <= 0) return playerPotion();
  const i = h.equippedSkills.findIndex(n => ownedSkill(n)?.cooldown === 0);
  if (i >= 0) return playerSkill(i);
  playerAttack();
}
// 플레이어 행동 시작 잠금. 내 턴이 아니면 false (버튼 연타 방지). 성공 시 턴을 넘기고 refresh() 로 버튼 비활성화.
function beginPlayerAct() { if (!S.battle.inBattle || !S.battle.isPlayerTurn) return false; clearAuto(); S.battle.isPlayerTurn = false; refresh(); return true; }
// 기본 공격. 데미지 계산은 core.basicAttack. 모드 이벤트 'attack' 발행.
// 치명타면 화면 흔들림 + 히트스톱을 await 하므로, 그 사이 귀환했는지 bid 로 확인한 뒤 이어간다.
export async function playerAttack() {
  if (!beginPlayerAct()) return;
  const bid = battleSeq, mon = S.battle.monster, r = basicAttack(mon);
  PD.emit('attack', { monster: mon, result: r });
  lunge(true); fxHeroSlash(S.hero.sword.grade, r.crit);
  mon.hp = Math.max(0, mon.hp - r.dmg);
  if (r.crit) { FX.shake('battle-viewport', 150, 7); await FX.hitStop(hs(75)); }
  if (bid !== battleSeq) return;
  floatText(r.crit ? `CRIT -${fmt(r.dmg)}!` : `-${fmt(r.dmg)}`, false, r.crit ? '#fffa65' : '#ff9f43');
  log(r.crit ? `💥 치명타 베기! [${mon.name}]에게 ${fmt(r.dmg)} 피해!` : `🗡️ 모험가의 검격! [${mon.name}]에게 ${fmt(r.dmg)} 피해!`, r.crit ? 'crit' : 'hit');
  afterPlayer();
}
// 스킬 사용. i: 장착 슬롯 번호(0~3). 쿨다운 중이면 무시. 계산은 core.castSkill (흡혈 heal, 쿨감 cdCut 포함).
export async function playerSkill(i) {
  const sk = ownedSkill(S.hero.equippedSkills[i]); if (!sk || sk.cooldown > 0) return;
  if (!beginPlayerAct()) return;
  const bid = battleSeq, mon = S.battle.monster, r = castSkill(sk, mon);
  PD.emit('skill', { skill: sk, monster: mon, result: r });
  // 전용 모션이 있는 스킬: 모션을 틀고 발사 프레임(배속 반영)까지 기다린 뒤 피해·이펙트를 적용. 스킵 모드·모션 없는 스킬은 예전처럼 즉시
  const mo = S.battleSpeed !== 'skip' && SKILL_MOTION[sk.name];
  if (mo) {
    const rate = S.battleSpeed === 2 ? 2 : 1;
    heroes.battle.play(mo[0], { color: mo[1], rate }); fxSkillCast(sk);
    await wait(skillReleaseMs(mo[0], rate));
    if (bid !== battleSeq) return;
    restartAnim($('enemy-actor'), 'hurt'); monsterAnim($('monster-battle-canvas'), 'hit'); fxSkillHit(sk, r.crit);
  } else { lunge(true); heroes.battle.play('skill'); fxSkill(sk, r.crit); }
  mon.hp = Math.max(0, mon.hp - r.dmg);
  FX.shake('battle-viewport', 180, 7); await FX.hitStop(hs(70));
  if (bid !== battleSeq) return;
  floatText(`${r.crit ? 'CRIT ' : ''}-${fmt(r.dmg)}!`, false, r.crit ? '#fffa65' : '#c56cf0');
  if (r.heal) floatText(`+${fmt(r.heal)} HP`, true, '#2ed573');
  log(`✨ ${sk.icon} [${sk.name} Lv.${sk.level}]${r.crit ? ' 치명타!' : ''} ${fmt(r.dmg)} 피해!${r.heal ? ` (흡혈 +${fmt(r.heal)})` : ''}${r.cdCut ? ' [쿨감!]' : ''}`, 'skill');
  afterPlayer();
}
// 물약: 최대 HP × st.potion 만큼 회복(최대치 초과 안 함), 3턴 쿨다운. 물약도 턴 하나를 소모한다.
export function playerPotion() {
  const h = S.hero; if (h.potionCooldown > 0 || !beginPlayerAct()) return;
  const st = stats(), heal = Math.min(st.maxHp - h.hp, Math.floor(st.maxHp * st.potion)); h.hp += heal; h.potionCooldown = 3;
  heroes.battle.play('drink'); fxPotion();
  floatText(`+${fmt(heal)} HP`, true, '#2ed573');
  log(`🧪 회복 물약 복용! HP가 ${fmt(heal)} 회복되었습니다!`, 'win');
  afterPlayer();
}

// 🐾 펫 지원 스킬 데이터 (3턴마다 발동). dmg: 공격력 배율, healMax: 최대HP 비율, healDmg: 피해량 흡혈 비율, defCut: 적 방어력 감소 비율
const PET_SUPPORT = {
  slime:         { healMax: lv => 0.12 + lv * 0.005, color: '#2ed573', cls: 'win',   msg: (d, h) => `HP +${fmt(h)} 회복!` },
  bat:           { dmg: lv => 1.2 + lv * 0.08, healDmg: 0.4, color: '#a55eea', cls: 'skill', msg: (d, h) => `${fmt(d)} 피해 및 +${fmt(h)} 흡혈!` },
  baby_dragon:   { dmg: lv => 2.2 + lv * 0.12, color: '#ff7924', cls: 'skill', msg: (d) => `화염구로 ${fmt(d)} 폭발 피해!` },
  frost_wolf:    { dmg: lv => 1.8 + lv * 0.10, defCut: 0.25, color: '#00cec9', cls: 'skill', msg: (d) => `${fmt(d)} 피해 및 적 방어력 25% 영구 감소!` },
  thunder_beast: { dmg: lv => 2.8 + lv * 0.15, color: '#f5b942', cls: 'skill', msg: (d) => `벼락 강타로 ${fmt(d)} 감전 피해!` },
  forest_fairy:  { healMax: lv => 0.20 + lv * 0.01, color: '#2ed573', cls: 'win',   msg: (d, h) => `생명의 결계로 HP +${fmt(h)} 회복!` },
  phoenix:       { dmg: lv => 3.5 + lv * 0.20, healMax: () => 0.25, color: '#ff5e97', cls: 'win',   msg: (d, h) => `성광의 업화로 ${fmt(d)} 피해 및 HP +${fmt(h)} 회복!` },
  cerberus:      { dmg: lv => 4.2 + lv * 0.25, color: '#ff4757', cls: 'crit',  msg: (d) => `방어 관통 3연격으로 ${fmt(d)} 암흑 참격 피해!` },
};
// 장착한 펫의 지원 효과를 적용. silent=true 면 연출/로그 없이 수치만 반영(스킵 모드용). 적용했으면 true.
function petSupport(silent) {
  const id = S.hero.pets?.equipped, p = id && PET_BY_ID[id], def = id && PET_SUPPORT[id];
  if (!p || !def) return false;
  const lv = S.hero.pets.owned[id]?.level || 1, st = stats(), mon = S.battle.monster, h = S.hero;
  const am = petAwaken(S.hero.pets.owned[id]); // 🌈 펫 각성: 별 하나당 지원 스킬 위력 +6%
  const dmg = def.dmg ? Math.floor(st.atk * def.dmg(lv) * am) : 0;
  const heal = def.healMax ? Math.floor(st.maxHp * def.healMax(lv) * am) : def.healDmg ? Math.floor(dmg * def.healDmg) : 0;
  if (dmg) mon.hp = Math.max(0, mon.hp - dmg);
  if (heal) h.hp = Math.min(st.maxHp, h.hp + heal);
  if (def.defCut) mon.def = Math.floor(mon.def * (1 - def.defCut));
  if (silent) return true;
  if (dmg) floatText(`-${fmt(dmg)}`, false, def.color);
  if (heal) floatText(`+${fmt(heal)} HP`, true, '#2ed573');
  log(`🐾 [펫 지원] ${p.icon} ${p.name}의 '${p.role}'! ${def.msg(dmg, heal)}`, def.cls);
  FX.shake('battle-viewport', 140, 5);
  return true;
}
// 플레이어 행동 직후 공통 처리: 적 사망 → 승리, 3의 배수 턴이면 펫 지원, 아직 살아 있으면 actionDelay 뒤 적 턴
function afterPlayer() {
  refresh();
  if (S.battle.monster.hp <= 0) return victory();
  if (S.hero.pets?.equipped && S.battle.turn % 3 === 0 && petSupport(false)) {
    refresh();
    if (S.battle.monster.hp <= 0) return victory();
  }
  later(enemyTurn, actionDelay());
}
// 적 턴. 보스는 3의 배수 턴마다 브레스(공격력 ×1.65). 받는 피해는 heroTaken 으로 방어력 경감.
// 모드가 'enemyAttack' 핸들러에서 payload.dmg 를 바꿀 수 있어 emit 반환값의 dmg 를 쓴다.
// 영웅 생존 시 턴 +1, 물약·스킬 쿨다운 1씩 감소 후 내 턴으로 돌려준다.
async function enemyTurn() {
  if (!S.battle.inBattle) return;
  const bid = battleSeq;
  const mon = S.battle.monster, h = S.hero, breath = mon.isBoss && S.battle.turn % 3 === 0;
  const ev = PD.emit('enemyAttack', { monster: mon, breath, dmg: heroTaken(breath ? Math.floor(mon.atk * 1.65) : mon.atk) }), dmg = ev.dmg;
  lunge(false);
  if (breath) { monsterAnim($('monster-battle-canvas'), 'breath'); fxBossBreath(); FX.shake('battle-viewport', 220, 9); await FX.hitStop(hs(80)); log(`🔥 [${mon.name}]의 화염 브레스! ${fmt(dmg)}의 치명적 피해!`, 'enemy'); }
  else { fxEnemyHit(); log(`👹 [${mon.name}]의 반격! ${fmt(dmg)} 피해! (방어 경감 적용)`, 'enemy'); }
  if (bid !== battleSeq) return;
  h.hp = Math.max(0, h.hp - dmg);
  floatText(`-${fmt(dmg)}`, true, '#ff4757');
  if (h.hp <= 0) { refresh(); return defeat(); }
  S.battle.turn++; if (h.potionCooldown > 0) h.potionCooldown--;
  h.skills.forEach(s => { if (s.cooldown > 0) s.cooldown--; });
  if (S.battle.isRaid && --S.battle.raidTurnsLeft <= 0) { refresh(); return raidTimeOver(); } // 레이드 15턴 제한
  if (mon.turnsLeft !== undefined && --mon.turnsLeft <= 0) { refresh(); return monsterFled(); } // 황금 슬라임 제한 턴
  S.battle.isPlayerTurn = true; refresh();
  if (h.autoCast) scheduleAuto();
}
// 스킵: 같은 공식으로 즉시 시뮬레이션
// runAuto 와 같은 AI(물약 → 스킬 → 기본 공격)로 연출 없이 루프. 무한 루프 방지로 최대 250라운드.
// 결과: 적 사망 → victory, 레이드 턴 소진 → raidTimeOver, 그 외(영웅 사망·250라운드 초과) → defeat
export function skipResolve() {
  if (!S.battle.inBattle || !speedUnlocked() || S.battleSpeed !== 'skip') return;
  clearAuto();
  const h = S.hero, mon = S.battle.monster, raid = !!S.battle.isRaid; let rounds = 0;
  while (rounds < 250 && mon.hp > 0 && h.hp > 0 && (!raid || S.battle.raidTurnsLeft > 0) && !(mon.turnsLeft <= 0)) {
    rounds++; const st = stats();
    if (h.hp <= st.maxHp * 0.45 && h.potionCooldown <= 0) { h.hp += Math.min(st.maxHp - h.hp, Math.floor(st.maxHp * st.potion)); h.potionCooldown = 3; }
    else { const sk = h.equippedSkills.map(ownedSkill).find(s => s && s.cooldown === 0); mon.hp = Math.max(0, mon.hp - (sk ? castSkill(sk, mon) : basicAttack(mon)).dmg); }
    if (mon.hp <= 0) break;
    if (h.pets?.equipped && S.battle.turn % 3 === 0) { petSupport(true); if (mon.hp <= 0) break; }
    const breath = mon.isBoss && S.battle.turn % 3 === 0;
    h.hp = Math.max(0, h.hp - heroTaken(breath ? Math.floor(mon.atk * 1.65) : mon.atk));
    if (h.hp <= 0) break;
    S.battle.turn++; if (h.potionCooldown > 0) h.potionCooldown--; h.skills.forEach(s => { if (s.cooldown > 0) s.cooldown--; }); if (raid) S.battle.raidTurnsLeft--; if (mon.turnsLeft !== undefined) mon.turnsLeft--;
  }
  log(`⚡ [스킵 결착] ${rounds}턴 만에 고속 전투 종료!`, 'info');
  if (mon.hp <= 0) victory(); else if (raid && h.hp > 0) raidTimeOver(); else if (mon.turnsLeft <= 0 && h.hp > 0) monsterFled(); else defeat();
}
// 이벤트 몬스터(황금 슬라임)가 제한 턴 안에 안 잡혀 도망: 보상 없이 원래 진행으로 이어 간다
function monsterFled() {
  if (!S.battle.inBattle) return;
  clearAuto(); S.battle.inBattle = false;
  eventFled(S.battle.monster);
}
// 레이드 시간 초과: 입힌 피해 비율(1~100%) × 현상금 × 40% 를 위로금으로 지급. save() 후 0.8초 뒤 결과창
function raidTimeOver() {
  if (!S.battle.inBattle) return;
  clearAuto(); S.battle.inBattle = false;
  const mon = S.battle.monster, h = S.hero;
  const dmgPct = Math.min(100, Math.max(1, Math.floor((1 - mon.hp / mon.maxHp) * 100)));
  const compGold = Math.floor(mon.gold * (dmgPct / 100) * 0.4);
  h.gold += compGold;
  log(`⏳ [차원 붕괴] 15턴이 초과되어 차원의 문이 닫혔습니다! (입힌 피해: ${dmgPct}%)`, 'enemy');
  save();
  later(() => showResult({ kind: 'raidTimeout', win: false, dmgPct, compGold }), 800);
}

// 승리 처리. inBattle 검사로 중복 호출(펫 지원·스킵 등) 시 보상이 두 번 들어가지 않게 막는다.
// lines: 결과창·로그에 보여줄 보상 문구 목록.
//   레이드: 현상금 + 무지개별 조각 + 열쇠 (층 진행 없음)
//   일반: 골드(goldPct 보너스, 반복 파밍이면 80%) + 종류별 보상
//     보스: 열쇠 4(50층 8) · 룬 · 보스 전용 장비(기존보다 강할 때만 교체, withHpDelta 로 HP 증가분 반영)
//     엘리트: 열쇠 2(확률, dropRate 반영) · 룬 / 일반: 열쇠 1(확률)
//   그 뒤 다음 층으로 진행, 최고층 갱신, save().
function victory() {
  if (!S.battle.inBattle) return;
  clearAuto(); S.battle.inBattle = false;
  const mon = S.battle.monster, h = S.hero, st = stats(), cleared = S.stage, lines = [];
  fxVictory(mon.isBoss); if (mon.isBoss) FX.shake('battle-viewport', 300, 10);
  // 스프라이트 몬스터는 쓰러지는 동작(약 0.8초)을 보여 준 뒤 사라진다
  const ea = $('enemy-actor'), dying = monsterAnim($('monster-battle-canvas'), 'death', { hold: true });
  setTimeout(() => { ea.style.opacity = '0'; ea.classList.add('dead'); }, dying ? 950 : 250);

  if (mon.isRaid) {
    h.gold += mon.gold; lines.push(`🪙 토벌 현상금: +${fmt(mon.gold)} G`);
    h.rainbowShards = (h.rainbowShards || 0) + (mon.shardRew || 1); lines.push(`🌈 무지개별 조각 +${mon.shardRew}개 획득! (대장간 무지개별 각성 재료)`);
    h.keys += (mon.petRew || 3); lines.push(`🗝️ 펫 소환 열쇠 +${mon.petRew}개 획득!`);
    S.achievements.raids = (S.achievements.raids || 0) + 1;
    S.achievements.kills = (S.achievements.kills || 0) + 1;
    save();
    lines.forEach(l => log(l, 'win'));
    later(() => showResult({ kind: 'raidWin', win: true, monName: mon.name, lines }), 800);
    return;
  }
  if (mon.isEventMon) return eventWin(mon); // 이벤트 전투: 층은 오르지 않고 이벤트 보상만 받는다
  S.achievements.kills = (S.achievements.kills || 0) + 1;
  const isNew = cleared >= S.maxStage; // 처음 깬 최고층인가 (이벤트·버프 소모 기준)
  let gold = Math.floor(mon.gold * (1 + st.goldPct / 100)); const rep = S.repeatStage && S.stage < S.maxStage;
  if (rep) gold = Math.max(1, Math.floor(gold * 0.8));
  const eb = S.eventBuff;
  if (eb.goldFights > 0) { gold = Math.floor(gold * eb.goldX); lines.push(`🍀 행운의 클로버! 골드 ×${eb.goldX} (남은 ${eb.goldFights - 1}회)`); if (--eb.goldFights <= 0) eb.goldX = 1; }
  if (isNew && eb.atkFloors > 0 && --eb.atkFloors <= 0) { eb.atkPct = 0; lines.push('✨ 축복의 샘 효과가 끝났다.'); }
  h.gold += gold; lines.push(`🪙 골드 +${fmt(gold)} G${rep ? ' (반복 80%)' : ''}`);
  if (mon.isBoss) {
    const k = mon.is50 ? 8 : 4; h.keys += k; lines.push(`🗝️ 소환 열쇠 +${k}개 획득!`);
    lines.push(`💎 룬 획득: ${grantRunes(mon.is50 ? 6 : 3 + Math.floor(cleared / 20))}`);
    withHpDelta(() => {
      // 보스 장비 수치는 클리어한 층에 비례 (두 식 중 작은 값)
      const atk = Math.min(20 + Math.floor(cleared * 2.5), 120 + cleared * 8);
      if (atk > h.bossSword.attackBonus) { h.bossSword = { name: mon.bossWeapon, grade: '보스 전용', attackBonus: atk, sellPrice: 150 }; lines.push(`🗡️ 보스 무기: [${mon.bossWeapon}] (공+${atk})`); }
      const def = Math.min(15 + Math.floor(cleared * 1.8), 80 + cleared * 5);
      if (def > h.bossArmor.defenseBonus) { h.bossArmor = { name: mon.bossArmor, grade: '보스 전용', defenseBonus: def, sellPrice: 120 }; lines.push(`🛡️ 보스 방어구: [${mon.bossArmor}] (방+${def})`); }
    });
    if (cleared === 10 && S.maxStage <= 10) lines.push('🎉 Stage 10 보스 격파! 전투 2배속 및 ⚡ 스킵 모드가 해금되었습니다!');
    if (mon.is50) lines.push(`🔥 ${cleared}층 심연 대군주 격파! 다음 구역은 한층 더 강력해집니다!`);
  } else if (mon.isElite) {
    if (Math.random() < Math.min(1, 0.95 + st.dropRate / 100 * 0.25)) { h.keys += 2; lines.push('🗝️ 소환 열쇠 +2개 획득!'); }
    lines.push(`💎 일반 룬 드랍: ${grantRunes(1 + Math.floor(cleared / 20))} (룬 합성소에서 승급 가능!)`);
  } else if (Math.random() < Math.min(0.98, 0.65 + st.dropRate / 100 * 0.35)) { h.keys += 1; lines.push('🗝️ 소환 열쇠 +1개 드랍!'); }
  PD.emit('victory', { monster: mon, stage: cleared, lines });
  S.stage = cleared + 1;
  if (S.stage > S.maxStage) { S.maxStage = S.stage; S.repeatStage = null; }
  save();
  lines.forEach(l => log(l, 'win'));
  const ctx = { monName: mon.name, cleared, lines };
  const ev = rollEvent(mon, cleared, isNew);
  if (ev) later(() => openEvent(ev, ctx), S.battleSpeed === 'skip' ? 300 : 700); // 랜덤 이벤트: 끝나면 afterStage 로 이어진다
  else afterStage(ctx);
}
// 한 층(이벤트 포함)이 끝난 뒤 진행: 스킵 모드면 결과창 없이 바로 다음 층 입장 (보상 문구는 일지에 남음). 그 외에는 결과창.
export function afterStage({ monName, cleared, lines }) {
  later(() => {
    if (S.battleSpeed === 'skip' && speedUnlocked() && UI.scene === 'scene-battle') startBattle();
    else showResult({ kind: 'victory', win: true, monName, lines, clearedStage: cleared, nextStage: S.stage });
  }, S.battleSpeed === 'skip' ? 500 : 900);
}
// 패배: 보유 골드 8% 손실, HP 회복, 모드 이벤트 'defeat', 쓰러짐 애니메이션 유지(hold). save() 후 1.1초 뒤 결과창
function defeat() {
  if (!S.battle.inBattle) return;
  clearAuto(); S.battle.inBattle = false; clearEventPending();
  const h = S.hero, loss = Math.floor(h.gold * 0.08); h.gold -= loss; h.hp = stats().maxHp;
  PD.emit('defeat', { monster: S.battle.monster, stage: S.stage });
  heroes.battle.play('death', { hold: true }); fxHeroDeath(); save();
  log('💀 모험가가 쓰러졌습니다...', 'enemy');
  later(() => showResult({ kind: 'defeat', win: false, loss }), 1100);
}
// 결과창: 내용은 ResultModal 이 kind 별로 그린다
// 이미 전투 화면을 떠났으면 띄우지 않는다. clearedStage 가 없으면 승리 시 직전 층, 패배 시 현재 층.
function showResult(r) {
  if (UI.scene !== 'scene-battle') return;
  openModal('result', { ...r, clearedStage: r.clearedStage || (r.win ? S.stage - 1 : S.stage), isRaid: !!S.battle.isRaid });
}
// 결과창 버튼: 다음 층 / 같은 층 반복 / 마을 귀환
export function resultNext() { closeModal('result'); startBattle(); }
export function resultRepeat(stageNum) { closeModal('result'); setStage(stageNum); startBattle(); }
export function resultHome() { closeModal('result'); FX.clearAll(); heroes.battle?.idle(); switchScene('scene-menu'); }
