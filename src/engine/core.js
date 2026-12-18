// 게임 엔진: 데이터 · 공식 · 시스템 · 픽셀 아트 · 영웅 애니메이션 · 이펙트 (원본 game.js 1~1594줄)
import PFXLib from '../vendor/pixelfx.js';
import { makeTitle } from './titleArt.js';
import { makeForge, FORGE_STRIKE, FW, FH } from './forgeArt.js';
import { gearSprite } from './gearArt.js';
import { sfx } from './sfx.js';

// 주인공 스프라이트 시트 좌표표.
//   anims['<동작>_<방향>'] = [[x, y, w, h], ...] : 시트 PNG 에서 잘라낼 프레임 사각형 목록 (동작마다 8프레임)
//   cellW/cellH : 한 프레임 크기(128x128). HeroView 캔버스 크기도 이 값으로 맞춘다.
//   scripts/build-sprites.js 가 public/assets/hero_atlas.json 으로 같은 값을 만든다. 영웅 그림을 바꾸면 그 JSON 을 여기로 옮길 것.
const HERO_ATLAS = {"cellW":128,"cellH":128,"width":1536,"height":2048,"anims":{"idle_right":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128],[768,0,128,128],[896,0,128,128]],"walk_right":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128],[512,128,128,128],[640,128,128,128],[768,128,128,128],[896,128,128,128]],"run_right":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128]],"attack_right":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128],[896,384,128,128]],"guard_right":[[0,512,128,128],[128,512,128,128],[256,512,128,128],[384,512,128,128],[512,512,128,128],[640,512,128,128],[768,512,128,128],[896,512,128,128]],"hit_right":[[0,640,128,128],[128,640,128,128],[256,640,128,128],[384,640,128,128],[512,640,128,128],[640,640,128,128],[768,640,128,128],[896,640,128,128]],"death_right":[[0,768,128,128],[128,768,128,128],[256,768,128,128],[384,768,128,128],[512,768,128,128],[640,768,128,128],[768,768,128,128],[896,768,128,128]],"skill_right":[[0,896,128,128],[128,896,128,128],[256,896,128,128],[384,896,128,128],[512,896,128,128],[640,896,128,128],[768,896,128,128],[896,896,128,128]],"drink_right":[[0,1024,128,128],[128,1024,128,128],[256,1024,128,128],[384,1024,128,128],[512,1024,128,128],[640,1024,128,128],[768,1024,128,128],[896,1024,128,128]],"skill_s1_right":[[0,1152,128,128],[128,1152,128,128],[256,1152,128,128],[384,1152,128,128],[512,1152,128,128],[640,1152,128,128],[768,1152,128,128],[896,1152,128,128],[1024,1152,128,128],[1152,1152,128,128],[1280,1152,128,128],[1408,1152,128,128]],"skill_s2_right":[[0,1280,128,128],[128,1280,128,128],[256,1280,128,128],[384,1280,128,128],[512,1280,128,128],[640,1280,128,128],[768,1280,128,128],[896,1280,128,128],[1024,1280,128,128],[1152,1280,128,128],[1280,1280,128,128],[1408,1280,128,128]],"skill_s3_right":[[0,1408,128,128],[128,1408,128,128],[256,1408,128,128],[384,1408,128,128],[512,1408,128,128],[640,1408,128,128],[768,1408,128,128],[896,1408,128,128],[1024,1408,128,128],[1152,1408,128,128],[1280,1408,128,128],[1408,1408,128,128]],"skill_s4_right":[[0,1536,128,128],[128,1536,128,128],[256,1536,128,128],[384,1536,128,128],[512,1536,128,128],[640,1536,128,128],[768,1536,128,128],[896,1536,128,128],[1024,1536,128,128],[1152,1536,128,128],[1280,1536,128,128],[1408,1536,128,128]],"skill_s5_right":[[0,1664,128,128],[128,1664,128,128],[256,1664,128,128],[384,1664,128,128],[512,1664,128,128],[640,1664,128,128],[768,1664,128,128],[896,1664,128,128],[1024,1664,128,128],[1152,1664,128,128],[1280,1664,128,128],[1408,1664,128,128]],"skill_s6_right":[[0,1792,128,128],[128,1792,128,128],[256,1792,128,128],[384,1792,128,128],[512,1792,128,128],[640,1792,128,128],[768,1792,128,128],[896,1792,128,128],[1024,1792,128,128],[1152,1792,128,128],[1280,1792,128,128],[1408,1792,128,128]],"skill_s9_right":[[0,1920,128,128],[128,1920,128,128],[256,1920,128,128],[384,1920,128,128],[512,1920,128,128],[640,1920,128,128],[768,1920,128,128],[896,1920,128,128],[1024,1920,128,128],[1152,1920,128,128],[1280,1920,128,128],[1408,1920,128,128]]},"layers":["body","clothes","equipment","sword","head","eyes","effects"]};
const HERO_ATLAS_URI = 'assets/hero_atlas.png';
// ===== 게임 데이터 테이블 =====
// localStorage 저장 키. 저장 구조가 호환 안 되게 바뀌면 V 숫자를 올려 옛 저장을 무시한다.
const SAVE_KEY = 'PIXEL_DUNGEON_VIBE_SAVE_V7';
// 등급 순서(낮음→높음). 인덱스가 곧 CHEST_LV[].r 확률 배열의 위치다.
const GRADES = ['일반', '희귀', '영웅', '전설', '신화'];
const GRADE_COLOR = { '일반': '#b2bec3', '희귀': '#00cec9', '영웅': '#a55eea', '전설': '#f5b942', '신화': '#ff5e97', '보스 전용': '#ff5e97', '없음': '#6c758d' };
const GRADE_CLASS = { '일반': 'common', '희귀': 'rare', '영웅': 'epic', '전설': 'legendary', '신화': 'mythic', '보스 전용': 'mythic' };
// 옛 저장 데이터의 영문 등급명을 한글 등급명으로 바꾸는 표 (sanitize 에서 사용)
const GRADE_ALIAS = { Rare: '희귀', Epic: '영웅', Heroic: '영웅', Legendary: '전설', Mythic: '신화' };
// 등급 문자열 → 비교용 숫자 (없음 0 ~ 보스 전용 6). 모르는 값은 1(일반) 취급.
// 장비 교체 판단, 아이콘 모양(drawSwordIcon/drawArmorIcon), 정렬 등에 쓰인다.
function rankOf(g) {
  g = GRADE_ALIAS[g] || g;
  return { '없음': 0, '일반': 1, '희귀': 2, '영웅': 3, '전설': 4, '신화': 5, '보스 전용': 6 }[g] ?? 1;
}

// 훈련(골드로 기본 스탯 레벨업) 항목.
//   base/step : trainCost 공식의 기본가·레벨당 증가분
//   inc       : 레벨 1당 오르는 수치 (표시용. 실제 계산은 stats() 안에 숫자로 따로 박혀 있다)
//   max       : 최대 레벨 (없으면 무제한). sanitize 가 저장값을 이 값으로 자른다.
const TRAIN = [
  { key: 'atk', label: '공격력 (ATK)', icon: '⚔️', base: 85, step: 65, inc: 13, unit: '' },
  { key: 'def', label: '방어력 (DEF)', icon: '🛡️', base: 85, step: 65, inc: 13, unit: '' },
  { key: 'maxHp', label: '최대 체력 (HP)', icon: '❤️', base: 85, step: 65, inc: 75, unit: '' },
  { key: 'critRate', label: '치명타 확률', icon: '🎯', base: 130, step: 95, inc: 1.5, unit: '%', max: 54 },
  { key: 'critDmg', label: '치명타 피해', icon: '💥', base: 130, step: 95, inc: 8, unit: '%' },
  { key: 'bossDmg', label: '보스 추가 피해', icon: '👑', base: 150, step: 110, inc: 5, unit: '%', max: 1000 },
  { key: 'dropRate', label: '아이템 드랍률', icon: '🍀', base: 130, step: 95, inc: 2, unit: '%', max: 50 },
];

// 상자 레벨표 (인덱스 = 상자 레벨, 0번은 비움).
//   req : 다음 레벨까지 필요한 개봉 횟수 (addChestExp). 10레벨은 최대라 0.
//   r   : [일반, 희귀, 영웅, 전설, 신화] 기본 확률(%). 실제 확률은 rollGrade 가 종류별로 재조정한다.
const CHEST_LV = [
  null,
  { req: 6, r: [68.0, 28.0, 3.8, 0.2, 0.0] },
  { req: 14, r: [62.0, 31.0, 6.2, 0.7, 0.1] },
  { req: 26, r: [56.0, 33.0, 9.5, 1.3, 0.2] },
  { req: 45, r: [50.0, 34.5, 13.0, 2.1, 0.4] },
  { req: 75, r: [45.0, 35.0, 16.5, 2.9, 0.6] },
  { req: 120, r: [40.0, 35.0, 20.0, 4.0, 1.0] },
  { req: 190, r: [36.0, 34.5, 22.8, 5.3, 1.4] },
  { req: 300, r: [32.0, 34.0, 25.2, 6.9, 1.9] },
  { req: 480, r: [28.0, 33.5, 27.2, 8.8, 2.5] },
  { req: 0, r: [24.0, 33.0, 29.0, 11.0, 3.0] },
];

// 등급별 장비 기본값.
//   sword/armor : 기본 장비 이름, sBase/aBase : 기본 공격/방어, sStep/aStep : 강화 1단계당 증가분
//   cost : 강화 기본 비용, fail : 강화 기본 실패율(%) (enhanceInfo 공식에 들어감)
const EQUIP = {
  '일반': { sword: '철 단검', armor: '가죽 흉갑', sBase: 15, sStep: 5, aBase: 10, aStep: 4, cost: 70, fail: 5, sTitle: '일반 검', aTitle: '일반 가죽갑옷' },
  '희귀': { sword: '백은 기사의 롱소드', armor: '강철 사슬 갑옷', sBase: 75, sStep: 18, aBase: 50, aStep: 13, cost: 150, fail: 15, sTitle: '희귀 장검', aTitle: '희귀 사슬갑옷' },
  '영웅': { sword: '루미너스 플랑베르주', armor: '성기사의 판금 갑옷', sBase: 220, sStep: 45, aBase: 150, aStep: 32, cost: 320, fail: 25, sTitle: '영웅의 대검', aTitle: '영웅의 판금갑' },
  '전설': { sword: '드래곤 슬레이어', armor: '흑룡의 비늘 갑옷', sBase: 560, sStep: 105, aBase: 380, aStep: 75, cost: 680, fail: 35, sTitle: '전설의 성검', aTitle: '전설의 용린갑' },
  '신화': { sword: '창공의 엑스칼리버', armor: '아이기스의 성갑', sBase: 1300, sStep: 230, aBase: 880, aStep: 165, cost: 1450, fail: 45, sTitle: '신화의 광검', aTitle: '신화의 성갑' },
};
// 판매 보상: 숫자는 골드, {keys}는 열쇠
const SELL = { '일반': { gold: 30 }, '희귀': { gold: 95 }, '영웅': { gold: 260 }, '전설': { keys: 3 }, '신화': { keys: 8 } };
// 만렙(Lv.10) 스킬이 상자에서 또 나왔을 때 주는 환급 보상 (openOne)
const SKILL_REFUND = { '일반': { gold: 50 }, '희귀': { gold: 140 }, '영웅': { gold: 340 }, '전설': { keys: 3 }, '신화': { keys: 8 } };

// 스킬 테이블: 일반/희귀/영웅 스탯 및 계수 대폭 상향 패치
// 각 행: [이름, 등급, 기본피해, 공격력 계수, 쿨타임(턴), 아이콘] → 아래 map 으로 객체화.
// 스킬 피해 기본식 = (baseDmg + 공격력 × atkRatio) × 레벨 보정 ... (skillEst / castSkill 참고)
const SKILLS = [
  ['화염 강타', '일반', 450, 2.40, 2, '🔥'], ['얼음 송곳', '일반', 480, 2.50, 2, '❄️'], ['질풍 베기', '일반', 380, 2.10, 1, '🌪️'],
  ['바위 투척', '일반', 520, 2.60, 2, '🪨'], ['전격 찌르기', '일반', 460, 2.45, 2, '⚡'], ['수류 강타', '일반', 500, 2.55, 2, '🌊'],
  ['번개 일격', '희귀', 1250, 3.60, 2, '⚡'], ['맹독 파동', '희귀', 1450, 3.90, 3, '🧪'], ['서리 폭풍', '희귀', 1350, 3.75, 2, '🌨️'],
  ['화염 폭발', '희귀', 1550, 4.10, 3, '💥'], ['칼날 선풍', '희귀', 1300, 3.70, 2, '⚔️'], ['영혼 흡수격', '희귀', 1400, 3.80, 2, '👻'],
  ['대지 분쇄', '영웅', 2600, 4.80, 3, '⛰️'], ['암흑 참격', '영웅', 2900, 5.10, 3, '🌑'], ['뇌신 강림', '영웅', 2500, 4.60, 2, '🌩️'],
  ['빙결 파멸창', '영웅', 3100, 5.30, 3, '🧊'], ['용염 브레스', '영웅', 3400, 5.60, 3, '🐉'], ['성광 일섬', '영웅', 2800, 4.90, 2, '✨'],
  ['성스러운 심판', '전설', 5500, 6.40, 3, '☀️'], ['메테오 스트라이크', '전설', 6800, 7.30, 3, '☄️'], ['절대영도 붕괴', '전설', 5900, 6.70, 3, '💠'],
  ['심연의 어둠폭풍', '전설', 6300, 7.00, 3, '🌀'], ['천벌의 뇌창', '전설', 5100, 6.00, 2, '🔱'],
  ['차원 절단', '신화', 16500, 14.5, 3, '🌌'], ['창세의 빛: 오메가', '신화', 19000, 16.0, 3, '🌟'], ['종말의 별똥별', '신화', 22000, 17.5, 3, '🌠'],
  ['신살의 붉은 섬광', '신화', 15500, 14.0, 2, '🩸'], ['시공 붕괴: 빅뱅', '신화', 25500, 19.0, 4, '🪐'],
].map(([name, grade, baseDmg, atkRatio, maxCooldown, icon]) => ({ name, grade, baseDmg, atkRatio, maxCooldown, icon }));

// ===== 신규 콘텐츠 데이터 테이블 =====
// 1. 펫 시스템 데이터
const PET_TYPES = [
  { id: 'slime', name: '아기 슬라임', grade: '일반', icon: '🟢', role: '말랑 힐', desc: '3턴마다 영웅 최대 HP의 12%를 즉시 회복합니다.', col: '#2ed573' },
  { id: 'bat', name: '꼬마 박쥐', grade: '일반', icon: '🦇', role: '흡혈 초음파', desc: '3턴마다 적에게 음파 피해를 입히고 일부를 흡혈합니다.', col: '#a55eea' },
  { id: 'baby_dragon', name: '꼬마 화룡', grade: '희귀', icon: '🐉', role: '작은 화염구', desc: '3턴마다 적에게 맹렬한 화염 폭발 공격을 가합니다.', col: '#ff7924' },
  { id: 'frost_wolf', name: '서리 늑대', grade: '희귀', icon: '🐺', role: '빙결 냉기', desc: '3턴마다 적에게 냉기 피해를 주고 적 방어력을 25% 깎습니다.', col: '#00cec9' },
  { id: 'thunder_beast', name: '뇌수 키린', grade: '영웅', icon: '⚡', role: '연쇄 벼락', desc: '3턴마다 강력한 번개로 적을 강타하여 감전 피해를 줍니다.', col: '#f5b942' },
  { id: 'forest_fairy', name: '숲의 요정', grade: '영웅', icon: '🧚', role: '생명의 결계', desc: '3턴마다 HP를 20% 회복하고 영웅을 가호합니다.', col: '#2ed573' },
  { id: 'phoenix', name: '불사조 피닉스', grade: '전설', icon: '🦅', role: '전설의 업화', desc: '3턴마다 성스러운 화염으로 적을 불사르고 영웅 HP를 25% 회복합니다.', col: '#ff5e97' },
  { id: 'cerberus', name: '지옥견 케르베로스', grade: '전설', icon: '🐕', role: '심연의 3연격', desc: '3턴마다 적 방어력을 50% 관통하는 3연속 암흑 참격을 가합니다.', col: '#ff4757' },
];
// id 로 펫 정보를 바로 찾기 위한 색인
const PET_BY_ID = Object.fromEntries(PET_TYPES.map(p => [p.id, p]));

// 2. 코스튬 상점 데이터 (골드 소모처)
// bonus 키는 stats() 가 읽는 퍼센트/수치 보너스 (atkPct, hpPct, allPct, goldPct ...).
// 장착한 것만 bonus 가 적용되고, cost>0 (또는 shardCost>0: 무지개별 조각으로 사는 한정품) 인 코스튬은 보유만 해도 공격·체력 +1% 씩 (costumeBonus).
const COSTUMES = {
  skins: [
    { id: 'skin_default', name: '방랑 모험가', grade: '일반', cost: 0, desc: '기본 가죽 로브와 두건을 두른 모험가의 모습입니다.', bonus: {} },
    { id: 'skin_dark_knight', name: '칠흑의 암흑기사', grade: '희귀', cost: 50000, desc: '어둠의 심연을 걸어 나온 기사의 갑주입니다.', bonus: { atkPct: 8, critDmg: 20 } },
    { id: 'skin_paladin', name: '백은의 성기사', grade: '영웅', cost: 150000, desc: '성스러운 성광의 가호를 받는 고귀한 판금 갑주입니다.', bonus: { defPct: 12, hpPct: 15 } },
    { id: 'skin_blood_slayer', name: '혈월의 광전사', grade: '전설', cost: 450000, desc: '붉은 달의 힘으로 한계를 돌파하는 학살자의 외형입니다.', bonus: { atkPct: 16, bossDmg: 25 } },
    { id: 'skin_celestial', name: '창공의 천상 기사', grade: '신화', cost: 1200000, desc: '천상의 빛으로 빚어낸 전설적인 신들의 의복입니다.', bonus: { allPct: 12, goldPct: 35 } },
    { id: 'skin_rainbow', name: '🌈 무지개별 수호자', grade: '신화', cost: 0, shardCost: 20, desc: '무지개별 조각으로만 얻을 수 있는 한정 의복. 전신이 일곱 빛깔로 물듭니다.', bonus: { allPct: 8 } },
  ],
  auras: [
    { id: 'aura_none', name: '오라 없음', cost: 0, desc: '무기에 별도의 기운이 감돌지 않습니다.', bonus: {} },
    { id: 'aura_fire', name: '🔥 홍련의 화염 오라', grade: '희귀', cost: 30000, desc: '무기 날에 타오르는 불꽃이 감돕니다.', bonus: { atkPct: 5 } },
    { id: 'aura_frost', name: '❄️ 만년설 빙결 오라', grade: '영웅', cost: 80000, desc: '서릿발과 냉기가 적의 숨통을 조입니다.', bonus: { critRate: 5 } },
    { id: 'aura_holy', name: '✨ 황금 성광 오라', grade: '전설', cost: 250000, desc: '찬란한 신성 광채가 무기를 감쌉니다.', bonus: { skillPct: 10 } },
    { id: 'aura_void', name: '🌌 공허의 암흑 오라', grade: '신화', cost: 700000, desc: '시공간을 왜곡하는 암흑 성운이 소용돌이칩니다.', bonus: { bossDmg: 20, atkPct: 8 } },
    { id: 'aura_rainbow', name: '🌈 무지개별 오라', grade: '신화', cost: 0, shardCost: 12, desc: '무지개별 조각으로만 얻을 수 있는 한정 오라. 칼날에서 일곱 빛깔 불씨가 피어오릅니다.', bonus: { critDmg: 30 } },
  ],
  circles: [
    { id: 'circle_none', name: '마법진 없음', cost: 0, desc: '발밑에 마법진이 전개되지 않습니다.', bonus: {} },
    { id: 'circle_rune', name: '🌀 고대 룬 결계진', grade: '희귀', cost: 40000, desc: '영웅의 발밑에 신비로운 청록빛 룬진이 회전합니다.', bonus: { defPct: 6 } },
    { id: 'circle_flame', name: '🔥 연옥 화염 연성진', grade: '영웅', cost: 150000, desc: '작열하는 붉은 불꽃의 기하학 마법진이 펼쳐집니다.', bonus: { critDmg: 15 } },
    { id: 'circle_cosmos', name: '🪐 시공간 차원진', grade: '신화', cost: 600000, desc: '은하수가 소용돌이치는 궁극의 차원 게이트 마법진입니다.', bonus: { hpPct: 10, allPct: 5 } },
  ]
};

// 3. 업적 시스템 데이터 (열쇠 & 골드 핵심 수급처)
// tiers[i] 달성 시 rew[i] 수령 가능. desc 의 {v} 는 화면에서 tiers 값으로 치환된다.
// 진행도는 S.achievements(kills/enhances/goldSpent/raids) 또는 stage·도감 수로 계산 (수령 처리는 다른 파일)
const ACHIEVEMENTS = [
  { id: 'stage', name: '던전 정복자', icon: '🏰', desc: '최고 층수 {v}층 도달', tiers: [10, 25, 50, 75, 100], rew: [{ keys: 10, gold: 10000 }, { keys: 20, gold: 30000 }, { keys: 35, gold: 80000 }, { keys: 50, gold: 180000 }, { keys: 100, gold: 500000 }] },
  { id: 'kills', name: '몬스터 학살자', icon: '⚔️', desc: '몬스터 누적 {v}마리 처치', tiers: [10, 50, 200, 500, 1500], rew: [{ keys: 5, gold: 5000 }, { keys: 15, gold: 15000 }, { keys: 25, gold: 40000 }, { keys: 45, gold: 90000 }, { keys: 80, gold: 250000 }] },
  { id: 'enhances', name: '명장의 경지', icon: '🔨', desc: '대장간 강화/승급 누적 {v}회', tiers: [10, 30, 80, 200, 500], rew: [{ keys: 5, gold: 8000 }, { keys: 15, gold: 25000 }, { keys: 30, gold: 60000 }, { keys: 50, gold: 150000 }, { keys: 90, gold: 350000 }] },
  { id: 'goldSpent', name: '황금의 거부', icon: '🪙', desc: '골드 누적 {v}G 소모', tiers: [10000, 100000, 500000, 2000000, 10000000], rew: [{ keys: 10, gold: 0 }, { keys: 25, gold: 0 }, { keys: 50, gold: 0 }, { keys: 80, gold: 0 }, { keys: 150, gold: 0 }] },
  { id: 'raids', name: '차원 토벌자', icon: '👹', desc: '차원 레이드 보스 {v}회 토벌', tiers: [1, 5, 15, 30, 50], rew: [{ keys: 15, gold: 50000, shards: 1 }, { keys: 30, gold: 120000, shards: 1 }, { keys: 50, gold: 300000, shards: 2 }, { keys: 80, gold: 600000, shards: 2 }, { keys: 150, gold: 1500000, shards: 3 }] },
  { id: 'codex', name: '만물 박물관장', icon: '📖', desc: '도감 수집 항목 {v}개 해금', tiers: [10, 25, 50, 80, 120], rew: [{ keys: 10, gold: 20000 }, { keys: 20, gold: 50000 }, { keys: 40, gold: 120000 }, { keys: 70, gold: 250000 }, { keys: 120, gold: 600000 }] },
];

// 4. 차원 레이드 보스 데이터 (열쇠 입장 + 무지개별 조각 파밍)
// keyReq: 입장 열쇠 수, goldMult/shardRew/petRew: 토벌 보상 (골드 배수(raidGold)/무지개별 조각/돌려주는 열쇠. petRew 는 keyReq 보다 작게)
const RAID_BOSSES = [
  { id: 'hydra', name: '심연의 3두룡 히드라', grade: '영웅', keyReq: 3, hp: 1800000, atk: 1900, def: 650, icon: '🐉', col: '#00cec9', desc: '3개의 머리에서 치명적인 맹독을 뿜어내는 심연의 맹수', pattern: '맹독 3연 브레스 (지속 중독)', goldMult: 12, shardRew: 1, petRew: 1 },
  { id: 'archangel', name: '타락한 대천사 루시엘', grade: '전설', keyReq: 4, hp: 5500000, atk: 4600, def: 1600, icon: '👼', col: '#f5b942', desc: '성광을 잃고 어둠에 물든 고위 천사. 방어력을 관통하는 멸망광선 시전', pattern: '종말의 심판광선 (방어 50% 관통)', goldMult: 20, shardRew: 2, petRew: 1 },
  { id: 'void_dragon', name: '공허의 파멸룡 아포칼립스', grade: '신화', keyReq: 5, hp: 15000000, atk: 9800, def: 3500, icon: '🪐', col: '#ff5e97', desc: '차원의 틈새를 찢고 현현한 우주의 지배룡. 시공간을 뒤틀어 파멸을 선사', pattern: '시공간 붕괴: 블랙홀 (절대 파멸)', goldMult: 35, shardRew: 3, petRew: 2 },
];

