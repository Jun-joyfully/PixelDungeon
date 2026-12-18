// 검 큰 그림 5종을 코드로 그리는 절차적 도트. 순수 함수라 Node 에서도 돈다.
// gearSprite(kind, grade) → { w, h, data: Uint8ClampedArray RGBA } (등급별 1회 생성 후 캐시). 갑옷은 PNG 만 (없으면 null)
// 일반·희귀·영웅·신화·보스(6)는 PNG 그림이 먼저 (loadGearArt). 코드 그림은 PNG 를 못 읽었을 때의 대체
// 검 56x256(드래곤 슬레이어 120 폭) 캔버스에 그린 뒤 여백을 잘라 냄. 모양은 함수, 명암은 법선·빛(오른쪽 위) → 6단 색.
import { hash, noise, clamp, mix } from './titleArt.js';
import { DRAGON_HEAD, DRAGON_HEAD_PAL } from './dragonHead.js';

const hx = (s) => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const COOL = [0.09, 0.05, 0.2], WARM = [1, 0.96, 0.84], WHITE = [1, 1, 1];
const rampCache = new Map();
// 6단: 0 깊은 그림자 … 3 기본 … 5 반짝. 그림자는 보랏빛, 밝은 쪽은 따뜻하게
function ramp(s) {
  const key = typeof s === 'string' ? s : s.map((v) => v.toFixed(3)).join();
  let r = rampCache.get(key); if (r) return r;
  const b = typeof s === 'string' ? hx(s) : s;
  r = [mix(mul(b, 0.2), COOL, 0.45), mix(mul(b, 0.4), COOL, 0.28), mix(mul(b, 0.66), COOL, 0.1), b, mix(b, WARM, 0.4), mix(b, WHITE, 0.8)];
  rampCache.set(key, r); return r;
}
const OUTLINE = hx('#0b0811');
const Lv = (() => { const v = [0.5, -0.62, 0.6], n = Math.hypot(...v); return v.map((a) => a / n); })();
const shade = (nx, ny) => { nx = clamp(nx, -0.98, 0.98); ny = clamp(ny, -0.98, 0.98); const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); return nx * Lv[0] + ny * Lv[1] + nz * Lv[2]; };
const lvlOf = (d) => d < 0.08 ? 0 : d < 0.32 ? 1 : d < 0.56 ? 2 : d < 0.77 ? 3 : d < 0.93 ? 4 : 5;
const L5 = (l) => clamp(Math.round(l), 0, 5);

