// ===== 일일·주간 퀘스트 =====
// 진행도 = 지금 누적값 − 기간 시작 때 찍어 둔 스냅샷. 새 카운터 없이 업적 카운터(kills/enhances/raids)와 maxStage 를 그대로 쓴다.
// 일일은 컴퓨터 날짜 자정, 주간은 월요일 자정에 초기화. syncQuests() 는 몇 번을 불러도 같은 결과(멱등).
import { S, save, fmt, grantRunes, normalGold, stats } from './core.js';
import { today } from './roulette.js';

const keys = (n) => () => { S.hero.keys += n; return `🗝️ 열쇠 +${n}`; };
const tickets = (n) => () => { S.hero.tickets = (S.hero.tickets || 0) + n; return `🎫 강화권 +${n}`; };
const shards = (n) => () => { S.hero.rainbowShards = (S.hero.rainbowShards || 0) + n; return `🌈 조각 +${n}`; };
const gold = (n) => () => { const g = Math.floor(normalGold() * n * (1 + stats().goldPct / 100)); S.hero.gold += g; return `🪙 +${fmt(g)}G`; };
const bonusWeekly = () => `${shards(2)()} · 💎 룬 +10 (${grantRunes(10)})`;

// stat: 진행도를 읽을 값. period: 'daily' | 'weekly'. rew: 지급 함수, rewTxt: 화면 표기
export const QUESTS = [
  { id: 'd_kills', period: 'daily', name: '몬스터 처치', stat: 'kills', goal: 50, give: keys(2), rewTxt: '🗝️ 열쇠 2' },
  { id: 'd_enh', period: 'daily', name: '장비 강화', stat: 'enhances', goal: 10, give: tickets(3), rewTxt: '🎫 강화권 3' },
  { id: 'd_stage', period: 'daily', name: '최고층 갱신', stat: 'maxStage', goal: 3, unit: '층', give: gold(20), rewTxt: '🪙 골드 ×20' },
  { id: 'w_kills', period: 'weekly', name: '몬스터 처치', stat: 'kills', goal: 1500, give: keys(15), rewTxt: '🗝️ 열쇠 15' },
  { id: 'w_enh', period: 'weekly', name: '장비 강화', stat: 'enhances', goal: 150, give: tickets(20), rewTxt: '🎫 강화권 20' },
  { id: 'w_raid', period: 'weekly', name: '차원 레이드', stat: 'raids', goal: 5, unit: '회', give: shards(1), rewTxt: '🌈 조각 1' },
  { id: 'w_stage', period: 'weekly', name: '최고층 갱신', stat: 'maxStage', goal: 30, unit: '층', give: keys(10), rewTxt: '🗝️ 열쇠 10' },
];
// 기간별 전부 완료 보너스 (claimed 키: 'd_all' / 'w_all')
export const BONUS = { daily: { id: 'd_all', give: keys(5), rewTxt: '🗝️ 열쇠 5' }, weekly: { id: 'w_all', give: bonusWeekly, rewTxt: '🌈 조각 2 + 💎 룬 10' } };

const cur = () => ({ kills: S.achievements.kills || 0, enhances: S.achievements.enhances || 0, raids: S.achievements.raids || 0, maxStage: S.maxStage });
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const weekKey = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); }; // 이번 주 월요일

// 기간이 바뀌었으면 그 기간의 스냅샷을 새로 찍고 수령 기록을 비운다.
export function syncQuests() {
  const Q = S.quests, t = today(), w = weekKey();
  let changed = false;
  for (const [p, key] of [['daily', t], ['weekly', w]]) {
    if (Q[p] === key) continue;
    Q[p] = key; Q.base[p] = cur(); changed = true;
    for (const k of Object.keys(Q.claimed)) if (k.startsWith(p === 'daily' ? 'd_' : 'w_')) delete Q.claimed[k];
  }
  if (changed) save();
}
export const questProgress = (q) => Math.max(0, cur()[q.stat] - (S.quests.base[q.period][q.stat] || 0));
const done = (q) => questProgress(q) >= q.goal;
export const periodQuests = (p) => QUESTS.filter(q => q.period === p);
export const bonusReady = (p) => periodQuests(p).every(done) && !S.quests.claimed[BONUS[p].id];

export function claimQuest(id) {
  syncQuests();
  const q = QUESTS.find(x => x.id === id), b = Object.values(BONUS).find(x => x.id === id), C = S.quests.claimed;
  if (C[id]) return null;
  if (q ? !done(q) : !(b && bonusReady(b.id === 'd_all' ? 'daily' : 'weekly'))) return null;
  C[id] = true; save();
  return (q || b).give();
}
export function hasClaimableQuest() {
  syncQuests();
  return QUESTS.some(q => done(q) && !S.quests.claimed[q.id]) || bonusReady('daily') || bonusReady('weekly');
}
