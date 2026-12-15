// PixelLab 에서 받은 애니메이션 시트로 게임용 아틀라스를 만든다.
// 사용법: node scripts/build-sprites.js
//
// 입력 (PixelLab "Animate with text" 결과를 그대로 저장한 PNG):
//   - 한 파일 = 동작 하나. 128x128 프레임이 3열 격자로 들어 있다.
//   - 첫 칸은 PixelLab 이 넣어 준 시작 그림(기준 이미지)이라 건너뛰고, 그 뒤 칸들을 순서대로 쓴다.
//   - 빈 칸(완전 투명)은 무시한다.
// 출력:
//   - public/assets/hero_atlas.png / .json         : 영웅 9동작 x 8프레임 (128x128 칸)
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
// 아틀라스 만들기. rows = [[동작이름, 파일], ...], shift = 프레임을 아래로 내릴 픽셀(발을 칸 바닥에 붙이기),
// maxFrames = 동작당 최대 프레임 수. 내린 뒤 칸 밖으로 나가면 그 프레임만 덜 내린다.
// rows 의 세 번째 값 { skip: n, max: m, pick: [..], shift: s } : 앞쪽 n 프레임을 더 버리고 최대 m 프레임만 쓴다 (어긋난 프레임 제거용).
// pick 이 있으면 그 순서대로 프레임을 골라 쓴다 (예: 시작·멈춤 자세를 빼고 반복 가능한 구간만 쓰기).
// shift 가 있으면 그 줄만 전체 shift 대신 이 값으로 내린다 (이미 발이 칸 바닥에 맞춰진 그림으로 만든 동작용).
function buildAtlas(rows, { shift, maxFrames, suffix = '' }) {
  const lists = rows.map(([, file, o]) => {
    const f = framesOf(file);
    if (o?.pick) return o.pick.map(i => f[i]); // 프레임 순서를 직접 지정 (0 = 시작 그림 다음 칸)
    return f.slice(o?.skip || 0).slice(0, o?.max || maxFrames);
  });
  const cols = Math.max(...lists.map(l => l.length));
  const atlas = blank(cols * CELL, rows.length * CELL), anims = {};
  rows.forEach(([name, , o], r) => {
    anims[name + suffix] = lists[r].map((f, c) => {
      const dy = Math.min(o?.shift ?? shift, CELL - 1 - bottom(f));
      draw(atlas, f, c * CELL, r * CELL + dy);
      return [c * CELL, r * CELL, CELL, CELL];
    });
  });
  return { atlas, anims };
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
  ];
  // PixelLab 프레임은 발이 y=113 근처 → 12px 내려 칸 바닥(125)에 맞춘다.
  const { atlas, anims } = buildAtlas(rows, { shift: 12, maxFrames: 8, suffix: '_right' });
  const json = { cellW: CELL, cellH: CELL, width: atlas.width, height: atlas.height, anims, layers: ['body', 'clothes', 'equipment', 'sword', 'head', 'eyes', 'effects'] };
  writeFileSync(root + 'public/assets/hero_atlas.png', writePng(atlas));
  writeFileSync(root + 'public/assets/hero_atlas.json', JSON.stringify(json));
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