// --- 격자 · 출력 ---
const grid = (w, h) => ({ w, h, c: new Array(w * h).fill(null) });
const at = (g, x, y) => (x < 0 || y < 0 || x >= g.w || y >= g.h) ? null : g.c[y * g.w + x];
const put = (g, x, y, cell) => { if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.c[y * g.w + x] = cell; };
function fill(g, fn) { for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const c = fn(x, y, at(g, x, y)); if (c) g.c[y * g.w + x] = c; } }

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function render(g, { glowR = 0, glowK = 0, sparkles = [] } = {}) {
  const { w, h } = g, out = new Float32Array(w * h * 4);
  const blend = (i, c, a) => { const ea = out[i * 4 + 3], na = a + ea * (1 - a); if (na <= 0) return; for (let k = 0; k < 3; k++) out[i * 4 + k] = (c[k] * a + out[i * 4 + k] * ea * (1 - a)) / na; out[i * 4 + 3] = na; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, cell = g.c[i];
    if (cell) {
      const line = !cell.noLine && N4.some(([dx, dy]) => { const n = at(g, x + dx, y + dy); return n && n.layer > cell.layer; });
      blend(i, line ? mix(OUTLINE, cell.rgb, 0.3) : cell.rgb, 1);
    } else if (N4.some(([dx, dy]) => at(g, x + dx, y + dy))) blend(i, OUTLINE, 1);
  }
  if (glowR) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (g.c[i]) continue;
    let best = 1e9, src = null;
    for (let dy = -glowR; dy <= glowR; dy++) for (let dx = -glowR; dx <= glowR; dx++) {
      const n = at(g, x + dx, y + dy); if (!n || !n.gc) continue;
      const d = dx * dx + dy * dy; if (d < best) { best = d; src = n; }
    }
    if (!src) continue;
    const f = 1 - Math.sqrt(best) / (glowR + 1); if (f <= 0) continue;
    const a = Math.round(f * f * glowK * 10) / 10; // 알파 10단 → 번짐도 도트처럼 계단
    if (a > 0) { if (out[i * 4 + 3] >= 1) continue; blend(i, f > 0.75 ? mix(src.gc, WHITE, 0.35) : src.gc, a); }
  }
  for (const [x, y, r, core, arm] of sparkles) { // 4갈래 별 + 짧은 대각선. r=0 이면 점
    const plot = (px, py, c, a) => { if (px >= 0 && py >= 0 && px < w && py < h && !g.c[py * w + px]) blend(py * w + px, c, a); };
    plot(x, y, core, 1);
    for (let k = 1; k <= r; k++) { const a = 1 - (k - 1) / (r + 0.5); for (const [dx, dy] of N4) plot(x + dx * k, y + dy * k, k === 1 ? mix(arm, WHITE, 0.5) : arm, a); }
    if (r >= 3) for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) plot(x + dx, y + dy, arm, 0.6);
  }
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h * 4; i++) data[i] = out[i] * 255;
  return { w, h, data };
}
// 보석: 둥근 법선 + 오른쪽 위 반짝 점 + 왼쪽 아래 안쪽 반사
function gemLvl(nx, ny) {
  if (Math.hypot(nx - 0.32, ny + 0.38) < 0.26) return 5;
  if (Math.hypot(nx + 0.3, ny - 0.42) < 0.2) return 4;
  return L5(lvlOf(shade(nx * 0.8, ny * 0.8)) - (Math.hypot(nx, ny) > 0.8 ? 1 : 0));
}
const gemCell = (col, nx, ny, layer, glow) => { const R = ramp(col); return { rgb: R[gemLvl(nx, ny)], layer, gc: glow ? R[4] : null }; };

// 반짝이 자리: 그림 둘레 빈 곳에 해시로 뿌림
function scatter(g, n, seed, y0, y1, colAt) {
  const sp = [];
  for (let k = 0, tries = 0; k < n && tries < 2000; tries++) {
    const x = 3 + Math.floor(hash(tries, 1, seed) * (g.w - 6)), y = y0 + Math.floor(hash(tries, 2, seed) * (y1 - y0));
    let near = false, close = false;
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) if (at(g, x + dx, y + dy)) { near = true; if (Math.abs(dx) <= 3 && Math.abs(dy) <= 3) close = true; }
    if (close || !near) continue;
    const r = k < 2 ? 4 : k % 3 === 0 ? 2 : 0; // 큰 별은 둘만, 나머지는 작은 별·점
    sp.push([x, y, r, WHITE, colAt(clamp((y - y0) / (y1 - y0)))]); k++;
  }
  return sp;
}

