// 상단 바 · 타이틀 · 마을 · 전투 · 대장간 · 캐릭터 화면 (원본 index.html 마크업 + render* 함수 이식)
import { useEffect, useRef } from 'react';
import {
  S, stats, fmt, GRADES, CHEST_LV, SKILLS, RELICS, RUNE_TYPES, RUNE_TIERS, RUNE_SETS, PET_BY_ID, WORLDS, SAVE_KEY,
  runeSetTier, runeBonus, codexCount, codexTotal, enhanceStatus, enhanceInfo, isMaxed, equipBonus, stepUp, starBadge, nextStepLabel,
  canRankUp, rankUpTarget, canInfuseRainbow, getChestMultiPulls, curWorld, ownedSkill, skillEst, sortedSkills, dmgReduction,
  HeroView, heroViews, drawPet, drawTitleBackdrop, drawForgeBackdrop, drawSwordIcon, drawArmorIcon,
} from '../engine/core.js';
import { UI, refresh, openModal } from '../engine/store.js';
import {
  heroes, switchScene, setStage, startBattle, stageKind, speedUnlocked, playerAttack, playerSkill, playerPotion,
  toggleAuto, cycleSpeed, retreat, skipResolve, nextFloor,
} from '../engine/battle.js';
import { stageLabel, stageSearchGo, openChest, goForge, forgeTab, forgeOnce, forgeAuto, forgeRankUp, forgeRainbow } from '../engine/actions.js';
import { cycleVolume, sfxVolume } from '../engine/sfx.js';
import { PD } from '../engine/pd.js';
import { Canvas, ItemIcon, GradeTag, OptPill, TierBadge, SetRows, gcol, swordTitle, armorTitle } from './common.jsx';
import { SortBar, openReroll } from './modals/CoreModals.jsx';
import { hasUnclaimedAchievements } from './modals/AchievementsModal.jsx';
import { openRunes } from './modals/RunesModal.jsx';

// 모든 화면은 항상 마운트되어 있고, 현재 화면(UI.scene)만 'active' 클래스로 보이게 한다.
// (그래서 전투 캔버스 같은 DOM 요소를 엔진이 id 로 바로 찾아 쓸 수 있다)
const scene = (id) => `scene${UI.scene === id ? ' active' : ''}`;
const volIcon = () => (sfxVolume() >= 1 ? '🔊' : sfxVolume() > 0 ? '🔉' : '🔇');

// 영웅 캔버스: 기본 아틀라스의 애니메이션을 재생한다.
// slot: battle.js heroes 객체에 등록할 이름('menu' · 'battle' · 'char'). 엔진이 heroes[slot] 으로 동작을 지시한다.
// still: true 면 정지 화면 → 코스튬(스킨·오라·마법진)이 바뀔 때만 다시 그린다.
// 언마운트 시 heroViews 에서 빼고, 같은 slot 에 새 뷰가 이미 들어왔으면 지우지 않는다.
function HeroCanvas({ slot, still, id }) {
  const ref = useRef(null);
  useEffect(() => {
    const view = new HeroView(ref.current, 'right', still);
    heroes[slot] = view;
    return () => { heroViews.delete(view); if (heroes[slot] === view) delete heroes[slot]; };
  }, [slot, still]);
  const c = S.hero.costumes || {};
  useEffect(() => { if (still) heroes[slot]?.draw(); }, [still, slot, c.skin, c.aura, c.circle]);
  return <canvas ref={ref} id={id} />;
}
// 동행 중인 펫 그림. 장착한 펫이 없으면 아무것도 안 그린다.
function PetCanvas({ style, id }) {
  const pet = S.hero.pets?.equipped;
  return pet ? <Canvas id={id} draw={cv => drawPet(cv, pet)} deps={[pet]} style={{ ...style, display: 'block' }} /> : null;
}

// 상단 바: HP 막대, 골드·열쇠·무지개 조각·스테이지 칩, 효과음 볼륨 버튼(cycleVolume).
// 타이틀 화면에서는 숨긴다.
export function TopBar() {
  const st = stats(), h = S.hero;
  return (
    <div id="top-bar" className={UI.scene === 'scene-title' ? 'hidden' : ''}>
      <div className="hp-plate">❤️<div className="hp-box"><div className="hp-fill" style={{ width: (h.hp / st.maxHp * 100) + '%' }} /><span>{fmt(h.hp)} / {fmt(st.maxHp)}</span></div></div>
      <div className="chips">
        <div className="chip" style={{ color: 'var(--gold)' }}>🪙 {fmt(h.gold)}G</div>
        <div className="chip" style={{ color: '#70a1ff' }}>🗝️ {h.keys}개</div>
        <div className="chip" style={{ color: 'var(--pink)' }}>🌈 조각 {h.rainbowShards || 0}개</div>
        <div className="chip" style={{ color: 'var(--cyan)' }}>🏰 Stage {S.stage} / {S.maxStage}</div>
        <button className="chip" type="button" style={{ cursor: 'pointer', color: 'var(--text)' }} title={`효과음 ${Math.round(sfxVolume() * 100)}%`} onClick={() => { cycleVolume(); refresh(); }}>{volIcon()}</button>
      </div>
    </div>
  );
}

