// ===== 층 사이 랜덤 이벤트 =====
// 새 최고층(11층부터)의 일반 층을 깬 직후 약 8% 확률로 이벤트가 하나 끼어든다 (보스·정예·반복 파밍·레이드 제외).
//   - 선택지가 있는 이벤트: 선택 창(EventModal). 스킵 모드면 5초 안에 고르지 않을 때 기본 선택(def)으로 처리
//   - 선택지가 없는 이벤트: 바로 실행
//   - 전투가 되는 이벤트(황금 슬라임·미믹·현상수배범): 층 사이의 추가 전투. 층은 오르지 않고, 끝나면 원래 다음 진행으로 이어진다
// 흐름: battle.js victory() → rollEvent() → openEvent() → (선택) → resolve() → 보상 줄 or 이벤트 전투 → afterStage()
import { S, save, makeMonster, grantRunes, fmt, stats } from './core.js';
import { UI, log, openModal, closeModal } from './store.js';
import { startBattle, afterStage, speedUnlocked } from './battle.js';

// chance: 층을 새로 깰 때 이벤트가 나올 확률, force: 시험용으로 특정 이벤트 id 를 강제 (평소 null)
export const EVT = { chance: 0.08, force: null, skipSeconds: 5 };
if (typeof window !== 'undefined') window.__pdEvt = EVT;

let cur = null;      // 선택 대기 중인 이벤트 { ev, ctx, timer }
let pending = null;  // 이벤트 전투가 끝나면 이어갈 { monName, cleared, lines }

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
// 일반 몬스터 base 의 능력치를 배율로 키운 이벤트 몬스터. gold/keys/runes 는 이기면 받는 보상.
function evMon(base, o) {
  const hp = Math.floor(base.hp * (o.hp || 1));
  return {
    ...base, name: o.name, icon: o.icon, type: o.type, sprite: o.sprite, isBoss: !!o.boss, isElite: false, is50: false,
    hp, maxHp: hp, atk: Math.floor(base.atk * (o.atk || 1)), def: Math.floor(base.def * (o.def || 1)),
    gold: Math.floor(base.gold * (o.gold || 0)), keys: o.keys || 0, runes: o.runes || 0,
    isEventMon: true, event: o.id, turnsLeft: o.turns, tint: o.tint, bossWeapon: undefined, bossArmor: undefined,
  };
}