// 5. 도감 달성률 구간별 보상
// pct: 도감 달성률(%) 구간. 수령하면 S.codexRewards[pct]=true 가 되고 bonus 가 영구 적용 (codexRewardBonus)
const CODEX_REWARDS = [
  { pct: 10, bonus: { atkPct: 5 }, keys: 10, gold: 5000, shards: 0, label: '초보 수집가' },
  { pct: 25, bonus: { hpPct: 8, defPct: 5 }, keys: 20, gold: 20000, shards: 0, label: '숙련 모험가' },
  { pct: 50, bonus: { atkPct: 10, critRate: 5 }, keys: 40, gold: 50000, shards: 1, label: '보물 사냥꾼' },
  { pct: 75, bonus: { goldPct: 25, bossDmg: 15 }, keys: 60, gold: 150000, shards: 2, label: '고대 유적 발굴자' },
  { pct: 90, bonus: { allPct: 15, critDmg: 30 }, keys: 100, gold: 300000, shards: 3, label: '신화의 계승자' },
  { pct: 100, bonus: { finalDmgPct: 25 }, keys: 200, gold: 1000000, shards: 5, label: '궁극의 모험가 (전설 칭호)' },
];
// 모드(확장)용 빈 훅: 스킬 이름 → 아이콘 그리기 함수 / 팔레트. 비어 있으면 기본 그림을 쓴다.
const SKILL_ICON_MOD = {}, SKILL_PAL_MOD = {};
const SKILL_BY_NAME = Object.fromEntries(SKILLS.map(s => [s.name, s]));

// 스킬 옵션 재조정 비용(골드, 스킬 등급별)
const REROLL_COST = { '일반': 400, '희귀': 1000, '영웅': 2500, '전설': 6000, '신화': 15000 };
// 스킬 특수 옵션 랭크와 출현 확률(%) 합계 100. rollOption 이 이 순서로 뽑는다.
const OPT_RANKS = [['C', 42], ['B', 30], ['A', 18], ['S', 7.5], ['SS', 2.5]];
// 옵션 종류. r[랭크 인덱스] = [최소, 최대] 수치 범위(%). castSkill 이 type 별로 효과를 적용한다.
const OPT_TYPES = {
  finalDmgPct: { label: '최종 피해량 증폭', r: [[15, 22], [23, 34], [35, 50], [51, 70], [71, 95]] },
  defIgnore: { label: '적 방어력 관통', r: [[15, 22], [23, 32], [33, 44], [45, 56], [57, 75]] },
  critBonus: { label: '스킬 치명타 확률', r: [[10, 15], [16, 22], [23, 30], [31, 40], [41, 55]] },
  critDmgAdd: { label: '스킬 치명타 피해', r: [[25, 40], [41, 65], [66, 95], [96, 130], [131, 180]] },
  bossBonus: { label: '보스 대상 추가피해', r: [[20, 32], [33, 48], [49, 68], [69, 92], [93, 125]] },
  lifesteal: { label: '피해량 생명력 흡수', r: [[3, 5], [6, 8], [9, 11], [12, 15], [16, 22]] },
  cdResetCh: { label: '시전 후 쿨1턴 단축', r: [[15, 22], [23, 32], [33, 42], [43, 55], [56, 70]] },
};

// 룬 3종. base: 일반 룬 1개당 스탯, key: runeBonus 결과에서 더해질 스탯 키
const RUNE_TYPES = [
  { id: 'power', name: '힘의 룬', stat: '공격력', icon: '⚔️', color: '#ff7924', base: 8, key: 'atk' },
  { id: 'vitality', name: '활력의 룬', stat: '최대 HP', icon: '❤️', color: '#2ed573', base: 40, key: 'hp' },
  { id: 'guard', name: '수호의 룬', stat: '방어력', icon: '🛡️', color: '#4deeea', base: 6, key: 'def' },
];
// 룬 단계 9개 (일반 ~ 신화 5성). mult: base 에 곱하는 배율. 같은 단계 3개 → 다음 단계 1개 (synthRune)
const RUNE_TIERS = [
  ['⚪ 일반', '#b2bec3', 1], ['🔵 희귀', '#00cec9', 3.2], ['🟣 영웅', '#a55eea', 10], ['🟡 전설', '#f5b942', 32],
  ['🌈 신화 ★☆☆☆☆', '#ff5e97', 100], ['🌈 신화 ★★☆☆☆', '#ff5e97', 310], ['🌈 신화 ★★★☆☆', '#ff5e97', 960],
  ['🌈 신화 ★★★★☆', '#ff5e97', 3000], ['🌈 신화 ★★★★★', '#ff5e97', 9500],
].map(([badge, color, mult]) => ({ badge, color, mult }));
// 세트 효과: 3종 룬 모두 그 단계 이상을 1개 이상 가졌을 때 그 단계까지의 세트가 누적 적용.
//   [이름, 체력, 공격, 방어, fin(최종 피해 %)] → runeBonus 에서 합산, fin 은 stats().runeMult 로 쓰임
const RUNE_SETS = [
  ['⚪ 일반 3종 세트', 60, 15, 10, 0], ['🔵 희귀 3종 세트', 200, 50, 35, 0], ['🟣 영웅 3종 세트', 650, 160, 110, 0],
  ['🟡 전설 3종 세트', 2000, 500, 350, 0], ['🌈 신화 ★☆☆☆☆ (무지개 1별) 세트', 6000, 1500, 1000, 6],
  ['🌈 신화 ★★☆☆☆ (무지개 2별) 세트', 18000, 4500, 3000, 12], ['🌈 신화 ★★★☆☆ (무지개 3별) 세트', 50000, 12500, 8500, 20],
  ['🌈 신화 ★★★★☆ (무지개 4별) 세트', 140000, 35000, 24000, 30], ['🌈 신화 ★★★★★ (무지개 5별) 세트', 400000, 100000, 70000, 50],
].map(([label, hp, atk, def, fin]) => ({ label, hp, atk, def, fin }));

// 도감 각인 기본 비용(등급별). 실제 비용 = 기본 × 1.65^현재레벨 (engraveCost)
const CODEX_ENGRAVE_BASE = { '일반': 300, '희귀': 800, '영웅': 2000, '전설': 5000, '신화': 12000 };
const SKILL_CODEX_PCT = { '일반': 4, '희귀': 6, '영웅': 9, '전설': 13, '신화': 18 };
// stat 키: atkPct defPct hpPct critRate critDmg bossDmg skillPct dropRate goldPct
// 도감 항목 목록 (카테고리별). 각 항목 fx = [[스탯키, 각인 1레벨당 수치], ...].
// 해금 여부·각인 레벨은 S.codex[카테고리][id] 에 저장되고, codexBonus 가 fx × 각인레벨 을 합산한다.
const CODEX = {
  swords: GRADES.map((g, i) => ({ id: EQUIP[g].sword, name: EQUIP[g].sword, grade: g, fx: [[['atkPct', 3], ['atkPct', 5], ['critDmg', 12], ['bossDmg', 15], ['atkPct', 15]][i]] })),
  armors: GRADES.map((g, i) => ({ id: EQUIP[g].armor, name: EQUIP[g].armor, grade: g, fx: [[['hpPct', 4]], [['defPct', 5]], [['hpPct', 8]], [['defPct', 12]], [['hpPct', 15], ['defPct', 15]]][i] })),
  skills: SKILLS.map(s => ({ id: s.name, name: s.name, grade: s.grade, icon: s.icon, fx: [['skillPct', SKILL_CODEX_PCT[s.grade]]] })),
  monsters: [
    ['slime', '맹독 초원 슬라임', '일반', '🟢', 'goldPct', 5], ['goblin', '던전 정찰 고블린', '일반', '👺', 'goldPct', 5],
    ['skeleton', '고대 해골 병사', '일반', '💀', 'atkPct', 3], ['bat', '심연 흡혈 박쥐', '희귀', '🦇', 'critRate', 1.5],
    ['troll', '청록 몽둥이 트롤', '희귀', '🧌', 'hpPct', 6], ['lich', '망령 리치 흑마법사', '영웅', '🧙', 'skillPct', 8],
    ['golem', '화강암 룬 골렘', '영웅', '🗿', 'defPct', 8], ['elite', '정예 엘리트 수호자', '전설', '⭐', 'dropRate', 3],
    ['boss', '던전 거대 군주/드래곤', '신화', '🐉', 'bossDmg', 18],
  ].map(([id, name, grade, icon, k, v]) => ({ id, name, grade, icon, fx: [[k, v]] })),
  pets: PET_TYPES.map(p => ({ id: p.id, name: p.name, grade: p.grade, icon: p.icon, fx: [['allPct', p.grade === '전설' ? 5 : p.grade === '영웅' ? 3 : p.grade === '희귀' ? 2 : 1]] })),

  costumes: [
    ...COSTUMES.skins,
    ...COSTUMES.auras.filter(a => a.id !== 'aura_none'),
    ...COSTUMES.circles.filter(c => c.id !== 'circle_none')
  ].map(c => ({ id: c.id, name: c.name, grade: c.grade || '희귀', icon: '🎭', fx: Object.entries(c.bonus || {}).map(([k, v]) => [k, v]) })),
};
// 검 항목 fx 를 첫 효과 하나만 남긴다 (원본 동작 유지용, 위 정의와 결과는 같음)
CODEX.swords.forEach((e, i) => e.fx = [e.fx[0]]);
// 도감 효과 설명 문구 / 짧은 이름 ({v} 는 화면에서 수치로 치환)
const STAT_DESC = {
  atkPct: '영구 공격력 +{v}% / 각인Lv', defPct: '영구 방어력 +{v}% / 각인Lv', hpPct: '영구 최대 체력 +{v}% / 각인Lv',
  critRate: '영구 치명타 확률 +{v}% / 각인Lv', critDmg: '영구 치명타 피해 +{v}% / 각인Lv', bossDmg: '영구 보스 추가피해 +{v}% / 각인Lv',
  skillPct: '영구 스킬 피해 +{v}% / 각인Lv', dropRate: '영구 드랍률 +{v}% / 각인Lv', goldPct: '영구 골드 획득 +{v}% / 각인Lv',
};
const STAT_SHORT = { atkPct: '공격력', defPct: '방어력', hpPct: '체력', critRate: '치확', critDmg: '치피', bossDmg: '보스피해', skillPct: '스킬피해', dropRate: '드랍률', goldPct: '골드획득' };

// 유물: [id, 이름, 등급, 스탯키, 레벨당 수치, 설명]. 레벨은 S.relics[id] (최대 100, excavate)
const RELICS = [
  ['whetstone', '고대 병사의 숫돌', '일반', 'flatAtk', 18, '영구 공격력 +18 / Lv'],
  ['shield_crest', '수호자의 청동 문장', '일반', 'flatDef', 18, '영구 방어력 +18 / Lv'],
  ['chalice', '생명의 이슬 성배', '일반', 'flatHp', 90, '영구 최대 체력 +90 / Lv'],
  ['gold_coin', '탐욕의 황금 주화', '희귀', 'goldPct', 3, '골드 획득량 +3% / Lv'],
  ['clover', '행운의 클로버 브로치', '희귀', 'dropRate', 1.5, '아이템 드랍률 +1.5% / Lv'],
  ['crimson_dagger', '암살자의 붉은 단검날', '영웅', 'critDmg', 6, '치명타 피해 +6% / Lv'],
  ['mana_orb', '현자의 마력 수정구', '영웅', 'skillPct', 3.5, '모든 스킬 피해 +3.5% / Lv'],
  ['dragon_seal', '용살자의 맹세 인장', '전설', 'bossDmg', 4.5, '보스 추가 피해 +4.5% / Lv'],
  ['phoenix_feather', '불사조의 잿빛 깃털', '전설', 'potionPct', 0.5, '물약 회복 효율 +0.5% / Lv'],
  ['chronos_hourglass', '크로노스 모래시계', '신화', 'allPct', 2.5, '공·방·체 전체 증폭 +2.5% / Lv'],
].map(([id, name, grade, stat, val, desc]) => ({ id, name, grade, stat, val, desc }));
// 유물 발굴 시 등급 확률(%) 합계 100
const RELIC_RATES = [['일반', 42], ['희귀', 30], ['영웅', 18], ['전설', 8], ['신화', 2]];

// 몬스터 목록: [이름, 아이콘, 그림 type(MON 키)]. 보스는 [이름, 아이콘, 드랍 무기명, 드랍 방어구명]
const NORMAL_MONSTERS = [
  ['맹독 초원 슬라임', '🟢', 'slime'], ['던전 정찰 고블린', '👺', 'goblin'], ['고대 해골 병사', '💀', 'skeleton'],
  ['심연 흡혈 박쥐', '🦇', 'bat'], ['청록 몽둥이 트롤', '🧌', 'troll'], ['망령 리치 흑마법사', '🧙', 'lich'],
];
const ELITE_MONSTERS = [['⭐ [정예] 룬 수호자 고블린 킹', '👺', 'goblin'], ['⭐ [정예] 청록 어둠의 트롤 대장', '🧌', 'troll'], ['⭐ [정예] 화강암 룬 골렘', '🗿', 'golem']];
const BOSS_MONSTERS = [
  ['용암 심연의 고대 드래곤', '🐉', '드래곤 로드 블레이드', '붉은 용비늘 판금갑'],
  ['지하 군주 암흑 데스나이트', '💀', '데스나이트 소울 이터', '저주받은 칠흑 갑주', undefined, 'deathknight'],
  ['심연의 파괴신 발록', '👹', '지옥불 대검 아포칼립스', '발록의 용암 흉갑', undefined, 'balrog'],
];

// 등급별 장비 이름 풀: 모드가 추가한 무기/방어구도 여기 들어가 상자에서 나온다
const SWORD_POOL = Object.fromEntries(GRADES.map(g => [g, [EQUIP[g].sword]]));
const ARMOR_POOL = Object.fromEntries(GRADES.map(g => [g, [EQUIP[g].armor]]));
const ITEM_ICON_MOD = {};
// 월드: normal/elite/boss 목록과 배경 색. 'normal'(일반 맵)이 기본
// mult: 몬스터 능력치·골드 배율, colors: 전투 배경 색 덮어쓰기 (null 이면 기본색, drawBattleBackdrop)
const WORLDS = [{ id: 'normal', name: '일반 맵', icon: '🏰', desc: '지하 던전 복도', normal: NORMAL_MONSTERS, elite: ELITE_MONSTERS, boss: BOSS_MONSTERS, mult: 1, colors: null }];

// ===== 상태 · 공식 · 시스템 (DOM 없음) =====
// 공용 유틸: r1 소수 첫째 자리 반올림 / fmt 천 단위 콤마 정수 / rint a~b 정수 난수(양끝 포함) / pick 배열 무작위 원소
const r1 = (v) => Math.round(v * 10) / 10;
const fmt = (n) => Math.floor(n).toLocaleString('en-US');
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// 새 장비 객체 생성. kind: 'sword'|'armor'. name 생략 시 그 등급 기본 이름.
// enhanceLevel(+0~10) → starTier(1동 2은 3금 4무지개대기 5큰무지개) / starCount(1~5성) 순으로 성장, pityBonus 는 실패 누적 보정 확률.
function newEquip(kind, grade, name) {
  const e = EQUIP[grade];
  return { name: name || e[kind], grade, baseStat: kind === 'sword' ? e.sBase : e.aBase, sellPrice: SELL[grade].gold || 0, enhanceLevel: 0, starTier: 0, starCount: 0, pityBonus: 0 };
}
// 보유 스킬 객체 생성 (SKILLS 표의 값 복사 + 레벨 1, 쿨 0, 특수옵션 없음)
function newSkill(name) {
  const s = SKILL_BY_NAME[name];
  return { name, grade: s.grade, baseDmg: s.baseDmg, atkRatio: s.atkRatio, level: 1, maxCooldown: s.maxCooldown, cooldown: 0, icon: s.icon, specialOption: null };
}
// 새 게임의 전체 저장 데이터(S) 초기값. load/sanitize 에서 빠진 필드를 채우는 기준으로도 쓴다.
function defaultState() {
  return {
    hero: {
      name: 'Foer', maxHp: 140, hp: 140, baseAtk: 14, baseDef: 5, gold: 500, keys: 5, potionCooldown: 0,
      statLevels: { atk: 0, def: 0, maxHp: 0, critRate: 0, critDmg: 0, bossDmg: 0, dropRate: 0 },
      sword: newEquip('sword', '일반'), armor: newEquip('armor', '일반'),
      bossSword: { name: '없음', grade: '없음', attackBonus: 0, sellPrice: 0 },
      bossArmor: { name: '없음', grade: '없음', defenseBonus: 0, sellPrice: 0 },
      skills: [newSkill('화염 강타')], equippedSkills: ['화염 강타'], autoCast: true,
      runeCounts: { power: Array(9).fill(0), vitality: Array(9).fill(0), guard: Array(9).fill(0) },
      rainbowShards: 0,
      tickets: 0,          // 🎫 무료 강화권: 대장간 강화 1회를 골드 대신 한 장으로 (일일 룰렛에서 획득)
      runeResonance: 0,    // 🌈 룬 공명 레벨 0~10: 룬 스탯 +1.5%/레벨 (무지개별 조각으로 올림)
      costumes: { owned: ['skin_default', 'aura_none', 'circle_none'], skin: 'skin_default', aura: 'aura_none', circle: 'circle_none' },
      pets: { owned: {}, equipped: null },
    },
    chestLevel: 1, chestExp: 0,
    codex: { swords: {}, armors: {}, skills: {}, monsters: {}, pets: {}, costumes: {} },
    codexRewards: {},
    achievements: { kills: 0, enhances: 0, goldSpent: 0, raids: 0, claimed: {} },
    relics: {},
    roulette: { last: '', streak: 0, extraDay: '', extraUsed: 0 }, // 일일 룰렛: 마지막 무료 회전 날짜·연속 출석·오늘 추가 회전 횟수
    quests: { daily: '', weekly: '', base: { daily: {}, weekly: {} }, claimed: {} }, // 일일·주간 퀘스트: 기간 키·시작 시점 스냅샷·수령 기록
    eventBuff: { atkPct: 0, atkFloors: 0, goldX: 1, goldFights: 0 }, // 랜덤 이벤트 버프 (축복의 샘: 공격력 %·남은 층 / 행운의 클로버: 골드 배수·남은 전투)
    tutorial: { step: 0, seen: {}, off: false, mark: 0 }, // 튜토리얼 진행 (tutorial.js)
    stage: 1, maxStage: 1, repeatStage: null, world: 'normal', battleSpeed: 1, forgeTarget: 'sword',
    battle: { inBattle: false, isRaid: false, raidTurnsLeft: 15, monster: null, turn: 1, isPlayerTurn: true },
  };
}
// 게임 데이터 본체. 다른 모듈은 S 를 import 해 직접 수정하고 save()/refresh() 를 부른다.
// 주의: load() 가 S 를 새 객체로 다시 대입하므로, import 쪽은 ES 모듈 live binding 덕에 새 객체를 보게 된다.
let S = defaultState();

// S 전체를 JSON 으로 localStorage 에 기록. 저장 실패(용량·사생활 모드)는 조용히 무시.
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
// 저장 불러오기: 기본 상태 위에 저장값을 얕게 덮고(hero 는 한 단계 더 병합) sanitize 로 정리.
// 저장이 없거나 깨졌으면 새 게임 상태가 된다.
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { d = null; }
  const def = defaultState();
  S = d && d.hero ? { ...def, ...d, hero: { ...def.hero, ...d.hero } } : def;
  if (d && d.hero && !d.tutorial) S.tutorial = { step: 99, seen: {}, off: true, mark: 0 }; // 튜토리얼 전부터 하던 저장: 안내 · 팁 없이
  sanitize();
}
// 옛/손상 저장 데이터 보정: 빠진 필드 채우기, 범위 자르기, 표에 없는 장비·스킬 제거,
// 전투 상태 초기화(전투 중 저장돼도 메뉴에서 시작), 보유 장비·스킬·펫·코스튬을 도감에 조용히 해금, HP 재계산.
function sanitize() {
  const h = S.hero, def = defaultState();
  h.statLevels = { ...def.hero.statLevels, ...(h.statLevels || {}) };
  for (const t of TRAIN) if (t.max) h.statLevels[t.key] = Math.min(t.max, h.statLevels[t.key]);
  for (const k of ['sword', 'armor']) {
    const e = h[k] = { ...def.hero[k], ...(h[k] || {}) };
    e.grade = GRADE_ALIAS[e.grade] || e.grade;
    if (!EQUIP[e.grade]) Object.assign(e, newEquip(k, '일반'));
    e.baseStat = k === 'sword' ? EQUIP[e.grade].sBase : EQUIP[e.grade].aBase;
  }
  h.bossSword = { ...def.hero.bossSword, ...(h.bossSword || {}) };
  h.bossArmor = { ...def.hero.bossArmor, ...(h.bossArmor || {}) };
  h.skills = (Array.isArray(h.skills) ? h.skills : []).filter(s => s && SKILL_BY_NAME[s.name]).map(s => {
    const b = SKILL_BY_NAME[s.name];
    return { ...newSkill(s.name), level: Math.min(10, Math.max(1, s.level || 1)), cooldown: 0, specialOption: s.specialOption || null, grade: b.grade };
  });
  const owned = new Set(h.skills.map(s => s.name));
  h.equippedSkills = [...new Set((h.equippedSkills || []).filter(n => owned.has(n)))].slice(0, 4);
  if (!h.equippedSkills.length && h.skills.length) h.equippedSkills = [h.skills[0].name];
  h.runeCounts = h.runeCounts || {};
  for (const t of RUNE_TYPES) { const a = h.runeCounts[t.id]; h.runeCounts[t.id] = Array.from({ length: 9 }, (_, i) => (a && a[i]) | 0); }
  h.rainbowShards = Math.max(0, h.rainbowShards | 0);
  h.tickets = Math.max(0, h.tickets | 0);
  h.runeResonance = Math.min(10, Math.max(0, h.runeResonance | 0));
  // Remove retired cosmetic settings from older saves.
  delete h.appearance;
  h.costumes = h.costumes || { owned: ['skin_default', 'aura_none', 'circle_none'], skin: 'skin_default', aura: 'aura_none', circle: 'circle_none' };
  if (!h.costumes.owned) h.costumes.owned = ['skin_default', 'aura_none', 'circle_none'];
  if (!h.costumes.skin) h.costumes.skin = 'skin_default';
  if (!h.costumes.aura) h.costumes.aura = 'aura_none';
  if (!h.costumes.circle) h.costumes.circle = 'circle_none';
  h.pets = h.pets || { owned: {}, equipped: null };
  if (!h.pets.owned) h.pets.owned = {};
  for (const o of Object.values(h.pets.owned)) o.star = Math.min(5, Math.max(0, o.star | 0));
  S.achievements = S.achievements || { kills: 0, enhances: 0, goldSpent: 0, raids: 0, claimed: {} };
  if (!S.achievements.claimed) S.achievements.claimed = {};
  S.codexRewards = S.codexRewards || {};
  S.chestLevel = Math.min(10, Math.max(1, S.chestLevel | 0));
  S.chestExp = S.chestExp | 0;
  S.codex = { swords: {}, armors: {}, skills: {}, monsters: {}, pets: {}, costumes: {}, ...(S.codex || {}) };
  S.relics = S.relics || {};
  S.roulette = { ...def.roulette, ...(S.roulette || {}) };
  S.quests = { ...def.quests, ...(S.quests || {}) };
  S.quests.base = { daily: {}, weekly: {}, ...S.quests.base }; S.quests.claimed = S.quests.claimed || {};
  S.eventBuff = { ...def.eventBuff, ...(S.eventBuff || {}) };
  for (const k of ['atkPct', 'atkFloors', 'goldFights']) S.eventBuff[k] = Math.max(0, S.eventBuff[k] | 0);
  S.eventBuff.goldX = Math.max(1, Number(S.eventBuff.goldX) || 1);
  S.stage = Math.max(1, S.stage | 0); S.maxStage = Math.max(S.stage, S.maxStage | 0);
  if (![1, 2, 'skip'].includes(S.battleSpeed)) S.battleSpeed = 1;
  if (!WORLDS.some(w => w.id === S.world)) S.world = 'normal';
  S.battle = { inBattle: false, isRaid: false, raidTurnsLeft: 15, monster: null, turn: 1, isPlayerTurn: true };
  unlockCodex('swords', h.sword.name, true);
  unlockCodex('armors', h.armor.name, true);
  for (const s of h.skills) unlockCodex('skills', s.name, true);
  if (h.pets.equipped) unlockCodex('pets', h.pets.equipped, true);
  h.costumes.owned.forEach(cid => unlockCodex('costumes', cid, true));
  h.maxHp = maxHp(); h.hp = Math.min(Math.max(1, h.hp | 0), h.maxHp);
}
// 도감 항목 해금. silent=true 면 획득 횟수(count)를 올리지 않는다 (불러오기 보정 등 실제 획득이 아닐 때).
function unlockCodex(cat, id, silent) {
  const c = S.codex[cat][id] = S.codex[cat][id] || { unlocked: false, engraveLv: 0, count: 0 };
  c.unlocked = true;
  if (!silent) c.count++;
}

