// PixelLab 에서 받은 애니메이션 시트로 게임용 아틀라스를 만든다.
// 사용법: node scripts/build-sprites.js
//
// 입력 (PixelLab "Animate with text" 결과를 그대로 저장한 PNG):
//   - 한 파일 = 동작 하나. 128x128 프레임이 3열 격자로 들어 있다.
//   - 첫 칸은 PixelLab 이 넣어 준 시작 그림(기준 이미지)이라 건너뛰고, 그 뒤 칸들을 순서대로 쓴다.
//   - 빈 칸(완전 투명)은 무시한다.
// 출력:
//   - public/assets/hero_atlas.png / .json         : 영웅 16동작 (기본 9동작 x 8프레임 + 스킬 동작 7종 x 12프레임, 128x128 칸)
//   - public/assets/hero_skillfx.png               : 스킬 동작 시트 속 빛(베기 궤적·손바닥 파동 등)만 따로 뺀 흰~회색 층 (hero_atlas 와 같은 칸 배치).
//                                                    게임에서 스킬 색으로 물들여 몸 위에 겹쳐 그린다. 몸 층(hero_atlas)에는 이 빛이 빠져 있다.
//   - public/assets/monsters/<id>.png / .json       : 몬스터 동작별 1줄 (128x128 칸)
// 영웅 아틀라스 JSON 의 내용은 src/engine/core.js 의 HERO_ATLAS 와 같아야 한다 (빌드 결과에 박혀 들어감).
// 몬스터 JSON 의 anims/fps 는 core.js 의 MON_SPRITES 와 같아야 한다.
//
// 주의: scripts/build-hero.js 는 예전 영웅 시트로 hero_atlas 를 덮어쓰므로, 새 영웅을 쓰는 동안에는 실행하지 말 것.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readPng, writePng } from './build-hero.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const SRC = 128; // PixelLab 프레임 한 칸 크기
const CELL = 128; // 아틀라스 한 칸 크기