// ============ 검 ============ (세로, 칼끝 위)
const SW = 56, SH = 256;
function sword(s) {
  const g = grid(s.w || SW, SH), G = s.guard, SCX = (s.w || SW) / 2;
  const bladeRamp = (t) => ramp(s.bladeCol(Math.round(t * 10) / 10));
  const armC = (a) => G.y - G.curl * Math.pow(a, 2.2);
  fill(g, (x, y) => {
    const dx = x + 0.5 - SCX, yy = y + 0.5, adx = Math.abs(dx);
    if (s.hilt) { const h = s.hilt(dx, yy, adx, blade); if (h) return h; }               // 검마다 따로 그리는 손잡이(용머리·십자 가드)
    if (s.hilt) return blade(dx, yy);
    // 폼멜
    const pd = Math.hypot(dx, yy - s.pommel.y);
    if (s.pommel.gem && pd <= s.pommel.r * 0.55) return gemCell(s.pommel.gem, dx / (s.pommel.r * 0.55), (yy - s.pommel.y) / (s.pommel.r * 0.55), 5, s.glowR);
    if (pd <= s.pommel.r) return { rgb: ramp(s.pommel.col)[lvlOf(shade(dx / s.pommel.r, (yy - s.pommel.y) / s.pommel.r))], layer: 4 };
    if (s.pommel.tail && yy > s.pommel.y && adx <= (s.pommel.y + s.pommel.r + s.pommel.tail - yy) * 0.45) return { rgb: ramp(s.pommel.col)[dx > 0 ? 4 : 2], layer: 3.5 };
    // 가드: 가운데 보석 → 몸통(boss) → 끝 장식 → 뿔(spike) → 날개
    if (G.gemR && Math.hypot(dx, yy - G.y) <= G.gemR) return gemCell(G.gem, dx / G.gemR, (yy - G.y) / G.gemR, 5, s.glowR);
    const [bw, bh] = G.boss, bu = dx / bw, bv = (yy - G.y) / bh;
    if (bu * bu + bv * bv <= 1) { let l = lvlOf(shade(bu * 0.8, bv * 0.8)); if (Math.abs(Math.hypot(bu, bv) - 0.78) < 0.09) l = 1; return { rgb: ramp(G.bossCol || G.col)[L5(l)], layer: 4 }; }
    for (const sx of [-1, 1]) {
      const fx = sx * G.w, fy = armC(1), fd = Math.hypot(dx - fx, yy - fy);
      if (G.endR && fd <= G.endR) return G.endGem ? gemCell(G.endGem, (dx - fx) / G.endR, (yy - fy) / G.endR, 4.5, s.glowR) : { rgb: ramp(G.col)[lvlOf(shade((dx - fx) / G.endR, (yy - fy) / G.endR))], layer: 4.5 };
    }
    const a = adx / G.w;
    if (a <= 1) {
      const c = armC(a), th = G.th * (1 - 0.42 * a), v = (yy - c) / (th / 2);
      if (G.studR && Math.hypot(adx - G.w * 0.55, yy - armC(0.55)) <= G.studR) return gemCell(G.stud, (adx - G.w * 0.55) / G.studR * Math.sign(dx || 1), (yy - armC(0.55)) / G.studR, 4.2, s.glowR);
      if (Math.abs(v) <= 1) {
        let l = lvlOf(shade(Math.sign(dx) * 0.25 * a, v * 0.85));
        if (G.engrave && Math.abs(yy - c) < 0.55 && a > 0.2 && a < 0.85) l = 1;                     // 가운데 홈
        if (G.engrave && Math.abs(yy - c) < 0.55 && a > 0.2 && a < 0.85 && (Math.floor(adx) % 5 === 0)) l = 4; // 홈 속 금 점
        return { rgb: ramp(G.col)[L5(l)], layer: 3, gc: G.glowArm ? ramp(G.col)[4] : null };
      }
      for (let k = 1; k <= (G.spikes || 0); k++) { // 날개 위로 솟은 가시
        const sxp = G.w * (0.3 + 0.62 * k / (G.spikes + 0.4)), top = armC(sxp / G.w) - G.th * (1 - 0.42 * sxp / G.w) / 2, hgt = G.spikeH * (1 - 0.15 * k);
        const u = (adx - sxp) / 3.2, vv = (top - yy) / hgt;
        if (vv >= 0 && vv <= 1 && Math.abs(u + vv * 0.9) <= 1 - vv) return { rgb: ramp(G.col)[u + vv * 0.9 > 0 ? (dx > 0 ? 4 : 2) : (dx > 0 ? 3 : 1)], layer: 2.8 };
      }
    }
    // 칼날 밑 고리(collar)
    if (s.collar && yy >= s.base - s.collar.h && yy <= s.base + 0.5 && adx <= s.hw(s.base - s.top, 0) + 2) {
      if (s.collar.gem && Math.hypot(dx, yy - (s.base - s.collar.h / 2)) <= s.collar.h * 0.38) return gemCell(s.collar.gem, dx / (s.collar.h * 0.38), (yy - (s.base - s.collar.h / 2)) / (s.collar.h * 0.38), 2.5, s.glowR);
      return { rgb: ramp(s.collar.col)[lvlOf(shade(dx / (s.hw(s.base - s.top, 0) + 3), ((yy - s.base + s.collar.h / 2) / s.collar.h) * 1.4))], layer: 2.2 };
    }
    // 손잡이: 원기둥 + 엇갈려 감은 끈, 위아래 금속 고리
    if (yy > G.y && yy < s.pommel.y && adx <= s.grip.w) {
      const ring = yy < G.y + G.th / 2 + 2.5 || yy > s.pommel.y - s.pommel.r - 1.5;
      let l = lvlOf(shade(dx / (s.grip.w + 0.8), 0));
      if (ring) return { rgb: ramp(s.grip.ring || G.col)[L5(l + (yy % 2 < 1 ? 1 : 0))], layer: 2.4 };
      const p = ((yy + (dx > 0 ? -dx : dx) * 0.9) % 5 + 5) % 5;
      const seam = p < 1.3;
      return { rgb: ramp(seam ? s.grip.seam : s.grip.col)[L5(seam ? l + 1 : p > 3.6 ? l - 1 : l)], layer: 2 };
    }
    return blade(dx, yy);
  });
  // 칼날: s.off(t) 로 휘고, s.hwL 이 있으면 왼쪽(등) 폭을 따로
  function blade(dx0, yy) {
    if (yy >= s.top && yy <= s.base) {
      const sd = yy - s.top, t = (s.base - yy) / (s.base - s.top), dx = dx0 - (s.off ? s.off(t) : 0), adx = Math.abs(dx);
      const hw = dx < 0 && s.hwL ? s.hwL(sd, t) : s.hw(sd, t);
      if (adx > hw) return null;
      const R = bladeRamp(t), inE = hw - adx;
      let l, m = 'B';
      if (inE < 1.2) l = dx > 0 ? 5 : 4;
      else if (inE < 3.4 && hw > 5) l = dx > 0 ? 4 : 2;                       // 날 세운 면
      else if (s.fw && adx < s.fw && t < s.fullerEnd) { m = 'F'; l = dx < -s.fw * 0.3 ? 3 : dx > s.fw * 0.3 ? 1 : 2; }
      else l = dx > 0 ? 3 : 2;
      const st = ((sd + dx * 0.7) % 46 + 46) % 46;                          // 비스듬한 반사 줄
      if (m === 'B' && inE >= 1.2 && st < 2.4) l = Math.min(5, l + 1);
      const cell = { rgb: null, layer: 1, gc: s.bladeGlow ? s.glowCol(t) : null, m, l, t };
      s.bladeFx?.(cell, { dx, adx, sd, t, hw, inE, yy, R });
      cell.rgb ||= (cell.R || R)[L5(cell.l)];
      return cell;
    }
    return null;
  }
  const sp = s.sparkles ? scatter(g, s.sparkles, s.seed, s.top - 6, s.base + 10, s.sparkCol) : [];
  return render(g, { glowR: s.glowR || 0, glowK: s.glowK || 0, sparkles: sp });
}
const taper = (sd, tip, hw, pw = 0.8) => sd < tip ? hw * Math.pow(sd / tip, pw) : hw;
// 홈 속 룬: 칸마다 해시로 3x5 무늬
const rune = (dx, sd, seed, every = 12) => {
  const k = Math.floor(sd / every), v = Math.floor(sd - k * every) - 3, u = Math.round(dx + 1);
  if (v < 0 || v > 4 || u < 0 || u > 2) return false;
  return hash(k * 7 + u, v, seed) < 0.55 || u === 1 && (v === 0 || v === 4);
};