// 타이틀 화면: 게임 시작(→ 마을), 데이터 초기화(저장 삭제 후 새로고침), 불러온 모드 목록.
export function TitleScene() {
  function reset() {
    if (!confirm('정말로 모든 진행 데이터를 초기화하고 새로 시작하시겠습니까?')) return;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
    location.reload();
  }
  return (
    <section className={scene('scene-title')} id="scene-title">
      <Canvas id="title-bg" draw={drawTitleBackdrop} deps={[]} />
      <div className="title-head"><h1>PIXEL DUNGEON</h1><div className="title-sub">⚔️ 16-BIT DARK FANTASY PIXEL EDITION ⚔️</div></div>
      <div className="title-actions">
        <button className="btn orange" onClick={() => switchScene('scene-menu')}>⚔️ 게임 시작 [Enter]</button>
        <button className="btn" onClick={reset}>🔄 데이터 초기화 (새 게임)</button>
        {PD.mods.length > 0 && <div style={{ fontSize: '.75rem', color: 'var(--sub)', textAlign: 'center' }}>🧩 모드: {PD.mods.map(m => `${m.name || m.id}${m.version ? ' v' + m.version : ''}`).join(', ')}</div>}
      </div>
    </section>
  );
}

// ----- 마을 -----
// 층 선택 바: 월드 선택(월드가 2개 이상일 때만), 층 이동 버튼/드롭다운, 층 검색.
// 드롭다운은 최고층부터 1층까지 검색어(UI.query)에 맞는 층만 나열한다.
// 현재 층이 걸러져 빠졌으면 맨 앞에 끼워 넣어 <select> 값이 항상 목록에 있게 한다.
// 월드를 바꾸면 반복사냥 층(S.repeatStage)은 해제된다.
function StageBar() {
  const q = UI.query.trim().toLowerCase(), opts = [];
  for (let s = S.maxStage; s >= 1; s--) { const l = stageLabel(s); if (!q || String(s).includes(q) || l.toLowerCase().includes(q)) opts.push([s, l]); }
  if (!opts.some(([s]) => s === S.stage)) opts.unshift([S.stage, opts.length ? stageLabel(S.stage) : `검색 결과 없음 (현재: Stage ${S.stage})`]);
  const setWorld = (id) => { S.world = id; S.repeatStage = null; refresh(); };
  return (
    <div className="stage-bar">
      {WORLDS.length > 1 && <div className="stage-row">
        <label>🌍 월드 선택:</label>
        <select value={S.world} onChange={e => setWorld(e.target.value)}>{WORLDS.map(w => <option key={w.id} value={w.id}>{w.icon} {w.name}{w.mult && w.mult !== 1 ? ` (난이도 x${w.mult})` : ''}</option>)}</select>
        <small style={{ color: 'var(--sub)' }}>{curWorld().desc || ''}</small>
      </div>}
      <div className="stage-row">
        <label>🗺️ 층 선택:</label>
        {[[-10, '◀10'], [-1, '◀']].map(([d, l]) => <button key={d} className="btn mini" onClick={() => setStage(S.stage + d)}>{l}</button>)}
        <select value={S.stage} onChange={e => setStage(+e.target.value)}>{opts.map(([s, l]) => <option key={s} value={s}>{l}</option>)}</select>
        {[[1, '▶'], [10, '10▶']].map(([d, l]) => <button key={d} className="btn mini" onClick={() => setStage(S.stage + d)}>{l}</button>)}
        <button className="btn mini gold" onClick={() => setStage(S.maxStage)}>최고층</button>
      </div>
      <div className="stage-row">
        <label>🔍 층 검색:</label>
        <input id="stage-search" type="text" placeholder="층 번호 또는 보스/엘리트 검색 (예: 50, 보스)" value={UI.query}
          onChange={e => { UI.query = e.target.value; refresh(); }} onKeyDown={e => { if (e.key === 'Enter') stageSearchGo(); }} />
        <button className="btn mini cyan" onClick={stageSearchGo}>이동</button>
        {UI.query && <button className="btn mini" onClick={() => { UI.query = ''; refresh(); }}>초기화</button>}
      </div>
    </div>
  );
}
// 상자 등급(lv)별 뽑기 확률 표시. cl.r = 등급별 가중치 [일반, 희귀, 영웅, 전설, 신화].
// 장비 상자: Lv.10 부터 전설 0.1% · 신화 0.01% 가 생기고, 나머지 확률을 일반~영웅 비율로 나눈다.
// 스킬 상자: 전설·신화 확률은 가중치에 비례하되 상한(1.8% · 0.4%)이 있다.
// (표시용 계산이다. 실제 뽑기 확률 로직은 엔진 쪽에 있다)
function ChestRates({ lv, cl }) {
  const sum = cl.r[0] + cl.r[1] + cl.r[2];
  const eLeg = lv >= 10 ? 0.1 : 0, eMyth = lv >= 10 ? 0.01 : 0, eRem = 100 - (eLeg + eMyth);
  const sLeg = Math.min(1.8, cl.r[3] * 0.2), sMyth = Math.min(0.4, cl.r[4] * 0.15), sRem = 100 - (sLeg + sMyth);
  const base3 = (k) => <><span style={{ color: '#b2bec3' }}>일반 {(cl.r[0] / sum * k).toFixed(1)}%</span> · <span style={{ color: '#00cec9' }}>희귀 {(cl.r[1] / sum * k).toFixed(1)}%</span> · <span style={{ color: '#a55eea' }}>영웅 {(cl.r[2] / sum * k).toFixed(1)}%</span></>;
  const high2 = (leg, myth, legDec) => <> · <span style={{ color: '#f5b942' }}>전설 {leg.toFixed(legDec)}%</span> · <span style={{ color: '#ff5e97' }}>신화 {myth.toFixed(2)}%</span></>;
  const lbl = { display: 'inline-block', width: 116, whiteSpace: 'nowrap' };
  return (
    <div style={{ fontSize: '.73rem', lineHeight: 1.6, marginTop: 3 }}>
      <div><b style={{ ...lbl, color: 'var(--gold)' }}>🗡️🛡️ 장비 상자:</b>{base3(eRem)}{lv >= 10 ? high2(eLeg, eMyth, 1) : <> <span style={{ color: 'var(--sub)' }}>[Lv.10 전설/신화 해금]</span></>}</div>
      <div><b style={{ ...lbl, color: 'var(--purple-g)' }}>✨ 스킬 상자:</b>{base3(sRem)}{high2(sLeg, sMyth, 2)}</div>
    </div>
  );
}
// 상자 한 줄: 보유 열쇠로 가능한 n연차 버튼들(getChestMultiPulls)을 그리고 openChest(type, 횟수) 호출.
function ChestRow({ n, title, color, type, sub }) {
  return (
    <div className="chest-row wide">
      <div className="hd"><span className="num" style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b0d13', border: '2px solid var(--iron)', color: 'var(--gold)', fontSize: '.8rem' }}>{n}</span><div className="tx"><b style={{ color }}>{title}</b><small>{sub}</small></div></div>
      <div className="bt">{getChestMultiPulls(S.hero.keys).map(p => <button key={p} className={`btn ${p === 1 ? '' : p === 10 ? 'cyan' : p === 100 ? 'gold' : p === 1000 ? 'orange' : 'purple'}`} onClick={() => openChest(type, p)}>{fmt(p)}회 (🗝️{fmt(p)})</button>)}</div>
    </div>
  );
}
// 마을 메뉴 버튼: 번호(n) + 제목(main) + 설명(sub). wide 면 두 칸 차지.
function MenuBtn({ n, cls = '', main, sub, onClick, wide }) {
  return <button className={`btn mbtn ${cls}${wide ? ' wide' : ''}`} onClick={onClick}><span className="num">{n}</span><span className="tx"><span>{main}</span><small>{sub}</small></span></button>;
}
// 마을(메인 메뉴) 화면: 왼쪽 영웅 카드(장비·주요 스탯), 오른쪽 층 선택 + 기능 버튼 모음.
// 버튼은 대부분 openModal(id) 로 모달을 열거나, 전투 시작/대장간/캐릭터 화면으로 이동한다.
// k = 층 종류(b50 · boss · elite · normal), m = 50층마다 오르는 심연각성 단계.
// 현재 층이 최고층보다 낮으면 반복사냥(골드 80%)임을 안내한다.
export function MenuScene() {
  const h = S.hero, st = stats(), s = S.stage, k = stageKind(s), m = Math.floor(s / 50);
  const desc = { b50: '🔥 [50층 심연 대군주 보스전!]', boss: '👑 [보스전 출현!]', elite: '⭐ [엘리트 정예 + 일반 룬 드랍!]', normal: '일반 던전 탐험' }[k];
  const lv = S.chestLevel, cl = CHEST_LV[lv];
  const sellSub = lv === 10 ? '🗡️ 장비 상자: 일반~영웅 (상자 Lv.10 특권: 🌟전설 0.1% · 🌌신화 0.01% 해금!)' : '🗡️ 장비 상자: 일반~영웅 (대장간 무료 승급 가능 · 상자 Lv.10 달성 시 전설/신화 해금!)';
  const T = runeSetTier(), runeTotal = RUNE_TYPES.reduce((a, t) => a + h.runeCounts[t.id].reduce((x, y) => x + y, 0), 0);
  const relicSum = RELICS.reduce((a, r) => a + (S.relics[r.id] || 0), 0);
  const spd = !speedUnlocked() ? <span style={{ color: 'var(--dim)' }}>🔒 10스테이지 클리어 후 해금</span>
    : <span style={{ color: S.battleSpeed === 'skip' ? 'var(--orange-g)' : 'var(--cyan)' }}>현재: {{ 1: '1배속', 2: '2배속', skip: '⚡ 스킵 (전투 생략)' }[S.battleSpeed]} (클릭하여 변경)</span>;
  const gear = [
    ['🗡️ 검', 'var(--gold)', <b style={{ color: gcol(h.sword.grade) }}>{swordTitle(h.sword)} {enhanceStatus(h.sword)}</b>],
    ['🛡️ 갑옷', 'var(--cyan)', <b style={{ color: gcol(h.armor.grade) }}>{armorTitle(h.armor)} {enhanceStatus(h.armor)}</b>],
    ['⚔️ 공격력', 'var(--orange)', <b>{fmt(st.atk)}</b>], ['🛡️ 방어력', 'var(--green)', <b>{fmt(st.def)}</b>],
    ['💥 치명타', '#ffe37d', <b>{st.critRate.toFixed(1)}% ({st.critDmg}%)</b>], ['👑 보스피해 / 🍀 드랍', 'var(--pink)', <b>+{st.bossDmg}% / +{st.dropRate}%</b>],
  ];
  return (
    <section className={scene('scene-menu')} id="scene-menu">
      <div className="menu-body">
        <div className="panel hero-card">
          <div className="hero-name">모험가</div>
          <div className="avatar" style={{ position: 'relative' }}><HeroCanvas slot="menu" still id="menu-hero" /><PetCanvas style={{ position: 'absolute', bottom: 0, right: -18, width: 34, height: 34 }} /></div>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>{gear.map(([l, c, v]) => <div key={l} className="gear-row"><span style={{ color: c }}>{l}</span>{v}</div>)}</div>
        </div>
        <div className="panel menu-opts">
          <div className="banner"><span>🏰 마을 광장 (MAIN MENU)</span><span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><small>[Enter] 던전 입장 · [ESC] 타이틀</small><button className="btn mini purple" onClick={() => openModal('mods')}>🧩 모드 ({PD.mods.length})</button></span></div>
          <StageBar />
          <div className="menu-grid">
            <MenuBtn n={1} cls="orange" wide main="⚔️ 던전 입장 [Enter]" sub={`Stage ${s} - ${desc}${s >= 50 ? ` · 심연각성 Lv.${m}` : ''}${s < S.maxStage ? ' · 🔁 반복사냥 (골드 80%)' : ''}`} onClick={startBattle} />
            <MenuBtn n="★" cls="gold" wide main="💪 영웅 훈련소 (골드로 7대 스탯 영구 강화)" sub="공격력 · 방어력 · 드랍률 · 치확 · 치피 · 최대체력 · 보스피해(최대 Lv.1000)" onClick={() => openModal('stats')} />
            <div className="chest-lv wide">
              <div className="top"><span>📦 소환 상자 등급 Lv.{lv} / 10</span><span>{lv >= 10 ? 'EXP: MAX (최고 등급 달성!)' : `EXP: ${S.chestExp} / ${cl.req} (상자 1회당 +1)`}</span></div>
              <div className="bar12"><div style={{ width: `${lv >= 10 ? 100 : S.chestExp / cl.req * 100}%` }} /></div>
              <ChestRates lv={lv} cl={cl} />
            </div>
            <ChestRow n={2} title="🗡️ 검 상자 열기" color="var(--gold)" type="sword" sub={sellSub} />
            <ChestRow n={3} title="🛡️ 방어구 상자 열기" color="var(--cyan)" type="armor" sub={sellSub} />
            <ChestRow n={4} title={`✨ 스킬 상자 열기 (총 ${SKILLS.length}종)`} color="var(--purple-g)" type="skill" sub="낮은 등급 스킬 대폭 상향 패치 · 전설/신화 희귀 등장" />
            <MenuBtn n={5} main="🔨 검 초월 강화 & 승급" sub="+10강 & 별 초월 & 전설/신화 승급 & 무지개별" onClick={() => goForge('sword')} />
            <MenuBtn n={6} main="🛡️ 방어구 초월 강화 & 승급" sub="+10강 & 별 초월 & 전설/신화 승급 & 무지개별" onClick={() => goForge('armor')} />
            <MenuBtn n={7} main="📜 캐릭터 정보" sub="장비 & 룬 & 상세 스탯" onClick={() => switchScene('scene-character')} />
            <MenuBtn n={8} cls="purple" main="⚡ 스킬 장착 & 옵션 재조정" sub={`장착 ${h.equippedSkills.length}/4 · ${h.autoCast ? '자동 시전 (AUTO)' : '수동 선택 (MANUAL)'}`} onClick={() => openModal('skills')} />
            <MenuBtn n={9} cls="gold" main="📖 모험가 도감 & 수집 보상" sub={`수집 ${codexCount()}/${codexTotal()} (${Math.floor(codexCount() / codexTotal() * 100)}%) · 구간별 보상`} onClick={() => openModal('codex')} />
            <MenuBtn n={10} cls="cyan" main="🏺 고대 유물 발굴 (최대 Lv.100)" sub={`총 유물 Lv.${relicSum} / 1000`} onClick={() => openModal('relics')} />
            <MenuBtn n={11} cls="green" main="💎 보유 룬 & 룬 합성소" sub={`총 ${runeTotal}개 · 최고 세트: ${T >= 0 ? RUNE_SETS[T].label : '세트 미완성'}`} onClick={openRunes} />
            <MenuBtn n={12} cls="purple" main="🎭 영웅 코스튬 상점" sub="스킨 의상 · 무기 오라 · 마법진 (골드 소모)" onClick={() => openModal('costumes')} />
            <MenuBtn n={13} cls="green" main="🐾 신비의 펫 둥지" sub={`보유 펫 ${Object.keys(h.pets?.owned || {}).length}마리 · 동행: ${h.pets?.equipped ? PET_BY_ID[h.pets.equipped]?.name : '미동행'}`} onClick={() => openModal('pets')} />
            <MenuBtn n={14} cls="gold" main={<>🏆 영웅 업적의 전당{hasUnclaimedAchievements() && <span className="red-dot">!</span>}</>} sub="도감 · 처치 · 강화 등 열쇠/골드 수급" onClick={() => openModal('achievements')} />
            <MenuBtn n={15} cls="red" main="👹 차원 레이드 포탈" sub="거대 보스 토벌 (무지개별 조각 & 대량 골드 파밍)" onClick={() => openModal('raid')} />
            <MenuBtn n={16} main="⏩ 전투 배속 설정" sub={spd} onClick={() => openModal('speed')} />
            <MenuBtn n={0} cls="red" wide main="🚪 타이틀 화면으로 [ESC]" sub="게임 시작 화면으로 복귀" onClick={() => switchScene('scene-title')} />
          </div>
        </div>
      </div>
    </section>
  );
}