const blank = (w, h) => ({ width: w, height: h, data: new Uint8Array(w * h * 4) });
function crop(img, x0, y0, w, h) {
  const o = blank(w, h);
  for (let y = 0; y < h; y++) o.data.set(img.data.subarray(((y0 + y) * img.width + x0) * 4, ((y0 + y) * img.width + x0 + w) * 4), y * w * 4);
  return o;
}
// src 를 dst 의 (ox, oy) 에 붙인다. 투명 픽셀은 건너뛰고, 바깥으로 나가는 부분은 잘린다.
function draw(dst, src, ox, oy) {
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
    const s = (y * src.width + x) * 4, dx = ox + x, dy = oy + y;
    if (src.data[s + 3] && dx >= 0 && dy >= 0 && dx < dst.width && dy < dst.height) dst.data.set(src.data.subarray(s, s + 4), (dy * dst.width + dx) * 4);
  }
}
// 불투명 픽셀이 차지하는 가장 아래 줄 (없으면 -1)
function bottom(img) {
  for (let y = img.height - 1; y >= 0; y--) for (let x = 0; x < img.width; x++) if (img.data[(y * img.width + x) * 4 + 3] > 32) return y;
  return -1;
}
// PixelLab 시트 하나 → 프레임 배열 (첫 칸 = 시작 그림 제외, 빈 칸 제외)
function framesOf(file) {
  const img = readPng(readFileSync(root + file));
  const cols = img.width / SRC, rows = img.height / SRC, out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const f = crop(img, c * SRC, r * SRC, SRC, SRC);
    if (bottom(f) >= 0) out.push(f);
  }
  return out.slice(1);
}
// ----- 스킬 동작 시트의 '빛' 분리 -----
// PixelLab 이 시트 안에 직접 그려 넣은 하늘색·분홍·노란 빛을 몸 층과 이펙트 층으로 나눈다 (스킬마다 색을 바꿔 덧칠하려고).
// 판정: 첫 칸(기준 그림) 팔레트에 없는 색이면서 (팔레트와 멀다 | 밝은 청록·분홍 | 아주 밝다). 큰 밝은 덩어리는 통째로.
function hls(r, g, b) { // r,g,b: 0~1 → [색상 0~360, 밝기 0~1, 채도 0~1] (파이썬 colorsys 와 같은 식)
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mn + mx) / 2;
  if (mx === mn) return [0, l, 0];
  const d = mx - mn, s = l <= 0.5 ? d / (mx + mn) : d / (2 - mx - mn);
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [((h * 60) + 360) % 360, l, s];
}
// 시트의 첫 칸(빈 칸 제외 첫 번째)에 쓰인 색 목록
function refPalette(file) {
  const img = readPng(readFileSync(root + file)), cols = img.width / SRC, rows = img.height / SRC;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const f = crop(img, c * SRC, r * SRC, SRC, SRC);
    if (bottom(f) < 0) continue;
    const set = new Map();
    for (let i = 0; i < f.data.length; i += 4) if (f.data[i + 3] >= 128) set.set((f.data[i] << 16) | (f.data[i + 1] << 8) | f.data[i + 2], [f.data[i], f.data[i + 1], f.data[i + 2]]);
    return [...set.values()];
  }
  return [];
}
// 프레임 하나 → { body, fx }. body = 이펙트 픽셀을 지운 영웅, fx = 그 픽셀만 (밝기만 남긴 흰~회색, 알파는 그대로)
function splitFx(f, pal) {
  const n = f.width * f.height, d = f.data, fx = new Uint8Array(n), L = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    const i = p * 4; if (d[i + 3] < 128) continue;
    const [h, l, s] = hls(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255); L[p] = l;
    let m = 1e9; for (const c of pal) { const e = (d[i] - c[0]) ** 2 + (d[i + 1] - c[1]) ** 2 + (d[i + 2] - c[2]) ** 2; if (e < m) m = e; }
    m = Math.sqrt(m);
    const tint = l > 0.6 && s > 0.25 && ((h >= 150 && h <= 215) || (h >= 260 && h <= 345));
    if (m > 12 && (m > 60 || tint || l > 0.85)) fx[p] = 1;
  }
  // 밝은 덩어리(밝기 > 0.72, 8방향 연결)가 45픽셀보다 크고 붉은 기운이 돌거나 아주 밝으면 통째로 이펙트 (푸른 회색 칼날 하이라이트는 제외)
  const seen = new Uint8Array(n);
  for (let p0 = 0; p0 < n; p0++) {
    if (seen[p0] || d[p0 * 4 + 3] < 128 || L[p0] <= 0.72) continue;
    const comp = [p0], q = [p0]; seen[p0] = 1; let sr = 0, sg = 0, sl = 0;
    while (q.length) {
      const p = q.pop(), x = p % f.width, y = (p / f.width) | 0; sr += d[p * 4]; sg += d[p * 4 + 1]; sl += L[p];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= f.width || Y >= f.height) continue;
        const o = Y * f.width + X; if (seen[o] || d[o * 4 + 3] < 128 || L[o] <= 0.72) continue;
        seen[o] = 1; comp.push(o); q.push(o);
      }
    }
    const k = comp.length;
    if (k > 45 && (sr / k >= sg / k + 8 || sl / k > 0.92)) for (const p of comp) fx[p] = 1;
  }
  const body = blank(f.width, f.height), fxImg = blank(f.width, f.height);
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    if (!fx[p]) { body.data.set(d.subarray(i, i + 4), i); continue; }
    const v = Math.min(255, Math.round(L[p] * 255 * 1.1));
    fxImg.data.set([v, v, v, d[i + 3]], i);
  }
  return { body, fx: fxImg };
}
// 아틀라스 만들기. rows = [[동작이름, 파일], ...], shift = 프레임을 아래로 내릴 픽셀(발을 칸 바닥에 붙이기),
// maxFrames = 동작당 최대 프레임 수. 내린 뒤 칸 밖으로 나가면 그 프레임만 덜 내린다.
// rows 의 세 번째 값 { skip: n, max: m, pick: [..], shift: s } : 앞쪽 n 프레임을 더 버리고 최대 m 프레임만 쓴다 (어긋난 프레임 제거용).
// pick 이 있으면 그 순서대로 프레임을 골라 쓴다 (예: 시작·멈춤 자세를 빼고 반복 가능한 구간만 쓰기).
// shift 가 있으면 그 줄만 전체 shift 대신 이 값으로 내린다 (이미 발이 칸 바닥에 맞춰진 그림으로 만든 동작용).
// fx: true 면 이 줄의 빛을 분리해 몸은 atlas, 빛은 fxAtlas 에 같은 칸 위치로 넣는다.
function buildAtlas(rows, { shift, maxFrames, suffix = '' }) {
  const lists = rows.map(([, file, o]) => {
    const f = framesOf(file), pal = o?.fx ? refPalette(file) : null;
    const picked = o?.pick ? o.pick.map(i => f[i]) // 프레임 순서를 직접 지정 (0 = 시작 그림 다음 칸)
      : f.slice(o?.skip || 0).slice(0, o?.max || maxFrames);
    return picked.map(src => pal ? { src, ...splitFx(src, pal) } : { src, body: src, fx: null });
  });
  const cols = Math.max(...lists.map(l => l.length));
  const atlas = blank(cols * CELL, rows.length * CELL), fxAtlas = blank(cols * CELL, rows.length * CELL), anims = {};
  rows.forEach(([name, , o], r) => {
    anims[name + suffix] = lists[r].map((f, c) => {
      const dy = Math.min(o?.shift ?? shift, CELL - 1 - bottom(f.src));
      draw(atlas, f.body, c * CELL, r * CELL + dy);
      if (f.fx) draw(fxAtlas, f.fx, c * CELL, r * CELL + dy);
      return [c * CELL, r * CELL, CELL, CELL];
    });
  });
  return { atlas, fxAtlas, anims };
}

