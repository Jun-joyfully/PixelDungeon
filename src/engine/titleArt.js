// ===== 타이틀 배경: 코드로 그리는 픽셀 아트 =====
// 위에서 내려다본 석조 복도 → 내려가는 계단 → 철창 아치(초록 빛). 횃불 조명 + 이끼 + 버섯 + 모험가 뒷모습.
// 픽셀마다 광선을 쏴서(레이 마칭) 벽·바닥·계단에 맞은 지점의 재질과 조명을 한 번만 계산해 두고,
// 매 프레임에는 빛 세기만 흔들어(횃불 일렁임) 다시 합친 뒤 색을 몇 단계로 줄이고(포스터화) 격자 디더링한다.
// makeTitle(W, H) → frame(t초) → RGBA 바이트 배열. 순수 함수라 Node 에서도 돌릴 수 있다(미리보기·테스트용).

import { HERO_BACK, HERO_BACK_PAL, LANTERN } from './heroBack.js';

// 고정 난수: 같은 입력이면 항상 같은 값 (매번 같은 그림)
export const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (t) => t * t * (3 - 2 * t);
export function noise(x, y, s = 0) { // 값 노이즈 0..1
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 7) * 0.3 + noise(x * 4.3, y * 4.3, s + 13) * 0.15;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// --- 장면 (월드 좌표: x 오른쪽, y 위, z 안쪽) ---
const W2 = 1.7;                            // 복도 반폭
// 계단은 아치 쪽으로 내려간다. 경사가 시선보다 완만해야 디딤판이 보이므로 얕고 넓게.
const Z_STAIR = 3.0, STEP_D = 0.5, STEPS = 6, STEP_H = 0.2;
const Z_DN = Z_STAIR + STEP_D * STEPS;     // 계단 끝
const Y_LO = -STEP_H * STEPS;              // 아래층 바닥 높이
const Z_BACK = Z_DN + 2.0;                 // 아치가 있는 안쪽 벽
const ARCH = { hw: 0.75, h: 1.55 };        // 아치 반폭, 기둥 높이(그 위는 반원)
const floorY = (z) => z < Z_STAIR ? 0 : z >= Z_DN ? Y_LO : -STEP_H * (Math.floor((z - Z_STAIR) / STEP_D) + 1);

// 빛: 위치, 색, 세기, 일렁임(fl: 0 = 고정, 1 = 횃불). 모험가 랜턴, 벽 횃불 2개, 아치 너머 초록 빛.
const LIGHTS = [
  { p: [-0.8, 0.9, 2.5], c: [1.0, 0.66, 0.3], k: 1.6, fl: 0.6 }, // 위치는 makeTitle 에서 랜턴 그림 위치로 맞춘다
  { p: [-W2 + 0.22, 1.9, 0.9], c: [1.0, 0.56, 0.22], k: 3.6, fl: 1 },
  { p: [W2 - 0.22, 1.4, 2.0], c: [1.0, 0.56, 0.22], k: 3.2, fl: 1 },
  { p: [0.0, Y_LO + 0.7, Z_BACK + 0.6], c: [0.35, 1.0, 0.45], k: 2.6, fl: 0 },
  { p: [0.55, Y_LO + 0.15, Z_BACK - 0.5], c: [0.3, 0.95, 0.4], k: 0.45, fl: 0 },
];
const CAM = { p: [0.4, 3.6, -1.2], yaw: -0.08, pitch: -0.52, f: 1.1 };