// 이벤트 표. choices 가 없으면 바로 run(0). run(i, c) → { lines: 일지·결과창에 남길 문구, fight?: 이벤트 몬스터 }
// c = { cleared, base: 방금 깬 층 몬스터, gold: 방금 깬 층 골드(보너스 반영) }
export const EVENTS = [
  {
    id: 'slime', icon: '💰', name: '황금 슬라임 출현!', weight: 20,
    desc: '반짝이는 황금 슬라임이 나타났습니다! 3턴 안에 잡으면 큰 골드를 줍니다. 놓치면 도망쳐 버립니다.',
    run: (i, c) => ({ lines: ['💰 황금 슬라임이 나타났다! (3턴 안에 처치하면 골드 ×10)'], fight: evMon(c.base, { id: 'slime', name: '💰 황금 슬라임', icon: '🟡', type: 'slime', hp: 2, atk: 0.3, gold: 10, turns: 3, tint: 'hue-rotate(-80deg) saturate(1.7) brightness(1.25)' }) }),
  },
  {
    id: 'chest', icon: '📦', name: '수상한 상자', weight: 18,
    desc: '복도 한가운데에 낡은 상자가 놓여 있습니다. 열어 볼까요? (미믹일 수도 있습니다)',
    choices: ['📦 연다', '🚶 지나간다'], def: 0,
    run: (i, c) => {
      if (i !== 0) return { lines: ['📦 수상한 상자를 그냥 지나쳤다.'] };
      if (Math.random() < 0.7) {
        S.hero.keys += 5; const g = c.gold * 3; S.hero.gold += g;
        return { lines: [`📦 상자 속에 보물이! 🗝️ 열쇠 +5, 🪙 +${fmt(g)} G`] };
      }
      return { lines: ['📦 상자가 입을 쩍 벌렸다! 미믹이다!'], fight: evMon(c.base, { id: 'mimic', name: '📦 미믹', icon: '📦', type: 'golem', hp: 3.8, atk: 2.4, def: 2.9, gold: 6, keys: 10 }) };
    },
  },
  {
    id: 'gambler', icon: '🎲', name: '도박꾼 고블린', weight: 14,
    desc: '"한 판 어때?" 보유 골드의 10%를 걸고 50% 확률로 2배를 받습니다. 지면 걸었던 골드를 잃습니다.',
    choices: ['🎲 건다 (골드 10%)', '✋ 거절'], def: 1,
    run: (i) => {
      if (i !== 0) return { lines: ['🎲 도박꾼 고블린의 제안을 거절했다.'] };
      const bet = Math.floor(S.hero.gold * 0.1);
      if (bet < 1) return { lines: ['🎲 걸 골드가 없어서 고블린이 혀를 차며 떠났다.'] };
      if (Math.random() < 0.5) { S.hero.gold += bet; return { lines: [`🎲 승리! 🪙 +${fmt(bet)} G`] }; }
      S.hero.gold -= bet; return { lines: [`🎲 패배... 🪙 -${fmt(bet)} G`] };
    },
  },
  {
    id: 'wanted', icon: '🎯', name: '현상수배범 발견', weight: 14,
    desc: '현상금이 걸린 수배범이 길을 막고 있습니다. 보스급 전투지만 이기면 두둑한 보상을 줍니다.',
    choices: ['🎯 도전한다', '🚶 무시한다'], def: 1,
    run: (i, c) => {
      if (i !== 0) return { lines: ['🎯 현상수배범을 못 본 척 지나쳤다.'] };
      const bossStage = Math.ceil(c.cleared / 10) * 10, b = makeMonster(bossStage);
      return { lines: ['🎯 현상수배범과 전투 시작!'], fight: evMon({ ...b, gold: c.base.gold }, { id: 'wanted', name: '🎯 현상수배범', icon: '💀', type: 'skeleton', sprite: 'deathknight', boss: true, hp: 0.8, atk: 0.8, def: 0.8, gold: 15, keys: 3, runes: 3 }) };
    },
  },
  {
    id: 'adventurer', icon: '🩹', name: '부상당한 모험가', weight: 14,
    desc: '쓰러진 모험가가 도움을 청합니다. 골드의 5%를 쓰면 치료해 줄 수 있고, 보답을 받을 수도 있습니다.',
    choices: ['🩹 돕는다 (골드 5%)', '🚶 지나간다'], def: 1,
    run: (i) => {
      if (i !== 0) return { lines: ['🩹 부상당한 모험가를 지나쳤다.'] };
      const cost = Math.floor(S.hero.gold * 0.05); S.hero.gold -= cost;
      if (Math.random() < 0.1) { S.hero.rainbowShards = (S.hero.rainbowShards || 0) + 1; return { lines: [`🩹 모험가를 치료했다 (-${fmt(cost)} G). 감사의 표시로 🌈 무지개별 조각 +1!`] }; }
      const k = rnd(4, 8); S.hero.keys += k; return { lines: [`🩹 모험가를 치료했다 (-${fmt(cost)} G). 보답으로 🗝️ 열쇠 +${k}!`] };
    },
  },
  {
    id: 'fountain', icon: '✨', name: '축복의 샘', weight: 10,
    desc: '맑은 샘물이 솟아 있습니다. 마시면 다음 10층 동안 공격력이 30% 오릅니다.',
    run: () => { S.eventBuff.atkPct = 30; S.eventBuff.atkFloors = 10; return { lines: ['✨ 축복의 샘물을 마셨다! 다음 10층 동안 공격력 +30%'] }; },
  },
  {
    id: 'clover', icon: '🍀', name: '행운의 클로버', weight: 10,
    desc: '네잎 클로버를 발견했습니다! 다음 5번의 전투에서 골드를 2배로 얻습니다.',
    run: () => { S.eventBuff.goldX = 2; S.eventBuff.goldFights = 5; return { lines: ['🍀 행운의 클로버를 주웠다! 다음 5번의 전투 골드 ×2'] }; },
  },
];
const BY_ID = Object.fromEntries(EVENTS.map(e => [e.id, e]));

