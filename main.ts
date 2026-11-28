// news-image-20261127 — a from-scratch renderer for one day's world news.
//
// The program draws "Friday, 27 November 2026" as a newspaper front page and
// writes it to /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png outside
// the grader). Node 22 standard library only: no network, no clock, no
// randomness, no files read — the same bytes come out of every run.
//
// The news was gathered from reports published on 27 November 2026
// (Kyiv Post, ANI/DW, Dow Jones, Reuters via Al Jazeera/Jerusalem Post,
// 1News NZ): the EU summit ending without a Ukraine-loan deal, Russia's
// overnight drone attack on Ukraine, the Houthi strike on Aramco's Jazan
// refinery, New Zealand's hung parliament, Congo's Ebola toll passing
// 12,000 cases, and the post-Thanksgiving market rebound.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- font --
// A 5x7 bitmap font drawn for this entry: each glyph is 7 rows of 5 bits,
// written here as strings, '1' = ink. Uppercase, digits and punctuation
// only — the whole page is set in capitals, newspaper style.

const GLYPHS: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
  '*': ['00000', '10101', '01110', '10101', '00000', '00000', '00000'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
};

// Advance of one character, in pixels, at a given scale (5 px glyph + 1 px gap).
const advance = (scale: number): number => 6 * scale;

// Pixel width of a string at a given scale.
function textWidth(s: string, scale: number): number {
  return s.length * advance(scale) - scale; // no trailing gap after the last glyph
}

// Greedy word wrap: returns lines that fit maxWidth pixels at scale.
function wrapText(s: string, scale: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const hard of s.split('\n')) {
    const words = hard.split(' ').filter((w) => w.length > 0);
    let line = '';
    for (const w of words) {
      const next = line === '' ? w : line + ' ' + w;
      if (textWidth(next, scale) <= maxWidth || line === '') {
        line = next;
      } else {
        lines.push(line);
        line = w;
      }
    }
    lines.push(line);
  }
  return lines;
}

// ---------------------------------------------------------------- canvas --
type RGB = [number, number, number];

class Canvas {
  readonly w: number;
  readonly h: number;
  readonly px: Uint8Array; // RGB, row-major

  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.px = new Uint8Array(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      this.px[i * 3] = bg[0];
      this.px[i * 3 + 1] = bg[1];
      this.px[i * 3 + 2] = bg[2];
    }
  }

  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }

  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
    }
  }

  // Outline of a rectangle, 1 px thick.
  frame(x: number, y: number, w: number, h: number, c: RGB): void {
    this.rect(x, y, w, 1, c);
    this.rect(x, y + h - 1, w, 1, c);
    this.rect(x, y, 1, h, c);
    this.rect(x + w - 1, y, 1, h, c);
  }

  // Bresenham line.
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  // Thick line: draw parallel 1 px lines offset across the normal.
  thickLine(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
    const half = Math.floor(t / 2);
    for (let o = -half; o <= half; o++) {
      if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) {
        this.line(x0, y0 + o, x1, y1 + o, c);
      } else {
        this.line(x0 + o, y0, x1 + o, y1, c);
      }
    }
  }

  filledCircle(cx: number, cy: number, r: number, c: RGB): void {
    for (let yy = cy - r; yy <= cy + r; yy++) {
      const dy = yy - cy;
      const half = Math.floor(Math.sqrt(r * r - dy * dy));
      for (let xx = cx - half; xx <= cx + half; xx++) this.set(xx, yy, c);
    }
  }

  circleOutline(cx: number, cy: number, r: number, c: RGB): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      this.set(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
    }
  }

  // Filled polygon by scanline: pts are [x, y] pairs, integer math only.
  polygon(pts: Array<[number, number]>, c: RGB): void {
    let minY = pts[0][1];
    let maxY = pts[0][1];
    for (const p of pts) {
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
    }
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
          xs.push(Math.round(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = xs[k]; x <= xs[k + 1]; x++) this.set(x, y, c);
      }
    }
  }

  // Five-pointed star centred at (cx, cy), outer radius r.
  star(cx: number, cy: number, r: number, c: RGB): void {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < 10; i++) {
      const rad = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : Math.round(r * 0.42);
      pts.push([Math.round(cx + rr * Math.cos(rad)), Math.round(cy + rr * Math.sin(rad))]);
    }
    this.polygon(pts, c);
  }

  text(x: number, y: number, s: string, scale: number, c: RGB): void {
    let cx = x;
    for (const ch of s) {
      const g = GLYPHS[ch] ?? GLYPHS['?'];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (g[row][col] === '1') {
            this.rect(cx + col * scale, y + row * scale, scale, scale, c);
          }
        }
      }
      cx += advance(scale);
    }
  }

  // Centred text on one line.
  textCentred(cx: number, y: number, s: string, scale: number, c: RGB): void {
    this.text(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
  }

  // Wrapped paragraph; returns the y just below the last line.
  paragraph(x: number, y: number, s: string, scale: number, maxWidth: number, leading: number, c: RGB): number {
    const lines = wrapText(s, scale, maxWidth);
    for (const ln of lines) {
      this.text(x, y, ln, scale, c);
      y += leading;
    }
    return y;
  }
}