// --- 보너스 집계 ---
// 아래 *Bonus 함수들은 모두 { 스탯키: 합계 } 객체를 돌려주고, stats() 가 이것들을 합쳐 최종 능력치를 만든다.
// 도감 각인 보너스: 각 항목 fx 수치 × 각인 레벨
function codexBonus() {
  const b = {};
  for (const cat of Object.keys(CODEX)) for (const e of CODEX[cat]) {
    const lv = S.codex[cat][e.id]?.engraveLv || 0;
    if (lv) for (const [k, v] of e.fx) b[k] = (b[k] || 0) + v * lv;
  }
  return b;
}
// 유물 보너스: 레벨당 수치 × 유물 레벨
function relicBonus() {
  const b = {};
  for (const r of RELICS) { const lv = S.relics[r.id] || 0; if (lv) b[r.stat] = (b[r.stat] || 0) + r.val * lv; }
  return b;
}
// 활성 세트 단계 = 룬 3종 각각이 가진 가장 높은 단계 중 최솟값. 하나라도 룬이 없으면 -1 (세트 없음).
function runeSetTier() {
  let T = 9;
  for (const t of RUNE_TYPES) { const a = S.hero.runeCounts[t.id]; let hi = -1; a.forEach((n, i) => { if (n > 0) hi = i; }); T = Math.min(T, hi); }
  return T;
}
// 룬 보너스: 개수 × floor(base × 단계배율) 합 + 0~세트단계 까지의 세트 효과 누적. fin 은 최종 피해 %.
function runeBonus() {
  const b = { atk: 0, hp: 0, def: 0, fin: 0 };
  for (const t of RUNE_TYPES) S.hero.runeCounts[t.id].forEach((n, i) => { b[t.key] += n * Math.floor(t.base * RUNE_TIERS[i].mult); });
  const res = 1 + 0.015 * (S.hero.runeResonance || 0); // 🌈 룬 공명: 룬 스탯(세트 효과 제외) +1.5%/레벨
  for (const k of ['atk', 'hp', 'def']) b[k] = Math.floor(b[k] * res);
  const T = runeSetTier();
  for (let i = 0; i <= T; i++) { const s = RUNE_SETS[i]; b.hp += s.hp; b.atk += s.atk; b.def += s.def; b.fin += s.fin; }
  return b;
}
// 코스튬 보너스: 장착 효과 + 보유 컬렉션 패시브
function costumeBonus() {
  const b = {};
  const c = S.hero.costumes || {};
  const sItem = COSTUMES.skins.find(x => x.id === c.skin);
  const aItem = COSTUMES.auras.find(x => x.id === c.aura);
  const cirItem = COSTUMES.circles.find(x => x.id === c.circle);
  [sItem, aItem, cirItem].forEach(item => {
    if (item && item.bonus) for (const [k, val] of Object.entries(item.bonus)) b[k] = (b[k] || 0) + val;
  });
  (c.owned || []).forEach(id => {
    const it = [...COSTUMES.skins, ...COSTUMES.auras, ...COSTUMES.circles].find(x => x.id === id);
    if (it && (it.cost > 0 || it.shardCost > 0)) {
      b.atkPct = (b.atkPct || 0) + 1;
      b.hpPct = (b.hpPct || 0) + 1;
    }
  });
  return b;
}

// 도감 달성률 구간 수집 보상 보너스
function codexRewardBonus() {
  const b = {};
  for (const tier of CODEX_REWARDS) {
    if (S.codexRewards?.[tier.pct]) {
      for (const [k, v] of Object.entries(tier.bonus)) b[k] = (b[k] || 0) + v;
    }
  }
  return b;
}

// 펫 동행 패시브 스탯
// 🌈 펫 각성 배율: 별(★) 하나당 동행 효과·지원 스킬 위력 +6%
const petAwaken = (o) => 1 + 0.06 * Math.min(5, (o && o.star) | 0);
function petBonus() {
  const b = { atkPct: 0, hpPct: 0, defPct: 0 };
  const ep = S.hero.pets?.equipped;
  if (ep && S.hero.pets.owned[ep]) {
    const lv = S.hero.pets.owned[ep].level || 1, am = petAwaken(S.hero.pets.owned[ep]);
    b.atkPct += lv * 1.5 * am;
    b.hpPct += lv * 2.0 * am;
    b.defPct += lv * 1.0 * am;
  }
  return b;
}

// 장비의 누적 강화 단계 수 (+0~10강 → 10, 동/은/금별 각 5성 → 최대 25, 무지개 대기 26, 큰 무지개 35).
// equipBonus 의 스탯과 enhanceInfo 의 비용·확률이 이 값에 비례한다.
function totalSteps(e) {
  if (e.starTier === 0) return e.enhanceLevel;
  if (e.starTier <= 3) return 10 + (e.starTier - 1) * 5 + e.starCount;
  if (e.starTier === 4) return 26;
  return 35; // 큰 무지개별 완성
}
// 장비가 주는 공격(검)/방어(갑옷) = (기본 + 단계 × 단계당 증가) × 별 배율.
// 별 배율: 별 단계당 +35% (금별 3단계 = ×2.05), 큰 무지개별은 ×3.5 고정.
function equipBonus(kind, e = S.hero[kind]) {
  const q = EQUIP[e.grade], step = kind === 'sword' ? q.sStep : q.aStep;
  const mult = e.starTier >= 5 ? 3.5 : (1 + e.starTier * 0.35);
  return Math.floor((e.baseStat + totalSteps(e) * step) * mult);
}
// 최종 능력치 계산 (순수 함수, 저장 안 함). 매번 모든 보너스를 다시 합산하므로 자주 부르면 비용이 있다.
// 공통 구조: (기본값 + 훈련레벨 × inc + 고정 보너스) × (1 + 퍼센트 보너스 합 / 100)
//   all      : 공·방·체 전체 증폭 % (유물/코스튬/도감보상)
//   finAmp   : 도감 100% 보상의 최종 피해 % → 공격력에만 곱함
//   runeMult : 룬 세트 최종 피해 배율 (basicAttack/castSkill 에서 곱함)
//   potion   : 물약 회복 비율 (기본 40%, 유물로 증가, 최대 95%)
// 140/14/5/20/150 은 defaultState 의 기본 체력·공격·방어와 기본 치확 20%, 기본 치피 150%.
function stats() {
  const C = codexBonus(), R = relicBonus(), U = runeBonus(), Cos = costumeBonus(), CR = codexRewardBonus(), P = petBonus();
  const L = S.hero.statLevels, h = S.hero;
  const v = (x) => x || 0;
  const all = v(R.allPct) + v(Cos.allPct) + v(CR.allPct);
  const finAmp = (1 + v(CR.finalDmgPct) / 100);
  const eb = S.eventBuff, evAtk = 1 + (eb && eb.atkFloors > 0 ? eb.atkPct : 0) / 100; // 축복의 샘
  return {
    maxHp: Math.floor((140 + L.maxHp * 75 + v(R.flatHp) + U.hp) * (1 + (v(C.hpPct) + v(Cos.hpPct) + v(CR.hpPct) + v(P.hpPct) + all) / 100)),
    atk: Math.floor((14 + L.atk * 13 + equipBonus('sword') + h.bossSword.attackBonus + v(R.flatAtk) + U.atk) * (1 + (v(C.atkPct) + v(Cos.atkPct) + v(CR.atkPct) + v(P.atkPct) + all) / 100) * finAmp * evAtk),
    def: Math.floor((5 + L.def * 13 + equipBonus('armor') + h.bossArmor.defenseBonus + v(R.flatDef) + U.def) * (1 + (v(C.defPct) + v(Cos.defPct) + v(CR.defPct) + v(P.defPct) + all) / 100)),
    critRate: Math.min(100, 20 + L.critRate * 1.5 + v(C.critRate) + v(Cos.critRate) + v(CR.critRate)),
    critDmg: Math.floor(150 + L.critDmg * 8 + v(C.critDmg) + v(R.critDmg) + v(Cos.critDmg) + v(CR.critDmg)),
    bossDmg: Math.floor(Math.min(1000, L.bossDmg) * 5 + v(C.bossDmg) + v(R.bossDmg) + v(Cos.bossDmg) + v(CR.bossDmg)),
    dropRate: r1(L.dropRate * 2 + v(C.dropRate) + v(R.dropRate)),
    goldPct: Math.floor(v(C.goldPct) + v(R.goldPct) + v(Cos.goldPct) + v(CR.goldPct)),
    skillAmp: r1(v(C.skillPct) + v(R.skillPct) + v(Cos.skillPct)),
    runeMult: 1 + U.fin / 100,
    potion: Math.min(0.95, 0.40 + v(R.potionPct) / 100),
  };
}
const maxHp = () => stats().maxHp;
// 방어력 → 받는 피해 감소율. def/(1500+def) 로 점점 둔화되고 최대 75%.
const dmgReduction = (def) => Math.min(def / (1500 + def), 0.75);
// 최대 체력이 오르면 현재 체력도 같은 만큼 오름
// fn(장비·룬·훈련 변경 등)을 실행하고, 그 사이 최대 HP 가 늘었으면 현재 HP 도 늘어난 만큼 채워 준다.
// 줄었으면 현재 HP 를 새 최대치로 자르기만 한다. fn 의 반환값을 그대로 돌려준다.
function withHpDelta(fn) {
  const before = maxHp(); const r = fn(); const after = maxHp();
  S.hero.maxHp = after;
  if (after > before) S.hero.hp = Math.min(after, S.hero.hp + after - before);
  S.hero.hp = Math.min(S.hero.hp, after);
  return r;
}

// --- 훈련 ---
// 훈련 비용: base + lv×step + lv^1.38×18 (후반으로 갈수록 조금씩 가파르게)
const trainCost = (t, lv) => Math.floor(t.base + lv * t.step + Math.pow(lv, 1.38) * 18);
// 훈련 key 를 최대 n 번 구매 (골드 부족·최대 레벨이면 중단). 실제 구매 횟수 반환. save() 호출, refresh 는 호출 쪽 몫.
function buyTrain(key, n) {
  const t = TRAIN.find(x => x.key === key); let bought = 0;
  withHpDelta(() => {
    for (let i = 0; i < n; i++) {
      const lv = S.hero.statLevels[key];
      if (t.max && lv >= t.max) break;
      const c = trainCost(t, lv); if (S.hero.gold < c) break;
      S.hero.gold -= c; S.achievements.goldSpent = (S.achievements.goldSpent || 0) + c; S.hero.statLevels[key]++; bought++;
    }
  });
  save(); return bought;
}

// --- 몬스터 ---
// 층이 높을수록 골드를 더 주는 배율
const goldScale = (stage) => 1 + stage / 200;
// 레이드 골드 보상: 현재 최고층 일반 몬스터 골드의 goldMult 배 (고정 금액이면 초반에 너무 컸음)
// 현재 최고층 일반 몬스터 한 마리의 골드 (룰렛·레이드 보상 기준값, 골드 보너스 미반영)
const normalGold = () => Math.floor((28 + 6.5 * S.maxStage + 45 * Math.floor(S.maxStage / 50)) * goldScale(S.maxStage));
const raidGold = (b) => normalGold() * b.goldMult;
const curWorld = () => WORLDS.find(w => w.id === S.world) || WORLDS[0];
// stage 층의 몬스터 생성. 10의 배수 = 보스, 5의 배수 = 정예, 50의 배수 = 심연 대군주(보스 강화판).
// 능력치 배율 구성 (목표: 스킵 모드로 1000층까지 약 5시간):
//   s = stage-1 에 선형 증가 + q(6층 이후)의 거듭제곱 항. HP 지수 2.72 · 공격 2.0 · 방어 1.6
//   지수(1.02^x)·50층 계단 배율은 쓰지 않는다 (1000층이 불가능해지고 난이도가 튀었음). boss50 층만 추가 배율
//   골드는 goldScale(stage) 로 후반일수록 더 많이 준다. m(50층마다 +1)은 골드 기본값에만 쓴다
// base = [HP, 공, 방] 종류별 기본값. 월드 mult 가 최종 능력치·골드에 곱해진다.
function makeMonster(stage) {
  const W = curWorld();
  const boss = stage % 10 === 0, elite = !boss && stage % 5 === 0, boss50 = stage % 50 === 0;
  const s = stage - 1, m = Math.floor(stage / 50), q = Math.max(0, s - 5);
  const hpS = (1 + 0.22 * s + 0.085 * Math.pow(q, 2.72)) * (boss50 ? 1.35 : 1);
  const atkS = (1 + 0.14 * s + 0.038 * Math.pow(q, 2.0)) * (boss50 ? 1.22 : 1);
  const defS = (1 + 0.15 * s + 0.045 * Math.pow(q, 1.6)) * (boss50 ? 1.22 : 1);
  let base, name, icon, type, gold, bossInfo = null;
  if (boss) {
    base = [320, 22, 14]; gold = Math.floor(220 + 35 * stage + 400 * m);
    bossInfo = W.boss[(Math.floor(stage / 10) - 1) % W.boss.length];
    [name, icon] = bossInfo; type = bossInfo[4] || 'boss';
    if (boss50) { name = `🔥 [${stage}층 심연 대군주] ` + name; icon = '🔥'; }
  } else if (elite) {
    base = [145, 15, 9]; gold = Math.floor(80 + 15 * stage + 120 * m);
    [name, icon, type] = W.elite[(Math.floor(stage / 5) - 1) % W.elite.length];
  } else {
    base = [50, 8, 4]; gold = Math.floor(28 + 6.5 * stage + 45 * m);
    [name, icon, type] = W.normal[(stage - 1) % W.normal.length];
  }
  const k = W.mult || 1, hp = Math.floor(base[0] * hpS * k);
  return { name, icon, type, isBoss: boss, isElite: elite, is50: boss50, hp, maxHp: hp, atk: Math.floor(base[1] * atkS * k), def: Math.floor(base[2] * defS * k), gold: Math.floor(gold * k * goldScale(stage)), bossWeapon: bossInfo?.[2], bossArmor: bossInfo?.[3], sprite: bossInfo?.[5] };
}
// 몬스터가 받는 피해: raw × 300/(300+유효방어). ign = 방어 관통 %(최대 90%). 최소 1.
// heroTaken: 영웅이 받는 피해 = raw × (1 - 방어 감소율). 최소 1.
const monsterTaken = (raw, mDef, ign = 0) => Math.max(1, Math.floor(raw * 300 / (300 + Math.max(0, mDef * (1 - Math.min(0.9, ign / 100))))));
const heroTaken = (raw) => Math.max(1, Math.floor(raw * (1 - dmgReduction(stats().def))));

// --- 스킬 ---
const ownedSkill = (n) => S.hero.skills.find(s => s.name === n);
// 스킬 예상 피해 (표시·정렬용, 치명타/보스/룬 배율 제외). 레벨당 +25%, 스킬 증폭 %, 최종피해 옵션 반영.
function skillEst(sk, st = stats()) {
  let d = Math.floor((sk.baseDmg + st.atk * sk.atkRatio) * (1 + (sk.level - 1) * 0.25) * (1 + st.skillAmp / 100));
  if (sk.specialOption?.type === 'finalDmgPct') d = Math.floor(d * (1 + sk.specialOption.value / 100));
  return d;
}
// 평타 1회 피해 계산 (몬스터 HP 는 바꾸지 않음). 반환 { dmg, crit }
function basicAttack(mon) {
  const st = stats(), crit = Math.random() * 100 < st.critRate;
  const raw = Math.floor(st.atk * (crit ? st.critDmg / 100 : 1) * (mon.isBoss ? 1 + st.bossDmg / 100 : 1) * st.runeMult);
  return { dmg: monsterTaken(raw, mon.def), crit };
}
// 스킬 1회 피해 계산 + 특수옵션 적용. 부작용: 흡혈 시 영웅 HP 회복, sk.cooldown 을 최대치로 설정
// (cdResetCh 발동 시 1턴 짧게, 최소 1). 몬스터 HP 는 호출 쪽(battle.js)이 깎는다. 반환 { dmg, crit, heal, cdCut }
// 주의: 치명타 시 평타와 달리 (치피% + 옵션 추가 치피%) 를 곱한다.
function castSkill(sk, mon) {
  const st = stats(), o = sk.specialOption || {}, ov = (t) => (o.type === t ? o.value : 0);
  let raw = Math.floor((sk.baseDmg + st.atk * sk.atkRatio) * (1 + (sk.level - 1) * 0.25) * (mon.isBoss ? 1 + st.bossDmg / 100 : 1) * (1 + st.skillAmp / 100) * st.runeMult);
  if (ov('finalDmgPct')) raw = Math.floor(raw * (1 + ov('finalDmgPct') / 100));
  if (mon.isBoss && ov('bossBonus')) raw = Math.floor(raw * (1 + ov('bossBonus') / 100));
  const crit = Math.random() * 100 < Math.min(100, st.critRate + ov('critBonus'));
  if (crit) raw = Math.floor(raw * (st.critDmg / 100 + ov('critDmgAdd') / 100));
  const dmg = monsterTaken(raw, mon.def, ov('defIgnore'));
  let heal = 0;
  if (ov('lifesteal')) { heal = Math.max(1, Math.floor(dmg * ov('lifesteal') / 100)); heal = Math.min(heal, st.maxHp - S.hero.hp); S.hero.hp += heal; }
  const cdCut = ov('cdResetCh') && Math.random() * 100 < ov('cdResetCh');
  sk.cooldown = cdCut ? Math.max(1, sk.maxCooldown - 1) : sk.maxCooldown;
  return { dmg, crit, heal, cdCut };
}
// 무작위 특수 옵션 하나 생성: OPT_RANKS 확률로 랭크, 종류는 균등, 수치는 랭크 범위 내 균등. 반환 { type, rank, value }
// minRank: 'S' 이면 S·SS 만 (원래 확률 7.5 : 2.5 비율 그대로) — 무지개별 조각 확정 재조정에서 사용
function rollOption(minRank) {
  const from = minRank ? OPT_RANKS.findIndex(x => x[0] === minRank) : 0;
  let r = Math.random() * OPT_RANKS.slice(from).reduce((a, x) => a + x[1], 0), ri = from;
  for (let i = from; i < OPT_RANKS.length; i++) { r -= OPT_RANKS[i][1]; if (r < 0) { ri = i; break; } ri = i; }
  const type = pick(Object.keys(OPT_TYPES)), [a, b] = OPT_TYPES[type].r[ri];
  return { type, rank: OPT_RANKS[ri][0], value: rint(a, b) };
}
const optText = (o) => (o ? `[${o.rank}] ${OPT_TYPES[o.type].label} +${o.value}%` : '미각성 (옵션 없음)');
// 보유 스킬 목록 정렬본 (원본 배열은 그대로). mode: 'atk' 예상피해순 / 'grade' 등급순 / 그 외 획득순
function sortedSkills(mode) {
  const st = stats(), list = S.hero.skills.slice();
  if (mode === 'atk') list.sort((a, b) => skillEst(b, st) - skillEst(a, st) || rankOf(b.grade) - rankOf(a.grade));
  if (mode === 'grade') list.sort((a, b) => rankOf(b.grade) - rankOf(a.grade) || skillEst(b, st) - skillEst(a, st));
  return list;
}

// --- 상자 ---
// 상자 확률 재조정:
// 1) 검/방어구: 전설/신화 제외, 하위~영웅 100% 정규화
// 2) 스킬: 전설/신화 대폭 하향(희소성 극대화)
// 상자 등급 추첨. type: 'sword' | 'armor' | 'skill'. 현재 상자 레벨의 기본 확률을 종류별로 재조정 후 누적 확률로 뽑음.
//   장비: 전설/신화는 상자에서 거의 안 나옴(10레벨만 0.1%/0.01%) → 장비 전설·신화는 승급으로 얻는 구조
//   스킬: 전설 = 기본×0.2(최대 1.8%), 신화 = 기본×0.15(최대 0.4%), 나머지를 하위 3등급 비율대로 배분
function rollGrade(type) {
  const rawRates = CHEST_LV[S.chestLevel].r;
  let rates = rawRates.slice();
  if (type === 'sword' || type === 'armor') {
    if (S.chestLevel === 10) {
      const legP = 0.1, mythP = 0.01;
      const rem = 100 - (legP + mythP); // 99.89%
      const sum = rates[0] + rates[1] + rates[2];
      rates = [rates[0] / sum * rem, rates[1] / sum * rem, rates[2] / sum * rem, legP, mythP];
    } else {
      const sum = rates[0] + rates[1] + rates[2];
      rates = [rates[0] / sum * 100, rates[1] / sum * 100, rates[2] / sum * 100, 0, 0];
    }
  } else if (type === 'skill') {
    const legP = Math.min(1.8, rates[3] * 0.2);
    const mythP = Math.min(0.4, rates[4] * 0.15);
    const lowSum = rates[0] + rates[1] + rates[2];
    const rem = 100 - (legP + mythP);
    rates = [rates[0] / lowSum * rem, rates[1] / lowSum * rem, rates[2] / lowSum * rem, legP, mythP];
  }
  const r = Math.random() * 100; let acc = 0;
  for (let i = 0; i < 5; i++) { acc += rates[i]; if (r < acc) return GRADES[i]; }
  return '일반';
}

// 보유 열쇠 수로 가능한 연속 개봉 횟수 버튼 목록 [1, 10, 100, ...]
function getChestMultiPulls(keys) {
  const pulls = [1];
  if (keys >= 10) pulls.push(10);
  if (keys >= 100) pulls.push(100);
  if (keys >= 1000) pulls.push(1000);
  if (keys >= 10000) pulls.push(10000);
  if (keys >= 100000) pulls.push(100000);
  return pulls;
}
// 상자 경험치 +1 (개봉 1회당). 레벨업했으면 true. 10레벨(최대)에서는 경험치를 0 으로 유지.
function addChestExp() {
  if (S.chestLevel >= 10) { S.chestExp = 0; return false; }
  S.chestExp++; let up = false;
  while (S.chestLevel < 10 && S.chestExp >= CHEST_LV[S.chestLevel].req) { S.chestExp -= CHEST_LV[S.chestLevel].req; S.chestLevel++; up = true; }
  if (S.chestLevel >= 10) S.chestExp = 0;
  return up;
}
// SELL/SKILL_REFUND 형식 보상({gold} 또는 {keys}) 의 표시 문구 / 지급
const rewardText = (r) => (r.keys ? `열쇠 🗝️ +${r.keys}개` : `${r.gold}G`);
function grantReward(r) { if (r.keys) S.hero.keys += r.keys; else S.hero.gold += r.gold; }
// 결과: {kind, grade, name, statText, tag, tagType:'equip'|'sell'|'key', banner, gold, keys}
// 상자 1개 개봉 처리 (열쇠 차감·save 는 호출 쪽 몫). 도감 해금(count 증가) 포함.
//   장비: 현재보다 높은 등급이면 즉시 교체(구장비 판매가 지급, 강화 초기화), 아니면 자동 판매(SELL)
//   스킬: 미보유면 습득(빈 슬롯 있으면 자동 장착), 보유면 레벨+1, Lv.10 이면 환급(SKILL_REFUND)
function openOne(type) {
  const grade = rollGrade(type), h = S.hero;
  if (type === 'sword' || type === 'armor') {
    const name = pick((type === 'sword' ? SWORD_POOL : ARMOR_POOL)[grade]), cat = type === 'sword' ? 'swords' : 'armors', word = type === 'sword' ? '검' : '방어구';
    unlockCodex(cat, name);
    const statText = `${type === 'sword' ? '기본 공격력' : '기본 방어력'} +${type === 'sword' ? EQUIP[grade].sBase : EQUIP[grade].aBase}`;
    if (rankOf(grade) > rankOf(h[type].grade)) {
      const old = h[type].sellPrice || 0; h.gold += old;
      withHpDelta(() => { h[type] = newEquip(type, grade, name); });
      return { kind: type, grade, name, statText, tag: `✨ 장착! (구장비 +${old}G)`, tagType: 'equip', banner: `더 높은 등급의 ${word}을 획득하여 즉시 장착! (이전 장비 판매 +${old}G)`.replace('방어구을', '방어구를'), gold: old, keys: 0 };
    }
    const rw = SELL[grade]; grantReward(rw);
    return rw.keys
      ? { kind: type, grade, name, statText, tag: `🗝️ 열쇠 +${rw.keys}개`, tagType: 'key', banner: `고등급 중복 보상! 소환 열쇠 +${rw.keys}개 획득!`, gold: 0, keys: rw.keys }
      : { kind: type, grade, name, statText, tag: `🪙 판매 +${rw.gold}G`, tagType: 'sell', banner: `${type === 'sword' ? '중복 장비' : '중복 방어구'} 자동 판매! +${rw.gold}G 획득!`, gold: rw.gold, keys: 0 };
  }
  const pool = SKILLS.filter(s => s.grade === grade), sk = pick(pool), statText0 = `기본피해 ${sk.baseDmg} + 공격력×${sk.atkRatio}`;
  unlockCodex('skills', sk.name);
  const own = ownedSkill(sk.name);
  if (!own) {
    h.skills.push(newSkill(sk.name)); let slot = '';
    if (h.equippedSkills.length < 4) { h.equippedSkills.push(sk.name); slot = ` (${h.equippedSkills.length}번 슬롯 자동 장착!)`; }
    return { kind: 'skill', grade, name: sk.name, icon: sk.icon, statText: statText0, tag: '🆕 신규 스킬 습득!', tagType: 'equip', banner: `신규 스킬 습득! [5. 스킬 장착 & 옵션 재조정]에서 슬롯을 관리하세요.${slot}`, gold: 0, keys: 0 };
  }
  if (own.level < 10) {
    own.level++;
    return { kind: 'skill', grade, name: sk.name, icon: sk.icon, statText: `스킬 Lv.${own.level} 승급!`, tag: `⬆️ Lv.${own.level} 강화!`, tagType: 'equip', banner: `중복 스킬 흡수! [${sk.name}] 레벨이 Lv.${own.level}로 상승했습니다!`, gold: 0, keys: 0 };
  }
  const rw = SKILL_REFUND[grade]; grantReward(rw);
  return { kind: 'skill', grade, name: sk.name, icon: sk.icon, statText: '최대 Lv.10 도달!', tag: rw.keys ? `🗝️ 열쇠 +${rw.keys}개` : `🪙 환급 +${rw.gold}G`, tagType: rw.keys ? 'key' : 'sell', banner: `만렙 스킬 중복 환급! ${rewardText(rw)} 획득!`, gold: rw.gold || 0, keys: rw.keys || 0 };
}