// ----- 전투 -----
// 전투 일지. 렌더 때마다(의존성 배열 없음) 맨 아래로 스크롤해 최신 줄이 보이게 한다.
function BattleLog() {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; });
  return <div className="log-box" ref={ref}>{UI.log.map(l => <div key={l.id} className={l.cls}>{l.text}</div>)}</div>;
}
// 렌더 안에서 정의하면 매번 다른 컴포넌트로 보여 버튼이 통째로 다시 만들어지므로 바깥에 둔다
const Slot = ({ cls = '', dis, act, ic, nm, cd }) => <button className={`dslot ${cls}`} disabled={dis} onClick={act}><span className="ic">{ic}</span><span className="nm">{nm}</span>{cd ? <span className="cd">{cd}</span> : null}</button>;
// 전투 하단 행동 버튼 줄: 공격 · 스킬 4칸 · 물약 · 자동/수동 · 배속 · 귀환.
// 공격·스킬·물약은 전투 중이고 내 차례(can)일 때만, 쿨타임이 남으면 비활성.
// 배속은 speedUnlocked() 전까지 잠금 표시.
function Dock() {
  const h = S.hero, can = S.battle.inBattle && S.battle.isPlayerTurn, st = stats();
  return (
    <div className="dock">
      <Slot cls="hl" dis={!can} act={playerAttack} ic="🗡️" nm="공격" />
      {[0, 1, 2, 3].map(i => { const sk = h.equippedSkills[i] && ownedSkill(h.equippedSkills[i]);
        return sk ? <Slot key={i} dis={!can || sk.cooldown > 0} act={() => playerSkill(i)} ic={sk.icon} nm={sk.name} cd={sk.cooldown} /> : <Slot key={i} dis ic="➖" nm="비어있음" />; })}
      <Slot dis={!can || h.potionCooldown > 0} act={playerPotion} ic="🧪" nm={`물약(${Math.round(st.potion * 100)}%)`} cd={h.potionCooldown} />
      <Slot act={toggleAuto} ic="⚙️" nm={h.autoCast ? 'AUTO' : 'MANUAL'} />
      {speedUnlocked() ? <Slot cls={S.battleSpeed === 'skip' ? 'hl' : ''} act={cycleSpeed} ic="⏩" nm={{ 1: '1배속', 2: '2배속', skip: '⚡스킵' }[S.battleSpeed]} /> : <Slot dis ic="⏩" nm="🔒잠금" />}
      <Slot cls="red" act={retreat} ic="🏃" nm="귀환[ESC]" />
    </div>
  );
}
// 전투 화면: 양쪽 HP HUD, 스테이지 배지(레이드면 '차원 레이드'), 반복사냥 중 '다음층 도전' 버튼,
// 전투 무대(배경·영웅·펫·몬스터·이펙트 캔버스), 행동 버튼(Dock), 전투 일지.
// 무대의 canvas/float-layer 는 id 로 엔진(battle.js 등)이 직접 그린다. React 는 자리만 마련한다.
// 레이드 중에는 남은 턴(b.raidTurnsLeft)을 상단에, 스킵 배속이면 '즉시 결착' 오버레이를 띄운다.
export function BattleScene() {
  const h = S.hero, st = stats(), mon = S.battle.monster, b = S.battle;
  const k = stageKind(S.stage), zone = k === 'b50' ? `${Math.floor(S.stage / 50) * 50}층 심연 대군주` : k === 'boss' ? '보스 룸' : k === 'elite' ? '엘리트 구역' : (S.world === 'normal' ? '지하 복도' : curWorld().name);
  const raid = b.inBattle && b.isRaid;
  return (
    <section className={scene('scene-battle')} id="scene-battle">
      <div className="b-hud">
        <div className="side hero"><div className="gem">❤️</div>
          <div className="info"><div className="nm"><span style={{ color: 'var(--cyan)' }}>모험가</span><span>{fmt(h.hp)}/{fmt(st.maxHp)}</span></div><div className="bar18 hero"><div style={{ width: (h.hp / st.maxHp * 100) + '%' }} /></div></div></div>
        <div className="center">
          <div className={`stage-badge${S.stage >= 50 ? ' abyss' : ''}`}>{raid ? '👹 차원 레이드' : `${WORLDS.length > 1 ? curWorld().icon + ' ' : ''}STAGE ${S.stage} (${zone})`}</div>
          <div className={`repeat-ctl${S.repeatStage && S.stage < S.maxStage && !raid ? ' on' : ''}`}><span>🔁 반복중 (골드 80%)</span><button className="btn mini gold" onClick={nextFloor}>🔼 다음층 도전</button></div>
        </div>
        <div className="side enemy"><div className="gem">{mon?.icon}</div>
          <div className="info"><div className="nm"><span style={{ color: 'var(--gold)' }}>{mon?.name}</span><span>{mon && `${fmt(mon.hp)}/${fmt(mon.maxHp)}`}</span></div><div className="bar18 enemy"><div style={{ width: mon ? (mon.hp / mon.maxHp * 100) + '%' : 0 }} /></div></div></div>
      </div>
      <div className="arena" id="battle-viewport">
        {raid && <div style={{ position: 'absolute', top: 8, left: '50%', transform: 'translateX(-50%)', background: 'rgba(139,24,36,0.92)', border: '2px solid var(--red)', padding: '4px 12px', fontSize: '.78rem', fontWeight: 'bold', color: '#fff', zIndex: 20, borderRadius: 4, boxShadow: '0 0 10px rgba(255,71,87,0.6)' }}>⏳ 차원 붕괴까지: <span style={{ color: 'var(--gold)' }}>{b.raidTurnsLeft}</span>턴</div>}
        <canvas className="bg" id="battle-bg" />
        <div className="actor hero" id="hero-actor"><HeroCanvas slot="battle" id="hero-battle-canvas" /><PetCanvas id="pet-battle-canvas" style={{ position: 'absolute', bottom: 0, left: -32, width: 36, height: 36 }} /></div>
        <div className="actor enemy" id="enemy-actor"><canvas id="monster-battle-canvas" /></div>
        <canvas className="fx" id="battle-fx-canvas" />
        <div id="float-layer" />
        <div className={`skip-overlay${speedUnlocked() && S.battleSpeed === 'skip' && b.inBattle ? ' on' : ''}`}><button className="btn orange" onClick={skipResolve}>⚡ 스킵 (즉시 결착) [Enter]</button></div>
      </div>
      <Dock />
      <div className="b-log"><div className="hd"><span>📜 실시간 전투 일지</span><span>턴 {b.turn}</span></div><BattleLog /></div>
    </section>
  );
}

