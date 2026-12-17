// 상자 결과 · 스킬 관리 · 옵션 재조정 · 배속 · 전투 결과 · 모드 (원본 game.js 화면 코드 이식)
import { useEffect } from 'react';
import { S, stats, fmt, GRADES, CHEST_LV, SKILLS, getChestMultiPulls, OPT_TYPES, REROLL_COST, optText, skillEst, sortedSkills, ownedSkill, fxChest } from '../../engine/core.js';
import { UI, refresh, openModal, closeModal } from '../../engine/store.js';
import { toggleAuto, speedUnlocked, resultNext, resultRepeat, resultHome } from '../../engine/battle.js';
import { equipSkill, startReplace, assignSlot, unequip, moveSlot, doReroll, doRerollGuaranteed, GUARANTEED_REROLL_SHARDS, setSpeed, openChest } from '../../engine/actions.js';
import { PD } from '../../engine/pd.js';
import { Modal, CloseBtn, ItemIcon, OptPill, gcol } from '../common.jsx';
import TrainModal from './TrainModal.jsx';

// 모든 모달은 openModal(id, props) 로 열리고, props 가 그대로 컴포넌트 props 가 된다 (ModalHost 참고).
// Icon: 뽑기 결과 r(kind·grade·name)의 아이콘 / doneBtn: 모달 id 를 닫는 확인 버튼
const Icon = ({ r, ...rest }) => <ItemIcon kind={r.kind} grade={r.grade} name={r.name} {...rest} />;
const doneBtn = (id) => <button className="btn orange full" onClick={() => closeModal(id)}>확인 [Enter]</button>;

// ----- 상자 창 -----
// id 'chest'. 마을의 "소환 상자" 버튼으로 열림. 종류 탭(검·방어구·스킬)을 고르고 n회 개봉 버튼을 누르면 openChest.
// 결과 창(gacha/multi)은 이 창 위에 쌓이고, 확인하면 이 창으로 돌아와 이어서 뽑을 수 있다.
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
const CHEST_TABS = [['sword', '🗡️ 검 상자', 'var(--gold)'], ['armor', '🛡️ 방어구 상자', 'var(--cyan)'], ['skill', '✨ 스킬 상자', 'var(--purple-g)']];
function ChestModal() {
  const lv = S.chestLevel, cl = CHEST_LV[lv], t = UI.chestType;
  const sub = t === 'skill' ? `총 ${SKILLS.length}종 · 낮은 등급 스킬 대폭 상향 패치 · 전설/신화 희귀 등장`
    : lv === 10 ? '장비 상자: 일반~영웅 (상자 Lv.10 특권: 🌟전설 0.1% · 🌌신화 0.01% 해금!)'
      : '장비 상자: 일반~영웅 (대장간 무료 승급 가능 · 상자 Lv.10 달성 시 전설/신화 해금!)';
  return (
    <Modal id="chest" width={560} title="📦 소환 상자">
      <div className="chest-lv">
        <div className="top"><span>📦 소환 상자 등급 Lv.{lv} / 10</span><span>{lv >= 10 ? 'EXP: MAX (최고 등급 달성!)' : `EXP: ${S.chestExp} / ${cl.req} (상자 1회당 +1)`}</span></div>
        <div className="bar12"><div style={{ width: `${lv >= 10 ? 100 : S.chestExp / cl.req * 100}%` }} /></div>
        <ChestRates lv={lv} cl={cl} />
      </div>
      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        {CHEST_TABS.map(([k, label]) => <button key={k} className={`btn ${t === k ? 'orange' : ''}`} style={{ flex: 1 }} onClick={() => { UI.chestType = k; refresh(); }}>{label}</button>)}
      </div>
      <div className="chest-row" style={{ marginTop: 8 }}>
        <div className="hd"><div className="tx"><b style={{ color: CHEST_TABS.find(x => x[0] === t)[2] }}>{CHEST_TABS.find(x => x[0] === t)[1]} 열기 · 보유 열쇠 🗝️{fmt(S.hero.keys)}</b><small>{sub}</small></div></div>
        <div className="bt">{getChestMultiPulls(S.hero.keys).map(p => <button key={p} className={`btn ${p === 1 ? '' : p === 10 ? 'cyan' : p === 100 ? 'gold' : p === 1000 ? 'orange' : 'purple'}`} onClick={() => openChest(t, p)}>{fmt(p)}회 (🗝️{fmt(p)})</button>)}</div>
      </div>
      <CloseBtn id="chest" />
    </Modal>
  );
}

