// artwork/hero/hero.unified-source.png 로 public/assets/hero_atlas.{png,json} 을 만든다.
// 사용법: node scripts/build-hero.js
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync, deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

// shortcut: 8비트 RGB/RGBA 비인터레이스 PNG만 지원, 우리 아트 파일엔 충분함. 다른 형식이 들어오면 확장할 것.
export function readPng(buf) {
  let pos = 8, w, h, type, idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), tag = buf.toString('latin1', pos + 4, pos + 8), d = buf.subarray(pos + 8, pos + 8 + len);
    if (tag === 'IHDR') {
      w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9];
      if (d[8] !== 8 || (type !== 2 && type !== 6) || d[12]) throw Error('Unsupported PNG format');
    } else if (tag === 'IDAT') idat.push(d);
    pos += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3, stride = w * bpp, raw = inflateSync(Buffer.concat(idat));
  const px = Buffer.alloc(stride * h), out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? px[row + i - bpp] : 0, b = y ? px[row + i - stride] : 0, c = i >= bpp && y ? px[row + i - stride - bpp] : 0;
      let p = raw[src + i];
      if (f === 1) p += a; else if (f === 2) p += b; else if (f === 3) p += (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[row + i] = p;
    }
  }
  for (let i = 0, j = 0; i < w * h; i++, j += bpp) { out.set(px.subarray(j, j + 3), i * 4); out[i * 4 + 3] = bpp === 4 ? px[j + 3] : 255; }
  return { width: w, height: h, data: out };
}

const crcTable = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function chunk(tag, data) {
  const b = Buffer.alloc(12 + data.length);
  b.writeUInt32BE(data.length, 0); b.write(tag, 4, 'latin1'); data.copy(b, 8);
  b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length);
  return b;
}
export function writePng({ width, height, data }) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const blank = (width, height) => ({ width, height, data: new Uint8Array(width * height * 4) });
const alpha = (img, x, y) => img.data[(y * img.width + x) * 4 + 3];
function crop(img, x0, y0, w, h) {
  const o = blank(w, h);
  for (let y = 0; y < h; y++) o.data.set(img.data.subarray(((y0 + y) * img.width + x0) * 4, ((y0 + y) * img.width + x0 + w) * 4), y * w * 4);
  return o;
}
// 최근접 보간. Aseprite 기본 Image:resize 와 같음.
function resize(img, w, h) {
  const o = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = (Math.floor(y * img.height / h) * img.width + Math.floor(x * img.width / w)) * 4;
    o.data.set(img.data.subarray(s, s + 4), (y * w + x) * 4);
  }
  return o;
}
function draw(dst, src, ox, oy) {
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
    const s = (y * src.width + x) * 4, dx = ox + x, dy = oy + y;
    if (src.data[s + 3] && dx >= 0 && dy >= 0 && dx < dst.width && dy < dst.height) dst.data.set(src.data.subarray(s, s + 4), ((oy + y) * dst.width + ox + x) * 4);
  }
}
function bounds(img) {
  let x0 = img.width, y0 = img.height, x1 = -1, y1 = -1;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (alpha(img, x, y) > 96) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
}

function build() {
  const unified = readPng(readFileSync(root + 'artwork/hero/hero.unified-source.png'));
  const CW = 87, CH = 93, AW = 696, AH = 744;
  const anims = ['idle', 'walk', 'run', 'attack', 'guard', 'hit', 'death', 'skill'];
  const layers = ['body', 'clothes', 'equipment', 'sword', 'head', 'eyes', 'effects'];
  const gw = unified.width / 8, gh = unified.height / 8;
  const piece = (row, col) => {
    const x0 = Math.floor(col * gw), y0 = Math.floor(row * gh);
    return crop(unified, x0, y0, Math.floor((col + 1) * gw) - x0, Math.floor((row + 1) * gh) - y0);
  };
  // 원본 시트 하나와 균일 스케일 하나로 모든 동작에서 캐릭터 디자인을 똑같이 유지한다.
  let standingHeight = 0, maxWidth = 0;
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const [l, t, r, b] = bounds(piece(row, col));
    maxWidth = Math.max(maxWidth, r - l + 1);
    if (row === 0) standingHeight += (b - t + 1) / 8;
  }
  const scale = Math.min(80 / standingHeight, 83 / maxWidth);
  const atlas = blank(AW, AH), stats = {};
  for (let row = 0; row < 8; row++) {
    const frames = stats[anims[row] + '_right'] = [];
    for (let col = 0; col < 8; col++) {
      const p = piece(row, col), [l, t, r, b] = bounds(p), c = crop(p, l, t, r - l + 1, b - t + 1);
      const w = Math.max(1, Math.floor(c.width * scale + 0.5)), h = Math.max(1, Math.floor(c.height * scale + 0.5));
      const cell = blank(CW, CH);
      draw(cell, resize(c, w, h), Math.floor((CW - w) / 2), 91 - h);
      draw(atlas, cell, col * CW, row * CH);
      frames.push([col * CW, row * CH, CW, CH]);
    }
  }
  writeFileSync(root + 'public/assets/hero_atlas.png', writePng(atlas));
  writeFileSync(root + 'public/assets/hero_atlas.json', JSON.stringify({ cellW: CW, cellH: CH, width: AW, height: AH, anims: stats, layers }));
  console.log(`Built 64 frames; ${AW}x${AH}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) build();