function buildHero() {
  const dir = 'artwork/hero/hooded-adventurer/hooded-adventurer_';
  const rows = [
    // walk: 몸이 정면으로 돌지 않게 다시 만든 walk_c 사용.
    // idle_breath: 제자리에서 숨 쉬듯 상체만 위아래로 움직이는 대기 (좌우 흔들림 없음). 시작 그림이 이미 칸 바닥에 맞춘 아틀라스 그림이라 shift 0.
    // run_loop: 상체를 숙이고 왼발·오른발이 교차하는 반복 달리기. 첫 프레임은 서 있다 출발하는 자세라 버리고(skip 1) 7프레임 반복.
    // (예전 idle.png 는 좌우로 흔들리고, run.png 는 '출발→질주→멈춤' 이라 골라 써도 절뚝여 보여서 교체)
    ['idle', dir + 'idle_breath.png', { shift: 0 }], ['walk', dir + 'walk_c.png'], ['run', dir + 'run_loop.png', { skip: 1, shift: 0 }],
    ['attack', dir + 'attack.png'], ['guard', dir + 'guard_a.png'], ['hit', dir + 'hit.png'],
    ['death', dir + 'death.png'], ['skill', dir + 'skill.png'], ['drink', dir + 'drink.png'],
    // 스킬 동작 7종 (12프레임). 기준 그림이 idle 0프레임이라 발이 이미 칸 바닥에 맞아 shift 0. fx: 시트 속 빛은 따로 뺀다.
    // 'skill' 줄은 S7(회전 베기)·S8(돌진 찌르기)이 아직 없어 해당 스킬과 모드 스킬이 계속 쓴다.
    ...['s1', 's2', 's3', 's4', 's5', 's6', 's9'].map(n => ['skill_' + n, dir + 'skill_' + n + '.png', { shift: 0, max: 12, fx: true }]),
  ];
  // PixelLab 프레임은 발이 y=113 근처 → 12px 내려 칸 바닥(125)에 맞춘다.
  const { atlas, fxAtlas, anims } = buildAtlas(rows, { shift: 12, maxFrames: 8, suffix: '_right' });
  const json = { cellW: CELL, cellH: CELL, width: atlas.width, height: atlas.height, anims, layers: ['body', 'clothes', 'equipment', 'sword', 'head', 'eyes', 'effects'] };
  writeFileSync(root + 'public/assets/hero_atlas.png', writePng(atlas));
  writeFileSync(root + 'public/assets/hero_atlas.json', JSON.stringify(json));
  writeFileSync(root + 'public/assets/hero_skillfx.png', writePng(fxAtlas));
  console.log(`hero: ${rows.length} anims, ${atlas.width}x${atlas.height}`);
}