// ----- 대장간 -----
// 대장간 화면: 왼쪽 제단(장비 아이콘·별 배지·안내 문구·기록), 오른쪽 강화 정보와 버튼.
// k = 강화 대상('sword' | 'armor'), nxt = 한 단계 올렸을 때의 보너스
//   (복사본에 stepUp 을 적용해 미리 계산하므로 실제 장비는 바뀌지 않는다).
// 버튼은 상태에 따라 하나만: 승급 가능 → 무료 승급, 무지개 각성 가능 → 각성, 그 외 → 1회/연속 강화.
// 강화 중(busy)·최대치·골드 부족이면 강화 버튼 비활성.
export function ForgeScene() {
  const k = S.forgeTarget, e = S.hero[k], info = enhanceInfo(e), max = isMaxed(e), busy = UI.forgeBusy;
  const cur = equipBonus(k), nxt = max ? cur : (() => { const c = structuredClone(e); stepUp(c); return equipBonus(k, c); })();
  const dis = busy || max || S.hero.gold < info.cost;
  return (
    <section className={scene('scene-forge')} id="scene-forge">
      <div className="sub-head">🔨 고대 룬 & 초월 대장간 (TRANSCEND FORGE)<button className="btn" onClick={() => switchScene('scene-menu')}>🏠 마을 광장으로 복귀 [ESC]</button></div>
      <div className="forge-body">
        <div className="altar" id="forge-altar">
          <Canvas className="bg" id="forge-bg" draw={drawForgeBackdrop} deps={[]} />
          <canvas className="fx" id="forge-fx-canvas" />
          <div className="hammer" id="forge-hammer">🔨</div>
          <div className="magic-circle"><ItemIcon id="forge-item-canvas" kind={k} grade={e.grade} name={e.name} /></div>
          <div className="forge-title"><span style={{ color: gcol(e.grade) }}>{k === 'sword' ? swordTitle(e) : armorTitle(e)} {enhanceStatus(e)}</span></div>
          <div className="star-badge">{starBadge(e)}</div>
          <div className={`live-banner${UI.banner.cls ? ' ' + UI.banner.cls : ''}`}>{UI.banner.text}</div>
          <div className="ticker">{UI.ticker.map(t => <div key={t.id}><span style={{ color: t.color }}>{t.tag}</span> {t.text}</div>)}</div>
        </div>
        <div className="panel forge-side">
          <div className="tabs2">
            <button className={`btn ${k === 'sword' ? 'orange' : ''}`} disabled={busy} onClick={() => forgeTab('sword')}>🗡️ 검 강화</button>
            <button className={`btn ${k === 'armor' ? 'orange' : ''}`} disabled={busy} onClick={() => forgeTab('armor')}>🛡️ 방어구 강화</button>
          </div>
          <div className="finfo">
            <div className="r"><span>현재 강화 단계:</span><b style={{ color: 'var(--cyan)' }}>{enhanceStatus(e)} → {nextStepLabel(e)}</b></div>
            <div className="r"><span>현재 → 다음 보너스:</span><b style={{ color: 'var(--green)' }}>+{fmt(nxt)} {max ? '(최대치 도달)' : '(초월 강화 상승)'}</b></div>
            <div className="r"><span>1회 강화 비용:</span><b style={{ color: 'var(--gold)' }}>{max ? '-' : fmt(info.cost) + ' Gold'}</b></div>
            <div className="r"><span>실패 보정 (장인의 기운):</span><b style={{ color: 'var(--green)' }}>+{e.pityBonus.toFixed(1)}%</b></div>
            <div>최종 성공 확률 (기본 + 실패 보정):</div>
            <div className="rate-bar"><div style={{ width: `${max ? 100 : info.final}%` }} /><span>{max ? 'MAX' : `${info.final.toFixed(1)}% (기본 ${info.base.toFixed(1)}% + 보정 ${e.pityBonus.toFixed(1)}%)`}</span></div>
            <div className="fhelp">• 일반~희귀: +10강 후 동별/은별/금별 5성까지 초월<br />• 영웅 금별5성 달성 시 → [전설 등급]으로 승급!<br />• 전설 금별5성 달성 시 → [신화 등급]으로 승급!<br />• 신화 금별5성 달성 시 → 차원 레이드 무지개별 조각 5개로 [🌟 큰 무지개별] 최종 각성!</div>
          </div>
          {canRankUp(e) ? <button className="btn gold full" style={{ padding: 14, fontSize: '1rem' }} onClick={() => forgeRankUp(k)}>👑 {rankUpTarget(e)} 등급으로 무료 승급하기 (0G)</button>
            : canInfuseRainbow(e) ? <button className="btn rainbow full" style={{ padding: 14, fontSize: '1rem' }} onClick={() => forgeRainbow(k)}>🌟 큰 무지개별 완성 각성! (무지개별 조각 5개 소모 / 보유: {S.hero.rainbowShards || 0}개)</button>
              : <>
                <button className="btn orange full" style={{ padding: 14 }} disabled={dis} onClick={forgeOnce}>🔨 1회 강화 시도</button>
                <button className="btn gold full" disabled={dis} onClick={forgeAuto}>⚡ 최대 단계까지 연속 강화</button>
              </>}
          <button className="btn full" onClick={() => switchScene('scene-menu')}>🏠 마을로 돌아가기 [ESC]</button>
        </div>
      </div>
    </section>
  );
}