// 이번에 일어날 이벤트 하나 (없으면 null). isNew: 방금 깬 층이 처음 깬 최고층인가
export function rollEvent(mon, cleared, isNew) {
  if (!isNew || cleared <= 10 || mon.isBoss || mon.isElite || mon.isRaid || mon.isEventMon) return null;
  if (EVT.force && BY_ID[EVT.force]) return BY_ID[EVT.force];
  if (Math.random() >= EVT.chance) return null;
  let r = Math.random() * EVENTS.reduce((a, e) => a + e.weight, 0);
  for (const e of EVENTS) { r -= e.weight; if (r < 0) return e; }
  return EVENTS[0];
}

// 이벤트 시작. ctx = { monName, cleared, lines } (이벤트가 끝나면 이 내용으로 원래 진행을 이어 간다)
export function openEvent(ev, ctx) {
  if (!ev.choices) return resolve(ev, ctx, 0);
  const timed = S.battleSpeed === 'skip' && speedUnlocked();
  const deadline = timed ? Date.now() + EVT.skipSeconds * 1000 : 0;
  cur = { ev, ctx, timer: timed ? setTimeout(() => chooseEvent(ev.def), EVT.skipSeconds * 1000) : null };
  openModal('event', { ev, deadline });
}
// 선택 확정. 타이머·키·클릭이 겹쳐도 한 번만 처리된다.
export function chooseEvent(i) {
  if (!cur) return;
  const { ev, ctx, timer } = cur; cur = null; clearTimeout(timer);
  closeModal('event');
  resolve(ev, ctx, i);
}
export const eventDefault = () => cur?.ev.def ?? 0;

function resolve(ev, ctx, i) {
  const base = makeMonster(ctx.cleared), st = stats();
  const r = ev.run(i, { cleared: ctx.cleared, base, gold: Math.floor(base.gold * (1 + st.goldPct / 100)) });
  save();
  const lines = [`${ev.icon} [${ev.name.replace(/[!]/g, '')}]`, ...r.lines];
  lines.forEach(l => log(l, 'win'));
  const next = { ...ctx, lines: [...ctx.lines, ...lines] };
  if (r.fight) { pending = next; startBattle(r.fight); } else afterStage(next);
}

// 이벤트 전투 승리 보상 → 보상 문구. 이어서 원래 진행(다음 층/결과창)을 계속한다.
export function eventWin(mon) {
  const h = S.hero, st = stats(), lines = [];
  const gold = Math.floor(mon.gold * (1 + st.goldPct / 100));
  h.gold += gold; lines.push(`🪙 ${mon.name} 처치! 골드 +${fmt(gold)} G`);
  if (mon.keys) { h.keys += mon.keys; lines.push(`🗝️ 소환 열쇠 +${mon.keys}개 획득!`); }
  if (mon.runes) lines.push(`💎 룬 획득: ${grantRunes(mon.runes)}`);
  save();
  lines.forEach(l => log(l, 'win'));
  finish(mon, lines);
}
// 황금 슬라임이 제한 턴 안에 안 잡혀 도망
export function eventFled(mon) {
  const lines = [`💨 ${mon.name}이(가) 도망쳤다... (보상 없음)`];
  lines.forEach(l => log(l, 'info'));
  finish(mon, lines);
}
function finish(mon, lines) {
  const c = pending || { monName: mon.name, cleared: S.stage - 1, lines: [] };
  pending = null;
  afterStage({ ...c, lines: [...c.lines, ...lines] });
}
// 이벤트 전투에서 지거나 전투를 떠났을 때 이어 갈 정보 버리기
export const clearEventPending = () => { pending = null; };
// 새로고침·귀환 등으로 선택 창이 남지 않게
export function cancelEvent() { if (cur) { clearTimeout(cur.timer); cur = null; closeModal('event'); } }
