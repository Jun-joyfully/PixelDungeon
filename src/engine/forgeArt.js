// ===== 대장간 강화 장면: 코드로 그리는 픽셀 아트 =====
// 정면에서 본 석조 대장간: 양쪽 아치, 보라 깃발, 은은한 보라 횃불, 단 위의 룬 모루. 모루 위에 지금 강화 중인 장비가 놓이고
// 강화할 때 짧고 뭉툭한 쇠망치가 내려친다. 그림 좌표는 320x180 단위로 정의하고, 출력은 SC 배(640x360)로 잘게 그린다.
// titleArt.js 와 같은 방식: 재질과 빛마다 받는 양은 한 번만 계산하고, 매 프레임 빛 세기(횃불 일렁임·룬 맥동·타격 섬광)만 바꿔 합친다.
// makeForge() → frame(t초, { item, strikeAge }) → RGBA 바이트 (FW x FH).
//   item: gearSprite 그림 { kind: 'sword'|'armor', w, h, data: RGBA, s: 출력 배율 } 또는 null
//   strikeAge: 마지막 타격 뒤 지난 초 (타격이 없었으면 Infinity)
import { hash, noise, fbm, clamp, mix, hex, FLAMES, SCONCE, flick } from './titleArt.js';

export const SC = 2, FW = 320 * SC, FH = 180 * SC; // 출력 크기
const FLOOR = 118;                       // 벽과 바닥이 만나는 줄 (그림 좌표)
export const FORGE_STRIKE = [158, 102];  // 망치가 장비를 때리는 지점 (불꽃 이펙트 위치, 그림 좌표)
// 망치: 손잡이 끝(PIVOT)을 축으로 돈다. 내려친 순간 손잡이가 거의 수평 → 머리 아랫면이 칼날을 때림
const HLEN = 20, A_HIT = Math.PI * 0.97, A_REST = A_HIT + 1.35;
const HEAD_HIT = [FORGE_STRIKE[0], FORGE_STRIKE[1] - 7.5];
const PIVOT = [HEAD_HIT[0] - HLEN * Math.cos(A_HIT), HEAD_HIT[1] - HLEN * Math.sin(A_HIT)];
const ARCHES = [62, 258], ARCH_R = 30, ARCH_SPRING = 56; // 아치 가운데 x, 안쪽 반지름, 반원이 시작하는 높이
const TORCHES = [[110, 76], [210, 76]];
const D = 1 / SC; // 출력 한 칸의 그림 좌표 크기 (테두리 두께 기준)

// 빛: 위치(x, y = 그림 좌표, z = 벽에서 앞으로 나온 거리), 색, 세기, 퍼짐 반경.
// 0~3 은 매 프레임 세기가 바뀌는 빛, 나머지는 고정(한 번만 합쳐 둠)
const LIGHTS = [
  { p: [110, 70, 14], c: [0.62, 0.42, 1.0], k: 0.95, R: 70 },  // 왼쪽 보라 횃불
  { p: [210, 70, 14], c: [0.62, 0.42, 1.0], k: 0.95, R: 70 },  // 오른쪽 보라 횃불
  { p: [160, 128, 96], c: [0.6, 0.3, 1.0], k: 0.5, R: 34 },    // 모루 룬
  { p: [158, 94, 80], c: [1.0, 0.62, 0.3], k: 1.9, R: 55 },    // 타격 섬광 (쇠를 때리는 순간만 주황)
  { p: [62, 92, -16], c: [0.45, 0.28, 0.85], k: 0.35, R: 50 }, // 왼쪽 아치 안 보라 빛
  { p: [258, 92, -16], c: [0.45, 0.28, 0.85], k: 0.35, R: 50 },// 오른쪽 아치 안 보라 빛
  { p: [160, 150, 240], c: [0.5, 0.4, 0.75], k: 0.4, R: 230 }, // 화면 앞쪽 은은한 빛 (모루 앞면·깃발)
];
const ND = 4, AMB = [0.04, 0.035, 0.07];
const FLAME_PAL = { W: hex('#f3e6ff'), Y: hex('#d3a4ff'), O: hex('#9a5cf0'), R: hex('#5e2bb8'), D: hex('#2a1052') }; // 보라 불꽃