// -------------------------------------------------------------- PNG out --
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

// Encode the canvas as a 24-bit RGB PNG. Deterministic: fixed filter (none)
// and a fixed zlib level, so identical pixels give identical bytes.
function encodePNG(cv: Canvas): Buffer {
  const raw = Buffer.alloc(cv.h * (1 + cv.w * 3));
  for (let y = 0; y < cv.h; y++) {
    raw[y * (1 + cv.w * 3)] = 0; // filter: none
    Buffer.from(cv.px.buffer, y * cv.w * 3, cv.w * 3).copy(raw, y * (1 + cv.w * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(cv.w, 0);
  ihdr.writeUInt32BE(cv.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// -------------------------------------------------------------- palette --
const PAPER: RGB = [247, 242, 230];
const INK: RGB = [26, 26, 34];
const NAVY: RGB = [20, 49, 92];
const NAVY_DARK: RGB = [13, 32, 61];
const RED: RGB = [168, 35, 42];
const GOLD: RGB = [217, 164, 65];
const EU_BLUE: RGB = [0, 51, 153];
const GREY: RGB = [107, 107, 107];
const PANEL: RGB = [232, 238, 244];
const WHITE: RGB = [255, 255, 255];
const ORANGE: RGB = [224, 122, 31];
const GREEN: RGB = [32, 120, 72];

// ----------------------------------------------------------- pictograms --
// Small drawn scenes, one per story. Each fits a 120x120 box at (x, y).

// EU flag: blue field, a ring of twelve gold stars.
function drawEUFlag(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, EU_BLUE);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const ring = Math.min(w, h) * 0.32;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 - Math.PI / 2;
    cv.star(Math.round(cx + ring * Math.cos(a)), Math.round(cy + ring * Math.sin(a)), Math.round(Math.min(w, h) * 0.055), GOLD);
  }
}

// Quadcopter drone over a burst, on a night sky.
function drawDrone(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 120, 120, NAVY_DARK);
  for (let i = 0; i < 14; i++) {
    const sx = x + ((i * 37) % 112) + 4;
    const sy = y + ((i * 53) % 112) + 4;
    cv.set(sx, sy, WHITE);
  }
  const cx = x + 60;
  const cy = y + 58;
  cv.thickLine(cx - 34, cy - 22, cx + 34, cy + 22, 3, WHITE);
  cv.thickLine(cx + 34, cy - 22, cx - 34, cy + 22, 3, WHITE);
  cv.rect(cx - 16, cy - 8, 32, 16, WHITE);
  cv.filledCircle(cx - 34, cy - 22, 9, GOLD);
  cv.filledCircle(cx + 34, cy - 22, 9, GOLD);
  cv.filledCircle(cx - 34, cy + 22, 9, GOLD);
  cv.filledCircle(cx + 34, cy + 22, 9, GOLD);
  cv.star(cx + 8, cy + 44, 12, ORANGE);
  cv.star(cx + 8, cy + 44, 6, GOLD);
}

// Oil derrick with a flame.
function drawOil(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 120, 120, [38, 34, 28]);
  const bx = x + 30;
  const by = y + 96;
  cv.thickLine(bx, by, bx + 30, y + 18, 4, GOLD);
  cv.thickLine(bx + 60, by, bx + 30, y + 18, 4, GOLD);
  cv.thickLine(bx + 8, y + 66, bx + 52, y + 66, 3, GOLD);
  cv.thickLine(bx + 16, y + 42, bx + 44, y + 42, 3, GOLD);
  cv.polygon(
    [
      [x + 78, y + 44],
      [x + 92, y + 66],
      [x + 100, y + 52],
      [x + 108, y + 70],
      [x + 100, y + 92],
      [x + 86, y + 92],
      [x + 76, y + 70],
    ],
    ORANGE,
  );
  cv.polygon(
    [
      [x + 86, y + 62],
      [x + 94, y + 74],
      [x + 98, y + 66],
      [x + 100, y + 80],
      [x + 92, y + 88],
      [x + 86, y + 80],
    ],
    GOLD,
  );
  cv.rect(x + 14, y + 96, 92, 6, GOLD);
}

// Ballot box with a ticked ballot.
function drawBallot(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 120, 120, PANEL);
  cv.rect(x + 22, y + 58, 76, 46, NAVY);
  cv.rect(x + 22, y + 52, 76, 8, NAVY_DARK);
  cv.rect(x + 48, y + 54, 24, 4, PAPER);
  cv.polygon(
    [
      [x + 44, y + 18],
      [x + 76, y + 18],
      [x + 76, y + 52],
      [x + 44, y + 52],
    ],
    WHITE,
  );
  cv.frame(x + 44, y + 18, 32, 34, INK);
  cv.thickLine(x + 48, y + 36, x + 56, y + 46, 4, GREEN);
  cv.thickLine(x + 56, y + 46, x + 74, y + 22, 4, GREEN);
  cv.thickLine(x + 30, y + 82, x + 90, y + 82, 3, WHITE);
}