const GOLD = '#b0802c';
// 발광은 홈·날 끝에만: 날 몸은 금속 그대로 두고 가장자리 한 줄과 홈에 빛 색을 싣는다
const glowEdges = (c, inE, t, col) => {
  c.gc = null;
  if (inE < 1.2) { c.R = ramp(col(t)); c.l = 4; c.gc = col(t); }
  else if (c.m === 'F') { c.R = ramp(col(t)); c.l = 5; c.gc = col(t); }
};
// 드래곤 슬레이어: 용 송곳니 같은 대검(밑동 넓고 칼끝까지 곧게 좁아짐, 살짝 휨, 등에 이빨 톱니), 보스 용의 입 벌린 머리가 날을 문 손잡이
function dragonSlayer() {
    // 손잡이 용머리: 게임 보스 용 스프라이트의 입 벌린 머리(dragonHead.js, 입이 위). 날 밑동이 입 속으로 들어가고 두 턱이 날을 문다.
    const SC = (col, l, layer, gc) => ({ rgb: ramp(col)[L5(l)], layer, gc });
    // 데이터 그림은 입이 왼쪽 위를 본다 → 입 자리(MX,MY)를 축으로 시계 방향 TH 더 돌려 입이 칼끝(위)을 보게 하고,
    // 입 자리를 칼 중심·날 밑동(MY0)에 맞춘다. K 배 확대.
    const HGX = 11, HGY = 19, PHI = 40 * Math.PI / 180, A0 = Math.atan2(8 - HGY, 2 - HGX);
    // 두 턱 사이 가운데 선(이등분선)이 위를 보게 돌리고, 그 선 위 입 속 한 점을 칼 중심에
    const BIS = A0 - PHI / 2, K = 1.5, YH = 205;
    const TH = -Math.PI / 2 - BIS;
    const XOFF = -2, MX = HGX + Math.cos(BIS) * 6, MY = HGY + Math.sin(BIS) * 6, MY0 = 194;
    const at = (sx, sy) => { const r = DRAGON_HEAD[Math.floor(sy)], ch = r && r[Math.floor(sx)]; return ch && ch !== '.' ? hx(DRAGON_HEAD_PAL[ch]) : null; };
    // 입 틈은 (2,8)→경첩(11,19) 대각선. 그 왼쪽 아래가 아래턱. 아래턱을 경첩 기준 반시계로 PHI 만큼 벌림
    const lowerJaw = (sx, sy) => 11 * (sx - 2) - 9 * (sy - 8) < -4 && sx <= 12 && sy <= 23;
    const headAt = (dx, yy) => {
      const px = (dx - XOFF) / K, py = (yy - MY0) / K, sx = MX + Math.cos(TH) * px + Math.sin(TH) * py, sy = MY - Math.sin(TH) * px + Math.cos(TH) * py;
      if (!lowerJaw(sx, sy)) { const c = at(sx, sy); if (c) return c; }
      const ux = sx - HGX, uy = sy - HGY, lx = HGX + Math.cos(PHI) * ux - Math.sin(PHI) * uy, ly = HGY + Math.sin(PHI) * ux + Math.cos(PHI) * uy;
      if (lowerJaw(lx, ly)) { const c = at(lx, ly); if (c) return c; }
      const r = Math.hypot(ux, uy), ang = Math.atan2(uy, ux), da = Math.atan2(Math.sin(ang - A0), Math.cos(ang - A0));
      if (r < 14.5 && da < 0.05 && da > -PHI - 0.05) return mix(hx('#5a0e14'), hx('#1e0408'), clamp(r / 14));   // 벌린 입 속
      return null;
    };
    // 두 턱 안쪽 선(경첩에서 ±PHI/2) 사이에 날이 꼭 맞게 — 턱 끝 위로는 원래 폭으로 벌어짐
    // XOFF·+3.5: 그려진 입 틈을 재어 맞춘 보정(턱 안쪽 선이 경첩 직선과 조금 어긋나 있음)
    const TOP = 4, HINGE_Y = MY0 + 6 * K + 3.5, JAW = Math.hypot(9, 11) * K, TIP_Y = HINGE_Y - JAW * Math.cos(PHI / 2);
    const mouthCap = (sd) => { const yy = TOP + sd; return (HINGE_Y - yy) * Math.tan(PHI / 2) - 0.6 + Math.max(0, TIP_Y - yy) * 1.3; };
    const hw0 = (sd, t) => 13 * Math.pow(1 - t, 0.42) + 0.3;
    const hw = (sd, t) => Math.min(hw0(sd, t), mouthCap(sd));
    return sword({
      w: 120, top: TOP, base: HINGE_Y - 2, fw: 0, seed: 4, glowR: 5, glowK: 0.5,
      hw, hwL: (sd, t) => Math.min(hw0(sd, t) + (t < 0.45 ? 3 * (1 - (sd % 9) / 9) : 0), mouthCap(sd)),
      off: (t) => -2.5 * t * t,
      bladeCol: (t) => mix(hx('#34282c'), hx('#4a3230'), t),
      bladeFx(c, { dx, adx, yy, inE, t }) {
        c.gc = null;
        if (adx < 1.2 && inE > 3) { c.l = dx > 0 ? 3 : 1; return; }               // 가운데 등뼈
        if (inE < 3) return;
        const n = noise(dx * 0.25 + 3, yy * 0.06, 41), rid = Math.abs(n - 0.5);
        if (rid < 0.018 + 0.012 * (1 - t)) { c.R = ramp(rid < 0.009 ? '#ffc860' : '#e8641e'); c.l = 3; c.gc = hx('#e8501a'); }
        else if (rid < 0.04) c.l = Math.max(0, c.l - 1);                         // 균열 둘레 그을음
      },
      hilt(dx, yy, adx, blade) {
        const c = headAt(dx, yy);
        if (c) {
          const mouth = c[0] > c[1] * 2 && c[0] > 0.1 && yy < YH + 2;            // 붉은 입 속은 날 뒤로
          if (mouth) { const b = blade(dx, yy); if (b) return b; }
          return { rgb: c, layer: 5 };
        }
        // 손잡이: 비늘 감김
        if (yy > YH && yy < 242 && adx <= 3.8) {
          const l = lvlOf(shade(dx / 4.6, 0)), sc = ((yy + (Math.floor(yy / 3) % 2 ? 1.5 : 0) + dx) % 3 + 3) % 3;
          return SC(sc < 0.9 ? '#1e1012' : '#4a2a26', sc < 0.9 ? 1 : l, 2);
        }
        // 폼멜: 용 발톱 셋이 붉은 구슬을 쥠
        const pd = Math.hypot(dx, yy - 247.5);
        if (pd <= 4.4) return gemCell('#c42a1e', dx / 4.4, (yy - 247.5) / 4.4, 5, true);
        if (pd <= 6.6) {
          const ang = Math.atan2(yy - 247.5, dx);
          for (const a0 of [-2.3, -0.84, 1.57]) { let da = ang - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < 0.42 * (1 - (pd - 4.4) / 3)) return SC('#3a2a2a', da > 0 ? 3 : 1, 6); }
        }
        if (yy >= 241 && yy < 244 && adx <= 4.5) return SC('#3a2a2a', lvlOf(shade(dx / 5, -0.3)), 2.5);
        return null;
      },
      sparkles: 4, sparkCol: () => hx('#ff8a30'),
    });
}
const SWORDS = {
  // 철 단검: 곧고 좁은 쇠날, 작은 가드, 가죽 손잡이
  1: () => sword({
    top: 92, base: 182, fw: 1.3, fullerEnd: 0.8, seed: 1,
    hw: (sd) => taper(sd, 18, 5.4, 0.8),
    bladeCol: () => hx('#959ca6'),
    bladeFx(c, { sd, adx, inE, t }) { if (inE >= 1.2 && hash(Math.floor(sd / 2), adx > 3 ? 1 : 0, 11) < 0.08 && t < 0.8) c.l = Math.max(0, c.l - 1); }, // 오래 쓴 흠
    guard: { y: 185, w: 12, th: 4.5, curl: -2, endR: 2.4, boss: [4, 3.6], col: '#5e5a62' },
    grip: { w: 2.6, col: '#6a4228', seam: '#34200f', ring: '#5e5a62' },
    pommel: { y: 214, r: 4, col: '#5e5a62' },
  }),
  // 백은 기사의 롱소드: 길고 곧은 은백 날, 홈 속 옅은 푸른 룬, 아래로 굽은 가드
  2: () => sword({
    top: 10, base: 194, fw: 1.4, fullerEnd: 0.85, seed: 2, glowR: 4, glowK: 0.4,
    hw: (sd) => taper(sd, 28, 5, 0.85),
    bladeCol: () => hx('#c2cad6'),
    bladeFx(c, { dx, sd }) { c.gc = null; if (c.m === 'F' && rune(dx, sd, 21, 16)) { c.R = ramp('#8cbcf0'); c.l = 4; c.gc = hx('#8cbcf0'); } },
    collar: { h: 4, col: '#9aa4b4' },
    guard: { y: 198, w: 19, th: 5, curl: -4, endR: 2.6, boss: [4.6, 4.8], gemR: 2.8, gem: '#3a64c8', col: '#9aa4b4', engrave: true },
    grip: { w: 2.8, col: '#2a3458', seam: '#8a94a8', ring: '#9aa4b4' },
    pommel: { y: 238, r: 4.8, col: '#9aa4b4', gem: '#3a64c8', tail: 2 },
    sparkles: 2, sparkCol: () => hx('#a8ccf0'),
  }),
  // 루미너스 플랑베르주: 물결 칼날, 날 끝과 홈에 보라→분홍 빛, 초승달 가드
  3: () => sword({
    top: 8, base: 192, fw: 1.4, fullerEnd: 0.9, seed: 3, glowR: 6, glowK: 0.5,
    hw: (sd) => taper(sd, 26, 5.2, 0.85) + (sd > 28 ? 1.3 * Math.sin(sd * Math.PI / 9) : 0),
    bladeCol: () => hx('#8e88a8'),
    bladeFx(c, { inE, t }) { glowEdges(c, inE, t, (t) => mix(hx('#9a72ff'), hx('#ff78d4'), t)); },
    collar: { h: 4, col: GOLD },
    guard: { y: 197, w: 18, th: 4.6, curl: 7, endR: 2.4, boss: [5, 5.4], bossCol: GOLD, gemR: 3, gem: '#d83aa8', col: '#5a4478', engrave: true },
    grip: { w: 2.8, col: '#2e1c48', seam: GOLD, ring: GOLD },
    pommel: { y: 238, r: 4.8, col: GOLD, gem: '#d83aa8', tail: 2 },
    sparkles: 5, sparkCol: (t) => mix(hx('#c8a0ff'), hx('#ff9ae0'), t),
  }),
  4: dragonSlayer,
  // 창공의 엑스칼리버: 곧은 양날 롱소드, 금 홈 줄, 끝이 세 잎으로 벌어진 금 십자 가드와 메달, 짙은 가죽 손잡이, 금 폼멜
  // 칼날 면 전체에 시안(가드 쪽)→마젠타(칼끝) 빛이 실림
  5: () => {
    const GY = 196, GC = (t) => mix(hx('#36e0ff'), hx('#ff52d2'), Math.round(t * 8) / 8);
    const SC = (col, l, layer) => ({ rgb: ramp(col)[L5(l)], layer });
    return sword({
      top: 4, base: 194, fw: 1.3, fullerEnd: 0.9, seed: 5, glowR: 6, glowK: 0.55,
      hw: (sd) => taper(sd, 24, 6.2, 0.9),
      bladeCol: () => hx('#c6d0de'),
      bladeFx(c, { inE, t, R }) {
        const gc = GC(t), GR = ramp(gc); c.gc = gc;
        if (c.m === 'F') { c.rgb = ramp(GOLD)[L5(c.l + 1)]; return; }               // 금 홈 줄
        c.rgb = mix(R[L5(c.l)], GR[L5(c.l)], inE < 1.2 ? 0.9 : inE < 3.4 ? 0.7 : 0.5);
      },
      hilt(dx, yy, adx) {
        // 가운데 메달: 금 돔, 새김 고리, 가운데 보석
        const md = Math.hypot(dx, yy - GY);
        if (md <= 2.4) return gemCell('#20c8e8', dx / 2.4, (yy - GY) / 2.4, 6, true);
        if (md <= 6.6) { let l = lvlOf(shade(dx / 7, (yy - GY) / 7)); if (Math.abs(md - 4.6) < 0.5) l = 1; if (Math.abs(md - 4.6) < 0.5 && Math.floor(Math.atan2(yy - GY, dx) * 4) % 2 === 0) l = 4; return SC(GOLD, l, 5); }
        // 십자 팔: 끝으로 갈수록 살짝 굵어지고 끝은 세 잎
        for (const [lx, ly] of [[20.8, 0], [18.6, -3.6], [18.6, 3.6]]) { const d = Math.hypot(adx - lx, yy - GY - ly); if (d <= 2.5) return SC(GOLD, lvlOf(shade((adx - lx) / 2.5 * Math.sign(dx || 1), (yy - GY - ly) / 2.5)), 4.5); }
        if (adx <= 19) { const a = adx / 19, th = 2.2 + 1.4 * a * a * a, v = (yy - GY) / th; if (Math.abs(v) <= 1) { let l = lvlOf(shade(0.1 * Math.sign(dx), v * 0.85)); if (Math.abs(yy - GY) < 0.5 && a > 0.4 && a < 0.8) l = 1; return SC(GOLD, l, 4); } }
        // 칼날 밑을 덮는 작은 금 혀(langet)
        if (yy > GY - 11 && yy < GY - 4 && adx <= 3.4 * Math.min(1, (yy - (GY - 12)) / 3)) return SC(GOLD, dx > 0 ? 4 : 2, 3);
        // 손잡이: 짙은 가죽 + 위아래 금 고리
        if (yy > GY + 4 && yy < 231 && adx <= 3) {
          const l = lvlOf(shade(dx / 3.8, 0));
          if (yy < GY + 6.5 || yy > 228.5) return SC(GOLD, l + 1, 2.5);
          const p = ((yy + (dx > 0 ? -dx : dx) * 0.9) % 4.5 + 4.5) % 4.5;
          return SC('#3a2618', p < 1.1 ? l - 1 : l, 2);
        }
        // 폼멜: 금 구슬 + 꼭지
        const pd = Math.hypot(dx, yy - 235);
        if (pd <= 4.6) { let l = lvlOf(shade(dx / 4.6, (yy - 235) / 4.6)); if (Math.abs(pd - 3.2) < 0.45) l -= 1; return SC(GOLD, l, 4); }
        if (Math.hypot(dx, yy - 240.6) <= 1.8) return SC(GOLD, dx > 0 ? 4 : 2, 4);
        return null;
      },
      sparkles: 6, sparkCol: (t) => mix(hx('#7ef0ff'), hx('#ff8ae0'), t),
    });
  },
};