// ----- 상자 1회 -----
// id 'gacha'. props: head(상자 이름), r(뽑은 결과: 등급·이름·statText·banner·tagType), leveled(상자 레벨업 여부).
// 캔버스가 DOM 에 붙은 다음 프레임에 fxChest 이펙트를 재생한다 (tagType 'sell' 이면 판매 연출).
function GachaModal({ head, r, leveled }) {
  const c = gcol(r.grade);
  useEffect(() => { requestAnimationFrame(() => fxChest('gacha-fx-canvas', r.grade, r.tagType === 'sell', false)); }, [r]);
  return (
    <Modal id="gacha" width={460} title={`${head} 개봉!${leveled ? ` 🎉 상자 Lv.${S.chestLevel} 달성!` : ''}`}>
      <div className="reveal">
        <canvas className="fx" id="gacha-fx-canvas" /><div className="glow" style={{ background: c }} /><Icon r={r} className="item" />
        <div style={{ color: c, fontWeight: 'bold' }}>[{r.grade} 등급]</div>
        <div style={{ color: c, fontSize: '1.15rem', fontWeight: 'bold' }}>{r.icon ? r.icon + ' ' : ''}{r.name}</div>
        <div style={{ color: 'var(--cyan)', fontSize: '.8rem' }}>{r.statText}</div>
        <div className={`decision ${r.tagType}`}>{r.banner}</div>
      </div>
      {doneBtn('gacha')}
    </Modal>
  );
}

// ----- 상자 여러 번: 50회 미만은 카드, 이상은 요약 -----
const TAG_C = { equip: 'var(--green)', key: 'var(--cyan)', sell: 'var(--orange)' };
// id 'multi'. TAG_C: 결과 태그(장착·열쇠 환급·판매)별 색.
// p.batch 면 요약판(등급별 개수 p.counts · 하이라이트 p.highlights · 정산 p.gold/p.keys),
// 아니면 결과 카드 p.res 를 모두 나열하고 골드·열쇠 합계를 여기서 계산한다.
function MultiModal(p) {
  useEffect(() => { if (!p.batch) requestAnimationFrame(() => fxChest('multi-gacha-fx-canvas', p.best.grade, false, true)); }, [p]);
  if (p.batch) return (
    <Modal id="multi" width={680} title={`${p.head} ${fmt(p.n)}회 일괄 오픈 요약 결과`}>
      <div className="finfo" style={{ fontSize: '.84rem', textAlign: 'center' }}><b style={{ color: 'var(--gold)' }}>⚡ {p.head} {fmt(p.n)}회 초고속 일괄 오픈 완료!</b>{p.leveled && <> <span style={{ color: 'var(--green)' }}>🎉 상자 Lv.{S.chestLevel} 달성!</span></>}</div>
      <div className="batch-summary">
        {GRADES.map(g => <div key={g} className="batch-tier-box" style={{ borderColor: gcol(g) }}><div style={{ color: gcol(g), fontSize: '.76rem', fontWeight: 'bold' }}>{g}</div><div className="num" style={{ color: gcol(g) }}>{fmt(p.counts[g])}개</div><small style={{ color: 'var(--dim)' }}>({((p.counts[g] / p.n) * 100).toFixed(1)}%)</small></div>)}
      </div>
      {p.highlights.length > 0 && <>
        <div style={{ fontSize: '.78rem', fontWeight: 'bold', color: 'var(--cyan)', marginTop: 6 }}>✨ 주목할 만한 최고 획득 아이템 / 신규 장착:</div>
        <div className="batch-highlights">{p.highlights.map((r, i) => <div key={i} className="batch-highlight-card" style={{ borderColor: gcol(r.grade) }}><Icon r={r} /><span style={{ color: gcol(r.grade) }}>[{r.grade}] {r.name}</span><small style={{ color: 'var(--green)' }}>{r.tag}</small></div>)}</div>
      </>}
      <div className="mfoot" style={{ marginTop: 10 }}><span>📦 현재 상자: Lv.{S.chestLevel}</span><span style={{ color: 'var(--gold)', fontWeight: 'bold' }}>정산 합계: +{fmt(p.gold)}G{p.keys ? ` · 환급 열쇠 🗝️ +${p.keys}개` : ''}</span></div>
      {doneBtn('multi')}
    </Modal>
  );
  const gold = p.res.reduce((a, r) => a + r.gold, 0), keys = p.res.reduce((a, r) => a + r.keys, 0);
  return (
    <Modal id="multi" width={740} title={`${p.head} ${p.n}회 연속 개봉 결과!${p.leveled ? ` 🎉 상자 Lv.${S.chestLevel} 승급!` : ''}`}>
      <div className="mgrid"><canvas className="fx" id="multi-gacha-fx-canvas" />
        {p.res.map((r, i) => <div key={i} className={`mcard${r.tagType === 'equip' ? ' new' : ''}`} style={{ borderColor: gcol(r.grade), animationDelay: `${i * 0.04}s` }}><small style={{ color: gcol(r.grade) }}>[{r.grade}]</small><Icon r={r} /><b style={{ color: gcol(r.grade) }}>{r.name}</b><span className="t" style={{ color: TAG_C[r.tagType], borderColor: TAG_C[r.tagType] }}>{r.tag}</span></div>)}
      </div>
      <div className="mfoot"><span>📦 현재 소환 상자: Lv.{S.chestLevel}</span><span style={{ color: 'var(--gold)' }}>자동 정산 합계: +{fmt(gold)}G{keys ? ` · 열쇠 🗝️ +${keys}개` : ''}</span></div>
      {doneBtn('multi')}
    </Modal>
  );
}

