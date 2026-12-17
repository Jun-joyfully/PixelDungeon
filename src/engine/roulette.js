// ===== 일일 룰렛 =====
// 하루 1번 무료(컴퓨터 날짜 기준 자정에 초기화) + 열쇠 3개로 최대 3번 추가 회전.
// '🔁 한 번 더' 칸은 공짜로 다시 돌리고(연속 최대 3번), '🎰 잭팟' 칸이 나오면 큰 보상이 걸린 잭팟 룰렛을 한 번 더 돌린다.
// 무료 회전을 쓴 날이 연속 출석이 되고, 7일째에 보너스(열쇠·강화권·룬)를 준다. 무지개별 조각은 잭팟 룰렛에서만 나온다.
// spin() 은 결과를 먼저 정해서 지급·저장까지 끝내고, 화면(RouletteModal)은 그 결과에 맞춰 바퀴 연출만 한다.
import { S, save, stats, fmt, grantRunes, normalGold } from './core.js';

export const EXTRA_COST = 3, EXTRA_MAX = 3, AGAIN_MAX = 3;

const gold = (n) => () => { const g = Math.floor(normalGold() * n * (1 + stats().goldPct / 100)); S.hero.gold += g; return `🪙 골드 +${fmt(g)}G`; };
const keys = (n) => () => { S.hero.keys += n; return `🗝️ 소환 열쇠 +${n}개`; };
const runes = (n) => () => `💎 룬 +${n}개 (${grantRunes(n)})`;
const tickets = (n) => () => { S.hero.tickets = (S.hero.tickets || 0) + n; return `🎫 무료 강화권 +${n}장`; };
const shards = (n) => () => { S.hero.rainbowShards = (S.hero.rainbowShards || 0) + n; return `🌈 무지개별 조각 +${n}개`; };

// 일반 룰렛 8칸 (weight 합 100). 바퀴에는 이 순서대로 시계 방향으로 놓인다.
export const SLOTS = [
  { id: 'gold40', icon: '🪙', label: '골드 ×40', color: '#8c6a1c', weight: 24, give: gold(40) },
  { id: 'key3', icon: '🗝️', label: '열쇠 3', color: '#2d4f8c', weight: 20, give: keys(3) },
  { id: 'rune5', icon: '💎', label: '룬 5', color: '#2d7a4f', weight: 16, give: runes(5) },
  { id: 'tk5', icon: '🎫', label: '강화권 5', color: '#7a3d8c', weight: 16, give: tickets(5) },
  { id: 'gold120', icon: '💰', label: '골드 ×120', color: '#b0852a', weight: 8, give: gold(120) },
  { id: 'tk15', icon: '🎫', label: '강화권 15', color: '#a04c9c', weight: 5, give: tickets(15) },
  { id: 'again', icon: '🔁', label: '한 번 더', color: '#2d7f8c', weight: 6, give: () => '🔁 한 번 더! 무료로 다시 돌립니다' },
  { id: 'jackpot', icon: '🎰', label: '잭팟', color: '#b02f4a', weight: 5, give: () => '🎰 잭팟! 잭팟 룰렛에 도전합니다' },
];
// 잭팟 룰렛 4칸 (weight 합 100)
export const JACKPOT_SLOTS = [
  { id: 'j_shard', icon: '🌈', label: '조각 3', color: '#b02f7a', weight: 25, give: shards(3) },
  { id: 'j_key', icon: '🗝️', label: '열쇠 50', color: '#2d4f8c', weight: 30, give: keys(50) },
  { id: 'j_tk', icon: '🎫', label: '강화권 50', color: '#7a3d8c', weight: 30, give: tickets(50) },
  { id: 'j_rune', icon: '💎', label: '룬 30', color: '#2d7a4f', weight: 15, give: runes(30) },
];
// 7일째 출석 보너스 (무지개별 조각 없음)
const STREAK_BONUS = () => [keys(30)(), tickets(20)(), `💎 룬 +10개 (${grantRunes(10)})`].join(' · ');

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => ymd(new Date());
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return ymd(d); };

// 지금 상태: free 오늘 무료 회전 가능 / extraLeft 남은 추가 회전 / streak 화면에 칠할 연속 출석 칸 수
export function spinInfo() {
  const r = S.roulette, t = today();
  const free = r.last !== t, used = r.extraDay === t ? r.extraUsed : 0;
  const streak = r.last === t || r.last === yesterday() ? r.streak : 0;
  return { free, extraLeft: Math.max(0, EXTRA_MAX - used), streak, canExtra: !free && used < EXTRA_MAX && S.hero.keys >= EXTRA_COST };
}
const pick = (list) => {
  let r = Math.random() * list.reduce((a, s) => a + s.weight, 0);
  for (let i = 0; i < list.length; i++) { r -= list[i].weight; if (r < 0) return i; }
  return list.length - 1;
};
// 한 번 돌리기. 돌릴 수 없으면 null. 반환: { kind, steps: [{ wheel: 'main'|'jackpot', slot, text }], bonus }
export function spin() {
  const info = spinInfo(), R = S.roulette, t = today();
  let kind;
  if (info.free) {
    kind = 'free';
    R.streak = R.last === yesterday() ? (R.streak >= 7 ? 1 : R.streak + 1) : 1; R.last = t;
  } else if (info.canExtra) {
    kind = 'extra'; S.hero.keys -= EXTRA_COST;
    if (R.extraDay !== t) { R.extraDay = t; R.extraUsed = 0; }
    R.extraUsed++;
  } else return null;
  const steps = []; let again = 0;
  for (;;) {
    let i = pick(SLOTS);
    if (SLOTS[i].id === 'again' && again >= AGAIN_MAX) i = 0; // 한 번 더 는 연속 3번까지
    const s = SLOTS[i]; steps.push({ wheel: 'main', slot: i, text: s.give() });
    if (s.id === 'again') { again++; continue; }
    if (s.id === 'jackpot') { const j = pick(JACKPOT_SLOTS); steps.push({ wheel: 'jackpot', slot: j, text: JACKPOT_SLOTS[j].give() }); }
    break;
  }
  const bonus = kind === 'free' && R.streak === 7 ? STREAK_BONUS() : null;
  save();
  return { kind, steps, bonus };
}