function camBasis() {
  const { yaw, pitch } = CAM, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return { fw: [sy * cp, sp, cy * cp], rt: [cy, 0, -sy], up: [-sy * sp, cp, -cy * sp] };
}
// 월드 → 화면 (픽셀). 횃불·버섯·모험가처럼 위에 덧그리는 것의 위치 계산용
function project(B, W, H, q) {
  const d = [q[0] - CAM.p[0], q[1] - CAM.p[1], q[2] - CAM.p[2]];
  const z = d[0] * B.fw[0] + d[1] * B.fw[1] + d[2] * B.fw[2];
  const x = d[0] * B.rt[0] + d[1] * B.rt[1] + d[2] * B.rt[2], y = d[0] * B.up[0] + d[1] * B.up[1] + d[2] * B.up[2];
  return [W / 2 + (x / z) * CAM.f * H, H / 2 - (y / z) * CAM.f * H, z];
}

// 광선이 맞은 지점 찾기: 벽·뒷벽은 평면이라 바로 계산, 계단 바닥은 잘게 전진하며 확인
function trace(o, d) {
  let best = { t: 1e9 };
  // 좌우 벽
  for (const side of [-1, 1]) {
    if (d[0] * side <= 0) continue;
    const t = (side * W2 - o[0]) / d[0];
    if (t > 0 && t < best.t) { const y = o[1] + d[1] * t, z = o[2] + d[2] * t; if (z < Z_BACK && y > floorY(z) - 0.001) best = { t, kind: 'wall', side, u: z, v: y }; }
  }
  // 뒷벽 (아치 구멍)
  if (d[2] > 0) {
    const t = (Z_BACK - o[2]) / d[2];
    if (t > 0 && t < best.t) {
      const x = o[0] + d[0] * t, y = o[1] + d[1] * t, ay = y - Y_LO;
      const inArch = Math.abs(x) < ARCH.hw && (ay < ARCH.h || Math.hypot(x, ay - ARCH.h) < ARCH.hw);
      if (Math.abs(x) <= W2 && y > Y_LO) best = { t, kind: inArch ? 'arch' : 'back', u: x, v: y };
    }
  }
  // 바닥·계단: 가장 높은 바닥(0)부터 0.02 씩 전진하며 바닥 아래로 내려가는 순간을 찾는다
  if (d[1] < 0) {
    let t = Math.max(0, (0.05 - o[1]) / d[1]);
    for (let i = 0; i < 900 && t < best.t; i++, t += 0.02) {
      const z = o[2] + d[2] * t, y = o[1] + d[1] * t;
      if (z > Z_BACK) break;
      if (y <= floorY(z)) { best = { t, kind: 'floor', u: o[0] + d[0] * t, v: z }; break; }
    }
  }
  return best;
}