// ----- 스킬 관리 -----
// 스킬 목록 정렬 버튼(기본·공격력·등급). UI.sort 를 바꾸며 캐릭터 화면에서도 같이 쓴다.
export function SortBar() {
  return <div className="sortbar">{[['default', '📋 기본순'], ['atk', '⚔️ 공격력순'], ['grade', '💎 등급순']].map(([k, l]) =>
    <button key={k} className={`btn mini ${UI.sort === k ? 'on gold' : ''}`} onClick={() => { UI.sort = k; refresh(); }}>{l}</button>)}</div>;
}
export const openReroll = (name) => openModal('reroll', { name });
// openReroll: 스킬 이름으로 옵션 재조정 모달 열기
// 스킬 관리 모달(id 'skills'): 위쪽 장착 슬롯 4칸(순서 이동·해제), 아래쪽 보유 스킬 목록.
// 슬롯이 가득 찬 상태에서 '슬롯 교체'를 누르면 UI.pending 에 그 스킬이 들어가고(startReplace),
// 슬롯 카드마다 '여기에 교체' 버튼(assignSlot)이 나타난다. aw(' await')는 그 대기 상태 강조 클래스.
function SkillsModal() {
  const h = S.hero, st = stats(), eq = h.equippedSkills, aw = UI.pending ? ' await' : '';
  return (
    <Modal id="skills" width={640} title="⚡ 스킬 선택 장착 & 옵션 재조정">
      <div style={{ fontSize: '.78rem', color: 'var(--sub)' }}>전투에 사용할 스킬을 최대 4개까지 선택하여 장착할 수 있습니다. (AUTO 모드 시 1번 → 4번 슬롯 순서로 우선 시전)</div>
      {UI.pending && <div style={{ color: 'var(--green)', fontWeight: 'bold' }}>🎯 [{UI.pending}] 스킬을 장착할 1~4번 슬롯을 선택하세요!</div>}
      <div className="deck">{[0, 1, 2, 3].map(i => {
        const sk = eq[i] && ownedSkill(eq[i]);
        if (!sk) return <div key={i} className={`dcard${aw}`}><small>슬롯 {i + 1} (비어있음)</small><div className="big">➕</div><small style={{ color: 'var(--dim)' }}>미장착 슬롯</small>{UI.pending && <button className="btn mini green" onClick={() => assignSlot(i)}>여기에 장착</button>}</div>;
        const o = sk.specialOption;
        return <div key={i} className={`dcard full${aw}`}><small style={{ color: 'var(--gold)' }}>슬롯 {i + 1}</small><div className="big">{sk.icon}</div><b style={{ color: gcol(sk.grade) }}>{sk.name}</b><small>Lv.{sk.level} · 쿨 {sk.maxCooldown}턴</small><small style={{ color: 'var(--orange-g)' }}>피해 ~{fmt(skillEst(sk, st))}</small>
          {o && <span className={`opt ${o.rank}`} style={{ fontSize: '.58rem' }}>[{o.rank}] {OPT_TYPES[o.type].label}+{o.value}%</span>}
          <div className="bts">{UI.pending ? <button className="btn mini green" onClick={() => assignSlot(i)}>여기에 교체</button> : <>
            <button className="btn mini" disabled={i === 0} onClick={() => moveSlot(i, -1)}>◀</button><button className="btn mini" disabled={i >= eq.length - 1} onClick={() => moveSlot(i, 1)}>▶</button><button className="btn mini red" onClick={() => unequip(i)}>해제</button></>}</div></div>;
      })}</div>
      <div className="strip" style={{ borderColor: 'var(--iron)' }}><span>현재 시전 모드: {h.autoCast ? <b style={{ color: 'var(--gold)' }}>자동 시전 (AUTO - 1~4슬롯 순차 발동)</b> : <b style={{ color: 'var(--cyan)' }}>수동 선택 (MANUAL - 직접 클릭 시전)</b>}</span><button className="btn mini orange" onClick={toggleAuto}>🔄 자동 / 수동 모드 전환</button></div>
      <div className="ptitle" style={{ margin: 0 }}>📚 보유 스킬 목록 <SortBar /></div>
      <div className="skill-list" style={{ maxHeight: 240 }}>{sortedSkills(UI.sort).map(sk => {
        const si = eq.indexOf(sk.name);
        const act = si >= 0 ? <button className="btn mini red" onClick={() => unequip(si)}>장착 해제 (슬롯{si + 1})</button>
          : eq.length < 4 ? <button className="btn mini green" onClick={() => equipSkill(sk.name)}>➕ 장착</button>
            : <button className="btn mini orange" onClick={() => startReplace(sk.name)}>🔄 슬롯 교체</button>;
        return <div key={sk.name} className={`srow${si >= 0 ? ' eq' : ''}`}><div className="l"><span><span style={{ color: gcol(sk.grade) }}>[{sk.grade}]</span> {sk.icon} <b>{sk.name}</b> <span style={{ color: 'var(--cyan)' }}>Lv.{sk.level}</span></span><small style={{ color: 'var(--sub)' }}>예상 피해량: {fmt(skillEst(sk, st))} · 쿨타임 {sk.maxCooldown}턴</small>{sk.specialOption ? <OptPill o={sk.specialOption} /> : <small style={{ color: 'var(--dim)' }}>특수 옵션 없음</small>}</div><div className="bts"><button className="btn mini cyan" onClick={() => openReroll(sk.name)}>🧬 옵션</button>{act}</div></div>;
      })}</div>
      <CloseBtn id="skills" />
    </Modal>
  );
}