// Virus: spiked circle.
function drawVirus(cv: Canvas, x: number, y: number): void {
  cv.rect(x, y, 120, 120, [58, 24, 28]);
  const cx = x + 60;
  const cy = y + 60;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const x0 = Math.round(cx + 26 * Math.cos(a));
    const y0 = Math.round(cy + 26 * Math.sin(a));
    const x1 = Math.round(cx + 42 * Math.cos(a));
    const y1 = Math.round(cy + 42 * Math.sin(a));
    cv.thickLine(x0, y0, x1, y1, 3, RED);
    cv.filledCircle(x1, y1, 4, RED);
  }
  cv.filledCircle(cx, cy, 28, RED);
  cv.filledCircle(cx - 10, cy - 8, 6, [255, 150, 150]);
  cv.filledCircle(cx + 10, cy + 8, 5, [255, 150, 150]);
  cv.filledCircle(cx + 8, cy - 12, 4, [255, 150, 150]);
}

// Rising market chart with an arrow, drawn in a sz x sz box at (x, y).
function drawChart(cv: Canvas, x: number, y: number, sz: number): void {
  const s = sz / 120; // the design below is laid out on a 120x120 box
  const X = (v: number): number => Math.round(x + v * s);
  const Y = (v: number): number => Math.round(y + v * s);
  const T = (v: number): number => Math.max(2, Math.round(v * s));
  cv.rect(x, y, sz, sz, PANEL);
  cv.frame(x, y, sz, sz, INK);
  cv.thickLine(X(16), Y(100), X(16), Y(18), T(3), INK);
  cv.thickLine(X(16), Y(100), X(104), Y(100), T(3), INK);
  const pts: Array<[number, number]> = [
    [X(22), Y(84)],
    [X(40), Y(70)],
    [X(54), Y(76)],
    [X(70), Y(52)],
    [X(86), Y(58)],
    [X(100), Y(30)],
  ];
  for (let i = 0; i + 1 < pts.length; i++) {
    cv.thickLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], T(4), GREEN);
  }
  cv.polygon(
    [
      [X(100), Y(30)],
      [X(86), Y(30)],
      [X(100), Y(44)],
    ],
    GREEN,
  );
}

// -------------------------------------------------------------- layout --
const W = 1024;
const H = 1024;