// --- 강화 & 등급 승급 & 무지개별 ---
// 강화 구조: +0~+10강 → 동별·은별·금별 각 1~5성 → (영웅/전설) 상위 등급 무료 승급 후 처음부터
//                                                → (신화) 무지개별 대기 → 조각 5개로 큰 무지개별(MAX)
const STAR_NAMES = ['', '🥉동별', '🥈은별', '🥇금별'];
// 더 이상 일반 강화(enhanceTry)가 불가능한 상태인지. 영웅/전설의 금별 5성은 승급 대기, 신화 금별 5성은 stepUp 으로 starTier 4 진입.
function isMaxed(e) {
  if (e.grade === '일반' || e.grade === '희귀') return e.starTier === 3 && e.starCount >= 5;
  if (e.grade === '영웅' || e.grade === '전설') return e.starTier === 3 && e.starCount >= 5; // 승급 대기
  return e.starTier >= 5; // 신화 등급 큰 무지개별
}
// 승급 가능 여부(영웅/전설 + 금별 5성) / 승급 후 등급 / 비용(현재 무료)
function canRankUp(e) {
  return (e.grade === '영웅' || e.grade === '전설') && e.starTier === 3 && e.starCount >= 5;
}
function rankUpTarget(e) {
  return e.grade === '영웅' ? '전설' : e.grade === '전설' ? '신화' : null;
}
function rankUpCost(e) {
  return 0; // 무료 승급
}
// 장비 등급 승급: 다음 등급 기본 장비로 바꾸고 강화 단계 전부 초기화, 업적 enhances +1, 도감 해금. save() 호출. 성공 여부 반환.
function doRankUp(kind) {
  const e = S.hero[kind];
  if (!canRankUp(e)) return false;
  const cost = rankUpCost(e);
  if (cost > 0 && S.hero.gold < cost) { alert(`골드가 부족합니다! (승급 비용: ${fmt(cost)}G)`); return false; }
  const nextGrade = rankUpTarget(e);
  withHpDelta(() => {
    if (cost > 0) {
      S.hero.gold -= cost;
      S.achievements.goldSpent = (S.achievements.goldSpent || 0) + cost;
    }
    S.achievements.enhances = (S.achievements.enhances || 0) + 1;
    e.grade = nextGrade;
    e.name = EQUIP[nextGrade][kind];
    e.baseStat = kind === 'sword' ? EQUIP[nextGrade].sBase : EQUIP[nextGrade].aBase;
    e.enhanceLevel = 0;
    e.starTier = 0;
    e.starCount = 0;
    e.pityBonus = 0;
    unlockCodex(kind === 'sword' ? 'swords' : 'armors', e.name);
  });
  save();
  return true;
}
// 신화 장비가 금별 5성 또는 무지개 대기(4) 상태면 무지개별 조각 주입 가능
function canInfuseRainbow(e) {
  return e.grade === '신화' && ((e.starTier === 3 && e.starCount >= 5) || e.starTier === 4) && e.starTier < 5;
}
// 무지개별 조각 5개 소모 → starTier 5(큰 무지개별, MAX). 조각 부족 시 alert 후 false. save() 호출.
function doInfuseRainbow(kind) {
  const e = S.hero[kind];
  if (!canInfuseRainbow(e)) return false;
  if ((S.hero.rainbowShards || 0) < 5) {
    alert(`무지개별 조각이 부족합니다! (필요: 5개 / 현재 보유: ${S.hero.rainbowShards || 0}개)\n차원 레이드 보스를 토벌하여 조각을 획득하세요!`);
    return false;
  }
  withHpDelta(() => {
    S.hero.rainbowShards -= 5;
    e.starTier = 5;
    e.starCount = 1;
    e.pityBonus = 0;
    S.achievements.enhances = (S.achievements.enhances || 0) + 1;
  });
  save();
  return true;
}
// 화면 표시용 문구들: 현재 강화 상태 / 다음 단계 이름 / 구간 배지
function enhanceStatus(e) {
  if (e.starTier === 0) return `+${e.enhanceLevel}강`;
  if (e.starTier <= 3) return `+10 [${STAR_NAMES[e.starTier]} ${'★'.repeat(e.starCount)}${'☆'.repeat(5 - e.starCount)}]`;
  if (e.starTier === 4) return `+10 [🌈 무지개별 조각 ${S.hero.rainbowShards || 0}/5개 준비]`;
  return '+10 [🌟 큰 무지개별 완성 (MAX)]';
}
function nextStepLabel(e) {
  if (e.starTier >= 5) return '🌟 큰 무지개별 완성 (MAX)';
  if (canRankUp(e)) return `👑 [${e.grade === '영웅' ? '전설' : '신화'}] 등급 무료 승급 가능!`;
  if (canInfuseRainbow(e)) return `🌈 무지개별 조각 5개 주입 → 큰 무지개별 각성!`;
  if (e.starTier === 0) return e.enhanceLevel < 10 ? `+${e.enhanceLevel + 1}강` : '🥉 동별 1성 초월 진입';
  const c = e.starCount;
  if (e.starTier === 1) return c < 5 ? `🥉 동별 ${c + 1}성` : '🥈 은별 1성 승급';
  if (e.starTier === 2) return c < 5 ? `🥈 은별 ${c + 1}성` : '🥇 금별 1성 승급';
  if (e.starTier === 3) return c < 5 ? `🥇 금별 ${c + 1}성` : '👑 상위 등급 승급 대기';
  return '🌟 큰 무지개별 각성';
}
function starBadge(e) {
  if (e.starTier === 0) return '일반 강화 구간 (+0 ~ +10)';
  if (e.starTier <= 3) return `${['', '🥉 동별', '🥈 은별', '🥇 금별'][e.starTier]} 초월 구간 (${e.starCount}/5성)`;
  if (e.starTier === 4) return `🌈 무지개별 조각 주입 대기 (${S.hero.rainbowShards || 0}/5개)`;
  return '🌟 큰 무지개별 초월 완성 (MAX)';
}
// 강화 성공 시 한 단계 올림 (+강 → 별 1성 → 다음 별). 신화 금별 5성에서만 무지개 대기(4)로 넘어가고,
// 영웅/전설 금별 5성은 변화 없음(승급 필요).
function stepUp(e) {
  if (e.starTier === 0) {
    if (e.enhanceLevel < 10) e.enhanceLevel++;
    else { e.starTier = 1; e.starCount = 1; }
    return;
  }
  if (e.starTier <= 3) {
    if (e.starCount < 5) e.starCount++;
    else if (e.starTier < 3) { e.starTier++; e.starCount = 1; }
    else if (e.grade === '신화' && e.starTier === 3) {
      e.starTier = 4;
    }
    return;
  }
}
// 강화 비용·확률. cost = 기본비용 × (1 + 단계×0.45 + 단계^1.4×0.15)
// base(기본 성공률) = 100 - (등급 실패율 + 단계×2.1), 실패 부분 최대 88 → 최저 12%
// final = base + 실패 누적 보정(pityBonus), 최대 100%
function enhanceInfo(e) {
  const q = EQUIP[e.grade], steps = totalSteps(e);
  const cost = Math.floor(q.cost * (1 + steps * 0.45 + Math.pow(steps, 1.4) * 0.15));
  const base = Math.max(12, r1(100 - Math.min(88, q.fail + steps * 2.1)));
  return { cost, base, final: Math.min(100, r1(base + e.pityBonus)) };
}
// 1회 시도: 골드 차감 후 판정
// 불가(최대·골드 부족)면 null. 실패 시 pityBonus += max(3, 실패확률×0.22). save() 호출.
// 반환 { ok, cost, gain(이번에 오른 보정치), pity, status }
function enhanceTry(kind) {
  const e = S.hero[kind], info = enhanceInfo(e), ticket = (S.hero.tickets || 0) > 0; // 🎫 강화권이 있으면 골드 대신 먼저 쓴다
  if (isMaxed(e) || (!ticket && S.hero.gold < info.cost)) return null;
  if (ticket) S.hero.tickets--;
  else { S.hero.gold -= info.cost; S.achievements.goldSpent = (S.achievements.goldSpent || 0) + info.cost; }
  S.achievements.enhances = (S.achievements.enhances || 0) + 1;
  const ok = Math.random() * 100 < info.final;
  let gain = 0;
  withHpDelta(() => {
    if (ok) { stepUp(e); e.pityBonus = 0; }
    else { gain = r1(Math.max(3.0, (100 - info.final) * 0.22)); e.pityBonus = Math.min(100, r1(e.pityBonus + gain)); }
  });
  save();
  return { ok, cost: info.cost, ticket, gain, pity: e.pityBonus, status: enhanceStatus(e) };
}

// --- 룬 ---
// 룬 합성: 같은 종류 tier 단계 3개 → tier+1 단계 1개. 최고 단계(8)거나 3개 미만이면 false. save() 호출.
function synthRune(id, tier) {
  const a = S.hero.runeCounts[id];
  if (tier >= 8 || a[tier] < 3) return false;
  withHpDelta(() => { a[tier] -= 3; a[tier + 1]++; });
  save(); return true;
}
// 모든 종류·단계를 아래 단계부터 한꺼번에 합성 (올라간 룬이 다음 단계 합성에 바로 쓰임).
// 반환 { total: 합성 횟수, parts: 종류별 최고 도달 단계 문구 }. save() 호출.
function synthAll() {
  let total = 0; const parts = [];
  withHpDelta(() => {
    for (const t of RUNE_TYPES) {
      const a = S.hero.runeCounts[t.id]; let hi = -1;
      for (let i = 0; i < 8; i++) { const n = Math.floor(a[i] / 3); if (n) { a[i] -= n * 3; a[i + 1] += n; total += n; hi = i + 1; } }
      if (hi >= 0) parts.push(`${t.icon} ${t.name} → ${RUNE_TIERS[hi].badge}`);
    }
  });
  save(); return { total, parts };
}
// 일반 단계 룬 n 개를 무작위 종류로 지급 (save 는 호출 쪽 몫). 지급 내역 문구 반환.
function grantRunes(n) {
  const got = {};
  for (let i = 0; i < n; i++) { const t = pick(RUNE_TYPES); S.hero.runeCounts[t.id][0]++; got[t.name] = (got[t.name] || 0) + 1; }
  return Object.entries(got).map(([k, v]) => `⚪ 일반 ${k} ×${v}`).join(', ');
}

// --- 도감 각인 ---
// 도감 각인 비용: 등급 기본값 × 1.65^현재레벨 (최대 10레벨)
const engraveCost = (grade, lv) => Math.floor(CODEX_ENGRAVE_BASE[grade] * Math.pow(1.65, lv));
// 각인 1회. 반환: true 성공 / 'na' 미해금·최대 / 숫자 = 골드 부족(필요 비용). 성공 시 save().
function engrave(cat, id) {
  const e = CODEX[cat].find(x => x.id === id), c = S.codex[cat][id];
  if (!c?.unlocked || c.engraveLv >= 10) return 'na';
  const cost = engraveCost(e.grade, c.engraveLv);
  if (S.hero.gold < cost) return cost;
  withHpDelta(() => { S.hero.gold -= cost; S.achievements.goldSpent = (S.achievements.goldSpent || 0) + cost; c.engraveLv++; });
  save(); return true;
}
// 골드가 허락하는 한 '가장 싼 각인'부터 반복 (최대한 많은 횟수). 각인 횟수 반환.
function engraveAll() {
  let n = 0;
  for (; ;) {
    let best = null;
    for (const cat of Object.keys(CODEX)) for (const e of CODEX[cat]) {
      const c = S.codex[cat][e.id];
      if (!c?.unlocked || c.engraveLv >= 10) continue;
      const cost = engraveCost(e.grade, c.engraveLv);
      if (!best || cost < best.cost) best = { cat, id: e.id, cost };
    }
    if (!best || best.cost > S.hero.gold) break;
    engrave(best.cat, best.id); n++;
  }
  return n;
}
// 도감 전체 항목 수 / 해금된 항목 수 (달성률 = count/total)
const codexTotal = () => Object.values(CODEX).reduce((n, a) => n + a.length, 0);
const codexCount = () => Object.keys(CODEX).reduce((n, cat) => n + CODEX[cat].filter(e => S.codex[cat][e.id]?.unlocked).length, 0);

// --- 유물 ---
// 유물 n 회 발굴 (1회 1000G). 유물이 이미 100레벨이면 그 회차는 500G 환급.
// 반환 { lines: {유물id: 오른 레벨}, refund } 또는 { err: 'max' | 'gold', cost }. save() 호출.
function excavate(n) {
  if (RELICS.every(r => (S.relics[r.id] || 0) >= 100)) return { err: 'max' };
  const cost = n * 1000;
  if (S.hero.gold < cost) return { err: 'gold', cost };
  const lines = {}; let refund = 0;
  withHpDelta(() => {
    S.hero.gold -= cost; S.achievements.goldSpent = (S.achievements.goldSpent || 0) + cost;
    for (let i = 0; i < n; i++) {
      let r = Math.random() * 100, g = '일반';
      for (const [gr, p] of RELIC_RATES) { r -= p; if (r < 0) { g = gr; break; } }
      const rel = pick(RELICS.filter(x => x.grade === g)), lv = S.relics[rel.id] || 0;
      if (lv >= 100) { refund += 500; continue; }
      S.relics[rel.id] = lv + 1; lines[rel.id] = (lines[rel.id] || 0) + 1;
    }
    S.hero.gold += refund;
  });
  save();
  return { lines, refund };
}

// ===== 픽셀 아트: 몬스터 · 아이콘 · 배경 (직접 작성한 그리드/도형) =====
// 문자 그리드 그리기: rows 의 각 글자를 pal[글자] 색으로 s 크기 사각형 하나씩 칠함. pal 에 없는 글자('.')는 투명.
function grid(ctx, rows, pal, ox = 0, oy = 0, s = 1) {
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
    const c = pal[rows[y][x]]; if (!c) continue;
    ctx.fillStyle = c; ctx.fillRect(ox + x * s, oy + y * s, s, s);
  }
}
// R: 사각형 하나 칠하기 / shadow: 발밑 반투명 타원 그림자 / prep: 캔버스 크기 지정 + 픽셀 보간 끄기 + 지우기 후 ctx 반환
const R = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
function shadow(ctx, cx, cy, rx, ry) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function prep(cv, w, h) { cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, w, h); return c; }

// --- 몬스터 (64x64 캔버스, 아트는 1px 단위) ---
// 몬스터별 { y: 그리기 시작 세로 위치, pal: 글자→색, rows: 32칸 폭 문자 그리드 }. draw 함수가 있으면 그것을 대신 사용.
const MON = {
  slime: {
    y: 38, pal: { O: '#05190d', r: '#10ac84', b: '#2ed573', H: '#a3ffcb', d: '#096638', Y: '#fffa65' }, rows: [
      '..........OOOOOOOOOOOO..........',
      '.......OOOrrrrrrrrrrrrOOO.......',
      '.....OOrrbbbbbbbbbbbbbbrrOO.....',
      '....OrrbbHHHbbbbbbbbbbbbbrrO....',
      '...OrbbHHHHbbbbbbbbbbbbbbbbrO...',
      '..OrbbbHHbbbbbbbbbbbbbbbbbbbrO..',
      '..ObbbbbbbbbbbbbbbbbbbbbbbbbbO..',
      '.ObbbbbbOOObbbbbbbbbOOObbbbbbbO.',
      '.ObbbbbbOYObbbbbbbbbOYObbbbbbbO.',
      '.ObbbbbbOOObbbbbbbbbOOObbbbbbbO.',
      '.ObbbbbbbbbbbbbbbbbbbbbbbbbbbbO.',
      '.ObbbbbbbbOOOOOOOOOOOObbbbbbbbO.',
      '.ObbbbbbbbbbOOOOOOOObbbbbbbbbbO.',
      '.OdbbbbbbbbbbbbbbbbbbbbbbbbbbdO.',
      '.OddddbbbbbbbbbbbbbbbbbbbbddddO.',
      '..OOddddddddddddddddddddddddOO..',
      '....OOOOOOOOOOOOOOOOOOOOOOOO....']
  },
  goblin: {
    y: 22, pal: { O: '#0b1406', g: '#558b2f', G: '#7cb342', r: '#ff4757', w: '#ffffff', k: '#1a0f08', t: '#5d4037', T: '#7a5548', s: '#b2bec3', h: '#6d4c41', B: '#3e2723' }, rows: [
      '..........OOOOOOOOOO............',
      'OO.......OGGGGGGGGGGO.......OO..',
      'OgOO....OGGGgggggggGGO....OOgO..',
      '.OggOO.OGgggggggggggggO.OOggO...',
      '..OgggOOgggrOgggggOrgggOOgggO...',
      '...OOgggggggOgggggOggggggOO.....',
      '.....OOgggggggggggggggggO.......',
      '.......OggkkkkkkkkkkggO.........',
      '.......OggkwkwkwkwkwggO.........',
      '........OOggggggggggOO..........',
      '.....s...OOtttttttOO............',
      '.....s..OggTtttttTggO...........',
      '.....s.OggOtttttttOggO..........',
      '.....s.OgOttttttttOOgO..........',
      '....hhhOgOtttttttttOgO..........',
      '.....h..OOtttttttttOO...........',
      '.........OggO..OggO.............',
      '.........OggO..OggO.............',
      '........OBBBO..OBBBO............',
      '........OOOOO..OOOOO............']
  },
  skeleton: {
    y: 18, pal: { O: '#101214', w: '#dfe6e9', W: '#ffffff', k: '#1e272e', r: '#ff4757', g: '#636e72', s: '#b2bec3', y: '#f5b942' }, rows: [
      '...........OOOOOOOO.............',
      '.........OOwwwwwwwwOO...........',
      '........OwwWWwwwwwwwwO..........',
      '........OwWkkkwwkkkwwO..........',
      '........OwwkrkwwkrkwwO..........',
      '........OwwkkkwwkkkwwO..........',
      '.........OwwwwkkwwwwO...........',
      '.........OwkwkwkwkwkO...........',
      '..........OOwwwwwwOO............',
      '.....s....OggOwwOggO............',
      '.....s...OgggOwwOgggO...........',
      '.....s...OOOwOwwOwOOO...........',
      '.....s.....OwwwwwwO.............',
      '.....s....OwOwwwwOwO............',
      '.....s.....OwwwwwwO.............',
      '.....s....OwOwwwwOwO............',
      '....yyy....OOwwwwOO.............',
      '.....k......OwOOwO..............',
      '............OwO.OwO.............',
      '............OwO.OwO.............',
      '...........OwwO.OwwO............',
      '...........OOOO.OOOO............']
  },
  bat: {
    y: 24, pal: { O: '#0e0a18', p: '#4b3869', P: '#6a5590', l: '#8c7ae6', r: '#ff4757', w: '#ffffff' }, rows: [
      '..........O.........O...........',
      '..........OO.......OO...........',
      'OOO.......OlO.....OlO.......OOO.',
      'OppOO.....OlllllllllO.....OOppO.',
      'OPpppOO..OllwlllllwllO..OOpppPO.',
      '.OPppppOOOlllllrlllllOOOppppPO..',
      '.OPPppppppOllllrllllOppppppPPO..',
      '..OPPpppppplllllllllppppppPPO...',
      '...OPPppppppOlllllOppppppPPO....',
      '....OOPpOpppOOlllOOpppOpPOO.....',
      '......OO.OpO..OOO..OpO.OO.......',
      '..........O.........O...........']
  },
  troll: {
    y: 12, pal: { O: '#03201c', t: '#009485', T: '#00b8a2', d: '#006358', r: '#ff4757', c: '#ffeaa7', b: '#6d4c41', B: '#4e342e', s: '#95a5a6' }, rows: [
      '...........OOOOOOOOO............',
      '.........OOTTTTTTTTTOO..........',
      '........OTTttttttttttTO.........',
      '........OTtrOttttttOrtO.........',
      '........OtttttttttttttO.........',
      '........OttcOOOOOOOcttO.........',
      '.........OtcttttttttcO..........',
      '.......OOOtttttttttttOOO........',
      '.....OOtttttttttttttttttOO......',
      '....OTttttttttttttttttttttO.....',
      '...OTtttOttttttttttttOtttttO....',
      '.sbOttttOttttttttttttOttttdO....',
      '.bbOtttOOttttttttttttOOtttdO....',
      '.sbOOtOO.OttttttttttO.OOtdO.....',
      '.bbOtOO..ObbbbbbbbbbO..OOO......',
      '.sbOO....OBbbbbbbbbBO...........',
      '.bb......OttttOOttttO...........',
      '.bb......OttttO.OtttO...........',
      '.bb......OttttO.OtttO...........',
      '.OO.....OddddO..OddddO..........',
      '........OOOOOO..OOOOOO..........']
  },
  lich: {
    y: 14, pal: { O: '#0b0614', p: '#4b2c78', P: '#6c40a8', k: '#160b26', c: '#4deeea', y: '#f5b942', b: '#6d4c41', w: '#ffffff', C: '#a0ffff' }, rows: [
      '..OOO.......OOOOOO..............',
      '.OCwCO....OOPPPPPPOO............',
      '.OcCcO...OPPppppppPPO...........',
      '..OOO...OPppkkkkkkppPO..........',
      '...b....OPpkkckkckkpPO..........',
      '...b....OPpkkkkkkkkpPO..........',
      '...b.....OppkkkkkkppO...........',
      '...b....OyyyyyyyyyyyyO..........',
      '...b...OPppppppppppppPO.........',
      '...b..OPppppppppppppppPO........',
      '...b.OPpppOppppppppOppppO.......',
      '...bOOppppOppppppppOppppO.......',
      '...bkkOpppOppppppppOpppO........',
      '...b..OpppppppppppppppPO........',
      '...b..OPpppppppppppppppPO.......',
      '...b.OPpppppppppppppppppPO......',
      '...b.OPpppppppppppppppppPO......',
      '...bOPpppppppppppppppppppPO.....',
      '...OPpPpPpPpPpPpPpPpPpPpPpO.....',
      '....OOOOOOOOOOOOOOOOOOOOOO......']
  },
  golem: {
    y: 12, pal: { O: '#101216', g: '#57606f', G: '#7a8494', d: '#3b4250', o: '#ff7924', y: '#fffa65' }, rows: [
      '...........OOOOOOOOOO...........',
      '..........OGGGGGGGGGGO..........',
      '..........OGgggggggggO..........',
      '..........OgoyogggoyoO..........',
      '..........OggggoooggdO..........',
      '.....OOOOOOOggggggggOOOOOOO.....',
      '....OGGGGGGOOOOOOOOOGGGGGGGO....',
      '...OGgggggggggggggggggggggdO....',
      '...OgggggOgggooyoogggOgggggdO...',
      '...OgggggOggoyyyyyogOggggdddO...',
      '...OggggdOgggooyoogggOgggddO....',
      '...OOgggdOggggggggggggOggdOO....',
      '...OGgggOOgggggggggggOOgggdO....',
      '...OGggdO.OddddddddddO.OggdO....',
      '...OOOOO..OggggOOggggO..OOOO....',
      '..........OggggO.OgggO..........',
      '..........OggggO.OgggO..........',
      '.........OddddO..OddddO.........',
      '.........OOOOOO..OOOOOO.........']
  },
};
// 드래곤(보스): 주인공 쪽(왼쪽)을 보는 용, 64x64 꽉 채움
const DRAGON = [
  '..........................OO.........OO.......................',
  '.........................OwwO.......OwwO......................',
  '........................OwWWwO.....OwWWwO.....................',
  '.......................OwWWWWwOOOOOwWWWWwO....................',
  '......................OwWWWWWWwwwwwWWWWWWwO...................',
  '.....................OwWWWWWWWWWWWWWWWWWWWwO..................',
  '..........OO........OwWWWWWWWWWWWWWWWWWWWWWwO.................',
  '.........OGGO......OwWWWWWWWWWWWWWWWWWWWWWWWwO................',
  '........OGgO.......OwWWWWWWWWWWWWWWWWWWWWWWWWwO...............',
  '.......OGgO.OOOO..OwWWWWOWWWWWWWWOWWWWWWWWWWWWwO..............',
  '......OGgOOOccccOOwWWWWO.OWWWWWWO.OWWWWWWWWWWWwO..............',
  '......OgOOccccccccOwWWO...OWWWWO...OWWWWWWWWWWWO..............',
  '.....OOOccccCCCCcccOwO.....OWWO.....OWWWWWWWWWO...............',
  '...OOccccCCCCCCCCccOO.......OO.......OWWWWWWWO................',
  '.OOcYYcCCCCCCCCCCCcO.................OWWWWWO..................',
  'OccYRYcCCCCCCCCCCCCcO.................OWWWO...................',
  'OcccccCCCCCCCCCCCCCCcO.................OOO....................',
  '.OkOkOkcCCCCCCCCCCCCcO........................................',
  '..OwOwOOCCCCCCCCCCCCcO........................................',
  '...O.O..OcCCCCCCCCCCcO........................................',
  '.........OcCCCCCCCCCCcOOOOO...................................',
  '.........OcCCbbbbbbCCCcccccOOO................................',
  '..........OcCbbbBBbbbCCCCCCcccOO..............................',
  '..........OcCbbBBBBbbCCCCCCCCCccOO............................',
  '..........OcCbbBBBBbbCCCCCCCCCCCccO...........................',
  '.........OcCCbbbBBbbbCCCCCCCCCCCCCcO..........................',
  '........OccOCbbbbbbbCCCCCCCCCCCCCCcO.......OOO................',
  '.......OcCO.OCbbbbbCCCCOCCCCCCCCCCcO.....OOcccO...............',
  '......OcCCO..OCCCCCCCCO.OCCCCCCCCccO...OOccCCcO...............',
  '......OGOGO..OCCCCCCCO...OCCCCCCccOOOOOccCCCcO................',
  '..............OCCCCCO.....OcCCCCcccccccCCCccO.................',
  '..............OcCCCcO.....OcCCCCCCCCCCCCccOO..................',
  '.............OccCCccO....OccCCCcOOOOOOOOOO....................',
  '............OGOGOGOGO...OGOGOGOGO.............................',
  '............OOOOOOOOO...OOOOOOOOO.............................'];