// --- 모루 모양 (그림 좌표, 실수). 'top' 윗면 / 'face' 앞면 / 'rune' 룬 원 / null
function anvilAt(x, y) {
  if (y >= 104 && y < 110) { if (x >= 112 && x < 213) return 'top'; if (x >= 92 && x < 112 && y >= 104 + (112 - x) * 0.25) return 'top'; }
  if (y >= 110 && y < 121) { if (x >= 108 && x < 215) return 'face'; if (x >= 92 && x < 108 && y < 121 - (108 - x) * 0.55) return 'face'; }
  if (y >= 121 && y < 137) { const pinch = 4 * Math.sin(((y - 121) / 16) * Math.PI); if (x >= 134 + pinch && x < 187 - pinch) return Math.hypot(x - 160.5, y - 129) < 8.5 ? 'rune' : 'face'; }
  if (y >= 137 && y < 148 && x >= 120 && x < 201) return 'face';
  if (y >= 148 && y < 153 && ((x >= 120 && x < 139) || (x >= 182 && x < 201))) return 'face';
  return null;
}
const inArch = (x, y) => ARCHES.some(ax => Math.abs(x - ax) < ARCH_R && (y >= ARCH_SPRING || Math.hypot(x - ax, y - ARCH_SPRING) < ARCH_R) && y < FLOOR);
const onArchRing = (x, y) => ARCHES.some(ax => { if (y >= FLOOR) return false; const d = y >= ARCH_SPRING ? Math.abs(x - ax) : Math.hypot(x - ax, y - ARCH_SPRING); return d >= ARCH_R && d < ARCH_R + 6; });
const BANNERS = [[103, 20], [205, 20]]; // 왼쪽 위 모서리
function bannerAt(x, y) {
  for (const [bx, by] of BANNERS) {
    const u = x - bx, v = y - by; if (u < 0 || u >= 14 || v < 0) continue;
    if (v < 2) return 'rod';
    if (v < 40 || (v < 46 && Math.abs(u - 7) > (v - 40) * 1.2)) return { u, v };
  }
  return null;
}
const brick = (x, y, s, w = 14, h = 7) => {
  const row = Math.floor(y / h), off = row % 2 ? w / 2 : 0, col = Math.floor((x + off) / w), fu = (x + off) / w - col, fv = y / h - row;
  const mortar = fu < 0.8 / w || fv < 0.8 / h, r = hash(col, row, s);
  let b = mortar ? [0.04, 0.035, 0.055] : mix([0.15, 0.14, 0.2], [0.25, 0.24, 0.3], r * 0.6 + fbm(x * 0.5, y * 0.5, s) * 0.4);
  if (!mortar && fv > 1 - 0.8 / h) b = mix(b, [0.38, 0.36, 0.44], 0.3);                                       // 윗 모서리
  if (!mortar && Math.abs(noise(x * 0.45, y * 0.9, s + 3) - 0.5) < 0.015) b = mix(b, [0.05, 0.04, 0.06], 0.7); // 잔금
  if (!mortar && fbm(x * 0.07, y * 0.07, s + 5) + (y > 90 ? (y - 90) / 80 : 0) > 0.78) b = mix(b, [0.12, 0.22, 0.12], 0.5);
  return b;
};