// 재질: 바탕색(b), 발광(e), 법선(n)
function material(h) {
  let b, n, e = [0, 0, 0];
  if (h.kind === 'wall' || h.kind === 'back') {
    // 벽돌: 줄마다 반 칸 어긋남, 줄눈(어둡게), 벽돌마다 색 편차, 위쪽 모서리 하이라이트
    const bw = 0.62, bh = 0.32, u = h.u, v = h.v - Y_LO;
    const row = Math.floor(v / bh), off = row % 2 ? bw / 2 : 0, col = Math.floor((u + off) / bw);
    const fu = ((u + off) / bw) - col, fv = v / bh - row, r = hash(col, row, h.side === 1 ? 3 : h.side === -1 ? 5 : 9);
    const mortar = fu < 0.06 || fv < 0.1;
    b = mortar ? [0.07, 0.07, 0.09] : mix([0.26, 0.27, 0.32], [0.4, 0.39, 0.42], r * 0.7 + fbm(u * 9, v * 9, 2) * 0.3);
    if (!mortar && fv > 0.82) b = mix(b, [0.55, 0.53, 0.55], 0.35);
    // 이끼: 바닥 가까운 곳과 노이즈가 높은 곳
    const moss = fbm(u * 2.2, v * 2.2, 11) + clamp(0.5 - (h.v - floorY(h.u)) * 0.5) * 0.35 * (h.kind === 'wall' ? 1 : 0);
    if (!mortar && moss > 0.68) b = mix(b, [0.18, 0.36, 0.14], clamp((moss - 0.68) * 5));
    n = h.kind === 'back' ? [0, 0, -1] : [-h.side, 0, 0];
  } else if (h.kind === 'arch') {
    // 아치 안: 깊은 어둠 + 초록 안개, 철창 세로살
    const x = h.u, y = h.v - Y_LO, g = clamp(1 - Math.hypot(x * 0.9, (y - 0.5) * 0.8));
    b = [0, 0, 0]; n = [0, 0, -1];
    e = mix([0.01, 0.03, 0.02], [0.18, 0.55, 0.22], g * g);
    if (Math.abs(((x + ARCH.hw) / 0.21) % 1 - 0.5) < 0.12 || Math.abs(y - 1.1) < 0.04) { e = [0.02, 0.03, 0.03]; b = [0.12, 0.13, 0.14]; }
  } else {
    // 바닥 판석: 크기가 다른 사각 돌 + 금 + 이끼
    const s = 0.55, u = h.u, v = h.v, row = Math.floor(v / s), off = hash(row, 1, 17) * s;
    const col = Math.floor((u + off) / (s * 1.25)), fu = (u + off) / (s * 1.25) - col, fv = v / s - row, r = hash(col, row, 23);
    const gap = fu < 0.05 || fv < 0.06, crack = Math.abs(noise(u * 6, v * 6, 31) - 0.5) < 0.018;
    b = gap || crack ? [0.06, 0.06, 0.07] : mix([0.28, 0.27, 0.29], [0.42, 0.4, 0.4], r * 0.6 + fbm(u * 8, v * 8, 4) * 0.4);
    n = [0, 1, 0];
    if (!gap && fbm(u * 3, v * 3, 41) > 0.72) b = mix(b, [0.2, 0.33, 0.15], 0.6);
    // 계단: 판석 대신 단마다 긴 석판(세로 이음매만), 단 끝 모서리는 밝게, 아래 단 시작은 윗단 그늘로 어둡게
    if (v >= Z_STAIR && v < Z_DN) {
      const q = (v - Z_STAIR) / STEP_D, st = Math.floor(q), f = q - st, cu = (u + hash(st, 2, 19) * 0.8) / 0.8, jr = hash(Math.floor(cu), st, 29);
      b = cu - Math.floor(cu) < 0.04 ? [0.06, 0.06, 0.07] : mix([0.3, 0.29, 0.3], [0.44, 0.42, 0.41], jr * 0.6 + fbm(u * 8, v * 8, 4) * 0.4);
      if (f > 1 - 0.08 / STEP_D) b = mix(b, [0.75, 0.7, 0.64], 0.6);
      else if (f < 0.35) b = mix(b, [0.01, 0.01, 0.02], 0.75 * (1 - f / 0.35));
    } else if (v < Z_STAIR && v > Z_STAIR - 0.08) b = mix(b, [0.75, 0.7, 0.64], 0.6);
  }
  return { b, n, e };
}

// 위에 덧그리는 작은 도트 스프라이트 (글자 → 색)
export function stamp(img, W, H, x0, y0, rows, pal, s = 1) { // s: 확대 배율(정수)
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const c = pal[ch]; if (!c) return;
    for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) {
      const X = Math.round(x0) + x * s + dx, Y = Math.round(y0) + y * s + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      img[Y * W + X] = c;
    }
  }));
}
// 스프라이트 색은 flat 표시 → 디더링 없이 찍어 또렷하게 (디더링하면 반투명처럼 보인다)
export const hex = (s) => Object.assign([parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255], { flat: true });
// 원형 빛 번짐(가산). 횃불·버섯·랜턴 주변
export function glow(img, W, H, cx, cy, r, c, k) {
  for (let y = Math.max(0, cy - r | 0); y < Math.min(H, cy + r); y++) for (let x = Math.max(0, cx - r | 0); x < Math.min(W, cx + r); x++) {
    const d = Math.hypot(x - cx, y - cy) / r; if (d >= 1) continue;
    const a = (1 - d) * (1 - d) * k, p = img[y * W + x];
    img[y * W + x] = [p[0] + c[0] * a, p[1] + c[1] * a, p[2] + c[2] * a];
  }
}