function drawDragon(ctx) {
  shadow(ctx, 30, 61, 26, 4);
  grid(ctx, DRAGON, { O: '#090406', w: '#45202c', W: '#2a121a', c: '#5e0f18', C: '#8b1824', b: '#ff7924', B: '#ffeaa7', G: '#f5b942', g: '#ff7924', Y: '#fffa65', R: '#ff4757', k: '#090406' }, 1, 26);
  // 불꽃 숨결이 새어 나오는 입
  R(ctx, '#ff4757', 0, 42, 2, 2); R(ctx, '#ff9f43', 0, 43, 1, 1);
}
// ===== 몬스터 스프라이트 (PixelLab 애니메이션, scripts/build-sprites.js 로 생성) =====
// MON_SPRITES[type] = { src: 시트 PNG, cell: 칸 크기, scale: 화면 배율(발밑 기준), oy: 세로 이동(px, 음수=위로, death 중엔 0으로 내려옴),
//                      fps: { 동작: 초당 프레임 }, anims: { 동작: [[x,y,w,h],...] } }
// 여기 등록된 type 만 스프라이트로 그리고, 나머지(보스·레이드·미등록 몬스터)는 아래 예전 픽셀 그림을 쓴다.
// anims 는 public/assets/monsters/<type>.json 과 같아야 한다.
const MON_SPRITES = {
  goblin: { src: 'assets/monsters/goblin.png', cell: 128, scale: 1, fps: { idle: 6, attack: 14, hit: 16, death: 10 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128]],"hit":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128],[896,256,128,128]],"death":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128],[896,384,128,128]]} },
  skeleton: { src: 'assets/monsters/skeleton.png', cell: 128, scale: .6, fps: { idle: 6, attack: 12, hit: 12, death: 10 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128]],"hit":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128]],"death":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128],[896,384,128,128]]} },
  bat: { src: 'assets/monsters/bat.png', cell: 128, scale: .6, oy: -22, fps: { idle: 10, attack: 12, hit: 12, death: 9 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128]],"hit":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128]],"death":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128],[896,384,128,128]]} },
  slime: { src: 'assets/monsters/slime.png', cell: 128, scale: .6, fps: { idle: 6, attack: 12, hit: 12, death: 9 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128]],"hit":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128]],"death":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128]]} },
  troll: { src: 'assets/monsters/troll.png', cell: 128, scale: .9, fps: { idle: 7, attack: 12, hit: 14, death: 9 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128],[768,0,128,128],[896,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128],[512,128,128,128],[640,128,128,128],[768,128,128,128],[896,128,128,128]],"hit":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128],[896,256,128,128]],"death":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128],[896,384,128,128]]} },
  lich: { src: 'assets/monsters/lich.png', cell: 128, scale: .85, fps: { idle: 7, attack: 12, hit: 14, death: 8 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128],[768,0,128,128],[896,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128],[512,128,128,128],[640,128,128,128],[768,128,128,128],[896,128,128,128]],"hit":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128],[896,256,128,128]],"death":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128]]} },
  golem: { src: 'assets/monsters/golem.png', cell: 128, scale: .85, fps: { idle: 6, attack: 12, hit: 14, death: 9 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128],[768,0,128,128],[896,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128],[512,128,128,128],[640,128,128,128],[768,128,128,128],[896,128,128,128]],"hit":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128],[896,256,128,128]],"death":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128],[896,384,128,128]]} },
  deathknight: { src: 'assets/monsters/deathknight.png', cell: 128, scale: 1, fps: { idle: 6, attack: 12, breath: 9, hit: 12, death: 8 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128],[768,0,128,128],[896,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128],[512,128,128,128],[640,128,128,128],[768,128,128,128],[896,128,128,128]],"breath":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128],[896,256,128,128]],"hit":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128],[896,384,128,128]],"death":[[0,512,128,128],[128,512,128,128],[256,512,128,128],[384,512,128,128],[512,512,128,128],[640,512,128,128],[768,512,128,128],[896,512,128,128]]} },
  balrog: { src: 'assets/monsters/balrog.png', cell: 128, scale: 1, fps: { idle: 6, attack: 12, breath: 9, hit: 12, death: 7 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128],[768,0,128,128],[896,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128],[512,128,128,128],[640,128,128,128],[768,128,128,128],[896,128,128,128]],"breath":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128],[896,256,128,128]],"hit":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128],[896,384,128,128]],"death":[[0,512,128,128],[128,512,128,128],[256,512,128,128],[384,512,128,128],[512,512,128,128],[640,512,128,128]]} },
  hydra: { src: 'assets/monsters/hydra.png', cell: 128, scale: 1, fps: { idle: 7, attack: 12, breath: 9, hit: 12, death: 8 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128],[768,0,128,128],[896,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128],[512,128,128,128],[640,128,128,128],[768,128,128,128],[896,128,128,128]],"breath":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128],[896,256,128,128]],"hit":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128],[896,384,128,128]],"death":[[0,512,128,128],[128,512,128,128],[256,512,128,128],[384,512,128,128],[512,512,128,128],[640,512,128,128],[768,512,128,128],[896,512,128,128]]} },
  archangel: { src: 'assets/monsters/archangel.png', cell: 128, scale: 1, fps: { idle: 7, attack: 12, breath: 9, hit: 12, death: 8 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128],[768,0,128,128],[896,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128],[512,128,128,128],[640,128,128,128],[768,128,128,128],[896,128,128,128]],"breath":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128],[896,256,128,128]],"hit":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128],[640,384,128,128],[768,384,128,128],[896,384,128,128]],"death":[[0,512,128,128],[128,512,128,128],[256,512,128,128],[384,512,128,128],[512,512,128,128],[640,512,128,128],[768,512,128,128],[896,512,128,128]]} },
  void_dragon: { src: 'assets/monsters/void_dragon.png', cell: 128, scale: 1, fps: { idle: 6, attack: 12, breath: 9, hit: 10, death: 8 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128],[768,0,128,128],[896,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128],[512,128,128,128],[640,128,128,128],[768,128,128,128],[896,128,128,128]],"breath":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128],[896,256,128,128]],"hit":[[0,384,128,128],[128,384,128,128],[256,384,128,128],[384,384,128,128],[512,384,128,128]],"death":[[0,512,128,128],[128,512,128,128],[256,512,128,128],[384,512,128,128],[512,512,128,128],[640,512,128,128],[768,512,128,128],[896,512,128,128]]} },
  // 보스 공용 (isBoss 인 일반 보스는 type 과 상관없이 흑룡으로 그린다. 레이드 보스는 예전 그림)
  dragon: { src: 'assets/monsters/dragon.png', cell: 128, scale: 1, fps: { idle: 6, attack: 12, breath: 9, hit: 8, death: 9 }, anims: {"idle":[[0,0,128,128],[128,0,128,128],[256,0,128,128],[384,0,128,128],[512,0,128,128],[640,0,128,128],[768,0,128,128],[896,0,128,128]],"attack":[[0,128,128,128],[128,128,128,128],[256,128,128,128],[384,128,128,128],[512,128,128,128],[640,128,128,128],[768,128,128,128],[896,128,128,128]],"breath":[[0,256,128,128],[128,256,128,128],[256,256,128,128],[384,256,128,128],[512,256,128,128],[640,256,128,128],[768,256,128,128],[896,256,128,128]],"hit":[[0,384,128,128],[128,384,128,128]],"death":[[0,512,128,128],[128,512,128,128],[256,512,128,128],[384,512,128,128],[512,512,128,128],[640,512,128,128],[768,512,128,128],[896,512,128,128]]} },
};
const monImgs = {}; // type → { img, ready }
const monViews = new Map(); // 애니메이션 중인 캔버스 → MonsterView (heroTick 이 프레임 진행)
const monStatic = new Set(); // 정지 그림(도감 등). 이미지 로드가 끝나면 한 번 다시 그린다.
function monImg(type) {
  if (!monImgs[type]) {
    const m = monImgs[type] = { img: new Image(), ready: false };
    m.img.onload = () => {
      m.ready = true;
      monViews.forEach(v => v.type === type && v.draw());
      monStatic.forEach(v => { if (v.type === type) { v.draw(); monStatic.delete(v); } });
    };
    m.img.src = MON_SPRITES[type].src;
  }
  return monImgs[type];
}
// 캔버스 하나에 몬스터 스프라이트를 그리는 객체 (HeroView 의 몬스터판).
class MonsterView {
  constructor(cv, type) {
    this.cv = cv; this.type = type; this.sp = MON_SPRITES[type];
    this.anim = 'idle'; this.t = 0; this.loop = true; this.hold = false;
    this.ctx = cv.getContext('2d');
    this.draw();
  }
  // anim 재생. 없는 동작이면 false. 죽는 동작 중에는 다른 동작으로 바꾸지 않는다.
  play(anim, { loop = false, hold = false } = {}) {
    if (!this.sp.anims[anim]) return false;
    if (this.anim === 'death' && anim !== 'death') return false;
    this.anim = anim; this.t = 0; this.loop = loop; this.hold = hold; this.draw();
    return true;
  }
  step(dt) {
    if (!this.cv.isConnected) { monViews.delete(this.cv); return; }
    const fps = this.sp.fps[this.anim] || 10, n = this.sp.anims[this.anim].length, before = Math.floor(this.t * fps);
    this.t += dt;
    let f = Math.floor(this.t * fps);
    if (!this.loop && f >= n) {
      if (this.hold) { this.t = (n - 0.001) / fps; f = n - 1; }
      else { this.anim = 'idle'; this.loop = true; this.t = 0; f = 0; }
    }
    if (f !== before) this.draw();
  }
  draw() {
    const m = monImg(this.type), c = this.sp.cell;
    if (!m.ready) { drawMonsterLegacy(this.cv, this.type, false); return; } // 시트 로드 전엔 예전 그림
    if (this.cv.width !== c) { this.cv.width = this.cv.height = c; this.ctx = this.cv.getContext('2d'); }
    const fr = this.sp.anims[this.anim], n = fr.length, fps = this.sp.fps[this.anim] || 10;
    let i = Math.floor(this.t * fps);
    i = this.loop ? i % n : Math.min(n - 1, i);
    const [x, y, w, h] = fr[i];
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.clearRect(0, 0, c, c);
    // 발밑(가로 가운데, 세로 120px)을 기준으로 scale 만큼 줄이고 oy 만큼 올린다
    // 떠 있는 몬스터(oy<0)는 죽는 동작 동안 oy 를 0 으로 줄여 바닥에 떨어지게 한다
    const sc = this.sp.scale || 1, ax = c / 2, ay = 120;
    const oy = (this.sp.oy || 0) * (this.anim === 'death' ? 1 - i / Math.max(1, n - 1) : 1);
    this.ctx.drawImage(m.img, x, y, w, h, Math.round(ax - ax * sc), Math.round(ay - ay * sc + oy), Math.round(w * sc), Math.round(h * sc));
  }
}
// 몬스터 캔버스 그리기. animate=true(전투 화면)면 대기 동작을 계속 재생하고, monsterAnim 으로 동작을 바꿀 수 있다.
// sprite: 보스 전용 스프라이트 이름 (BOSS_MONSTERS 6번째 값). 없거나 아직 그림이 없으면 흑룡으로 그린다.
function drawMonster(cv, type, isBoss, animate = false, sprite) {
  monViews.delete(cv);
  // 레이드 보스(raid_<id>)는 같은 이름의 스프라이트가 있으면 그것, 없으면 예전 그림
  const raid = String(type).startsWith('raid_') ? String(type).slice(5) : null;
  const key = isBoss ? (raid ? (MON_SPRITES[raid] ? raid : null) : (sprite && MON_SPRITES[sprite] ? sprite : 'dragon')) : type;
  if (key && MON_SPRITES[key]) {
    const v = new MonsterView(cv, key);
    if (animate) monViews.set(cv, v); else if (!monImg(key).ready) monStatic.add(v);
    return;
  }
  drawMonsterLegacy(cv, type, isBoss);
}
// 전투 중인 몬스터 동작 바꾸기 ('attack' | 'hit' | 'death' | 보스 'breath'). 스프라이트 몬스터가 아니면 false.
function monsterAnim(cv, anim, opts) {
  const v = cv && monViews.get(cv);
  return v ? v.play(anim, opts) : false;
}
// 예전 몬스터 그림 (64x64 캔버스). raid_* 는 레이드 보스 전용 도형, 보스는 드래곤, 나머지는 MON 그리드를
// 가로 16px 오프셋으로 그리고 바닥(57px)에 발이 닿게 세로 위치를 맞춘다.
function drawMonsterLegacy(cv, type, isBoss) {
  const ctx = prep(cv, 64, 64);
  if (type === 'raid_hydra') {
    shadow(ctx, 32, 60, 24, 4);
    R(ctx, '#0b2626', 14, 34, 36, 24); R(ctx, '#00cec9', 16, 36, 32, 20); R(ctx, '#4deeea', 20, 40, 24, 12);
    R(ctx, '#0b2626', 8, 14, 12, 22); R(ctx, '#00cec9', 9, 12, 10, 10); R(ctx, '#ff4757', 10, 15, 3, 2); R(ctx, '#badc58', 6, 17, 4, 3);
    R(ctx, '#0b2626', 26, 8, 12, 28); R(ctx, '#00cec9', 27, 6, 10, 12); R(ctx, '#ff4757', 28, 9, 3, 2); R(ctx, '#ff4757', 33, 9, 3, 2); R(ctx, '#badc58', 29, 13, 6, 4);
    R(ctx, '#0b2626', 44, 14, 12, 22); R(ctx, '#00cec9', 45, 12, 10, 10); R(ctx, '#ff4757', 51, 15, 3, 2); R(ctx, '#badc58', 54, 17, 4, 3);
    return;
  }
  if (type === 'raid_archangel') {
    shadow(ctx, 32, 60, 20, 4);
    R(ctx, '#14071c', 2, 16, 20, 32); R(ctx, '#2d1040', 4, 18, 16, 26);
    R(ctx, '#14071c', 42, 16, 20, 32); R(ctx, '#2d1040', 44, 18, 16, 26);
    R(ctx, '#8b1824', 24, 6, 16, 4); R(ctx, '#ff4757', 26, 7, 12, 2);
    R(ctx, '#2d3436', 24, 14, 16, 42); R(ctx, '#dfe6e9', 26, 16, 12, 38);
    R(ctx, '#f5b942', 28, 20, 8, 10); R(ctx, '#ff4757', 29, 23, 2, 3); R(ctx, '#ff4757', 33, 23, 2, 3);
    R(ctx, '#ffd073', 48, 8, 4, 48); R(ctx, '#ff4757', 49, 10, 2, 42);
    return;
  }
  if (type === 'raid_void_dragon') {
    shadow(ctx, 32, 61, 28, 4);
    grid(ctx, DRAGON, { O: '#090406', w: '#2a123a', W: '#1a0826', c: '#4b2c78', C: '#6c40a8', b: '#a55eea', B: '#f5c8ff', G: '#ff5e97', g: '#c56cf0', Y: '#4deeea', R: '#ff5e97', k: '#090406' }, 1, 26);
    R(ctx, '#ff5e97', 24, 40, 6, 6); R(ctx, '#4deeea', 25, 41, 4, 4); R(ctx, '#fff', 26, 42, 2, 2);
    return;
  }
  if (isBoss || type === 'boss') return drawDragon(ctx);
  const m = MON[type] || MON.golem;
  shadow(ctx, 32, 58, 16, 4);
  if (m.draw) return m.draw(ctx);
  const h = m.rows.length;
  grid(ctx, m.rows, m.pal, 16, Math.min(m.y, 57 - h), 1);
}

// 펫 픽셀 드로잉 (32x32)
// 주의: Date.now() 로 위아래 흔들림(t) 을 계산하므로 호출할 때마다 프레임이 달라진다 (반복 호출 시 애니메이션).
function drawPet(cv, petId) {
  if (!cv || !petId) return;
  const ctx = prep(cv, 32, 32);
  const p = PET_BY_ID[petId];
  if (!p) return;
  shadow(ctx, 16, 29, 10, 3);
  const t = Math.sin(Date.now() / 260) * 2;
  const py = 12 + t;
  if (petId === 'slime') {
    R(ctx, '#0b3d1e', 8, py, 16, 12); R(ctx, '#2ed573', 9, py + 1, 14, 10);
    R(ctx, '#badc58', 11, py + 2, 4, 3); R(ctx, '#000', 11, py + 5, 2, 3); R(ctx, '#000', 17, py + 5, 2, 3);
    R(ctx, '#fff', 11, py + 5, 1, 1); R(ctx, '#fff', 17, py + 5, 1, 1);
  } else if (petId === 'bat') {
    R(ctx, '#220835', 6, py - 2, 20, 14); R(ctx, '#a55eea', 10, py, 12, 10);
    R(ctx, '#fffa65', 12, py + 3, 2, 2); R(ctx, '#fffa65', 16, py + 3, 2, 2);
    R(ctx, '#fff', 13, py + 7, 1, 2); R(ctx, '#fff', 16, py + 7, 1, 2);
  } else if (petId === 'baby_dragon') {
    R(ctx, '#8b1824', 8, py - 4, 16, 16); R(ctx, '#ff7924', 9, py - 3, 14, 14);
    R(ctx, '#ffeaa7', 11, py + 3, 10, 6); R(ctx, '#ff4757', 12, py + 2, 2, 2); R(ctx, '#ff4757', 16, py + 2, 2, 2);
  } else if (petId === 'frost_wolf') {
    R(ctx, '#192a56', 7, py - 3, 18, 15); R(ctx, '#00cec9', 8, py - 2, 16, 13);
    R(ctx, '#ffffff', 10, py + 2, 4, 3); R(ctx, '#ffffff', 16, py + 2, 4, 3);
    R(ctx, '#0984e3', 11, py + 3, 2, 2); R(ctx, '#0984e3', 17, py + 3, 2, 2);
  } else if (petId === 'thunder_beast') {
    R(ctx, '#8c5b0b', 8, py - 4, 16, 16); R(ctx, '#f5b942', 9, py - 3, 14, 14);
    R(ctx, '#4deeea', 10, py - 6, 2, 4); R(ctx, '#4deeea', 18, py - 6, 2, 4);
    R(ctx, '#000', 12, py + 3, 2, 2); R(ctx, '#000', 16, py + 3, 2, 2);
  } else if (petId === 'forest_fairy') {
    R(ctx, '#2ed573', 4, py - 2, 24, 10); R(ctx, '#badc58', 11, py - 2, 10, 14);
    R(ctx, '#ffffff', 13, py + 2, 2, 2); R(ctx, '#ffffff', 17, py + 2, 2, 2);
  } else if (petId === 'phoenix') {
    R(ctx, '#ff4757', 4, py - 4, 24, 16); R(ctx, '#f5b942', 9, py - 2, 14, 12);
    R(ctx, '#fffa65', 12, py, 8, 8); R(ctx, '#ff5e97', 6, py + 10, 20, 4);
  } else if (petId === 'cerberus') {
    R(ctx, '#160b26', 4, py - 2, 24, 14); R(ctx, '#ff4757', 6, py, 6, 8);
    R(ctx, '#ff4757', 13, py - 2, 6, 8); R(ctx, '#ff4757', 20, py, 6, 8);
    R(ctx, '#fffa65', 7, py + 2, 2, 2); R(ctx, '#fffa65', 15, py, 2, 2); R(ctx, '#fffa65', 22, py + 2, 2, 2);
  }
}

// --- 검 아이콘 (32x32) ---
// 등급 숫자(rankOf) 별 검 스타일. w: 칼날 폭, notch/wave/spike/multi: 모양 변형, spark: 반짝이 점 색
const SWORD_STYLE = [
  null,
  { edge: '#ffffff', body: '#b2bec3', shade: '#636e72', guard: '#d4a359', gem: '#d4a359', grip: '#6d4c41', w: 2 },
  { edge: '#ffffff', body: '#4deeea', shade: '#0097e6', guard: '#4deeea', gem: '#a0ffff', grip: '#1e3a5f', w: 2, notch: true, spark: ['#a0ffff'] },
  { edge: '#f5c8ff', body: '#a55eea', shade: '#6c2fa2', guard: '#4b2c78', gem: '#ff5e97', grip: '#2d1b40', w: 2, wave: true, spark: ['#ff5e97', '#f5c8ff'] },
  { edge: '#ffeaa7', body: '#ffeaa7', shade: '#ff7924', guard: '#f5b942', gem: '#ff4757', grip: '#6d4c41', w: 3, spike: true, spark: ['#fffa65', '#ff9f43'] },
  { edge: '#ffffff', body: '#4deeea', shade: '#a55eea', guard: '#4deeea', guard2: '#ff5e97', gem: '#ffeaa7', grip: '#2f3542', w: 3, multi: true, spark: ['#ffffff', '#4deeea', '#ff5e97'] },
  { edge: '#fffa65', body: '#ff4757', shade: '#8b1824', guard: '#3d3d46', gem: '#f5b942', grip: '#1e1e24', w: 3 },
];
// rank 0(없음) 이면 빈 슬롯 외곽선만 그린다.
function drawSwordIcon(cv, rank) {
  // 보스 유물 무기(6): gearArt PNG 그림이 있으면 일반 검 아이콘처럼 45° 눕혀 그림
  if (rank === 6) { const sp = gearSprite('sword', '보스'); if (sp) return drawGearSword(cv, sp); }
  cv.style.imageRendering = '';
  const ctx = prep(cv, 32, 32), O = '#0b0c10';
  if (!rank) { ctx.strokeStyle = '#2f3542'; ctx.lineWidth = 1; ctx.strokeRect(14.5, 3.5, 3, 18); ctx.strokeRect(9.5, 21.5, 13, 2); ctx.strokeRect(14.5, 24.5, 3, 5); return; }
  const s = SWORD_STYLE[Math.min(6, rank)], bw = s.w, bx = 16 - Math.ceil(bw / 2);
  R(ctx, O, bx - 1, 2, bw + 2, 21);
  for (let y = 3; y < 22; y++) {
    const off = s.wave ? ((y >> 1) % 2 ? 1 : 0) : 0;
    R(ctx, s.multi ? ['#4deeea', '#ff5e97', '#a55eea', '#ffeaa7'][y % 4] : s.body, bx + off, y, bw, 1);
    R(ctx, s.shade, bx + bw - 1 + off, y, 1, 1);
    R(ctx, s.edge, bx + off, y, 1, 1);
  }
  R(ctx, s.edge, bx, 2, bw, 1);
  if (s.notch) { R(ctx, O, bx - 2, 9, 1, 2); R(ctx, O, bx + bw + 1, 13, 1, 2); }
  if (s.spike) { R(ctx, s.shade, bx - 2, 12, 2, 2); R(ctx, s.shade, bx + bw, 12, 2, 2); }
  R(ctx, O, 8, 21, 16, 4); R(ctx, s.guard, 9, 22, 7, 2); R(ctx, s.guard2 || s.guard, 16, 22, 7, 2); R(ctx, s.gem, 15, 22, 2, 2);
  if (s.multi) { R(ctx, s.guard, 6, 20, 3, 2); R(ctx, s.guard2, 23, 20, 3, 2); }
  R(ctx, O, 14, 25, 4, 5); R(ctx, s.grip, 15, 25, 2, 4); R(ctx, s.gem === s.guard ? '#d4a359' : s.guard, 15, 29, 2, 2);
  (s.spark || []).forEach((c, i) => { R(ctx, c, [7, 24, 10, 22][i % 4], [6, 9, 15, 4][i % 4], 1, 1); R(ctx, c, [24, 6][i % 2], [16, 12][i % 2], 1, 1); });
}

