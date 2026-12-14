// 모드 API: window.PD (원본과 같은 인터페이스라 기존 모드가 그대로 동작)
// 모드는 public/mods/<id>/main.js 에서 PD.registerMod({...}) 를 호출한다. setup 은 저장 데이터 로드 전에 실행된다.
//
// 모드가 할 수 있는 일:
//   - 이벤트 구독: PD.on('battleStart' | 'attack' | 'skill' | 'enemyAttack' | 'victory' | 'defeat', fn)  (battle.js 에서 emit)
//   - 콘텐츠 추가: addSkill · addMonster · addWeapon · addArmor · addWorld · addEffect · addSfx · addMonsterArt
//   - UI: addMenuButton, openModal/closeModal (html 문자열 모달), log, floatText, fx(이펙트 재생)
//   - 상태: PD.state(=S) 를 직접 고친 뒤 PD.save() · PD.refresh()
import PFXLib from '../vendor/pixelfx.js';
import {
  S, stats, save, WORLDS, SWORD_POOL, ARMOR_POOL, SKILLS, SKILL_BY_NAME, EQUIP, NORMAL_MONSTERS, ELITE_MONSTERS, BOSS_MONSTERS,
  CODEX, RELICS, RUNE_TYPES, PAL, SKILL_CODEX_PCT, SKILL_FX, SKILL_PAL_MOD, SKILL_ICON_MOD, MON, ITEM_ICON_MOD, sp, battleAnchors,
} from './core.js';
import { refresh, log, openModal, closeModal } from './store.js';
import { floatText } from './battle.js';
import { sfx, SFX } from './sfx.js';

