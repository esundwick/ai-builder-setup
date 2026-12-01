import { paintCoverWave } from './paint_cover_wave.mjs';
import {resolveCoverAccent} from './cover_colors.mjs';
import {coverGrid, coverPane, visibleGrid, titleHeights} from './cover_grid.mjs';

function smooth(t) {
  const n = Math.min(1, Math.max(0, t));
  return n * n * (3 - 2 * n);
}

function rgb(hex) {
  return hex.slice(1).match(/../g).map(v => Number.parseInt(v, 16));
}

function hexColor(rgb) {
  return '#' + rgb.map(c => Math.round(c).toString(16).padStart(2, '0')).join('');
}

// Sample a field at native cell centers. A recipe returns coverage from 0 (paper)
// to 1 (accent). Formatting spans reuse a fill and do not merge any cells.
export function paintCoverField(sheet, { accent, paper = '#ffffff', ...viewport },
                                coverageAt, cellPx = 8, textRows = titleHeights, budget = 48000) {
  accent = resolveCoverAccent(accent);
  if (!/^#[0-9a-f]{6}$/i.test(paper)) throw new TypeError('Supply paper as #RRGGBB.');
  const {width, height, marginX, marginY, colPx, rowPx, columns, rows} = coverGrid(viewport, cellPx, textRows, budget);
  cellPx = Math.min(colPx, rowPx);
  const canvas = sheet.getRangeByIndexes(0, 0, rows, columns);
  sheet.showGridLines = false;
  canvas.format.columnWidthPx = colPx;
  canvas.format.rowHeightPx = rowPx;
  canvas.format.fill = '#ffffff';
  sheet.getRangeByIndexes(0, 0, rows, 2).format.columnWidthPx = 30;
  for (const [r, h] of textRows) sheet.getRangeByIndexes(r - 1, 0, 1, columns).format.rowHeightPx = h;
  const ink = rgb(accent);
  const ground = rgb(paper);
  const colors = Array.from({length: 256}, (_, i) => ground.map((p, c) => p + (ink[c] - p) * i / 255));
  const palette = colors.map(hexColor);
  const edgeColors = new Set();
  let active = new Map();
  const finish = (rect, row) =>
    sheet.getRangeByIndexes(rect.row, rect.start, row - rect.row, rect.width).format.fill = rect.color;
  let top = 0;
  for (let row = 0; row < rows; row++) {
    const rowHeight = textRows.get(row + 1) ?? rowPx;
    const y = top + rowHeight / 2;
    const fadeY = 1 - smooth((y - height) / marginY);
    const next = new Map();
    let left = 0, runStart = 0, runColor = '#ffffff';
    const paintTo = end => {
      if (end > runStart && runColor !== '#ffffff') {
        const key = runStart + ':' + end + runColor;
        const rectangle = active.get(key) ?? {row, start: runStart, width: end - runStart, color: runColor};
        next.set(key, rectangle);
        active.delete(key);
      }
    };
    for (let col = 0; col < columns; col++) {
      const colWidth = col < 2 ? 30 : colPx;
      const x = left + colWidth / 2;
      const alpha = coverageAt({row, col, x, y, u: x / width, v: y / height, width, height, cellPx, cellWidthPx:colPx, cellHeightPx:rowPx});
      if (!Number.isFinite(alpha)) throw new TypeError('A cover field must return a finite pigment coverage.');
      const fade = (1 - smooth((x - width) / marginX)) * fadeY;
      // Fade the ground tint and every mark together into bare title paper.
      // Keep the motif's pitch unchanged throughout this transition.
      const leftFade = smooth((x / width - 0.29) / 0.33);
      const index = Math.round(Math.min(1, Math.max(0, alpha)) * leftFade * 255);
      let color = fade === 1 ? palette[index] : hexColor(colors[index].map(c => 255 + (c - 255) * fade));
      if (fade < 1 && !edgeColors.has(color)) {
        if (edgeColors.size < 384) edgeColors.add(color);
        else color = palette[Math.round(index * fade)];
      }
      if (color !== runColor) {
        paintTo(col);
        runColor = color;
        runStart = col;
      }
      left += colWidth;
    }
    paintTo(columns);
    for (const rect of active.values()) finish(rect, row);
    active = next;
    top += rowHeight;
  }
  for (const rect of active.values()) finish(rect, rows);
  return {rows, columns, canvasWidthPx: 60 + (columns - 2) * colPx, canvasHeightPx: top};
}

// Seven solid tints, from palest paper to the deeper brand wash. This coarse
// treatment has its own tile geometry and unmerged C7/C10/C12 title block.
function paintClaw(sheet, {accent, paper = '#ffffff', tints, widthPx = 2700, heightPx = 1194, fixedViewport = false, nativePanePt}) {
  const hex = /^#[0-9a-f]{6}$/i;
  accent = resolveCoverAccent(accent, 'claw');
  if (!hex.test(paper)) throw new TypeError('Supply paper as #RRGGBB.');
  if (tints && (!Array.isArray(tints) || tints.length !== 7 || !tints.every(c => hex.test(c)))) {
    throw new TypeError('Pass seven verified tints ordered from palest to deepest.');
  }
  if (![widthPx, heightPx].every(n => Number.isFinite(n) && n > 0)) {
    throw new RangeError('Dimensions must be positive Artifact Tool layout pixels.');
  }
  const ink = rgb(accent);
  const base = rgb(paper);
  const palette = tints ?? [0.08, 0.17, 0.26, 0.36, 0.50, 0.67, 0.87].map(t =>
    hexColor(base.map((c, i) => c + (ink[i] - c) * t)));
  let width = fixedViewport === true ? widthPx : Math.max(2700, widthPx);
  let height = fixedViewport === true ? heightPx : Math.max(1194, heightPx);
  const pane = coverPane(nativePanePt, width, height, 2700, 1194);
  let scaleY;
  for (;;) {
    scaleY = height / 1194;
    if (5.63 * (width / 2700) > 255 || 58 * scaleY > 546) {
      throw new RangeError('The requested Claw dimensions exceed native Excel tile sizes.');
    }
    const widths = Array(60).fill(Math.max(1, Math.floor(5.63 * width / 2700 * 6)));
    const heights = Array(36).fill(32 * scaleY * 0.75);
    heights[6] = 58 * scaleY * 0.75;
    heights[9] = heights[11] = 40 * scaleY * 0.75;
    const {visibleColumns, visibleRows} = visibleGrid(widths, heights, pane);
    if (visibleColumns * visibleRows <= 12000) break;
    const scale = Math.sqrt(visibleColumns * visibleRows / 12000);
    width *= scale;
    height *= scale;
  }
  const canvas = sheet.getRangeByIndexes(0, 0, 36, 60);
  sheet.showGridLines = false;
  // Excel stores the source tile width as 5.63 character units. Writing those
  // units avoids pixel-to-column differences between Artifact Tool runtimes.
  canvas.format.columnWidth = 5.63 * width / 2700;
  canvas.format.rowHeightPx = 32 * scaleY;
  for (const [row, size] of [[7, 58], [10, 40], [12, 40]]) {
    sheet.getRangeByIndexes(row - 1, 0, 1, 60).format.rowHeightPx = size * scaleY;
  }
  for (let y = 0; y < 36; y++) {
    let start = 0;
    let level = 0;
    for (let x = 0; x <= 60; x++) {
      const next = Math.max(0, Math.min(6, Math.floor((x - 9) / 3 + 1.25 * Math.sin(y * 0.43 + x * 0.6))));
      if (x === 60 || next !== level) {
        sheet.getRangeByIndexes(y, start, 1, x - start).format.fill = palette[level];
        start = x;
        level = next;
      }
    }
  }
  return {rows: 36, columns: 60, canvasWidthPx: width, canvasHeightPx: height};
}

// The grid uses an orderly 12 × 14 panel. Values change in small steps across
// columns, with a slower light/dark change down the tile rows.
function grid({u, v}) {
  const col = Math.max(0, Math.min(11, Math.floor((u - 0.41) / 0.59 * 12)));
  const row = Math.min(13, Math.floor(v * 14));
  return 0.26 + 0.57 * col / 11 + 0.10 * Math.cos((row - 1) * 0.52 + col * 0.18)
    + 0.045 * Math.sin(row * 2.57 + col * 1.46);
}

function sharkskin({u, row, col}) {
  // A tiny, single-direction offset weave, each pick two whole cells wide.
  return (col + row) % 4 < 2 ? 0.57 : 0.34;
}

function pinstripe({u, width, cellPx}) {
  const pitch = 0.036;
  const nearest = Math.abs((u - 0.40) / pitch - Math.round((u - 0.40) / pitch));
  return nearest < (cellPx / width) / (2 * pitch) ? 0.07 : 0.37;
}

function birdseye({u, v, width, height, row, cellPx}) {
  const repeatX = 0.027;
  const repeatY = 0.047;
  const course = Math.floor(v / repeatY);
  const offset = course % 2 ? 0.5 : 0;
  const phase = (u - 0.42) / repeatX + offset;
  const cx = phase - Math.floor(phase) - 0.5;
  const cy = (v / repeatY) % 1 - 0.5;
  const halfWidth = Math.max(cellPx * 0.6, width * 0.0035);
  const halfHeight = Math.max(cellPx * 0.6, height * 0.0065);
  const fleck = !titleHeights.has(row + 1) && Math.abs(cx * repeatX * width) <= halfWidth
    && Math.abs(cy * repeatY * height) <= halfHeight;
  return fleck ? 0.48 : 0.97;
}

function contour({u, v, width, height, cellPx}) {
  const dx = (u - 0.92 + 0.17 * (v - 0.60)) / 0.58;
  const dy = (v - 0.61) / 0.78;
  const turn = Math.atan2(dy, dx);
  const level = Math.hypot(dx, dy) * (1 + 0.12 * Math.cos(3 * turn + 0.55));
  const closest = Math.max(0, Math.min(4, Math.round((level - 0.135) / 0.195)));
  const distance = Math.abs(level - (0.135 + 0.195 * closest));
  const widthInCells = cellPx * Math.hypot(1 / (0.58 * width), 1 / (0.78 * height));
  return 0.65 * Math.max(0, 1 - distance / widthInCells);
}

function fold({u, v}) {
  const leadingEdge = smooth((u - (0.54 - 0.19 * v) + 0.09) / 0.18);
  // Three large planes meet at one crease on the right edge.
  if (v < 0.63 * (u - 0.54) / 0.46) return 0.33 * leadingEdge;
  if (v > 1 - 0.37 * (u - 0.49) / 0.51) return 0.92 * leadingEdge;
  return 0.66 * leadingEdge;
}

function halftone({u, col, row}) {
  const density = Math.max(0, Math.min(1, (u - 0.41) / 0.59));
  const size = 1 + Math.floor(density * 2.99);
  const start = Math.floor((5 - size) / 2);
  const dx = (col % 5) - start;
  const dy = (row % 5) - start;
  return dx >= 0 && dx < size && dy >= 0 && dy < size ? 0.16 + 0.79 * density : 0;
}

function strata({u, v}) {
  const t = Math.max(0, Math.min(1, (u - 0.41) / 0.59));
  const shelf = Math.min(1, Math.max(0, (t - 0.59) / 0.18));
  const top = 0.67 - 0.20 * t - 0.09 * shelf;
  const second = 0.80 - 0.16 * t - 0.055 * shelf;
  const third = 0.90 - 0.13 * t - 0.017 * shelf;
  if (v >= third) return 0.88;
  if (v >= second) return 0.58;
  if (v > top + 0.06 + 0.045 * t) return 0;
  return v >= top ? 0.30 : 0;
}

const uniformRows = new Set(['sharkskin', 'contour', 'halftone']);
const noTallRows = new Map();
const motifPitch = name => name === 'sharkskin' ? 16 : 8;

// Call on a new Cover before entering the three labels. Small title regions
// keep the drawing's rows uniform on the right, without merging any artwork.
export function prepareCoverTitles(sheet, {style = 'wave', titleWidthPx, ...viewport} = {}) {
  const name = typeof style === 'string' ? style.trim().toLowerCase() : '';
  if (name === 'claw') return ['C7', 'C10', 'C12'];
  if (!uniformRows.has(name)) return ['C18', 'C21', 'C24'];
  if (titleWidthPx !== undefined && !(Number.isFinite(titleWidthPx) && titleWidthPx > 0)) {
    throw new RangeError('Supply the measured title width in positive layout pixels.');
  }
  const {width, colPx, rowPx, columns, rows} = coverGrid(viewport, motifPitch(name), noTallRows, 48000);
  const headingWidth = Math.max(width * 0.38 - 60, (titleWidthPx ?? 0) * 1.15);
  const bodyWidth = width * 0.32 - 60;
  const lineHeights = [48, 32, 24].map(px => Math.max(1, Math.ceil(px / rowPx)));
  const gap = Math.round(8 / rowPx);
  const totalRows = lineHeights.reduce((a, b) => a + b) + 2 * gap;
  let top = Math.min(Math.round(136 / rowPx), rows - totalRows);
  const labels = lineHeights.map((count, index) => {
    const span = index === 0 ? headingWidth : bodyWidth;
    const cols = Math.min(columns - 2, Math.max(1, Math.ceil(span / colPx)));
    const row = top;
    top += count + gap;
    return {row, count, cols};
  });
  const ranges = labels.map(({row, count, cols}) => sheet.getRangeByIndexes(row, 2, count, cols));
  for (const range of ranges) {
    const occupied = [range.values, range.formulas].some(block =>
      block.some((row, r) => row.some((v, c) => (r || c) && v !== null && v !== undefined && v !== '')));
    if (occupied) throw new Error('Place title regions on the empty Cover before adding text.');
  }
  for (const range of ranges) {
    range.merge();
    range.format.horizontalAlignment = 'left';
    range.format.verticalAlignment = 'center';
    range.format.wrapText = false;
  }
  return labels.map(({row}) => 'C' + (row + 1));
}

const treatments = {grid, sharkskin, pinstripe, birdseye, contour, fold, halftone, strata};

export function paintCoverStyle(sheet, {style = 'wave', ...options} = {}) {
  options.accent = resolveCoverAccent(options.accent, style);
  if (typeof style === 'function') {
    // Price a pure position function before allocating the cover. Reserve time
    // for formatting, labels and export; expensive functions get a coarser field.
    const {width, height} = coverGrid(options);
    const start = performance.now();
    for (const u of [0.2, 0.5, 0.9]) {
      style({u, v: u, x: width * u, y: height * u, row: 12, col: 12, width, height, cellPx: 8});
    }
    const ms = (performance.now() - start) / 3;
    const budget = Math.min(18000, Math.floor(2500 / Math.max(ms, 0.01)));
    if (budget < 256) throw new RangeError('Simplify the motif to bounded arithmetic before painting.');
    return paintCoverField(sheet, options, style, 8, titleHeights, budget);
  }
  const name = String(style).trim().toLowerCase();
  if (name === 'wave') return paintCoverWave(sheet, options);
  if (name === 'claw') return paintClaw(sheet, options);
  if (Object.hasOwn(treatments, name)) {
    return paintCoverField(sheet, options, treatments[name], motifPitch(name), uniformRows.has(name) ? noTallRows : titleHeights);
  }
  throw new RangeError('For an original treatment, pass its coverage function as style.');
}