// --- 갑옷 아이콘 (32x32): 하나의 템플릿, 등급별 색 ---
const ARMOR_ROWS = [
  '...OOOO..........OOOO...',
  '..OsssmO........OmsssO..',
  '.OsmmmmmOOOOOOOOmmmmmsO.',
  '.OsmmmmmhmmmmmmhmmmmmsO.',
  '.OOsmmmhhmmmmmmhhmmmsOO.',
  '..OOsmmhmmmggmmmhmmsOO..',
  '...OsmmmmmmggmmmmmmsO...',
  '...OsmmmmmmmmmmmmmmsO...',
  '...OssmmmmmmmmmmmmssO...',
  '...OsmmmmmmmmmmmmmmsO...',
  '...OsmmmmmmmmmmmmmmsO...',
  '...OssmmmmmmmmmmmmssO...',
  '....OsmmmmmmmmmmmmsO....',
  '....OssssmmmmmmssssO....',
  '....OsmmmmmmmmmmmmsO....',
  '.....OOOOOOOOOOOOOO.....'];
// 등급 숫자별 갑옷 팔레트 (O 외곽, s 그림자, m 본체, h 하이라이트, g 보석)
const ARMOR_PAL = [null,
  { O: '#1a0f08', s: '#4a3222', m: '#7c5338', h: '#b07d56', g: '#d4a359' },
  { O: '#11141a', s: '#3b4354', m: '#647287', h: '#c8d6e5', g: '#4deeea' },
  { O: '#120b1e', s: '#4b3869', m: '#8c7ae6', h: '#f5f6fa', g: '#ff5e97' },
  { O: '#1e0505', s: '#6e1414', m: '#c23616', h: '#f5b942', g: '#fffa65' },
  { O: '#2a1a05', s: '#c28b22', m: '#f5b942', h: '#ffffff', g: '#4deeea' },
  { O: '#050607', s: '#1e272e', m: '#485460', h: '#ff4757', g: '#f5b942' }];
function drawArmorIcon(cv, rank) {
  const ctx = prep(cv, 32, 32);
  // 일반~신화(1~5): gearArt 갑옷 PNG(약 26x26)를 32x32 가운데에 1:1 로 찍음. 없으면 아래 기존 아이콘
  const sp = rank >= 1 && rank <= 5 && gearSprite('armor', GRADES[rank - 1]);
  if (sp) { ctx.putImageData(new ImageData(new Uint8ClampedArray(sp.data), sp.w, sp.h), (32 - sp.w) >> 1, (32 - sp.h) >> 1); return; }
  if (!rank) { grid(ctx, ARMOR_ROWS, { O: '#2f3542' }, 4, 8); return; }
  grid(ctx, ARMOR_ROWS, ARMOR_PAL[Math.min(6, rank)], 4, 8);
  if (rank >= 4) { const h = ARMOR_PAL[Math.min(6, rank)].h; R(ctx, h, 7, 11, 1, 3); R(ctx, h, 24, 11, 1, 3); }
}

// --- 스킬 아이콘 (32x32): 이름 키워드로 분류 ---
const has = (n, ks) => ks.some(k => n.includes(k));
// 스킬 이름 키워드로 속성 분류 → 아이콘(drawSkillIcon)과 이펙트 팔레트(skillPal) 결정에 사용
function skillKind(n) {
  if (has(n, ['화염', '용염', '메테오'])) return 'fire';
  if (has(n, ['얼음', '서리', '빙결', '절대영도'])) return 'ice';
  if (has(n, ['번개', '전격', '뇌신', '뇌창'])) return 'bolt';
  if (has(n, ['맹독'])) return 'poison';
  if (has(n, ['대지', '바위'])) return 'earth';
  if (has(n, ['질풍', '선풍', '수류'])) return n.includes('수류') ? 'water' : 'wind';
  if (has(n, ['암흑', '심연', '영혼'])) return 'dark';
  if (has(n, ['심판', '성광', '창세'])) return 'holy';
  if (has(n, ['차원', '종말', '신살', '시공'])) return n.includes('신살') ? 'blood' : 'void';
  return 'plain';
}
function drawSkillIcon(cv, name, grade = '일반') {
  const ctx = prep(cv, 32, 32), k = skillKind(name), O = '#0b0c10';
  if (SKILL_ICON_MOD[name]) return SKILL_ICON_MOD[name](ctx);
  const disc = (cx, cy, r, c) => { ctx.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); ctx.fillRect(cx - w, cy + y, w * 2, 1); } };
  if (k === 'fire') { disc(16, 19, 9, '#7a0f0f'); disc(16, 19, 8, '#ff4757'); disc(16, 20, 6, '#ff9f43'); disc(16, 21, 4, '#ffeaa7'); disc(16, 22, 2, '#ffffff'); for (let i = 0; i < 9; i++) R(ctx, i < 3 ? '#7a0f0f' : '#ff4757', 15 - (i >> 2), 4 + i, 3 + (i >> 1), 1); }
  else if (k === 'ice') { R(ctx, '#192a56', 14, 2, 4, 28); R(ctx, '#192a56', 4, 14, 24, 4); R(ctx, '#0097e6', 15, 3, 2, 26); R(ctx, '#0097e6', 5, 15, 22, 2); R(ctx, '#4deeea', 15, 6, 2, 20); R(ctx, '#4deeea', 8, 15, 16, 2); R(ctx, '#ffffff', 16, 8, 1, 16); for (const [x, y] of [[9, 9], [22, 9], [9, 22], [22, 22]]) R(ctx, '#4deeea', x, y, 2, 2); }
  else if (k === 'bolt') { const pts = [[18, 2], [10, 16], [16, 16], [12, 30], [24, 12], [17, 12], [22, 2]]; ctx.fillStyle = '#192a56'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill(); ctx.fillStyle = '#f5b942'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x + (x < 16 ? 1 : -1), y + (y < 16 ? 1 : -1)) : ctx.moveTo(x, y + 1)); ctx.fill(); R(ctx, '#ffffff', 17, 6, 1, 4); R(ctx, '#ffffff', 15, 18, 1, 4); }
  else if (k === 'poison') { disc(16, 18, 10, '#0b3d1e'); disc(16, 18, 9, '#10ac84'); disc(15, 16, 6, '#2ed573'); R(ctx, O, 11, 16, 3, 3); R(ctx, O, 18, 16, 3, 3); R(ctx, O, 12, 22, 8, 2); disc(9, 6, 2, '#badc58'); disc(20, 4, 1, '#badc58'); disc(24, 8, 2, '#badc58'); }
  else if (k === 'earth') { disc(16, 17, 12, '#3e2723'); disc(16, 17, 11, '#5d4037'); disc(13, 13, 6, '#8d6e63'); R(ctx, '#ff7924', 12, 16, 9, 2); R(ctx, '#ff7924', 19, 18, 2, 6); R(ctx, '#fffa65', 14, 16, 4, 1); }
  else if (k === 'wind' || k === 'water') { const cs = k === 'wind' ? ['#0b3d1e', '#2ed573', '#badc58'] : ['#192a56', '#0984e3', '#4deeea']; for (let i = 0; i < 3; i++) { const y = 8 + i * 7, x = 4 + (i % 2) * 4; R(ctx, cs[0], x, y, 22, 4); R(ctx, cs[1], x + 1, y + 1, 20, 2); R(ctx, cs[2], x + 4, y + 1, 10, 1); R(ctx, cs[1], x + 20, y - 2, 2, 3); } }
  else if (k === 'dark') { disc(16, 16, 12, '#220835'); disc(16, 16, 11, '#6c2fa2'); disc(16, 16, 9, '#a55eea'); disc(20, 13, 9, '#0b0712'); R(ctx, '#ff5e97', 6, 14, 1, 6); R(ctx, '#ff5e97', 8, 22, 3, 1); }
  else if (k === 'holy') { R(ctx, '#1a1406', 4, 4, 24, 24); R(ctx, '#f39c12', 13, 5, 6, 22); R(ctx, '#f39c12', 5, 13, 22, 6); R(ctx, '#fffa65', 14, 6, 4, 20); R(ctx, '#fffa65', 6, 14, 20, 4); R(ctx, '#ffffff', 15, 8, 2, 16); R(ctx, '#ffffff', 8, 15, 16, 2); }
  else if (k === 'void' || k === 'blood') { R(ctx, k === 'blood' ? '#3a0710' : '#120826', 4, 4, 24, 24); R(ctx, '#a55eea', 5, 5, 22, 1); const c = k === 'blood' ? '#ff4757' : '#4deeea'; for (let i = 0; i < 20; i++) { R(ctx, c, 6 + i, 25 - i, 2, 2); if (i % 3 === 0) R(ctx, '#ff5e97', 7 + i, 27 - i, 1, 1); } R(ctx, '#ffffff', 15, 15, 2, 2); R(ctx, '#ffffff', 22, 8, 1, 1); }
  else { const p = { '일반': ['#636e72', '#dfe6e9'], '희귀': ['#0984e3', '#a0ffff'], '영웅': ['#6c2fa2', '#f5c8ff'], '전설': ['#d63031', '#ffeaa7'], '신화': ['#a55eea', '#ffffff'] }[grade] || ['#636e72', '#dfe6e9']; R(ctx, p[0], 9, 9, 14, 14); R(ctx, p[1], 13, 13, 6, 6); }
}

// --- 유물 아이콘 ---
function drawRelicIcon(cv, id) {
  const ctx = prep(cv, 32, 32), O = '#0b0c10';
  const box = (c, x, y, w, h) => { R(ctx, O, x - 1, y - 1, w + 2, h + 2); R(ctx, c, x, y, w, h); };
  switch (id) {
    case 'whetstone': box('#7f8c8d', 6, 12, 20, 8); R(ctx, '#b2bec3', 7, 13, 18, 2); break;
    case 'shield_crest': box('#cd7f32', 9, 6, 14, 18); R(ctx, '#f5b942', 10, 7, 12, 3); R(ctx, '#ffffff', 15, 9, 2, 13); R(ctx, O, 12, 24, 8, 2); R(ctx, '#cd7f32', 13, 24, 6, 1); break;
    case 'chalice': box('#f5b942', 8, 6, 16, 9); R(ctx, '#4deeea', 9, 7, 14, 4); R(ctx, '#f5b942', 14, 15, 4, 8); box('#f5b942', 10, 23, 12, 3); break;
    case 'gold_coin': box('#f5b942', 8, 8, 16, 16); R(ctx, '#c28b22', 14, 10, 4, 12); R(ctx, '#ffeaa7', 10, 10, 2, 2); break;
    case 'clover': for (const [x, y] of [[9, 7], [17, 7], [9, 15], [17, 15]]) box('#2ed573', x, y, 6, 6); R(ctx, '#10ac84', 15, 21, 2, 7); break;
    case 'crimson_dagger': box('#ff4757', 15, 4, 3, 16); R(ctx, '#ffb3b8', 15, 5, 1, 14); box('#f5b942', 10, 20, 13, 2); box('#6d4c41', 15, 23, 3, 5); break;
    case 'mana_orb': box('#6c2fa2', 8, 8, 16, 16); R(ctx, '#a55eea', 9, 9, 14, 14); R(ctx, '#f5c8ff', 11, 11, 4, 4); R(ctx, '#ffffff', 12, 12, 2, 2); break;
    case 'dragon_seal': box('#8b1824', 7, 7, 18, 18); R(ctx, '#f5b942', 11, 11, 10, 10); R(ctx, '#fffa65', 14, 14, 4, 4); break;
    case 'phoenix_feather': for (let i = 0; i < 14; i++) { R(ctx, i % 2 ? '#ff7924' : '#ffeaa7', 9 + i, 22 - i, 5, 3); } R(ctx, '#ffffff', 8, 24, 10, 1); break;
    case 'chronos_hourglass': box('#f5b942', 8, 4, 16, 3); box('#f5b942', 8, 25, 16, 3); R(ctx, '#2f3542', 10, 7, 12, 18); R(ctx, '#4deeea', 12, 8, 8, 5); R(ctx, '#4deeea', 15, 13, 2, 5); R(ctx, '#ff5e97', 11, 20, 10, 4); break;
  }
}
// 검 아이콘: gearArt 큰 그림을 96x96 에 45° 눕혀(칼끝 오른쪽 위) 줄여 그림. 줄인 그림이라 이 캔버스만 부드럽게 표시
function drawGearSword(cv, sp) {
  const ctx = prep(cv, 96, 96), src = document.createElement('canvas'), k = 90 / ((sp.w + sp.h) / Math.SQRT2);
  src.width = sp.w; src.height = sp.h; src.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(sp.data), sp.w, sp.h), 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.translate(48, 48); ctx.rotate(Math.PI / 4); ctx.scale(k, k); ctx.drawImage(src, -sp.w / 2, -sp.h / 2);
  cv.style.imageRendering = 'auto';
}
// 장비 아이콘 공통
// 장비/스킬 아이콘 그리기 진입점. 모드 아이콘(ITEM_ICON_MOD)이 있으면 우선.
function drawItemIcon(cv, kind, grade, name) {
  cv.style.imageRendering = '';
  if (name && ITEM_ICON_MOD[name]) return ITEM_ICON_MOD[name](prep(cv, 32, 32));
  if (kind === 'sword') { const sp = gearSprite('sword', grade); return sp ? drawGearSword(cv, sp) : drawSwordIcon(cv, rankOf(grade)); }
  if (kind === 'armor') return drawArmorIcon(cv, rankOf(grade));
  return drawSkillIcon(cv, name, grade);
}

// --- 배경 ---
// 타이틀 배경: titleArt.js 가 계산한 그림을 찍고, 타이틀이 화면에 보일 때만 초당 10번 다시 찍어 횃불을 일렁이게 한다.
// 돌려주는 함수는 Canvas 가 화면에서 빠질 때 부르는 정리 함수.
function drawTitleBackdrop(cv) {
  const W = 320, H = 180, ctx = prep(cv, W, H), frame = makeTitle(W, H), img = new ImageData(W, H);
  const paint = () => { img.data.set(frame(performance.now() / 1000)); ctx.putImageData(img, 0, 0); };
  paint();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const id = setInterval(() => { if (!document.hidden && cv.getClientRects().length) paint(); }, 100);
  return () => clearInterval(id);
}
// 전투 배경: 보스 층은 붉은 톤, 50층 이상 일반 층은 보라 톤, 월드에 colors 가 있으면 그 색 사용
function drawBattleBackdrop(cv, stage) {
  const ctx = prep(cv, 320, 180), boss = stage % 10 === 0, mile = !boss && stage >= 50;
  const g = ctx.createLinearGradient(0, 0, 0, 180);
  const wc = !boss && curWorld().colors, C = wc || {};
  const cs = boss ? ['#1d070b', '#2c0d14', '#0b0709'] : wc ? wc.sky : mile ? ['#120822', '#1f1136', '#0a0712'] : ['#0b0e17', '#171c2b', '#090b10'];
  g.addColorStop(0, cs[0]); g.addColorStop(0.6, cs[1]); g.addColorStop(1, cs[2]); ctx.fillStyle = g; ctx.fillRect(0, 0, 320, 180);
  for (let x = 8; x < 320; x += 64) {
    R(ctx, boss ? '#240a0e' : C.pillar || '#121622', x, 15, 22, 115); R(ctx, boss ? '#3a1017' : C.pillarHi || '#1d2336', x + 3, 15, 4, 115);
    R(ctx, boss ? '#ff4757' : C.torch || (mile ? '#c56cf0' : '#ff9f43'), x + 9, 46, 4, 6); R(ctx, '#fffa65', x + 10, 47, 2, 3);
  }
  R(ctx, boss ? '#1c0b0e' : C.floor || '#161a24', 0, 128, 320, 52);
  for (let row = 0, y = 132; y < 180; y += 10, row++) for (let x = row % 2 ? -14 : 0; x < 320; x += 28) R(ctx, boss ? '#2e1217' : C.brick || '#222736', x, y, 24, 7);
}
// 대장간 강화 장면: forgeArt.js 그림. 모루 위엔 지금 탭의 장착 장비(바뀔 때만 다시 준비).
// 대장간이 보일 때만 초당 12번(횃불·불씨), 망치질 직후 0.4초는 초당 20번 다시 그린다. 돌려주는 함수 = 정리.
// 그림 준비(약 0.3초)는 대장간이 처음 보일 때 한 번 (게임 시작이 느려지지 않게).
let forgeHitAt = -1e9; // 마지막 망치 타격 시각(ms). fxForgeTap 이 기록, 그림 루프가 읽음
function drawForgeBackdrop(cv) {
  const ctx = prep(cv, FW, FH), img = new ImageData(FW, FH), icon = document.createElement('canvas');
  const keyOf = () => { const e = S.hero[S.forgeTarget]; return S.forgeTarget + e.grade + e.name; };
  // 모루 위: 검은 gearArt 그림 1:1, 갑옷은 gearArt PNG 를 4배, 그 밖(모드 아이콘 등)은 32x32 아이콘을 3.5배
  const itemOf = (k, e) => {
    const sp = !ITEM_ICON_MOD[e.name] && gearSprite(k, e.grade);
    if (sp) return { kind: k, ...sp, s: k === 'sword' ? 1 : 4 };
    drawItemIcon(icon, k, e.grade, e.name); return { kind: k, w: 32, h: 32, s: 3.5, data: icon.getContext('2d').getImageData(0, 0, 32, 32).data };
  };
  let key = '', item = null, last = 0, frame = null;
  const paint = (now) => {
    frame ||= makeForge();
    if (keyOf() !== key) { key = keyOf(); const k = S.forgeTarget, e = S.hero[k]; item = itemOf(k, e); }
    img.data.set(frame(now / 1000, { item, strikeAge: (now - forgeHitAt) / 1000 })); ctx.putImageData(img, 0, 0); last = now;
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const id = setInterval(() => {
    if (document.hidden || !cv.getClientRects().length) return;
    const now = performance.now();
    if (!frame || now - forgeHitAt < 400 || keyOf() !== key || (!still && now - last > 80)) paint(now);
  }, 50);
  return () => clearInterval(id);
}

// 영웅 아틀라스의 칼날 위치표 (무기 오라용): 동작별 프레임마다 [x1, y1, x2, y2] (칸 좌표)
// 아틀라스에서 밝은 회색 칼날 픽셀 덩어리를 찾아 양 끝을 뽑은 값. 영웅 아틀라스를 바꾸면 다시 뽑아야 함
const HERO_BLADE = {
  idle: [[116,72,89,86],[116,71,89,85],[117,70,90,84],[117,69,90,83],[117,70,90,84],[117,71,90,85],[116,72,89,86],[116,73,89,87]],
  walk: [[115,72,91,85],[112,72,88,85],[109,71,85,84],[106,71,83,84],[106,72,83,85],[110,73,86,86],[114,72,90,85],[117,72,93,85]],
  run: [[107,83,78,84],[99,82,74,84],[99,88,74,88],[115,92,84,94],[123,84,93,92],[125,77,94,87],[125,77,95,87]],
  attack: [[117,72,93,85],[97,53,86,81],[51,51,68,75],[45,77,15,65],[40,78,10,70],[43,79,9,73],[43,79,9,73],[113,61,88,78]],
  guard: [[113,62,93,80],[101,42,90,71],[68,37,76,65],[54,41,67,66],[52,40,66,67],[51,40,65,67],[51,40,65,67],[51,40,65,67]],
  hit: [[117,72,93,85],[115,72,91,85],[101,71,75,83],[94,81,67,87],[91,84,65,88],[100,82,72,88],[111,76,84,87],[116,72,92,85]],
  death: [[115,72,91,85],[111,72,87,85],[108,71,84,84],[104,70,80,83],[95,59,86,85],[120,116,106,112],[120,121,96,114],[120,121,96,114]],
  skill: [[94,39,89,64],[81,33,85,59],[79,28,85,57],[78,28,85,57],[76,28,84,57],[94,88,98,101],[126,75,97,94],[118,73,94,86]],
  drink: [[117,94,88,92],[107,114,86,96],[105,113,82,94],[103,112,81,94],[103,112,81,94],[105,112,82,93],[117,92,88,90],[117,72,97,83]],
  // 새 스킬 모션 7종: 몸 레이어에서 뽑은 값 (칼이 빛 이펙트로 바뀌는 프레임은 null → 오라 없음)
  skill_s1: [[104,54,88,79],[92,45,87,74],[91,44,87,62],[91,44,88,70],null,null,null,null,null,null,null,[119,74,92,88]],
  skill_s2: [[116,73,89,87],[116,73,89,87],[116,73,89,87],[120,73,93,87],[116,73,89,87],[115,73,89,87],[116,73,89,87],[116,73,89,87],[116,73,89,87],[116,73,89,87],[116,73,89,87],[116,73,89,87]],
  skill_s3: [[119,73,91,85],[118,68,91,81],[115,63,89,79],[113,61,88,77],[119,65,93,81],[118,82,89,89],[115,86,87,90],[117,88,86,90],[107,89,88,91],[117,83,96,88],[118,78,89,88],[116,73,89,87]],
  skill_s4: [[117,66,92,82],[116,65,90,81],[116,65,90,81],[114,67,88,83],[109,70,84,86],null,[101,116,111,101],[104,86,83,96],[104,86,83,96],[106,83,79,97],[110,78,83,91],[116,73,89,87]],
  skill_s5: [[114,69,88,84],[113,68,87,84],[113,68,87,84],[113,68,87,84],[113,68,87,84],[113,68,87,84],[113,68,87,84],[112,80,84,90],[112,80,84,90],[112,80,84,90],[114,77,86,89],[116,73,89,87]],
  skill_s6: [[118,79,89,88],[118,79,89,88],[118,79,89,88],[118,79,89,88],[118,79,89,88],[118,79,89,88],[118,79,89,88],[118,79,89,88],[118,79,89,88],[118,79,89,88],[116,73,89,87],[116,73,89,87]],
  skill_s9: [[106,39,93,66],[66,6,77,34],[39,5,62,26],[37,5,60,26],[36,5,59,26],[35,5,58,26],[38,5,61,26],[121,60,106,71],[120,61,104,73],[119,63,97,79],[117,69,92,85],[116,73,89,87]],
};

// ===== 무기 오라 =====
// 오라 종류별 색: glow = 칼날 테두리 빛, cols = 파티클 색 (밝은 색 → 어두운 색 순서, 수명에 따라 바뀜)
const AURA_FX = {
  aura_fire: { glow: '#ff7924', cols: ['#fffa65', '#ffb142', '#ff7924', '#e84118', '#8c1c13'] },
  aura_frost: { glow: '#7fefff', cols: ['#ffffff', '#c7f9ff', '#7fefff', '#3fb8d8'] },
  aura_holy: { glow: '#fffa65', cols: ['#ffffff', '#fff6b0', '#fffa65', '#f5b942'] },
  aura_void: { glow: '#c56cf0', cols: ['#ffb8e0', '#ff5e97', '#c56cf0', '#6c2a9c', '#2d1144'] },
  aura_rainbow: { glow: '#ffd6f5', cols: ['#ffffff'] },
};
// 0~1 사이 고정 난수 (같은 n 이면 항상 같은 값 → 파티클 상태를 저장하지 않아도 됨)
function hash01(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
// 칼날 선분 seg=[x1,y1,x2,y2](칸 좌표) 위에 오라 이펙트를 픽셀로 그림. t: 초, k: 시트 배율(칸 높이 / 64)
// 화염: 칼날에서 피어올라 색이 식어가는 불씨 / 빙결: 칼 주위를 도는 서리 + 떨어지는 눈 /
// 성광: 칼날 위에서 반짝이는 십자 별빛 / 공허: 칼 중심으로 빨려드는 소용돌이
function drawWeaponAura(ctx, aura, seg, t, k = 1) {
  const fx = AURA_FX[aura];
  if (!fx || !seg) return;
  const [x1, y1, x2, y2] = seg, len = Math.max(1, Math.hypot(x2 - x1, y2 - y1));
  const at = u => [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u];
  const px = (x, y, c, s = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), s, s); };
  ctx.save();
  // 칼날 테두리 빛: 칼날 양옆 1px, 천천히 깜빡임
  ctx.globalAlpha = 0.6 + 0.2 * Math.sin(t * 6);
  const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  for (let i = 0; i <= len; i++) { const [x, y] = at(i / len); px(x + nx, y + ny, fx.glow); px(x - nx, y - ny, fx.glow); }
  ctx.globalAlpha = 1;
  // 파티클 14개: 각자 수명(life)마다 칼날의 새 위치에서 다시 태어남
  for (let i = 0; i < 14; i++) {
    const life = 1.1 + hash01(i) * 0.6, age = t / life + hash01(i + 7), ph = age % 1, cyc = Math.floor(age);
    const [bx, by] = at(hash01(i * 13 + cyc * 7.3));
    const col = n => fx.cols[Math.min(fx.cols.length - 1, Math.floor(ph * n))];
    if (aura === 'aura_fire') {
      px(bx + Math.sin(ph * 9 + i) * 1.5 * k, by - ph * 10 * k, col(fx.cols.length), ph < 0.35 ? 2 : 1);
    } else if (aura === 'aura_frost') {
      if (ph > 0.85) continue;
      if (i % 3 === 0) px(bx + Math.sin(ph * 6 + i) * 2 * k, by + ph * 12 * k, fx.cols[1]); // 떨어지는 눈
      else { const a = t * 2 + i; px(bx + Math.cos(a) * 3 * k, by + Math.sin(a) * 2 * k, fx.cols[i % fx.cols.length]); }
    } else if (aura === 'aura_holy') {
      const tw = Math.sin(ph * Math.PI), x = bx + (hash01(i * 3 + cyc) - 0.5) * 4 * k, y = by + (hash01(i + cyc * 3) - 0.5) * 4 * k;
      if (tw > 0.7) { const c = fx.cols[1 + i % 3]; px(x - 1, y, c); px(x + 1, y, c); px(x, y - 1, c); px(x, y + 1, c); }
      if (tw > 0.92) { const c = fx.cols[3]; px(x - 2, y, c); px(x + 2, y, c); px(x, y - 2, c); px(x, y + 2, c); }
      if (tw > 0.3) px(x, y, fx.cols[0]);
    } else if (aura === 'aura_rainbow') { // 무지개: 화염처럼 피어오르며 색상이 계속 돈다
      px(bx + Math.sin(ph * 9 + i) * 1.5 * k, by - ph * 10 * k, `hsl(${Math.floor(ph * 200 + t * 90 + i * 26) % 360},95%,66%)`, ph < 0.35 ? 2 : 1);
    } else if (aura === 'aura_void') {
      const [cx, cy] = at(0.5), a = ph * Math.PI * 3 + i * 0.9, rad = (1 - ph) * (len * 0.6 + 4 * k);
      px(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.6, col(fx.cols.length), ph < 0.3 ? 2 : 1);
    }
  }
  ctx.restore();
}
// 오라·마법진처럼 동작 프레임과 따로 움직이는 코스튬이 있는지
const hasCostumeFx = c => !!c && ((c.aura && c.aura !== 'aura_none') || (c.circle && c.circle !== 'circle_none'));
const COSTUME_FX_FPS = 8; // 오라·마법진 움직임 갱신 횟수 (초당)