const cache = {};
const RANK = { '일반': 1, '희귀': 2, '영웅': 3, '전설': 4, '신화': 5, '보스': 6 };
// 빈 여백을 잘라 낸 그림 { w, h, data }. 이름(등급)별 1회 생성 후 캐시
// PNG 그림(loadGearArt 로 미리 읽음)이 있으면 그것을 쓰고, 없으면 위의 코드 그림. 6 = 보스 유물 무기(PNG 전용)
export function gearSprite(kind, grade) {
  const r = RANK[grade]; if (!r) return null;
  if (kind === 'armor') return ARMOR_PNG[r] || null; // 갑옷은 PNG 전용 (없으면 core.js 의 32x32 아이콘)
  if (kind !== 'sword') return null;
  if (PNG[r]) return PNG[r];
  if (!SWORDS[r]) return null;
  return cache[kind + r] ||= crop(SWORDS[r]());
}

// --- PNG 검 그림 (Ludo.ai 원본 → artwork/gear/, 1칸=1픽셀로 줄인 것 → public/assets/gear/) ---
// 전설(4)은 PNG 없이 코드 그림(용이 칼날을 무는 드래곤 슬레이어)을 그대로 쓴다.
const PNG_RANKS = [1, 2, 3, 5, 6];
const PNG = {};
// 갑옷 PNG (Ludo.ai, armor_ref 그림체 → 1칸=1픽셀, 약 26x26). 1~5 = 일반~신화
const ARMOR_RANKS = [1, 2, 3, 4, 5];
const ARMOR_PNG = {};
// main.jsx 가 첫 화면을 그리기 전에 await. 실패한 그림은 조용히 건너뛰어 코드 그림으로 돌아간다. Node 에서는 아무것도 안 함
export async function loadGearArt() {
  if (typeof Image === 'undefined' || typeof document === 'undefined') return;
  const read = async (url) => {
    const img = new Image(); img.src = url; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0);
    return crop({ w: img.width, h: img.height, data: ctx.getImageData(0, 0, img.width, img.height).data });
  };
  await Promise.all([
    ...PNG_RANKS.map(async (r) => {
      try { PNG[r] = await read(`assets/gear/sword_${r}.png`); } catch (e) { console.warn('[gearArt] 검 그림을 못 읽어 코드 그림을 씁니다:', r, e); }
    }),
    ...ARMOR_RANKS.map(async (r) => {
      try { ARMOR_PNG[r] = await read(`assets/gear/armor_${r}.png`); } catch (e) { console.warn('[gearArt] 갑옷 그림을 못 읽어 기존 아이콘을 씁니다:', r, e); }
    }),
  ]);
}
function crop({ w, h, data }) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const W = x1 - x0 + 1, H = y1 - y0 + 1, out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) out.set(data.subarray(((y + y0) * w + x0) * 4, ((y + y0) * w + x0 + W) * 4), y * W * 4);
  return { w: W, h: H, data: out };
}