// 그림 좌표 (x, y) 의 재질: 바탕색 b, 발광 e, 법선 n, 위치 P
function material(x, y) {
  const a = anvilAt(x, y);
  if (a) {
    const edge = !anvilAt(x - D, y) || !anvilAt(x + D, y) || !anvilAt(x, y - D) || !anvilAt(x, y + D);
    let b = mix([0.17, 0.17, 0.22], [0.4, 0.41, 0.46], clamp(1 - (y - 110) / 42) * 0.65 + fbm(x * 0.5, y * 0.5, 61) * 0.35), e = [0, 0, 0];
    if ((y >= 110 && y < 110 + D * 2) || (y >= 137 && y < 137 + D * 2)) b = mix(b, [0.55, 0.55, 0.6], 0.45); // 모서리 반사
    if (a === 'top') b = y < 104 + D * 2 || (x < 112 && !anvilAt(x, y - D * 2)) ? [0.62, 0.64, 0.7] : mix([0.36, 0.37, 0.42], [0.46, 0.47, 0.52], fbm(x * 0.4, y, 62));
    if (a === 'rune') { // 룬 원: 바깥 고리 + 십자 + 가운데 점, 스스로 은은한 보라빛
      const d = Math.hypot(x - 160.5, y - 129), ring = (d > 6.8 && d < 8) || d < 1.8 || (Math.abs(y - 129) < 0.6 && d < 5.2 && d > 3) || (Math.abs(x - 160.5) < 0.6 && d < 5.2 && d > 3);
      b = [0.1, 0.08, 0.14]; if (ring) e = [0.32, 0.15, 0.55];
    }
    for (const [rx, ry] of [[116, 114.5], [206, 114.5], [126, 142.5], [195, 142.5]]) if (Math.hypot(x - rx, y - ry) < 1.1) b = [0.66, 0.64, 0.62]; // 리벳
    if (edge) b = [0.05, 0.04, 0.07];
    return { b, e, n: a === 'top' ? [0, -1, 0] : [0, 0, 1], P: [x, y, 90] };
  }
  // 모루 받침 단: 타원 윗면 + 앞쪽 띠, 방사형 돌 블록
  const dy = (y - 150) / 13, dxe = (x - 160) / 88, rr = dxe * dxe + dy * dy;
  if (rr < 1 && y >= 140) {
    const front = y > 150 + 13 * Math.sqrt(Math.max(0, 1 - dxe * dxe)) - 6;
    const q = (Math.atan2(dy, dxe) + Math.PI) / (Math.PI / 10), r = hash(Math.floor(q), 3, 71);
    let b = mix([0.24, 0.23, 0.28], [0.36, 0.35, 0.4], r * 0.6 + fbm(x * 0.4, y * 0.4, 72) * 0.4);
    if (front) b = mix(b, [0.1, 0.09, 0.12], 0.45);
    if (!front && rr > 0.88) b = mix(b, [0.5, 0.48, 0.54], 0.35);
    if ((q % 1) < 0.05 / Math.max(0.3, Math.sqrt(rr))) b = [0.05, 0.045, 0.07];
    return { b, e: [0, 0, 0], n: front ? [0, 0, 1] : [0, -1, 0], P: [x, 118 + (y - 118) * 0.4, 60 + (y - 140) * 3] };
  }
  if (y >= FLOOR) { // 바닥 판석: 아래로 갈수록 크게 (원근)
    const fy = y - FLOOR, edges = [0, 2.5, 5.5, 9.5, 14.5, 20.5, 27.5, 35.5, 44.5, 54.5, 63];
    let row = 0; while (row < edges.length - 2 && fy >= edges[row + 1]) row++;
    const tw = 8 + fy * 0.5, u = (x - 160) / tw + row * 0.5 + hash(row, 7, 85) * 0.3, col = Math.floor(u), r = hash(col, row, 81);
    const gap = u - col < 0.7 / tw || fy - edges[row] < 0.55;
    let b = gap ? [0.035, 0.03, 0.045] : mix([0.17, 0.16, 0.21], [0.27, 0.26, 0.31], r * 0.6 + fbm(x * 0.3, y * 0.6, 82) * 0.4);
    if (!gap && fbm(x * 0.12, y * 0.25, 83) > 0.7) b = mix(b, [0.13, 0.2, 0.12], 0.45);
    if (Math.abs(noise(x * 0.35, y * 0.7, 84) - 0.5) < 0.01) b = [0.05, 0.04, 0.06];
    return { b, e: [0, 0, 0], n: [0, -1, 0], P: [x, 118 + fy * 0.4, fy * 4] };
  }
  const bn = bannerAt(x, y);
  if (bn === 'rod') return { b: [0.14, 0.11, 0.1], e: [0, 0, 0], n: [0, 0, 1], P: [x, y, 5] };
  if (bn) { // 보라 깃발: 주름, 가장자리 금실, 가운데 룬(마름모 + 세로획)
    const { u, v } = bn, mid = Math.abs(u - 7), glyph = (Math.abs(mid + Math.abs(v - 20) - 6) < 0.6 && v > 13 && v < 27) || (mid < 0.6 && v > 10 && v < 30);
    let b = mix([0.24, 0.1, 0.34], [0.34, 0.15, 0.46], 0.5 + 0.5 * Math.sin(u * 1.1));
    if (u < 0.75 || u >= 13.25) b = [0.48, 0.36, 0.2];
    if (glyph) b = [0.62, 0.46, 0.82];
    return { b, e: glyph ? [0.04, 0.02, 0.07] : [0, 0, 0], n: [0, 0, 1], P: [x, y, 5] };
  }
  if (inArch(x, y)) return { b: mix(brick(x, y, 91, 10, 5), [0, 0, 0], 0.72), e: [0, 0, 0], n: [0, 0, 1], P: [x, y, -60] };
  if (onArchRing(x, y)) { // 아치 테두리 돌: 방사형 블록
    const ax = ARCHES.find(c => Math.abs(x - c) < ARCH_R + 7), ang = y >= ARCH_SPRING ? (y - ARCH_SPRING) / 10 + 20 : Math.atan2(y - ARCH_SPRING, x - ax) * 4;
    const blk = Math.floor(ang), r = hash(blk, ax, 93), seam = ang - blk < 0.07;
    const b = seam ? [0.05, 0.045, 0.06] : mix([0.25, 0.24, 0.3], [0.36, 0.35, 0.4], r * 0.6 + fbm(x * 0.5, y * 0.5, 94) * 0.4);
    return { b, e: [0, 0, 0], n: [0, 0, 1], P: [x, y, 4] };
  }
  if (x < 16 || x >= 304) { // 화면 양끝 기둥
    const lx = x < 16 ? x : 320 - x, b = mix(brick(x, y, 95, 16, 12), [0.34, 0.33, 0.4], lx > 13.5 && lx < 14.5 ? 0.5 : 0);
    return { b: lx < 2 ? mix(b, [0, 0, 0], 0.5) : b, e: [0, 0, 0], n: [0, 0, 1], P: [x, y, 10] };
  }
  return { b: brick(x, y, 97), e: [0, 0, 0], n: [0, 0, 1], P: [x, y, 0] };
}