// ===== 발밑 마법진 =====
// assets/fx/circle_<이름>.png: PixelLab 으로 그린 탑다운 마법진을 미리 돌려 납작하게 만든 32프레임 가로 스트립 (칸 64x20)
// period: 한 바퀴 도는 시간(초, 음수면 반대 방향), pulse: 빛이 한 번 숨쉬는 시간(초)
const CIRCLE_FX = {
  circle_rune: { uri: 'assets/fx/circle_rune.png', period: 10, pulse: 2.4 },
  circle_flame: { uri: 'assets/fx/circle_flame.png', period: -6, pulse: 0.9 },
  circle_cosmos: { uri: 'assets/fx/circle_cosmos.png', period: 8, pulse: 3.2 },
};
const CIRCLE_CELL = [64, 20], CIRCLE_FRAMES = 32;
// 마법진 스트립 이미지 (처음 쓸 때 불러옴, 아직 안 불러졌으면 null)
function circleImg(id) {
  const fx = CIRCLE_FX[id];
  if (!fx) return null;
  if (!fx.img) {
    fx.img = new Image();
    fx.img.onload = () => { fx.ready = true; heroViews.forEach(v => v.draw()); };
    fx.img.onerror = () => console.warn(`[hero] 마법진 이미지(${fx.uri}) 로드 실패`);
    fx.img.src = fx.uri;
  }
  return fx.ready ? fx.img : null;
}
// 발(cx, footY) 아래에 마법진을 그림. k: 시트 배율(칸 높이 / 64), 칸 밑으로 잘리지 않게 중심을 올림
function drawFootCircle(ctx, id, cx, footY, ch, t, k = 1) {
  const img = circleImg(id);
  if (!img) return;
  const fx = CIRCLE_FX[id], [fw, fh] = CIRCLE_CELL, w = Math.round(fw * k), h = Math.round(fh * k);
  const f = Math.floor(((t / fx.period) % 1 + 1) % 1 * CIRCLE_FRAMES);
  const x = Math.round(cx - w / 2), y = Math.round(Math.min(footY, ch - h / 2) - h / 2);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, f * fw, 0, fw, fh, x, y, w, h);
  // 빛 숨쉬기: 같은 그림을 'lighter' 로 한 번 더 겹쳐 밝게 깜빡임
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(t / fx.pulse * Math.PI * 2));
  ctx.drawImage(img, f * fw, 0, fw, fh, x, y, w, h);
  ctx.restore();
}

// ===== 주인공: 제공된 스프라이트 시트에서 잘라낸 아틀라스로 애니메이션 =====
// HERO_ATLAS = { cellW, cellH, anims: { 'idle_right': [[x,y,w,h],...], ... } }, HERO_ATLAS_URI = 스프라이트 시트 PNG 경로 (assets/hero_atlas.png)
// 시트 이미지는 모듈 로드 시 한 번만 읽는다. 로드 전·실패 시 drawFallbackHero 로 대체 그림.
// heroViews: 살아 있는 HeroView 들 (이미지 로드 완료 시 일괄 다시 그리기, heroTick 에서 프레임 진행)
const heroImg = new Image();
let heroReady = false;
const heroViews = new Set();
heroImg.onload = () => { heroReady = true; heroViews.forEach(v => v.draw()); };
heroImg.onerror = () => {
  console.warn('[hero] 아틀라스 이미지(assets/hero_atlas.png) 로드 지연 또는 실패: 절차적 픽셀 도트 렌더러로 안전 전환됩니다.');
  heroReady = false;
  heroViews.forEach(v => v.draw());
};
heroImg.src = HERO_ATLAS_URI;
// 스킬 모션의 이펙트 레이어(회색조, 몸 시트와 같은 칸 좌표). 스킬 색으로 물들여 몸 위에 덮어 그린다
const heroFxImg = new Image();
heroFxImg.onload = () => heroViews.forEach(v => v.draw());
heroFxImg.src = 'assets/hero_skillfx.png';

// 동작별 초당 프레임. 8/.6 처럼 쓴 것은 '8프레임을 0.6초에 재생' 이라는 뜻.
const HERO_FPS = { idle: 8 / 1.2, walk: 16, run: 20, attack: 32, guard: 12, hit: 28, death: 8 / .75, skill: 8 / .4375, drink: 8 / 1,
  skill_s1: 12, skill_s2: 12, skill_s3: 12, skill_s4: 12, skill_s5: 12, skill_s6: 12, skill_s9: 12 };
// 스킬 모션 7종: 이름 → [모션, 이펙트 색]. 발사 프레임(1부터 센 번호)에서 데미지·이펙트가 터진다. 모션 없는 스킬은 예전 'skill' 동작 그대로
const MOTION_RELEASE = { skill_s1: 10, skill_s2: 5, skill_s3: 6, skill_s4: 6, skill_s5: 8, skill_s6: 9, skill_s9: 8 };
const SKILL_MOTION = {
  '화염 강타': ['skill_s1', '#ff5a3c'], '영혼 흡수격': ['skill_s1', '#6a8cff'], '암흑 참격': ['skill_s1', '#8a3cd8'], '성광 일섬': ['skill_s1', '#ffe27a'], '차원 절단': ['skill_s1', '#b46cff'], '신살의 붉은 섬광': ['skill_s1', '#ff2a3a'],
  '얼음 송곳': ['skill_s2', '#bfeaff'], '수류 강타': ['skill_s2', '#5ab4ff'], '빙결 파멸창': ['skill_s2', '#7ad0ff'], '용염 브레스': ['skill_s2', '#ff7a2a'],
  '바위 투척': ['skill_s3', '#b08a5a'], '천벌의 뇌창': ['skill_s3', '#ffe84a'],
  '맹독 파동': ['skill_s4', '#6bdc4a'], '대지 분쇄': ['skill_s4', '#a8784a'],
  '번개 일격': ['skill_s5', '#ffe55a'], '뇌신 강림': ['skill_s5', '#ffd84a'], '성스러운 심판': ['skill_s5', '#fff0a0'], '메테오 스트라이크': ['skill_s5', '#ff5a2a'], '절대영도 붕괴': ['skill_s5', '#cfeaff'], '종말의 별똥별': ['skill_s5', '#ffb0ff'],
  '서리 폭풍': ['skill_s6', '#aee8ff'], '화염 폭발': ['skill_s6', '#ff9a3a'], '심연의 어둠폭풍': ['skill_s6', '#5a2a9a'], '시공 붕괴: 빅뱅': ['skill_s6', '#8a6aff'],
  '창세의 빛: 오메가': ['skill_s9', '#fff4c0'],
};
// 발사 프레임 중간까지 걸리는 시간(ms). rate 는 재생 배속(2배속이면 2)
function skillReleaseMs(anim, rate = 1) { return (MOTION_RELEASE[anim] - 0.5) / HERO_FPS[anim] / rate * 1000; }
// 캔버스 하나에 주인공 애니메이션을 그리는 객체. still=true 면 프레임 진행 없이 정지 그림.
// 주의: 생성 시 heroViews 에 등록되며 해제 코드가 없다 (캔버스가 DOM 에서 빠지면 step 이 건너뛸 뿐).
class HeroView {
  constructor(cv, dir = 'right', still = false) {
    this.still = still; this.cv = cv; this.dir = dir; this.anim = 'idle'; this.t = 0; this.loop = true; this.onEnd = null; this.hold = false;
    this.fxColor = null; this.rate = 1; this.costume = null; this.fxT = 0; // costume: 미리보기용 코스튬 { skin, aura, circle } (없으면 장착 중인 코스튬)
    cv.width = HERO_ATLAS.cellW; cv.height = HERO_ATLAS.cellH;
    this.ctx = cv.getContext('2d'); this.ctx.imageSmoothingEnabled = false;
    heroViews.add(this); this.draw();
  }
  frames() { return HERO_ATLAS.anims[this.anim + '_' + this.dir] || HERO_ATLAS.anims['idle_' + this.dir]; }
  costumes() { return this.costume || S.hero?.costumes; }
  // anim 재생. loop=false면 마지막 프레임 후 onEnd 호출(hold=true면 마지막 프레임 유지)
  play(anim, { loop = false, onEnd = null, hold = false, color = null, rate = 1 } = {}) {
    this.anim = anim; this.fxColor = color; this.rate = rate; this.t = 0; this.loop = loop; this.onEnd = onEnd; this.hold = hold; this.draw();
  }
  idle() { this.play('idle', { loop: true }); }
  step(dt) {
    if (this.still) return;
    if (!this.cv.isConnected || !this.cv.offsetParent) return;
    const n = this.frames().length, before = Math.floor(this.t * HERO_FPS[this.anim]);
    this.t += dt * this.rate;
    let f = Math.floor(this.t * HERO_FPS[this.anim]);
    if (!this.loop && f >= n) {
      if (this.hold) { this.t = (n - 0.001) / HERO_FPS[this.anim]; f = n - 1; }
      const cb = this.onEnd; this.onEnd = null;
      if (!this.hold) { this.idle(); f = 0; }
      if (cb) cb();
    }
    if (f !== before) { this.fxT = 0; this.draw(); return; }
    // 오라·마법진을 단 경우: 동작 프레임이 그대로여도 COSTUME_FX_FPS 로 다시 그려 효과를 움직임
    if (hasCostumeFx(this.costumes()) && (this.fxT += dt) >= 1 / COSTUME_FX_FPS) { this.fxT = 0; this.draw(); }
  }
  draw() {
    if (!heroReady) {
      const cw = HERO_ATLAS.cellW || 87, ch = HERO_ATLAS.cellH || 93;
      this.ctx.clearRect(0, 0, cw, ch);
      drawFallbackHero(this.ctx, cw, ch, this.dir, this.anim, this.t);
      return;
    }
    const fr = this.frames(), n = fr.length;
    let i = Math.floor(this.t * HERO_FPS[this.anim]);
    i = this.loop ? i % n : Math.min(n - 1, i);
    const [x, y, w, h] = fr[i];
    this.ctx.clearRect(0, 0, w, h);

    const c = this.costumes();
    // 발밑 마법진 (Circle): 픽셀 그림 스트립을 돌려 가며 발 위치(칸 아래 끝 근처)에 깔고, 주인공은 그 위에 그림
    if (c && c.circle && c.circle !== 'circle_none') {
      drawFootCircle(this.ctx, c.circle, w / 2, h - 4, h, Date.now() / 1000, h / 64);
    }

    this.ctx.drawImage(heroImg, x, y, w, h, 0, 0, w, h);

    // 스킨 틴트
    if (c && c.skin && c.skin !== 'skin_default') {
      this.ctx.save();
      this.ctx.globalCompositeOperation = 'source-atop';
      const skinCol = {
        skin_dark_knight: 'rgba(34, 15, 55, 0.38)',
        skin_paladin: 'rgba(235, 240, 255, 0.30)',
        skin_blood_slayer: 'rgba(215, 30, 45, 0.38)',
        skin_celestial: 'rgba(255, 230, 120, 0.35)',
      }[c.skin];
      if (c.skin === 'skin_rainbow') { // 위에서 아래로 무지개 띠
        const g = this.ctx.createLinearGradient(0, 0, 0, h);
        ['#ff5e5e', '#ffb142', '#fffa65', '#2ed573', '#4deeea', '#a55eea'].forEach((col, i, a) => g.addColorStop(i / (a.length - 1), col));
        this.ctx.globalAlpha = 0.42; this.ctx.fillStyle = g; this.ctx.fillRect(0, 0, w, h);
      } else if (skinCol) {
        this.ctx.fillStyle = skinCol;
        this.ctx.fillRect(0, 0, w, h);
      }
      this.ctx.restore();
    }

    // 스킬 모션의 이펙트 레이어: 스킬 색을 곱한 뒤(multiply) 모양만 남기고(destination-in), 은은한 가산(lighter) 한 겹을 더 얹음
    if (this.fxColor && heroFxImg.complete && heroFxImg.naturalWidth) {
      const tc = this.fxTmp || (this.fxTmp = document.createElement('canvas')); tc.width = w; tc.height = h;
      const g = tc.getContext('2d'); g.imageSmoothingEnabled = false;
      g.drawImage(heroFxImg, x, y, w, h, 0, 0, w, h);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = this.fxColor; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(heroFxImg, x, y, w, h, 0, 0, w, h);
      this.ctx.drawImage(tc, 0, 0);
      this.ctx.save(); this.ctx.globalCompositeOperation = 'lighter'; this.ctx.globalAlpha = 0.35; this.ctx.drawImage(tc, 0, 0); this.ctx.restore();
    }

    // 무기 오라: 칼날 위치표(HERO_BLADE)를 따라 그림
    if (c && c.aura && c.aura !== 'aura_none') drawWeaponAura(this.ctx, c.aura, HERO_BLADE[this.anim]?.[i], Date.now() / 1000, h / 64);

  }
}
let heroLast = 0;
// 전역 rAF 루프: 모든 HeroView 의 시간을 진행. dt 는 최대 0.1초로 잘라 탭 복귀 시 프레임 폭주 방지.
function heroTick(now) {
  const dt = Math.min(0.1, (now - (heroLast || now)) / 1000); heroLast = now;
  heroViews.forEach(v => v.step(dt));
  monViews.forEach(v => v.step(dt));
  requestAnimationFrame(heroTick);
}
requestAnimationFrame(heroTick);
// 코스튬 상점 카드 미리보기: <canvas ref={cv => mountCostumePreview(cv, { skin, aura, circle })}>
// 캔버스마다 영웅 뷰를 하나 만들고 미리보기 코스튬을 덮어씀. 화면에서 빠진 캔버스의 뷰는 heroViews 에서 정리
const costumePreviews = new Set();
function mountCostumePreview(cv, costume) {
  costumePreviews.forEach(v => { if (!v.cv.isConnected) { heroViews.delete(v); costumePreviews.delete(v); } });
  if (!cv) return;
  let v = cv.__heroView;
  if (!v) { v = new HeroView(cv, 'right'); cv.__heroView = v; costumePreviews.add(v); }
  v.costume = costume; v.draw();
}
// 아틀라스 이미지가 없을 때 쓰는 간단한 도형 주인공. dir='left' 면 좌우 반전, 동작별로 위아래 흔들림 크기만 다르다.
function drawFallbackHero(ctx, w, h, dir, anim, t) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const cx = Math.floor(w / 2), cy = Math.floor(h / 2);
  const bob = anim === 'run' ? Math.sin(t * 16) * 3 : (anim === 'walk' ? Math.sin(t * 10) * 2 : Math.sin(t * 4) * 1);
  const flip = dir === 'left' ? -1 : 1;
  ctx.translate(cx, cy + bob);
  ctx.scale(flip, 1);
  
  // 망토 (어두운 보라/갈색)
  ctx.fillStyle = '#2d1b36';
  ctx.fillRect(-14, -6, 28, 30);
  // 몸통 코트 (다크 브라운)
  ctx.fillStyle = '#4a2d1d';
  ctx.fillRect(-10, -4, 20, 22);
  // 가죽 벨트 & 버클
  ctx.fillStyle = '#1e130b'; ctx.fillRect(-10, 4, 20, 4);
  ctx.fillStyle = '#f5b942'; ctx.fillRect(-3, 4, 6, 4);
  // 후드 (어두운 보라)
  ctx.fillStyle = '#3a2347';
  ctx.fillRect(-12, -26, 24, 22);
  // 얼굴 그림자 속 어둠
  ctx.fillStyle = '#12081a';
  ctx.fillRect(-8, -20, 16, 12);
  // 빛나는 눈빛
  ctx.fillStyle = '#fffa65';
  ctx.fillRect(1, -16, 3, 2);
  // 허리 숏소드
  ctx.fillStyle = '#b2bec3';
  ctx.fillRect(8, -2, 4, 18);
  ctx.fillStyle = '#f5b942';
  ctx.fillRect(6, -4, 8, 3);
  // 발/부츠
  ctx.fillStyle = '#22150d';
  ctx.fillRect(-9, 18, 7, 7);
  ctx.fillRect(2, 18, 7, 7);
  ctx.restore();
}

// ===== pixelfx 연동: 캔버스 해상도를 화면 크기에 맞추고, 실제 DOM 위치를 이펙트 좌표로 변환 =====
// pixelfx 이펙트 팔레트 (어두운 색 → 밝은 색 순). 등급용(common~mythic) + 속성용(fire~wind).
const PAL = {
  common: ['#2d3436', '#636e72', '#b2bec3', '#dfe6e9', '#ffffff'],
  rare: ['#192a56', '#0984e3', '#00cec9', '#4deeea', '#a0ffff', '#ffffff'],
  epic: ['#220835', '#6c2fa2', '#a55eea', '#c56cf0', '#f5c8ff', '#ffffff'],
  legendary: ['#631010', '#d63031', '#e17055', '#fdcb6e', '#ffeaa7', '#ffffff'],
  mythic: ['#120826', '#a55eea', '#ff5e97', '#4deeea', '#ffffff'],
  fire: ['#2c0505', '#c0392b', '#ff4757', '#ff8c00', '#fff275', '#ffffff'],
  holy: ['#d35400', '#f39c12', '#f5cd79', '#fffa65', '#ffffff'],
  earth: ['#1e130b', '#4a2d1d', '#8d5524', '#d1a56e', '#f7d794'],
  venom: ['#0b3d1e', '#10ac84', '#2ed573', '#badc58', '#dff9fb'],
  volt: ['#0984e3', '#4deeea', '#f5b942', '#fffa65', '#ffffff'],
  ice: ['#101a40', '#1f4fa0', '#3a8bd8', '#7fd0f4', '#d8f4ff', '#ffffff'],
  water: ['#0a1e3c', '#124a8a', '#1f7fd0', '#4cb8f0', '#a8e4ff', '#ffffff'],
  shadow: ['#06030c', '#1e0b36', '#4b1d86', '#8a3fd8', '#c890ff', '#f2e6ff'],
  blood: ['#2a0306', '#6e0a12', '#b0141e', '#ff3040', '#ff9aa0', '#ffffff'],
  wind: ['#0b2e1e', '#1f7a4c', '#3cc47a', '#9ef0b8', '#ecfff2'],
};
const gradePal = (g) => ({ '신화': PAL.mythic, '전설': PAL.legendary, '영웅': PAL.epic, '희귀': PAL.rare }[g] || PAL.common);
// 스킬 이펙트 팔레트: 모드 지정 > 이름 속성 > 등급 팔레트 순
function skillPal(name, grade) {
  if (SKILL_PAL_MOD[name]) return SKILL_PAL_MOD[name];
  const k = skillKind(name);
  return { fire: PAL.fire, ice: PAL.ice, bolt: PAL.volt, poison: PAL.venom, earth: PAL.earth, wind: PAL.wind, water: PAL.water, dark: PAL.shadow, holy: PAL.holy, void: PAL.mythic, blood: PAL.blood }[k] || gradePal(grade);
}