// 벽 횃불: 불꽃 4장(번갈아 찍어 일렁임) + 쇠 받침·나무 자루. W 흰 심지, Y 노랑, O 주황, R 빨강, D 검붉은 끝
export const FLAMES = [
  ['...R...', '..ROR..', '..OYO..', '.ROYOR.', '.OYWYO.', 'ROYWYOR', 'OYWWWYO', 'OYWWWYO', '.OYWYO.', '..OYO..'],
  ['..D....', '..RR...', '.ROR...', '.OYOR..', '.OYYOR.', 'ROYWYO.', 'OYWWWYO', 'OYWWWYO', '.OYWYO.', '..OYO..'],
  ['....D..', '...RR..', '...ROR.', '..ROYO.', '.ROYYO.', '.OYWYOR', 'OYWWWYO', 'OYWWWYO', '.OYWYO.', '..OYO..'],
  ['...D...', '...R...', '..ROR..', '..OYO..', '.ROYOR.', '.OYWYO.', 'OYWWWYO', 'OYWWWYO', '.OYWYO.', '..OYO..'],
];
export const FLAME_PAL = { W: hex('#fffbe8'), Y: hex('#ffe066'), O: hex('#ff9a2e'), R: hex('#e0481c'), D: hex('#7a2210') };
export const SCONCE = { rows: ['bMMMMMb', '.bMMMb.', '..bwb..', '..bwb..', '...w...', '.bbbbb.', '..bMb..', '...b...', '..bbb..'], pal: { b: hex('#1c1716'), M: hex('#5a4c44'), w: hex('#6b4423') } };
const HERO_PAL = Object.fromEntries(Object.entries(HERO_BACK_PAL).map(([k, v]) => [k, hex(v)]));

// 빛 세기 흔들림: 사인 두 개 + 노이즈. 1 근처에서 ±20% 정도
export const flick = (t, i, amt) => 1 + amt * (0.1 * Math.sin(t * 9.1 + i * 2.3) + 0.06 * Math.sin(t * 23.7 + i * 5.1) + 0.1 * (noise(t * 7, i * 3.7, 77) - 0.5));