export const PD = window.PD = {
  version: '1.0',
  mods: [],
  menuButtons: [],
  handlers: {},
  pfx: PFXLib,
  get state() { return S; }, // getter: load() 이후 바뀐 최신 S 를 항상 돌려준다
  data: { WORLDS, SWORD_POOL, ARMOR_POOL, SKILLS, SKILL_BY_NAME, EQUIP, NORMAL_MONSTERS, ELITE_MONSTERS, BOSS_MONSTERS, CODEX, RELICS, RUNE_TYPES, PAL },
  stats: () => stats(), save: () => save(), refresh: () => refresh(), log: (t, cls = 'info') => log(t, cls),
  floatText: (t, onHero, color = '#fff') => floatText(t, onHero, color),

  // on: 이벤트 핸들러 등록. emit: 등록 순서대로 호출하고 payload 를 그대로 돌려준다.
  // 핸들러가 payload 를 고치면 호출 측이 반영한다 (예: enemyAttack 의 dmg). 한 모드의 오류가 게임을 멈추지 않게 try/catch.
  on(ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); },
  emit(ev, payload) {
    for (const fn of this.handlers[ev] || []) { try { fn(payload); } catch (e) { console.error(`[mod] '${ev}' 핸들러 오류`, e); } }
    return payload;
  },

  // public/mods/mods.js 에서 호출: 목록의 모드 스크립트를 순서대로 불러온다
  // _loading: 모드 스크립트를 하나씩 이어 붙이는 Promise 체인 (등록 순서 보장). id 는 경로 조작 방지로 영문·숫자·_- 만 허용
  _loading: Promise.resolve(),
  loadMods(ids) {
    for (const id of ids) {
      if (!/^[\w-]+$/.test(id)) { console.warn('[mod] 잘못된 모드 id', id); continue; }
      this._loading = this._loading.then(() => loadScript(`mods/${id}/main.js`).catch(() => console.error(`[mod] 로드 실패: mods/${id}/main.js`)));
    }
  },
  // 모드 등록 (모드 main.js 가 호출). id 필수·중복 불가. _cur 에 현재 모드 id 를 기억해 addMenuButton 이 소속을 붙인다.
  registerMod(mod) {
    if (!mod || !mod.id) return console.warn('[mod] id 가 없는 모드는 등록할 수 없습니다');
    if (this.mods.some(m => m.id === mod.id)) return console.warn('[mod] 중복 모드', mod.id);
    this.mods.push(mod);
    this._cur = mod.id;
    try { mod.setup && mod.setup(this); } catch (e) { console.error(`[mod] ${mod.id} setup 오류`, e); }
  },

  // 새 스킬: 스킬 풀·이름 색인·도감에 추가. 빠진 값은 기본값. fx/palette/drawIcon 으로 연출·아이콘 교체 가능
  addSkill(def) {
    if (SKILL_BY_NAME[def.name]) return console.warn('[mod] 이미 있는 스킬', def.name);
    const s = { name: def.name, grade: def.grade || '일반', baseDmg: def.baseDmg || 100, atkRatio: def.atkRatio || 1, maxCooldown: def.maxCooldown || 2, icon: def.icon || '✨' };
    SKILLS.push(s); SKILL_BY_NAME[s.name] = s;
    CODEX.skills.push({ id: s.name, name: s.name, grade: s.grade, icon: s.icon, fx: [['skillPct', SKILL_CODEX_PCT[s.grade]]] });
    if (def.fx) SKILL_FX[s.name] = (h, m, P) => def.fx(h, m, P, sp);
    if (def.palette) SKILL_PAL_MOD[s.name] = def.palette;
    if (def.drawIcon) SKILL_ICON_MOD[s.name] = def.drawIcon;
  },
  // 새 일반 몬스터: 출현 목록 · 그림(MON: draw 함수 또는 픽셀 rows+pal) · 도감(기본 효과 골드 +3%)에 추가
  addMonster(def) {
    NORMAL_MONSTERS.push([def.name, def.icon || '👾', def.id]);
    MON[def.id] = def.draw ? { draw: def.draw } : { rows: def.rows, pal: def.pal, y: def.y ?? 24 };
    const [k, v] = def.codex || ['goldPct', 3];
    CODEX.monsters.push({ id: def.id, name: def.name, grade: def.grade || '일반', icon: def.icon || '👾', fx: [[k, v]] });
  },
  addEffect(name, mod) { PFXLib.FX[name] = mod; },
  // 마을의 [🧩 모드] 창 안에 버튼을 추가: { label, sub, cls, onClick }
  addMenuButton(b) { this.menuButtons.push({ mod: this._cur, ...b }); },
  addWeapon(def) { this._addGear('sword', def); },
  addArmor(def) { this._addGear('armor', def); },
  // 장비 공통: 등급별 이름 풀과 도감에 추가. 도감 효과를 안 주면 같은 등급 첫 장비의 효과를 빌려 쓴다
  _addGear(kind, def) {
    const g = def.grade || '일반', pool = kind === 'sword' ? SWORD_POOL : ARMOR_POOL, list = kind === 'sword' ? CODEX.swords : CODEX.armors;
    if (!pool[g]) return console.warn('[mod] 잘못된 등급', g);
    if (pool[g].includes(def.name)) return console.warn('[mod] 이미 있는 장비', def.name);
    pool[g].push(def.name);
    if (def.drawIcon) ITEM_ICON_MOD[def.name] = def.drawIcon;
    list.push({ id: def.name, name: def.name, grade: g, fx: def.codex ? [def.codex] : list.find(e => e.grade === g).fx });
  },
  // 새 월드: 배율 1, 기본 몬스터 목록을 기본값으로 하고 def 로 덮어쓴다
  addWorld(def) {
    if (WORLDS.some(w => w.id === def.id)) return console.warn('[mod] 이미 있는 월드', def.id);
    WORLDS.push({ mult: 1, normal: NORMAL_MONSTERS, elite: ELITE_MONSTERS, boss: BOSS_MONSTERS, ...def });
  },
  addMonsterArt(id, art) { MON[id] = art.draw ? { draw: art.draw } : { rows: art.rows, pal: art.pal, y: art.y ?? 24 }; },

  // 모드 전용 모달: html 문자열을 그대로 그린다 (원본과 같은 방식)
  openModal: (id, width, title, html) => openModal('mod-' + id, { width, title, html }),
  closeModal: (id) => closeModal('mod-' + id),
  fx: (name, o, t) => sp(name, o, t),
  anchors: () => battleAnchors(),
  sfx: (n, d) => sfx(n, d),
  addSfx: (name, params) => { SFX[name] = params; },
};

// <script> 태그를 붙여 외부 JS 로드 (모드는 번들이 아닌 public/ 의 일반 스크립트라 import 대신 이 방식)
function loadScript(src) {
  return new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
}
// mods/mods.js 를 읽고 그 안에서 등록한 모드가 모두 로드될 때까지 기다린다
export async function loadAllMods() {
  try { await loadScript('mods/mods.js'); } catch (e) { /* 모드 목록 없음 */ }
  await PD._loading;
}