function drawPage(): Canvas {
  const cv = new Canvas(W, H, PAPER);

  // Masthead: navy band, nameplate, date, strapline.
  cv.rect(0, 0, W, 150, NAVY);
  cv.rect(0, 148, W, 2, GOLD);
  cv.text(32, 20, 'THE WORLD IN ONE DAY', 2, GOLD);
  cv.text(32, 46, 'FRIDAY, 27 NOVEMBER 2026', 6, WHITE);
  cv.text(32, 112, 'SIX STORIES THAT DEFINED THE DAY - FROM BRUSSELS TO WELLINGTON', 2, WHITE);

  // ---- Lead story: the EU summit, with the EU flag. ----
  const leadY = 168;
  cv.text(32, leadY, 'EUROPE - BRUSSELS', 2, RED);
  cv.text(32, leadY + 26, 'EU LEADERS FAIL TO', 4, INK);
  cv.text(32, leadY + 58, 'AGREE 45BN-EURO', 4, INK);
  cv.text(32, leadY + 90, 'UKRAINE LOAN', 4, INK);
  cv.paragraph(
    32,
    leadY + 134,
    'AFTER 12 HOURS OF TALKS, EU LEADERS ENDED THEIR SUMMIT EARLY WITH NO DEAL ON THE 2028-2034 BUDGET OR A 45BN-EURO LOAN FOR UKRAINE IN 2027. 24 OF 27 STATES BACK THE LOAN. LEADERS TRY AGAIN ON 17-18 DECEMBER.',
    2,
    600,
    18,
    INK,
  );
  drawEUFlag(cv, 680, leadY + 8, 312, 176);
  cv.frame(680, leadY + 8, 312, 176, INK);
  cv.textCentred(836, leadY + 194, '24 OF 27 BACK THE LOAN', 2, INK);

  // Rule under the lead.
  cv.rect(32, 408, 960, 3, INK);

  // ---- Four stories in a 2x2 grid. ----
  const cells = [
    {
      x: 32,
      y: 428,
      kicker: 'WAR - UKRAINE',
      head: ['RUSSIA FIRES 155', 'DRONES AT UKRAINE'],
      body: '83 JET-POWERED SHAHEDS AMONG THEM. 110 SHOT DOWN. ONE KILLED IN ZAPORIZHZHIA. NATO JETS SCRAMBLED.',
      draw: drawDrone,
    },
    {
      x: 520,
      y: 428,
      kicker: 'ENERGY - MIDDLE EAST',
      head: ['HOUTHI STRIKE HITS', 'ARAMCO REFINERY'],
      body: 'ONE WORKER KILLED AT JAZAN. BRENT NEARS $98 A BARREL. OPEC+ MEETS AT THE WEEKEND.',
      draw: drawOil,
    },
    {
      x: 32,
      y: 620,
      kicker: 'POLITICS - NEW ZEALAND',
      head: ['NEW ZEALAND HUNG', 'PARLIAMENT 65-65'],
      body: "FINAL COUNT GIVES LUXON'S COALITION 65 OF 130 SEATS, ONE SHORT. OPPORTUNITY'S 7 SEATS DECIDE.",
      draw: drawBallot,
    },
    {
      x: 520,
      y: 620,
      kicker: 'HEALTH - CONGO',
      head: ['EBOLA PASSES', '12,000 CASES'],
      body: '12,021 CASES AND 5,904 DEATHS. FIGHTING IN ITURI HAMPERS THE RESPONSE.',
      draw: drawVirus,
    },
  ];
  for (const c of cells) {
    c.draw(cv, c.x, c.y + 28);
    const tx = c.x + 136;
    cv.text(tx, c.y, c.kicker, 2, RED);
    let hy = c.y + 26;
    for (const ln of c.head) {
      cv.text(tx, hy, ln, 3, INK);
      hy += 27;
    }
    cv.paragraph(tx, hy + 6, c.body, 2, 336, 18, INK);
    cv.rect(c.x, c.y + 172, 472, 2, GREY);
  }

  // ---- Markets band. ----
  cv.rect(32, 816, 960, 92, PANEL);
  cv.frame(32, 816, 960, 92, NAVY);
  drawChart(cv, 44, 824, 76);
  cv.text(136, 828, 'MARKETS', 2, RED);
  cv.text(136, 854, "TECH REBOUNDS: NASDAQ'S BEST WEEK SINCE APRIL", 3, INK);
  cv.text(136, 886, 'FRANCE IN RECESSION. ECB PICKS HERNANDEZ DE COS AS NEXT CHIEF.', 2, INK);

  // ---- Also strip. ----
  cv.text(32, 924, 'ALSO ON 27 NOVEMBER:', 2, RED);
  cv.text(32, 946, 'SPAIN VOTES SUNDAY - GAZA STRIKES KILL 10 - CAIRO TANKER FIRE KILLS 31', 2, INK);
  cv.text(32, 968, 'US DEPLOYS FIRST DARK EAGLE HYPERSONIC BATTERY - NORSE ATLANTIC HALTS FLIGHTS', 2, INK);

  // ---- Footer: sources. ----
  cv.rect(32, 994, 960, 2, INK);
  cv.textCentred(512, 1004, 'SOURCES: KYIV POST - ANI - DOW JONES - REUTERS - AL JAZEERA - 27 NOV 2026', 2, GREY);

  return cv;
}

// --------------------------------------------------------------- entry --
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG(drawPage());
writeFileSync(join(outDir, 'entry.png'), png);