// ----- 옵션 재조정 -----
// id 'reroll'. props: name(스킬 이름). 비용은 스킬 등급별 REROLL_COST, 실행은 actions.js doReroll.
// 이름에 해당하는 보유 스킬이 없으면 아무것도 그리지 않는다.
function RerollModal({ name }) {
  const sk = ownedSkill(name); if (!sk) return null;
  const cost = REROLL_COST[sk.grade], c = gcol(sk.grade), o = sk.specialOption;
  return (
    <Modal id="reroll" width={500} title="🧬 스킬 특수 옵션 재조정">
      <div className="panel" style={{ borderColor: c, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
        <div style={{ fontSize: '2rem' }}>{sk.icon}</div><b style={{ color: c }}>[{sk.grade}] {sk.name} Lv.{sk.level}</b>
        <small style={{ color: 'var(--sub)' }}>기본 피해 {sk.baseDmg} + 공격력 × {sk.atkRatio} (쿨타임 {sk.maxCooldown}턴)</small>
        {o ? <span className={`opt ${o.rank}`} style={{ fontSize: '.85rem', padding: '4px 10px' }}>{optText(o)}</span> : <small style={{ color: 'var(--dim)' }}>현재 부여된 특수 옵션이 없습니다.</small>}
      </div>
      <div className="finfo" style={{ fontSize: '.74rem', lineHeight: 1.5 }}><b style={{ color: 'var(--gold)' }}>🎲 등장 가능 특수 옵션 풀 (C ~ SS 등급):</b><span>• 최종 피해량 증폭 (+15% ~ +95%) · 적 방어력 관통 (+15% ~ +75%)</span><span>• 스킬 치명타 확률 (+10% ~ +55%) · 스킬 치명타 피해 (+25% ~ +180%)</span><span>• 보스 추가 피해 (+20% ~ +125%) · 생명력 흡수 (+3% ~ +22%) · 쿨 1턴 단축</span></div>
      <div className="strip"><span>보유 골드: <b style={{ color: 'var(--gold)' }}>{fmt(S.hero.gold)}G</b></span><span>1회 재조정 비용: <b style={{ color: 'var(--gold)' }}>{fmt(cost)}G</b></span><span>🌈 무지개별 조각: <b style={{ color: 'var(--pink)' }}>{S.hero.rainbowShards || 0}개</b></span></div>
      <button className="btn orange full" disabled={S.hero.gold < cost} onClick={() => doReroll(name)}>🧬 특수 옵션 부여 / 재조정 ({fmt(cost)}G)</button>
      <button className="btn rainbow full" disabled={(S.hero.rainbowShards || 0) < GUARANTEED_REROLL_SHARDS} onClick={() => doRerollGuaranteed(name)}>🌈 확정 재조정: S 이상 보장 (조각 {GUARANTEED_REROLL_SHARDS}개 · S 75% / SS 25%)</button>
      <CloseBtn id="reroll" />
    </Modal>
  );
}

// ----- 배속 -----
// id 'speed'. 해금 전이면 안내만, 해금 후에는 1배속·2배속·스킵 중 선택(setSpeed 가 저장 후 모달을 닫음).
function SpeedModal() {
  return (
    <Modal id="speed" width={460} title="⏩ 전투 배속 설정">
      {!speedUnlocked() ? <>
        <div style={{ color: 'var(--red)', fontWeight: 'bold' }}>🔒 전투 배속 & 스킵 기능 잠금 상태</div>
        <div style={{ fontSize: '.8rem', color: 'var(--sub)', lineHeight: 1.6 }}>Stage 10 보스를 클리어하고 11스테이지에 도달하면 2배속과 ⚡ 스킵(전투 생략) 모드가 해금됩니다!</div>
      </> : [[1, '1배속 (기본 속도)'], [2, '2배속 (빠른 진행)'], ['skip', '⚡ 스킵 모드 (자동으로 다음 스테이지까지 연속 진행)']].map(([v, l]) =>
        <button key={v} className={`btn full ${S.battleSpeed === v ? 'orange' : v === 'skip' ? 'gold' : ''}`} onClick={() => setSpeed(v)}>{l}</button>)}
      <CloseBtn id="speed" />
    </Modal>
  );
}

// ----- 전투 결과 -----
// id 'result'. props r.kind 에 따라 제목·본문이 바뀐다: victory · raidWin · raidTimeout · defeat.
// 일반 승리만 다음 층 / 반복 / 마을 3갈래 버튼, 레이드·패배는 마을 귀환 버튼 하나.
// noX + Modal 의 바깥 클릭 예외로 버튼(또는 App.jsx 단축키)으로만 닫힌다.
function ResultModal(r) {
  const title = { victory: `🏆 Stage ${r.clearedStage} 클리어!`, raidWin: '👑 차원 레이드 토벌 대성공!', raidTimeout: '⏳ 15턴 시간 초과 (차원 붕괴)', defeat: '💀 전투 패배...' }[r.kind];
  const lineColor = (l) => (l.startsWith('🪙') ? 'var(--gold)' : l.startsWith('🗝️') ? '#70a1ff' : 'var(--text)');
  const body = {
    victory: <><div style={{ color: 'var(--green)', fontWeight: 'bold', fontSize: '1rem' }}>[{r.monName}] 토벌 성공!</div>{r.lines?.map((l, i) => <div key={i} style={{ fontSize: '.82rem', color: lineColor(l) }}>{l}</div>)}</>,
    raidWin: <><div style={{ color: 'var(--gold)', fontWeight: 'bold', fontSize: '1.1rem' }}>[{r.monName}] 처치 완료!</div>{r.lines?.map((l, i) => <div key={i} style={{ fontSize: '.85rem', color: 'var(--text)', marginTop: 4 }}>{l}</div>)}</>,
    raidTimeout: <>
      <div style={{ color: 'var(--red)', fontWeight: 'bold', fontSize: '1rem' }}>15턴 내에 보스를 처치하지 못했습니다!</div>
      <div style={{ fontSize: '.84rem', margin: '6px 0' }}>보스에게 총 <b style={{ color: 'var(--gold)' }}>{r.dmgPct}%</b>의 피해를 입혔습니다.</div>
      <div style={{ fontSize: '.82rem', color: 'var(--cyan)' }}>전투 기여 참가 보상: +{fmt(r.compGold || 0)}G 지급</div>
      <div style={{ fontSize: '.76rem', color: 'var(--sub)' }}>장비 승급, 룬 합성, 펫 성장으로 화력을 더욱 끌어올려 보세요!</div>
    </>,
    defeat: <>
      <div style={{ color: 'var(--red)', fontWeight: 'bold', fontSize: '1rem' }}>모험가가 쓰러졌습니다!</div>
      <div style={{ fontSize: '.82rem' }}>마을로 긴급 후송되어 HP가 모두 회복되었습니다.</div>
      <div style={{ fontSize: '.82rem', color: 'var(--gold)' }}>(소지 골드 일부 손실: -{fmt(r.loss || 0)} G)</div>
      <div style={{ fontSize: '.78rem', color: 'var(--sub)' }}>영웅 훈련소 · 상자 소환 · 룬 합성 · 초월 강화로 전력을 키우세요!</div>
    </>,
  }[r.kind];
  const nextBtns = (
    <>
      <div style={{ width: '100%', textAlign: 'center', fontSize: '.82rem', color: 'var(--cyan)', marginBottom: 8, padding: 6, background: '#0d0e14', border: '1px solid #2e3344' }}>⚔️ 다음 행동을 선택해 주세요:</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', width: '100%' }}>
        <button className="btn orange" style={{ flex: 1, minWidth: 150, padding: '12px 10px', fontSize: '.82rem' }} onClick={resultNext}>⚔️ 다음 스테이지 진행 (Stage {r.nextStage}) [Enter]</button>
        <button className="btn cyan" style={{ flex: 1, minWidth: 150, padding: '12px 10px', fontSize: '.82rem' }} onClick={() => resultRepeat(r.clearedStage)}>🔁 클리어 스테이지 반복 (Stage {r.clearedStage}) [R]</button>
        <button className="btn" style={{ flex: 'none', padding: '12px 16px', fontSize: '.82rem' }} onClick={resultHome}>🏠 마을 [ESC]</button>
      </div>
    </>
  );
  return (
    <Modal id="result" width={540} title={title} noX>
      <div className="reveal" style={{ minHeight: 160 }}>{body}</div>
      <div className="res-btns" style={{ marginTop: 12 }}>
        {r.win && !r.isRaid ? nextBtns
          : r.win ? <button className="btn gold full" onClick={resultHome}>🏠 마을로 귀환 [Enter]</button>
            : <button className="btn orange full" style={{ padding: 12 }} onClick={resultHome}>🏠 마을로 귀환 [ESC / Enter]</button>}
      </div>
    </Modal>
  );
}

// ----- 모드 목록 · 모드 전용 모달 -----
// id 'mods'. 불러온 모드 목록과 각 모드가 등록한 메뉴 버튼(PD.menuButtons). 버튼을 누르면 이 모달을 닫고 실행.
function ModsModal() {
  return (
    <Modal id="mods" width={520} title={`🧩 모드 관리 (${PD.mods.length}개)`}>
      <div className="mlist">{PD.mods.length ? PD.mods.map(m => (
        <div key={m.id} className="mrow" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div className="l"><b style={{ color: 'var(--purple-g)' }}>🧩 {m.name || m.id} <small style={{ color: 'var(--sub)' }}>v{m.version || '-'}</small></b><small style={{ color: 'var(--sub)' }}>{m.desc || ''}</small></div>
          {PD.menuButtons.filter(b => b.mod === m.id).map((b, i) => <button key={i} className={`btn ${b.cls || ''} full`} style={{ justifyContent: 'flex-start' }} onClick={() => { closeModal('mods'); b.onClick(); }}>{b.label}{b.sub && <small style={{ fontWeight: 'normal', opacity: .8 }}> · {b.sub}</small>}</button>)}
        </div>
      )) : <div style={{ color: 'var(--sub)', fontSize: '.85rem' }}>불러온 모드가 없습니다. public/mods/mods.js 목록에 모드 폴더 이름을 추가하세요.</div>}</div>
      <small style={{ color: 'var(--sub)' }}>모드 켜기/끄기: public/mods/mods.js 목록 수정 후 새로고침</small>
      <CloseBtn id="mods" />
    </Modal>
  );
}
// 모드가 PD.openModal(id, width, title, html) 로 연 창: 모드가 준 HTML 을 그대로 그린다
export function ModHtmlModal({ id, width, title, html }) {
  return <Modal id={id} width={width} title={title}><div dangerouslySetInnerHTML={{ __html: html }} /></Modal>;
}

// 이 파일이 담당하는 모달 id → 컴포넌트 표 (ModalHost 가 합쳐 쓴다). 훈련소(stats)도 여기서 등록.
export const modals = { chest: ChestModal, stats: TrainModal, gacha: GachaModal, multi: MultiModal, skills: SkillsModal, reroll: RerollModal, speed: SpeedModal, result: ResultModal, mods: ModsModal };