// 몬스터 목록. 동작 이름은 idle / attack / hit / death (없는 동작은 빼면 됨).
// shift: 발을 옛 몬스터 그림과 같은 높이(64칸 기준 57 → 128칸 기준 약 114)에 맞추는 값.
// 화면에 그릴 때의 크기(scale)와 위치(oy)는 core.js 의 MON_SPRITES 에서 정한다.
const STD = [['idle', 'idle.png'], ['attack', 'attack.png'], ['hit', 'hit.png'], ['death', 'death.png']];
const MONSTERS = {
  goblin: { shift: 9, rows: STD },
  skeleton: { shift: 0, rows: STD },
  // 박쥐 idle/attack/hit 시트는 첫 칸이 스켈레톤 그림으로 잘못 들어가 있다 (첫 칸은 어차피 버림). death 는 다시 만든 시트.
  bat: { shift: 0, rows: STD },
  slime: { shift: 10, rows: STD },
  troll: { shift: 0, rows: STD },
  golem: { shift: 0, rows: STD },
  // 20층 보스 데스나이트, 30층 보스 발록 (breath = 3턴마다 나오는 보스 특수 공격)
  deathknight: { shift: 0, rows: [['idle', 'idle.png'], ['attack', 'attack.png'], ['breath', 'breath.png'], ['hit', 'hit.png'], ['death', 'death.png']] },
  // 차원 레이드 보스 (키 = RAID_BOSSES 의 id)
  hydra: { shift: 0, rows: [['idle', 'idle.png'], ['attack', 'attack.png'], ['breath', 'breath.png'], ['hit', 'hit.png'], ['death', 'death.png']] },
  archangel: { shift: 0, rows: [['idle', 'idle.png'], ['attack', 'attack.png'], ['breath', 'breath.png'], ['hit', 'hit.png'], ['death', 'death.png']] },
  // void_dragon(아포칼립스) 피격: 화면 전체가 하얗게 번쩍이는 프레임은 빼고 사용
  void_dragon: { shift: 0, rows: [['idle', 'idle.png'], ['attack', 'attack.png'], ['breath', 'breath.png'], ['hit', 'hit.png', { pick: [0, 1, 3, 4, 7] }], ['death', 'death.png']] },
  balrog: { shift: 0, rows: [['idle', 'idle.png'], ['attack', 'attack.png'], ['breath', 'breath.png'], ['hit', 'hit.png'], ['death', 'death.png', { pick: [1, 2, 3, 4, 4, 4] }]] },
  lich: { shift: 0, rows: [['idle', 'idle.png'], ['attack', 'attack.png'], ['hit', 'hit.png'], ['death', 'death.png', { pick: [2, 4, 5, 6, 7, 7] }]] },
  // 보스(흑룡). hit 는 뒤쪽 프레임에서 몸이 반대로 돌아서 앞 2프레임만 쓴다.
  dragon: { shift: 0, rows: [['idle', 'idle.png'], ['attack', 'attack.png'], ['breath', 'breath.png'], ['hit', 'hit.png', { max: 2 }], ['death', 'death.png']] },
};

function buildMonsters() {
  mkdirSync(root + 'public/assets/monsters', { recursive: true });
  for (const [id, m] of Object.entries(MONSTERS)) {
    const rows = m.rows.map(([n, f, o]) => [n, `artwork/monsters/${id}/${id}_${f}`, o]);
    const { atlas, anims } = buildAtlas(rows, { shift: m.shift, maxFrames: 8 });
    writeFileSync(root + `public/assets/monsters/${id}.png`, writePng(atlas));
    writeFileSync(root + `public/assets/monsters/${id}.json`, JSON.stringify({ cell: CELL, anims }));
    console.log(`${id}: ${Object.entries(anims).map(([k, v]) => k + ' ' + v.length).join(', ')}`);
  }
}

buildHero();
buildMonsters();