// 점 P(법선 n)가 빛 l 에서 받는 양
function recvOf(P, n, l) {
  const v = [l.p[0] - P[0], l.p[1] - P[1], l.p[2] - P[2]], d = Math.max(4, Math.hypot(...v));
  return l.k * Math.max(0, (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) / d) / (1 + (d / l.R) ** 2);
}

// 망치 모양 (손잡이 끝 기준, 손잡이가 +x 방향, 그림 좌표). 여유 m 만큼 키운 모양으로 외곽선 판정
// 짧은 나무 자루 + 큼직한 쇠머리 (머리 길이 15, 두께 10)
const hammerAt = (lx, ly, m = 0) => {
  if (lx >= HLEN - 5 - m && lx <= HLEN + 5 + m && Math.abs(ly) <= 7.5 + m) return 'head';
  if (lx >= -1 - m && lx < HLEN - 5 && Math.abs(ly) <= 1.8 + m) return 'handle';
  return null;
};

export function makeForge() {
  const W = FW, H = FH, N = W * H;
  const base = new Float32Array(N * 3), emit = new Float32Array(N * 3), lightS = new Float32Array(N * 3), recv = new Float32Array(N * ND);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const i = Y * W + X, M = material((X + 0.5) / SC, (Y + 0.5) / SC);
    let s = [AMB[0], AMB[1], AMB[2]];
    LIGHTS.forEach((l, j) => { const a = recvOf(M.P, M.n, l); if (j < ND) recv[i * ND + j] = a; else s = [s[0] + l.c[0] * a, s[1] + l.c[1] * a, s[2] + l.c[2] * a]; });
    for (let k = 0; k < 3; k++) { base[i * 3 + k] = M.b[k]; emit[i * 3 + k] = M.e[k]; lightS[i * 3 + k] = s[k]; }
  }
  // 그림 위에 올리는 것(장비·망치)이 받는 빛: 카메라 쪽을 보는 면
  const litAt = (x, y, z, g) => {
    let r = AMB[0], gg = AMB[1], b = AMB[2];
    LIGHTS.forEach((l, j) => { const a = recvOf([x, y, z], [0, -0.45, 0.9], l) * (j < ND ? g[j] : 1); r += l.c[0] * a; gg += l.c[1] * a; b += l.c[2] * a; });
    return [r, gg, b];
  };
  const col = new Float32Array(N * 3), flat = new Uint8Array(N), out = new Uint8ClampedArray(N * 4);
  const set = (X, Y, c, f = 1) => { if (X < 0 || Y < 0 || X >= W || Y >= H) return; const i = Y * W + X; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; flat[i] = f; };
  const mul = (X, Y, k) => { if (X < 0 || Y < 0 || X >= W || Y >= H) return; const i = (Y * W + X) * 3; col[i] *= k[0]; col[i + 1] *= k[1]; col[i + 2] *= k[2]; };
  const glow = (cx, cy, r, c, k) => { // 출력 좌표 원형 빛 번짐(가산)
    for (let Y = Math.max(0, cy - r | 0); Y < Math.min(H, cy + r); Y++) for (let X = Math.max(0, cx - r | 0); X < Math.min(W, cx + r); X++) {
      const d = Math.hypot(X - cx, Y - cy) / r; if (d >= 1) continue;
      const a = (1 - d) * (1 - d) * k, i = (Y * W + X) * 3; col[i] += c[0] * a; col[i + 1] += c[1] * a; col[i + 2] += c[2] * a;
    }
  };
  const stamp = (x0, y0, rows, pal, s) => rows.forEach((row, y) => [...row].forEach((ch, x) => { const c = pal[ch]; if (c) for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) set(x0 + x * s + dx, y0 + y * s + dy, c); }));
  // 포스터화 표: 0..1 값을 감마(0.85) 후 LV 단계로. 디더 문턱값(4x4 격자)별로 미리 계산
  const LV = 14, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], LUT = new Uint8Array(16 * 256), FLUT = new Uint8Array(256);
  for (let b = 0; b < 16; b++) for (let v = 0; v < 256; v++) LUT[b * 256 + v] = Math.round(clamp(Math.round(Math.pow(v / 255, 0.85) * (LV - 1) + (BAYER[b] + 0.5) / 16 - 0.5) / (LV - 1)) * 255);
  for (let v = 0; v < 256; v++) FLUT[v] = Math.round(v / 255 * 31) / 31 * 255;
  const EMBERS = Array.from({ length: 22 }, (_, i) => ({ x: 96 + hash(i, 1, 5) * 128, sp: 0.06 + hash(i, 2, 5) * 0.08, ph: hash(i, 3, 5), w: hash(i, 4, 5) * 6 }));

  return function frame(t = 0, { item = null, strikeAge = Infinity } = {}) {
    const flash = strikeAge < 0.4 ? Math.exp(-strikeAge * 9) * (strikeAge < 0.05 ? strikeAge / 0.05 : 1) : 0;
    const g = [flick(t, 1, 0.8), flick(t, 2, 0.8), 0.8 + 0.2 * Math.sin(t * 1.6), flash];
    for (let i = 0; i < N; i++) {
      let r = lightS[i * 3], gg = lightS[i * 3 + 1], b = lightS[i * 3 + 2];
      for (let j = 0; j < ND; j++) { const a = recv[i * ND + j] * g[j]; if (a > 1e-4) { const c = LIGHTS[j].c; r += c[0] * a; gg += c[1] * a; b += c[2] * a; } }
      col[i * 3] = base[i * 3] * r + emit[i * 3] * g[2]; col[i * 3 + 1] = base[i * 3 + 1] * gg + emit[i * 3 + 1] * g[2]; col[i * 3 + 2] = base[i * 3 + 2] * b + emit[i * 3 + 2] * g[2];
    }
    flat.fill(0);
    // 벽 횃불: 은은한 보라 번짐 → 받침 → 불꽃(4장 번갈아) → 위로 날리는 보라 불티
    TORCHES.forEach(([tx, ty], j) => {
      const px = Math.round(tx * SC), py = Math.round(ty * SC), gj = g[j];
      glow(px, py - 4, 70 * (0.92 + 0.08 * gj), [0.42, 0.24, 0.8], 0.32 * gj);
      stamp(px - 6, py + 6, SCONCE.rows, SCONCE.pal, 2);
      stamp(px - 6, py - 14, FLAMES[Math.floor(t * 9 + j * 2) % 4], FLAME_PAL, 2);
      glow(px, py, 12, [0.75, 0.6, 1.0], 0.3 * gj);
      for (let e = 0; e < 5; e++) {
        const ph = (t * 0.6 + e / 5 + j * 0.37) % 1, ex = Math.round(px + Math.sin(t * 2.4 + e * 1.9 + j) * (2 + ph * 6)), ey = Math.round(py - 16 - ph * 34);
        set(ex, ey, mix([0.85, 0.7, 1], [0.3, 0.12, 0.5], ph), 0);
      }
    });
    glow(160.5 * SC, 129 * SC, 26, [0.4, 0.18, 0.75], 0.22 * g[2]); // 모루 룬 번짐
    // 모루 위 장비: gearArt 그림을 출력 픽셀에 item.s 배로. 검은 눕혀서(칼끝 왼쪽), 갑옷은 세워서. 장면 빛을 받고 반투명(빛 번짐)은 섞는다
    if (item) {
      const sword = item.kind === 'sword', s = item.s || 1, iw = sword ? item.h : item.w, ih = sword ? item.w : item.h;
      const ox = Math.round(160 * SC - iw * s / 2), oy = Math.round((sword ? 103 : 100) * SC - ih * s / 2);
      const L0 = litAt(160, 100, 90, g), gain = 1.0 / (0.35 + (L0[0] + L0[1] + L0[2]) / 3 * 0.65);
      for (let Y = Math.max(0, oy); Y < Math.min(H, oy + ih * s); Y++) for (let X = Math.max(0, ox); X < Math.min(W, ox + iw * s); X++) {
        const u = Math.floor((X - ox) / s), v = Math.floor((Y - oy) / s), k = ((sword ? (item.w - 1 - v) + u * item.w : v * item.w + u)) * 4, a = item.data[k + 3] / 255;
        if (a < 0.04) continue;
        const L = litAt(X / SC, Y / SC, 92, g), i = (Y * W + X) * 3, c = [0, 1, 2].map((q) => item.data[k + q] / 255 * (0.4 + 0.6 * L[q]) * gain);
        set(X, Y, [0, 1, 2].map((q) => col[i + q] * (1 - a) + c[q] * a), a > 0.5 ? 1 : flat[Y * W + X]);
      }
    }
    // 망치: 들린 각도 → 0.05초에 내려침 → 0.15초까지 되돌아옴
    const a = strikeAge < 0.05 ? A_REST + (A_HIT - A_REST) * (strikeAge / 0.05) ** 2
      : strikeAge < 0.15 ? A_HIT + (A_REST - A_HIT) * (1 - (1 - (strikeAge - 0.05) / 0.1) ** 2) : A_REST;
    const ca = Math.cos(a), sa = Math.sin(a), R = (HLEN + 12) * SC, PX = PIVOT[0] * SC, PY = PIVOT[1] * SC;
    for (let Y = Math.max(0, PY - R | 0); Y < Math.min(H, PY + R); Y++) for (let X = Math.max(0, PX - R | 0); X < Math.min(W, PX + R); X++) {
      const dx = (X + 0.5 - PX) / SC, dy = (Y + 0.5 - PY) / SC, lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca, part = hammerAt(lx, ly);
      if (!part) { if (hammerAt(lx, ly, D * 1.2)) mul(X, Y, [0.18, 0.16, 0.22]); continue; }
      let c;
      if (part === 'head') {
        const ex = Math.min(lx - (HLEN - 5), HLEN + 5 - lx), ey = 7.5 - Math.abs(ly);
        c = mix([0.26, 0.27, 0.31], [0.42, 0.43, 0.48], clamp((lx - (HLEN - 5)) / 10));
        if (ey < 1.4) c = ly < 0 ? [0.68, 0.69, 0.74] : [0.5, 0.51, 0.56];  // 때리는 면(아래)은 반짝, 반대쪽 면도 살짝
        if (ex < 0.8) c = mix(c, [0.1, 0.1, 0.13], 0.6);
        if (ey > 2.5 && ey < 3.1) c = mix(c, [0.15, 0.15, 0.18], 0.5);         // 머리 양끝 띠(단조 자국)
        if (Math.abs(ly) < 1.3 && lx < HLEN - 2.5) c = [0.22, 0.17, 0.14];  // 자루 끼운 쐐기
      } else c = ly < -0.6 ? [0.55, 0.36, 0.2] : ly > 0.9 ? [0.27, 0.16, 0.1] : [0.42, 0.27, 0.15];
      const L = litAt(X / SC, Y / SC, 95, g);
      set(X, Y, [c[0] * (0.35 + 0.8 * L[0]), c[1] * (0.35 + 0.8 * L[1]), c[2] * (0.35 + 0.8 * L[2])]);
    }
    // 타격 섬광 + 공기 중 떠다니는 보라 불씨
    if (flash > 0.02) glow(FORGE_STRIKE[0] * SC, FORGE_STRIKE[1] * SC, 70, [1, 0.68, 0.35], 0.8 * flash);
    EMBERS.forEach((e, i) => {
      const ph = (t * e.sp + e.ph) % 1, X = Math.round((e.x + Math.sin(t * 1.2 + i) * e.w) * SC), Y = Math.round((112 - ph * 100) * SC);
      if (X < 0 || Y < 0 || X >= W || Y >= H || flat[Y * W + X]) return;
      const c = mix([0.8, 0.6, 1], [0.35, 0.15, 0.6], ph), k = (ph > 0.8 ? (1 - ph) * 5 : 1) * 0.55, j = (Y * W + X) * 3;
      col[j] += c[0] * k; col[j + 1] += c[1] * k; col[j + 2] += c[2] * k;
    });
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const i = Y * W + X, o = i * 4, b = ((Y & 3) * 4 + (X & 3)) * 256;
      for (let k = 0; k < 3; k++) { const v = Math.min(255, Math.max(0, col[i * 3 + k] * 255 | 0)); out[o + k] = flat[i] ? FLUT[v] : LUT[b + v]; }
      out[o + 3] = 255;
    }
    return out;
  };
}