// 모험가를 카메라를 향한 판(빌보드)으로 보고, 그림 픽셀마다 월드 위치·법선을 정해 장면과 같은 빛을 받게 한다.
// 법선: 줄마다 실루엣 폭 안에서 왼쪽 끝은 왼쪽, 오른쪽 끝은 오른쪽을 향하는 둥근 몸통. 테두리 2칸은 뒤쪽(빛 쪽)으로 기울여 역광 윤곽.
function heroSetup(B, W, H) {
  const FOOT = [-1.1, 0, 2.6], [hx, hy, z] = project(B, W, H, FOOT), u = z / (CAM.f * H); // u: 그림 1칸의 월드 크기
  const rows = HERO_BACK, h = rows.length, x0 = Math.round(hx - 23), y0 = Math.round(hy - h);
  const at = (x, y) => (rows[y] || '')[x] || '.', solid = (x, y) => HERO_PAL[at(x, y)] !== undefined;
  const world = (x, y) => [FOOT[0] + B.rt[0] * (x - 23) * u + B.up[0] * (h - y) * u, FOOT[1] + B.rt[1] * (x - 23) * u + B.up[1] * (h - y) * u, FOOT[2] + B.rt[2] * (x - 23) * u + B.up[2] * (h - y) * u];
  const norm = (v) => { const m = Math.hypot(...v) || 1; return [v[0] / m, v[1] / m, v[2] / m]; };
  const lw = world(LANTERN[0], LANTERN[1]), lantern = [lw[0] - B.fw[0] * 0.12, lw[1] - B.fw[1] * 0.12, lw[2] - B.fw[2] * 0.12];
  const lights = LIGHTS.map((l, j) => j === 0 ? { ...l, p: lantern } : l), px = [];
  let sum = 0, cnt = 0;
  rows.forEach((row, y) => {
    let l = row.search(/[^.]/), r = row.length - 1; while (r >= 0 && row[r] === '.') r--;
    [...row].forEach((ch, x) => {
      const c = HERO_PAL[ch]; if (!c) return;
      const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= W || Y >= H) return;
      const hot = c[0] > 0.75 && c[0] - c[2] > 0.4; // 랜턴 불빛 칸은 스스로 빛남
      const nx = clamp((x - (l + r) / 2) / ((r - l) / 2 + 0.5), -1, 1), top = !solid(x, y - 1) || !solid(x, y - 2);
      let n = norm([B.rt[0] * nx + B.up[0] * (top ? 0.7 : 0.15) - B.fw[0] * Math.sqrt(1 - nx * nx), B.rt[1] * nx + B.up[1] * (top ? 0.7 : 0.15) - B.fw[1] * Math.sqrt(1 - nx * nx), B.rt[2] * nx + B.up[2] * (top ? 0.7 : 0.15) - B.fw[2] * Math.sqrt(1 - nx * nx)]);
      // 테두리: 바깥 방향(화면) + 안쪽(카메라 반대)으로 기울인 법선 → 뒤에서 오는 빛을 받음
      let ox = 0, oy = 0; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0]]) if (!solid(x + dx, y + dy)) { ox += Math.sign(dx); oy += Math.sign(dy); }
      const rim = ox || oy ? norm([B.rt[0] * ox - B.up[0] * oy + B.fw[0] * 0.8, B.rt[1] * ox - B.up[1] * oy + B.fw[1] * 0.8, B.rt[2] * ox - B.up[2] * oy + B.fw[2] * 0.8]) : null;
      const P = world(x + 0.5, y + 0.5);
      const L = lights.map(lt => {
        const v = [lt.p[0] - P[0], lt.p[1] - P[1], lt.p[2] - P[2]], dd = Math.max(0.18, Math.hypot(...v)), fall = lt.k / (1 + dd * dd * 0.9);
        const lam = Math.max(0, (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) / dd), rl = rim ? Math.max(0, (v[0] * rim[0] + v[1] * rim[1] + v[2] * rim[2]) / dd) : 0;
        return (fall * lam + rl * lt.k / (1 + dd * dd * 0.12) * 0.9) * (lt === lights[0] ? 0.45 : 1);
      });
      if (!hot) { sum += L.reduce((a, b) => a + b, 0); cnt++; }
      px.push({ i: Y * W + X, c, hot, L });
    });
  });
  // 실루엣 바깥 1칸: 배경을 어둡게 눌러 몸과 벽을 떼어 놓는다
  const edge = [];
  for (let y = -1; y <= h; y++) for (let x = -1; x <= 47; x++) {
    if (solid(x, y)) continue;
    if (![[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => solid(x + dx, y + dy))) continue;
    const X = x0 + x, Y = y0 + y; if (X >= 0 && Y >= 0 && X < W && Y < H) edge.push(Y * W + X);
  }
  // gain: 평균 밝기가 원래 그림의 1.15배쯤 되게 맞춤 → 그림 고유 색은 살리고 빛 방향만 더한다
  const amb = [0.05, 0.055, 0.085];
  return { hx, hy, lx: x0 + LANTERN[0], ly: y0 + LANTERN[1], lantern, px, edge, amb, gain: 1.15 / (sum / cnt + 0.06) };
}