// 이펙트 매니저. live: 재생 중 이펙트 목록, surf: 캔버스 id 별 렌더 표면 캐시, frozenUntil: hitStop 정지 시각.
const FX = {
  live: [], surf: {}, frozenUntil: 0, last: 0,
  // 캔버스 화면 크기에서 픽셀 배율을 정하고 내부 해상도를 맞춤 (정사각 픽셀 유지)
  surface(id) {
    const cv = document.getElementById(id); if (!cv) return null;
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return null;
    const scale = Math.max(1, Math.min(2.5, Math.round((h / 200) * 2) / 2));
    const W = Math.round(w / scale), H = Math.round(h / scale);
    let s = this.surf[id];
    if (!s || s.W !== W || s.H !== H) {
      cv.width = W; cv.height = H;
      s = this.surf[id] = { cv, W, H, scale, frame: PFXLib.createFrame(W, H), img: new ImageData(W, H), dirty: false };
    }
    return s;
  },
  // 요소의 상대 지점(fx: 0..1 가로, fy: 0..1 세로)을 캔버스 좌표로
  at(id, el, fx = 0.5, fy = 1) {
    const s = this.surface(id); if (!s || !el) return { x: 0, y: 0 };
    const c = s.cv.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: (r.left + r.width * fx - c.left) / s.scale, y: (r.top + r.height * fy - c.top) / s.scale };
  },
  // 캔버스 id 에 pixelfx 이펙트 name 재생. speed 재생 배속, cut 이 초 후 정지(꼬리 소멸은 계속),
  // delay 지연 시작(초), move(t)→{x,y} 로 이동 경로 지정 (투사체).
  spawn(id, name, opts, { speed = 1, cut = Infinity, delay = 0, move = null } = {}) {
    if (!this.surface(id)) return;
    const mod = PFXLib.FX[name]; if (!mod) return console.warn('fx missing', name);
    const fx = PFXLib.createFx(mod, { seed: (Math.random() * 1e6) | 0, ...opts });
    this.live.push({ id, fx, speed, cut, delay, t: 0, move });
    this.wake();
  },
  // 이펙트가 없으면 루프를 멈췄다가, 새 이펙트가 생기면 다시 시작 (유휴 시 CPU/배터리 절약)
  running: false,
  wake() { if (this.running) return; this.running = true; this.last = 0; requestAnimationFrame(t => this.tick(t)); },
  clearAll() { this.live = []; },
  // 타격감용 일시정지: ms 동안 이펙트 시간을 멈추고(tick 의 dt=0), 그만큼 기다리는 Promise 반환
  async hitStop(ms) { if (ms <= 0) return; this.frozenUntil = performance.now() + ms; await new Promise(r => setTimeout(r, ms)); },
  // DOM 요소를 dur(ms) 동안 무작위로 흔듦. 진폭은 시간에 따라 선형 감소.
  shake(elId, dur = 160, amp = 6) {
    const el = document.getElementById(elId); if (!el) return;
    const t0 = performance.now();
    const f = (now) => {
      const e = now - t0;
      if (e >= dur) { el.style.transform = ''; return; }
      const k = amp * (1 - e / dur);
      el.style.transform = `translate(${Math.round((Math.random() * 2 - 1) * k)}px,${Math.round((Math.random() * 2 - 1) * k)}px)`;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  },
  // 매 프레임: 표면별로 이펙트를 업데이트·합성해 putImageData. 이펙트 없는 표면은 한 번만 지운다.
  // dt 최대 0.05초 (탭 전환 후 한 번에 튀지 않게).
  tick(now) {
    let dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now;
    if (now < this.frozenUntil) dt = 0;
    const used = new Set(this.live.map(e => e.id));
    for (const id in this.surf) {
      const s = this.surf[id];
      if (!used.has(id)) { if (s.dirty) { s.cv.getContext('2d').clearRect(0, 0, s.W, s.H); s.dirty = false; } continue; }
      PFXLib.clearFrame(s.frame);
      for (const e of this.live) {
        if (e.id !== id) continue;
        if (e.delay > 0) { e.delay -= dt; continue; }
        const d = dt * e.speed; e.t += d;
        if (e.move) { const p = e.move(e.t); e.fx.options.x = p.x; e.fx.options.y = p.y; }
        e.fx.update(d);
        if (e.t >= e.cut) e.fx.stop();
        e.fx.draw(s.frame);
      }
      PFXLib.composite(s.frame, s.img.data, null);
      s.cv.getContext('2d').putImageData(s.img, 0, 0);
      s.dirty = true;
    }
    this.live = this.live.filter(e => e.delay > 0 || !e.fx.done());
    // 남은 이펙트가 없으면 한 프레임 더 돌려 캔버스를 지운 뒤 잠듦
    if (!this.live.length && !Object.values(this.surf).some(s => s.dirty)) { this.running = false; return; }
    requestAnimationFrame(t => this.tick(t));
  },
};
FX.wake();

// ===== 전투 연출 =====
// 전투 이펙트를 그리는 캔버스 id (전투 화면 UI 에 있는 캔버스)
const BFX = 'battle-fx-canvas';
// 주인공/몬스터의 발 위치와 몸 중심 (이펙트 좌표)
// 반환 { h: 영웅 {x,y 발, cy 몸 중심}, m: 몬스터 {...}, mh/hh: 각 캔버스 높이(이펙트 좌표 단위) }
// 몬스터 발 높이 60/64 는 drawMonster 의 그림자 위치(64px 캔버스 기준)에 맞춘 값.
function battleAnchors() {
  const hc = document.getElementById('hero-battle-canvas'), mc = document.getElementById('monster-battle-canvas');
  const hf = FX.at(BFX, hc, 0.5, 0.99), mf = FX.at(BFX, mc, 0.5, 60 / 64);
  const s = FX.surf[BFX], mh = mc ? mc.getBoundingClientRect().height / (s?.scale || 1) : 60;
  const hh = hc ? hc.getBoundingClientRect().height / (s?.scale || 1) : 60;
  return { h: { x: hf.x + hh * 0.05, y: hf.y, cy: hf.y - hh * 0.38 }, m: { x: mf.x, y: mf.y, cy: mf.y - mh * 0.32 }, mh, hh };
}
// 전투 캔버스에 이펙트 재생하는 단축 함수
const sp = (name, o, t) => FX.spawn(BFX, name, o, t);

// 평타: 시트의 초승달 베기 + 별 폭발. 영웅 이상은 엇갈린 2연격
// T: 검기가 몬스터까지 날아가는 시간(초). 이후 이펙트들은 delay: T 로 명중 순간에 맞춘다. r>=3(영웅 이상)은 2연격.
function fxHeroSlash(grade, crit) {
  const { h, m } = battleAnchors(), pal = gradePal(grade), r = rankOf(grade), T = 0.16;
  sfx(crit ? 'crit' : 'hit', 120); // 검기가 닿는 순간
  // 검기: 주인공 앞에서 몬스터까지 날아감
  const from = { x: h.x + 34, y: h.cy - 4 }, to = { x: m.x - 8, y: m.cy };
  sp('swordWave', { palette: pal, radius: 16 + r * 2, light: 0.9 }, { cut: T, move: (t) => { const k = Math.min(1, t / T); return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }; } });
  if (r >= 3) sp('swordWave', { palette: pal, radius: 12 + r * 2, light: 0.7 }, { cut: T, delay: 0.07, move: (t) => { const k = Math.min(1, t / T); return { x: from.x + (to.x - from.x) * k, y: from.y + 10 + (to.y - from.y) * k }; } });
  sp('crescentSlash', { x: m.x - 34, y: m.cy + 40, palette: pal, radius: 26 + r * 2, light: 0.8 }, { delay: T });
  sp('starPop', { x: m.x - 4, y: m.cy, size: crit ? 24 : 13, palette: crit ? PAL.legendary : pal, light: 0.6 }, { delay: T + 0.04 });
  if (crit) sp('critHit', { x: m.x, y: m.y, light: 0.8 }, { delay: T });
  sp('dustKick', { x: m.x - 18, y: m.y, size: 7, count: 3 }, { delay: T });
}
// 몬스터 공격: 할퀴기 + 붉은 별, 보스는 화염 숨결
function fxEnemyHit() {
  const { h } = battleAnchors(); sfx('enemyHit');
  sp('clawSwipe', { x: h.x + 46, y: h.y, flip: true, light: 0.7 }, { speed: 1.2 });
  sp('starPop', { x: h.x + 4, y: h.cy, size: 12, palette: PAL.fire }, { delay: 0.07 });
}
// 보스 입 위치(mx,my)에서 영웅 쪽으로 화염 숨결. 아래 영문 주석의 ~150px 는 이펙트 한 개의 길이.
function fxBossBreath() {
  sfx('breath');
  const { h, m, mh } = battleAnchors(), mx = m.x - mh * 0.44, my = m.y - mh * 0.28, reach = mx - h.x;
  // fire-breath는 오른쪽으로 ~150px, 거리가 멀면 숨결을 이어 붙임
  const n = Math.max(1, Math.ceil(reach / 140));
  for (let i = 0; i < n; i++) sp('fireBreath', { x: mx - i * 140, y: my + (h.cy - my) * (i / n), flip: true, light: 0.7, angle: -0.12 }, { cut: 0.7, delay: i * 0.06 });
  sp('fireRing', { x: h.x, y: h.y, light: 0.6 }, { speed: 2.2, cut: 0.5, delay: 0.25 });
}
function fxPotion() { sfx('heal'); const { h } = battleAnchors(); sp('heal', { x: h.x, y: h.y, light: 0.8 }, { speed: 1.2 }); }
function fxVictory(isBoss) {
  sfx(isBoss ? 'bossDown' : 'coin');
  const { m } = battleAnchors();
  if (isBoss) sp('smallExplosion', { x: m.x, y: m.y, light: 0.8 }, { speed: 1.6, cut: 2.2 });
  else sp('poof', { x: m.x, y: m.y, light: 0.6 }, { speed: 1.1 });
  sp('coinDrop', { x: m.x, y: m.y, coins: isBoss ? 14 : 7 }, { speed: 1.3, delay: 0.15 });
}
function fxHeroDeath() { sfx('death'); const { h } = battleAnchors(); sp('dustKick', { x: h.x - 10, y: h.y, size: 10, count: 4 }, { delay: 0.35 }); }
function fxRunIn() { const { h } = battleAnchors(); sp('dustKick', { x: h.x - 30, y: h.y, flip: true, size: 6, count: 3 }); }

// ===== 스킬 28종: 이름의 표현에 맞춘 연출 =====
// h/m: 시전자/대상의 발(x,y)과 몸 중심(cy). P: 스킬 팔레트(어두움→밝음)
// 투사체: from→to 로 dur 초 동안 직선 이동, 도착 시 after() 호출 (명중 이펙트용)
function projectile(name, from, to, dur, opts, after) {
  sp(name, { ...opts, x: from.x, y: from.y }, { cut: dur, move: (t) => { const k = Math.min(1, t / dur); return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }; } });
  if (after) setTimeout(after, dur * 1000);
}
// 스킬 이름 → 연출 함수 (h, m, P). 여기 없는 스킬(모드 등)은 fxSkill 이 기본 초승달 베기로 대체.
const SKILL_FX = {
  '화염 강타': (h, m, P) => { sp('crescentSlash', { x: m.x - 34, y: m.cy + 30, palette: P, radius: 30 }); sp('fireRing', { x: m.x, y: m.y }, { speed: 1.8, cut: 0.9, delay: 0.08 }); sp('starPop', { x: m.x, y: m.cy, size: 16, palette: P }, { delay: 0.06 }); },
  '얼음 송곳': (h, m, P) => projectile('iceLance', { x: h.x + 30, y: h.cy }, { x: m.x - 6, y: m.cy }, 0.22, {}, () => sp('iceShatter', { x: m.x, y: m.y }, { speed: 1.6, cut: 1.2 })),
  '질풍 베기': (h, m, P) => { sp('spinSlash', { x: m.x, y: m.y, palette: P }, { speed: 1.2 }); sp('leafStorm', { x: m.x, y: m.y }, { cut: 0.8, speed: 1.4 }); },
  '바위 투척': (h, m, P) => { const d = m.x - h.x; sp('boulder', { x: m.x - 130, y: m.y }, { speed: 1.5 }); sp('dustKick', { x: m.x - 10, y: m.y, size: 10 }, { delay: 0.45 }); },
  '전격 찌르기': (h, m, P) => { sp('thrust', { x: m.x - 120, y: m.cy + 40, palette: P }, { speed: 1.1 }); sp('zapHit', { x: m.x, y: m.y }, { delay: 0.1 }); },
  '수류 강타': (h, m, P) => { sp('waterJet', { x: m.x - 150, y: m.cy }, { cut: 0.5 }); sp('splash', { x: m.x, y: m.y }, { delay: 0.25, speed: 1.4, cut: 1.3 }); },
  '번개 일격': (h, m, P) => sp('lightningStrike', { x: m.x, y: m.y }, { speed: 2, cut: 0.9 }),
  '맹독 파동': (h, m, P) => { sp('acidSplash', { x: m.x, y: m.y }, { speed: 1.5 }); sp('poisonCloud', { x: m.x, y: m.y }, { cut: 1.0, speed: 1.3 }); },
  '서리 폭풍': (h, m, P) => { sp('snowflakeBurst', { x: m.x, y: m.y }, { speed: 1.4 }); sp('frostNova', { x: m.x, y: m.y }, { speed: 1.8, cut: 1.4 }); },
  '화염 폭발': (h, m, P) => sp('smallExplosion', { x: m.x, y: m.y, light: 0.8 }, { speed: 1.8, cut: 2.2 }),
  '칼날 선풍': (h, m, P) => { sp('spinSlash', { x: m.x, y: m.y, palette: P }); sp('doubleSlash', { x: m.x - 60, y: m.y + 6, palette: P }, { delay: 0.18 }); },
  '영혼 흡수격': (h, m, P) => { sp('crescentSlash', { x: m.x - 34, y: m.cy + 30, palette: PAL.shadow, radius: 30 }); sp('soulRise', { x: m.x, y: m.y }, { speed: 1.5, delay: 0.1 }); sp('heal', { x: h.x, y: h.y, palette: PAL.shadow }, { speed: 1.5, delay: 0.45 }); },
  '대지 분쇄': (h, m, P) => { sp('groundSlam', { x: m.x, y: m.y }, { speed: 1.8, cut: 1.2 }); sp('earthSpike', { x: m.x, y: m.y }, { speed: 1.8, cut: 1.5, delay: 0.1 }); },
  '암흑 참격': (h, m, P) => { sp('heavyCleave', { x: m.x - 76, y: m.y, palette: P }, { speed: 1.3 }); sp('shadowTendrils', { x: m.x, y: m.y }, { speed: 1.8, cut: 1.2, delay: 0.2 }); },
  '뇌신 강림': (h, m, P) => { sp('lightningStrike', { x: m.x, y: m.y }, { speed: 2, cut: 0.9 }); sp('thunderclap', { x: m.x, y: m.y }, { speed: 1.6, delay: 0.25 }); },
  '빙결 파멸창': (h, m, P) => projectile('iceLance', { x: h.x + 30, y: h.cy }, { x: m.x, y: m.cy }, 0.2, {}, () => { sp('iceSpikes', { x: m.x - 50, y: m.y }, { speed: 1.7, cut: 1.4 }); sp('iceShatter', { x: m.x, y: m.y }, { speed: 1.6 }); }),
  '용염 브레스': (h, m, P) => { const n = Math.max(1, Math.ceil((m.x - h.x - 20) / 140)); for (let i = 0; i < n; i++) sp('fireBreath', { x: h.x + 26 + i * 140, y: h.cy - 4, light: 0.8 }, { cut: 0.8, delay: i * 0.06 }); sp('fireRing', { x: m.x, y: m.y }, { speed: 2, cut: 0.7, delay: 0.3 }); },
  '성광 일섬': (h, m, P) => { sp('arcaneBeam', { x: m.x - 230, y: m.cy + 10, palette: P }, { cut: 0.45 }); sp('crescentSlash', { x: m.x - 34, y: m.cy + 30, palette: P, radius: 32 }, { delay: 0.12 }); },
  '성스러운 심판': (h, m, P) => { sp('holyPillar', { x: m.x, y: m.y }, { speed: 2, cut: 1.2 }); sp('smite', { x: m.x, y: m.y }, { speed: 1.6, delay: 0.3 }); },
  '메테오 스트라이크': (h, m, P) => sp('meteor', { x: m.x, y: m.y, light: 0.9 }, { speed: 1.7, cut: 2.4 }),
  '절대영도 붕괴': (h, m, P) => { sp('icicleFall', { x: m.x - 16, y: m.y }, { speed: 2 }); sp('icicleFall', { x: m.x + 18, y: m.y }, { speed: 2, delay: 0.12 }); sp('frostNova', { x: m.x, y: m.y }, { speed: 1.8, cut: 1.5, delay: 0.2 }); },
  '심연의 어둠폭풍': (h, m, P) => { sp('blackHole', { x: m.x, y: m.cy + 40 }, { cut: 1.0, speed: 1.3 }); sp('shadowTendrils', { x: m.x, y: m.y }, { speed: 1.6, cut: 1.3, delay: 0.15 }); },
  '천벌의 뇌창': (h, m, P) => { projectile('iceLance', { x: h.x + 30, y: h.cy }, { x: m.x, y: m.cy }, 0.18, { palette: PAL.volt }); sp('lightningStrike', { x: m.x, y: m.y }, { speed: 2.2, cut: 0.8, delay: 0.16 }); sp('zapHit', { x: m.x, y: m.y }, { delay: 0.2 }); },
  '차원 절단': (h, m, P) => { sp('timeStop', { x: m.x, y: m.y, palette: P }, { speed: 2.4, cut: 1.2 }); sp('doubleSlash', { x: m.x - 60, y: m.y + 6, palette: P }, { delay: 0.35 }); sp('crescentSlash', { x: m.x + 30, y: m.cy + 30, flip: true, palette: P, radius: 34 }, { delay: 0.45 }); },
  '창세의 빛: 오메가': (h, m, P) => { sp('holyPillar', { x: m.x, y: m.y }, { speed: 2, cut: 1.3 }); sp('sunburst', { x: m.x, y: m.cy }, { cut: 0.9, speed: 1.4, delay: 0.2 }); sp('plasmaExplosion', { x: m.x, y: m.cy, palette: P }, { speed: 1.4, delay: 0.4 }); },
  '종말의 별똥별': (h, m, P) => { sp('starFall', { x: m.x, y: m.y }, { speed: 1.5 }); sp('meteor', { x: m.x, y: m.y, light: 0.9 }, { speed: 1.8, cut: 2.2, delay: 0.2 }); },
  '신살의 붉은 섬광': (h, m, P) => { for (let i = 0; i < 3; i++) sp('crescentSlash', { x: m.x + (i % 2 ? 30 : -34), y: m.cy + 30 - i * 6, flip: i % 2 === 1, palette: P, radius: 30 + i * 4 }, { delay: i * 0.09 }); sp('critHit', { x: m.x, y: m.y, palette: P }, { delay: 0.25 }); },
  '시공 붕괴: 빅뱅': (h, m, P) => { sp('blackHole', { x: m.x, y: m.cy + 40 }, { cut: 0.8, speed: 1.4 }); sp('plasmaExplosion', { x: m.x, y: m.cy, palette: P }, { speed: 1.2, delay: 0.55 }); sp('smallExplosion', { x: m.x, y: m.y }, { speed: 1.8, cut: 2, delay: 0.6 }); },
};
// 스킬 연출 진입점: 효과음 + 시전자 발밑 마법진 + 스킬별 연출 + 치명타면 큰 별 폭발
// 모션 스킬은 시전(마법진·기 모으는 소리)과 명중(이펙트·타격음)을 나눠 부른다. 모션 없는 스킬은 fxSkill 이 둘을 한꺼번에
function fxSkillCast(sk) {
  const { h } = battleAnchors(), P = skillPal(sk.name, sk.grade);
  sfx('skill'); sp('skillSigil', { x: h.x, y: h.y, palette: P, radius: 26 }, { speed: 1.4 });
}
function fxSkill(sk, crit) { fxSkillCast(sk); fxSkillHit(sk, crit); }
function fxSkillHit(sk, crit) {
  const { h, m } = battleAnchors(), P = skillPal(sk.name, sk.grade);
  sfx('skillHit', 120); sfx('skillChime', 130); if (crit) sfx('crit', 200);
  (SKILL_FX[sk.name] || ((h, m, P) => sp('crescentSlash', { x: m.x - 34, y: m.cy + 30, palette: P })))(h, m, P);
  if (crit) sp('starPop', { x: m.x, y: m.cy, size: 24, palette: PAL.legendary }, { delay: 0.2 });
}

// ===== 대장간 · 상자 =====
// 대장간 이펙트 캔버스 id. forgeAnchor: 강화 중인 장비 아이콘의 가운데 약간 아래 지점
const FFX = 'forge-fx-canvas';
// forgeAnchor: 배경 그림 속 망치가 때리는 지점의 이펙트 캔버스 좌표 (배경은 object-fit: cover 로 가운데 기준 잘림)
function forgeAnchor() {
  const bg = document.getElementById('forge-bg'), s = FX.surface(FFX); if (!bg || !s) return { x: 0, y: 0 };
  const c = s.cv.getBoundingClientRect(), r = bg.getBoundingClientRect(), k = Math.max(r.width / 320, r.height / 180);
  return { x: (r.left + r.width / 2 + (FORGE_STRIKE[0] - 160) * k - c.left) / s.scale, y: (r.top + r.height / 2 + (FORGE_STRIKE[1] - 90) * k - c.top) / s.scale };
}
function fxForgeTap() { forgeHitAt = performance.now(); sfx('tapThud'); sfx('tap'); const a = forgeAnchor(); FX.spawn(FFX, 'anvilSparks', { x: a.x, y: a.y, count: 18 }, { speed: 1.2, delay: 0.05 }); }
function fxForgeSuccess(auto) {
  sfx('success');
  const a = forgeAnchor();
  FX.spawn(FFX, 'heal', { x: a.x, y: a.y + 10, light: 0.8 }, { speed: 1.4 });
  if (!auto) FX.spawn(FFX, 'levelUp', { x: a.x, y: a.y - 10, text: 'SUCCESS!', light: 0.7 }, { speed: 1.5, cut: 1.6 });
}
function fxForgeFail(auto) { sfx('fail'); const a = forgeAnchor(); FX.spawn(FFX, 'poof', { x: a.x, y: a.y }, { speed: auto ? 1.6 : 1.1 }); }
// 상자 개봉 연출: 등급 빛기둥, 영웅 이상이면 색종이, 판매/환급이면 수집 폭발. multi: 연속 개봉 화면(위치 약간 아래)
function fxChest(canvasId, grade, sold, multi) {
  sfx(rankOf(grade) >= 3 ? 'chestRare' : 'chest');
  const s = FX.surface(canvasId); if (!s) return;
  const x = s.W / 2, y = s.H * (multi ? 0.8 : 0.78), P = gradePal(grade);
  FX.spawn(canvasId, 'lootBeam', { x, y, palette: P, light: 0.8 }, { speed: 1.2, cut: 1.5 });
  if (rankOf(grade) >= 3) FX.spawn(canvasId, 'confetti', { x, y: y - 10 }, { speed: 1.2 });
  if (sold) FX.spawn(canvasId, 'collectBurst', { x, y: y - 30, palette: PAL.legendary }, { delay: 0.2 });
}


// 다른 모듈(store/battle/actions/UI)에서 쓰는 전부를 한 번에 내보낸다.
export {
  HERO_ATLAS, HERO_ATLAS_URI, SKILL_MOTION, skillReleaseMs, fxSkillCast, fxSkillHit, SAVE_KEY, GRADES, GRADE_COLOR, GRADE_CLASS, GRADE_ALIAS, rankOf, TRAIN, CHEST_LV, EQUIP, SELL, SKILL_REFUND, SKILLS, PET_TYPES, PET_BY_ID, COSTUMES, ACHIEVEMENTS, RAID_BOSSES, CODEX_REWARDS, SKILL_ICON_MOD, SKILL_BY_NAME, REROLL_COST, OPT_RANKS, OPT_TYPES, RUNE_TYPES, RUNE_TIERS, RUNE_SETS, CODEX_ENGRAVE_BASE, SKILL_CODEX_PCT, CODEX, STAT_DESC, STAT_SHORT, RELICS, RELIC_RATES, NORMAL_MONSTERS, ELITE_MONSTERS, BOSS_MONSTERS, SWORD_POOL, ARMOR_POOL, ITEM_ICON_MOD, WORLDS, r1, fmt, rint, pick, newEquip, newSkill, defaultState, S, save, load, sanitize, unlockCodex, codexBonus, relicBonus, runeSetTier, runeBonus, costumeBonus, codexRewardBonus, petBonus, totalSteps, equipBonus, stats, maxHp, dmgReduction, withHpDelta, trainCost, buyTrain, curWorld, makeMonster, monsterTaken, heroTaken, goldScale, normalGold, raidGold, petAwaken, ownedSkill, skillEst, basicAttack, castSkill, rollOption, optText, sortedSkills, rollGrade, getChestMultiPulls, addChestExp, rewardText, grantReward, openOne, STAR_NAMES, isMaxed, canRankUp, rankUpTarget, rankUpCost, doRankUp, canInfuseRainbow, doInfuseRainbow, enhanceStatus, nextStepLabel, starBadge, stepUp, enhanceInfo, enhanceTry, synthRune, synthAll, grantRunes, engraveCost, engrave, engraveAll, codexTotal, codexCount, excavate, grid, R, shadow, prep, MON, DRAGON, drawDragon, drawMonster, monsterAnim, MON_SPRITES, drawPet, SWORD_STYLE, drawSwordIcon, ARMOR_ROWS, ARMOR_PAL, drawArmorIcon, has, skillKind, drawSkillIcon, drawRelicIcon, drawItemIcon, drawTitleBackdrop, drawBattleBackdrop, drawForgeBackdrop, heroImg, heroReady, heroViews, HERO_FPS, HeroView, HERO_BLADE, AURA_FX, drawWeaponAura, mountCostumePreview, heroLast, heroTick, drawFallbackHero, PAL, gradePal, skillPal, FX, BFX, battleAnchors, sp, fxHeroSlash, fxEnemyHit, fxBossBreath, fxPotion, fxVictory, fxHeroDeath, fxRunIn, projectile, SKILL_FX, fxSkill, FFX, forgeAnchor, fxForgeTap, fxForgeSuccess, fxForgeFail, fxChest, SKILL_PAL_MOD,
};