// ----- 캐릭터 -----
// 장비 카드 한 장 (아이콘 · 등급 태그 · 이름 · 설명). boss 면 보스 유물 테두리.
function GearCard({ boss, icon, tag, name, nc, sub }) {
  return <div className="gcard"><div className={`ib${boss ? ' boss' : ''}`}>{icon}</div><div className="gi">{tag}<b style={{ color: nc }}>{name}</b><small>{sub}</small></div></div>;
}
// 캐릭터 정보 화면: 상세 스탯 표, 장착 장비 4종(일반 검·갑옷 + 보스 유물 2종),
// 룬 보유 현황(종류별 최고 등급 hi · 총 개수)과 세트 효과, 보유 스킬 목록(정렬 UI.sort).
// 스킬 줄의 '옵션' 버튼은 openReroll 로 옵션 재조정 모달을 연다.
export function CharacterScene() {
  const h = S.hero, st = stats(), bs = h.bossSword, ba = h.bossArmor, U = runeBonus();
  const anyRune = RUNE_TYPES.some(t => h.runeCounts[t.id].some(n => n));
  const rows = [
    ['최대 HP', 'var(--red)', fmt(st.maxHp)], ['공격력 (ATK)', 'var(--orange)', fmt(st.atk)], ['방어력 (DEF)', 'var(--cyan)', fmt(st.def)],
    ['피해 감소율 (최대 75%)', 'var(--green)', (dmgReduction(st.def) * 100).toFixed(1) + '%'], ['치명타 확률 / 피해', '#ffe37d', `${st.critRate.toFixed(1)}% / ${st.critDmg}%`],
    ['보스 추가 피해', 'var(--pink)', `+${st.bossDmg}%`], ['드랍률 / 골드 획득', '#70a1ff', `+${st.dropRate}% / +${st.goldPct}%`],
    ['도감+유물 스킬 증폭', 'var(--purple-g)', `+${st.skillAmp}%`], ['보유 골드 / 열쇠', 'var(--gold)', `${fmt(h.gold)}G / ${h.keys}개`],
  ];
  return (
    <section className={scene('scene-character')} id="scene-character">
      <div className="sub-head">📜 모험가 상세 정보 (ESTATE ROSTER)<button className="btn" onClick={() => switchScene('scene-menu')}>🏠 마을 광장으로 복귀 [ESC]</button></div>
      <div className="char-body">
        <div className="panel char-left"><div className="pedestal"><HeroCanvas slot="char" still id="char-hero" /></div>
          <div>{rows.map(([l, c, v]) => <div key={l} className="stat-row"><span style={{ color: c }}>{l}</span><b>{v}</b></div>)}</div></div>
        <div className="char-right">
          <div className="panel"><div className="ptitle">⚔️ 장착 장비</div><div className="gear-grid">
            <GearCard icon={<ItemIcon kind="sword" grade={h.sword.grade} name={h.sword.name} />} tag={<GradeTag g={h.sword.grade} text={h.sword.grade + ' 검'} />} name={h.sword.name} nc="var(--gold)" sub={`${enhanceStatus(h.sword)} (공격력 +${fmt(equipBonus('sword'))})`} />
            <GearCard boss icon={<Canvas draw={cv => drawSwordIcon(cv, bs.attackBonus ? 6 : 0)} deps={[!!bs.attackBonus]} />} tag={<span className="tag epic">보스 유물 무기</span>} name={bs.name} nc="var(--purple-g)" sub={`공격력 +${fmt(bs.attackBonus)}`} />
            <GearCard icon={<ItemIcon kind="armor" grade={h.armor.grade} name={h.armor.name} />} tag={<GradeTag g={h.armor.grade} text={h.armor.grade + ' 갑옷'} />} name={h.armor.name} nc="var(--cyan)" sub={`${enhanceStatus(h.armor)} (방어력 +${fmt(equipBonus('armor'))})`} />
            <GearCard boss icon={<Canvas draw={cv => drawArmorIcon(cv, ba.defenseBonus ? 6 : 0)} deps={[!!ba.defenseBonus]} />} tag={<span className="tag epic">보스 유물 방어구</span>} name={ba.name} nc="var(--purple-g)" sub={`방어력 +${fmt(ba.defenseBonus)}`} />
          </div></div>
          <div className="panel"><div className="ptitle">💎 룬 보유 & 세트 효과 (일반 드랍 → 합성 승급)<button className="btn mini green" onClick={openRunes}>🔨 룬 합성소 열기</button></div>
            {anyRune ? <div className="rune-pills">
              {RUNE_TYPES.map(t => { const a = h.runeCounts[t.id]; let hi = -1; a.forEach((n, i) => { if (n) hi = i; }); const tot = a.reduce((x, y) => x + y, 0);
                return <span key={t.id} className="rpill" style={{ borderColor: hi >= 0 ? RUNE_TIERS[hi].color : '#2e3447' }}>{t.icon} {t.name}: {hi >= 0 ? <TierBadge i={hi} /> : '미보유'} (보유 {tot}개)</span>; })}
              <span className="rpill" style={{ borderColor: 'var(--gold)', color: 'var(--gold-b)' }}>📊 룬 총합: 공+{fmt(U.atk)} · 방+{fmt(U.def)} · HP+{fmt(U.hp)}{U.fin ? ` · 최종피해+${U.fin}%` : ''}</span>
            </div> : <div style={{ color: 'var(--dim)', fontSize: '.78rem', marginBottom: 10 }}>보유 중인 룬이 없습니다. (엘리트/보스 처치 시 일반 룬 드랍 → 합성 승급)</div>}
            <div style={{ fontSize: '.78rem', marginBottom: 6, fontWeight: 'bold' }}>3종 세트 완성 보너스 (누적 적용):</div><SetRows />
          </div>
          <div className="panel"><div className="ptitle">✨ 장착 및 보유 스킬 <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}><SortBar /><button className="btn mini purple" onClick={() => openModal('skills')}>⚡ 관리</button></span></div>
            <div className="skill-list">{sortedSkills(UI.sort).map(sk => { const si = h.equippedSkills.indexOf(sk.name);
              return <div key={sk.name} className={`srow${si >= 0 ? ' eq' : ''}`}><div className="l"><span>{si >= 0 ? <span className="slot-tag">슬롯 {si + 1}</span> : <span className="slot-tag off">미장착</span>} <span style={{ color: gcol(sk.grade) }}>[{sk.grade}]</span> {sk.icon} <b>{sk.name}</b> <span style={{ color: 'var(--cyan)' }}>Lv.{sk.level}</span></span><small style={{ color: 'var(--sub)' }}>예상 피해량: {fmt(skillEst(sk, st))} (쿨타임 {sk.maxCooldown}턴)</small>{sk.specialOption ? <OptPill o={sk.specialOption} /> : <small style={{ color: 'var(--dim)' }}>특수 옵션: 미각성</small>}</div><button className="btn mini cyan" onClick={() => openReroll(sk.name)}>🧬 옵션</button></div>; })}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