export function makeTitle(W = 320, H = 180) {
  const B = camBasis(), N = W * H, NL = LIGHTS.length;
  const HERO = heroSetup(B, W, H), { hx, hy, lx, ly } = HERO;
  LIGHTS[0].p = HERO.lantern; // 랜턴 빛은 그림 속 랜턴 위치에서 나온다
  // 한 번만: 픽셀마다 (바탕색×안개), 발광, 빛마다 받는 양을 저장해 둔다
  const base = new Float32Array(N * 3), emit = new Float32Array(N * 3), recv = new Float32Array(N * NL);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, sx = (x + 0.5 - W / 2) / (CAM.f * H), sy = -(y + 0.5 - H / 2) / (CAM.f * H);
    let d = [B.fw[0] + B.rt[0] * sx + B.up[0] * sy, B.fw[1] + B.rt[1] * sx + B.up[1] * sy, B.fw[2] + B.rt[2] * sx + B.up[2] * sy];
    const m = Math.hypot(...d); d = [d[0] / m, d[1] / m, d[2] / m];
    const h = trace(CAM.p, d);
    if (h.t >= 1e9) { emit[i * 3] = 0.01; emit[i * 3 + 1] = 0.01; emit[i * 3 + 2] = 0.02; continue; }
    const P = [CAM.p[0] + d[0] * h.t, CAM.p[1] + d[1] * h.t, CAM.p[2] + d[2] * h.t], M = material(h);
    const fog = clamp(1 - (h.t - 3) * 0.06, 0.25);
    for (let k = 0; k < 3; k++) { base[i * 3 + k] = M.b[k] * fog; emit[i * 3 + k] = M.e[k]; }
    LIGHTS.forEach((l, j) => { // 램버트 + 거리 감쇠
      const v = [l.p[0] - P[0], l.p[1] - P[1], l.p[2] - P[2]], dd = Math.hypot(...v);
      recv[i * NL + j] = l.k * Math.max(0, (v[0] * M.n[0] + v[1] * M.n[1] + v[2] * M.n[2]) / dd) / (1 + dd * dd * 0.9);
    });
  }
  const torches = LIGHTS.slice(1, 3).map(l => { const [px, py, z] = project(B, W, H, l.p); return { px: Math.round(px), py: Math.round(py), r: 30 * Math.min(1.6, 4.8 / z) }; });
  const shrooms = [[-0.95, Z_BACK - 0.35], [-0.6, Z_BACK - 0.6], [0.9, Z_BACK - 0.3], [1.15, Z_BACK - 0.7], [0.55, Z_BACK - 0.45]].map(([mx, mz]) => project(B, W, H, [mx, Y_LO, mz]));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], LV = 12;
  const img = new Array(N), out = new Uint8ClampedArray(N * 4);

  return function frame(t = 0) {
    const g = LIGHTS.map((l, j) => l.fl ? flick(t, j, l.fl) : 1 + 0.06 * Math.sin(t * 1.3 + j));
    for (let i = 0; i < N; i++) {
      let r = 0.035, gg = 0.04, b = 0.065; // 약한 푸른 환경광
      for (let j = 0; j < NL; j++) { const a = recv[i * NL + j] * g[j], c = LIGHTS[j].c; r += c[0] * a; gg += c[1] * a; b += c[2] * a; }
      img[i] = [base[i * 3] * r + emit[i * 3], base[i * 3 + 1] * gg + emit[i * 3 + 1], base[i * 3 + 2] * b + emit[i * 3 + 2]];
    }
    // 벽 횃불: 넓은 주황 번짐 → 받침 → 불꽃 → 심지 쪽 작은 흰 번짐 → 위로 날리는 불티
    torches.forEach(({ px, py, r }, j) => {
      const gj = g[j + 1];
      glow(img, W, H, px, py - 2, r * (0.92 + 0.08 * gj), [1.0, 0.5, 0.14], 0.7 * gj);
      stamp(img, W, H, px - 3, py + 3, SCONCE.rows, SCONCE.pal);
      stamp(img, W, H, px - 3, py - 7, FLAMES[Math.floor(t * 9 + j * 2) % 4], FLAME_PAL);
      glow(img, W, H, px, py, 7, [1.0, 0.85, 0.5], 0.45 * gj);
      for (let e = 0; e < 4; e++) { // 불티: 위로 올라가며 흔들리다 사라짐
        const ph = (t * 0.7 + e / 4 + j * 0.37) % 1, ex = Math.round(px + Math.sin(t * 2.6 + e * 1.9 + j) * (1 + ph * 3)), ey = Math.round(py - 8 - ph * 16);
        if (ex >= 0 && ex < W && ey >= 0 && ey < H) img[ey * W + ex] = mix([1, 0.85, 0.4], [0.6, 0.15, 0.05], ph);
      }
    });
    // 아치 앞 버섯 (작은 초록 발광)
    shrooms.forEach(([px, py]) => {
      stamp(img, W, H, px - 1, py - 3, ['ggg', '.s.', '.s.'], { g: hex('#8dff8a'), s: hex('#cfe9c0') });
      glow(img, W, H, px, py - 2, 9, [0.25, 0.9, 0.35], 0.5 * g[3]);
    });
    // 모험가: 발밑 그림자 + 오른쪽 횃불 반대편으로 늘어진 그림자(곱하기) → 장면 빛으로 칠한 몸 → 랜턴 번짐
    for (let y = Math.max(0, hy - 14 | 0); y < Math.min(H, hy + 8); y++) for (let x = Math.max(0, hx - 40 | 0); x < Math.min(W, hx + 26); x++) {
      const d = Math.min(Math.hypot((x - hx) / 20, (y - hy) / 5), Math.hypot((x - hx + 16) / 24, (y - hy + 5) / 6));
      if (d < 1) { const p = img[y * W + x], k = 0.3 + 0.7 * d * d; img[y * W + x] = [p[0] * k, p[1] * k, p[2] * k]; }
    }
    HERO.edge.forEach(i => { const p = img[i]; img[i] = [p[0] * 0.3, p[1] * 0.28, p[2] * 0.32]; });
    HERO.px.forEach(q => { // 빛마다 받는 양 × 지금 세기 → 그림 색에 곱함. 테두리는 뒤에서 오는 빛(초록·횃불)을 받아 윤곽이 산다
      if (q.hot) { img[q.i] = Object.assign(q.c.map(v => Math.min(1, v * (0.85 + 0.25 * g[0]))), { flat: true }); return; }
      let r = HERO.amb[0], gg = HERO.amb[1], b = HERO.amb[2];
      for (let j = 0; j < NL; j++) { const a = q.L[j] * g[j], c = LIGHTS[j].c; r += c[0] * a; gg += c[1] * a; b += c[2] * a; }
      const lum = (r + gg + b) / 3, k = HERO.gain;
      img[q.i] = Object.assign([q.c[0] * (lum + (r - lum) * 0.5) * k, q.c[1] * (lum + (gg - lum) * 0.5) * k, q.c[2] * (lum + (b - lum) * 0.5) * k], { flat: true });
    });
    glow(img, W, H, lx, ly, 26 * (0.9 + 0.1 * g[0]), [1.0, 0.62, 0.22], 0.35 * g[0]);
    glow(img, W, H, lx, ly, 5, [1.0, 0.85, 0.5], 0.5 * g[0]);
    // 포스터화 + 4x4 격자 디더링 → 도트 느낌. 감마 보정(0.85)으로 어두운 부분을 살짝 살림
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = img[y * W + x], th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5, i = (y * W + x) * 4;
      for (let k = 0; k < 3; k++) out[i + k] = p.flat ? Math.round(clamp(p[k]) * 31) / 31 * 255 : Math.round(clamp(Math.round(Math.pow(clamp(p[k]), 0.85) * (LV - 1) + th) / (LV - 1)) * 255);
      out[i + 3] = 255;
    }
    return out;
  };
}
