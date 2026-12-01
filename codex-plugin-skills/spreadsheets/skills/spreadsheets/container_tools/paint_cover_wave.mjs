// Paint a new Cover in Artifact Tool layout pixels.
// All decoration is stored as native static fills. Cell contents are left intact.
import {coverGrid, titleHeights} from './cover_grid.mjs';
import {resolveCoverAccent} from './cover_colors.mjs';

function ease(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function paintCoverWave(sheet, {accent, ...viewport} = {}) {
  accent = resolveCoverAccent(accent, 'wave');
  const {width:widthPx, height:heightPx, marginX, marginY, colPx, rowPx, columns, rows} = coverGrid(viewport);
  const canvas = sheet.getRangeByIndexes(0, 0, rows, columns);
  sheet.showGridLines = false;
  canvas.format.columnWidthPx = colPx;
  canvas.format.rowHeightPx = rowPx;
  sheet.getRangeByIndexes(0, 0, rows, 2).format.columnWidthPx = 30;
  for (const [excelRow, height] of titleHeights) {
    sheet.getRangeByIndexes(excelRow - 1, 0, 1, columns).format.rowHeightPx = height;
  }

  const rgb = accent.slice(1).match(/../g).map(pair => parseInt(pair, 16));
  const gray = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const washPigment = rgb.map(channel => 0.7 * channel + 0.3 * gray);
  const ribbonPigment = rgb.map(channel => 0.75 * channel + 0.25 * gray);
  let topPx = 0;
  for (let row = 0; row < rows; row++) {
    const height = titleHeights.get(row + 1) ?? rowPx;
    const y = topPx + height / 2;
    const v = Math.min(1, y / heightPx);
    const center = widthPx * (0.8 - 0.36 * Math.sin(v * Math.PI / 2));
    const bottomFade = 1 - ease((y - heightPx) / marginY);
    const shade = 0.86 - 0.14 * v;
    const wash = washPigment.map(channel => (shade * channel - 255) * (0.026 + 0.025 * v));
    const ribbon = ribbonPigment.map(channel => (shade * channel - 255) * (0.25 + 0.1 * v));
    let leftPx = 0;
    let first = 0;
    let previous = '';
    for (let col = 0; col < columns; col++) {
      const width = col < 2 ? 30 : colPx;
      const x = leftPx + width / 2;
      const distance = (x - center) / (0.15 * widthPx);
      const wave = Math.exp(-distance * distance) * ease((x / widthPx - 0.17) / 0.19);
      const rightFade = 1 - ease((x - widthPx) / marginX);
      const edgeFade = rightFade * bottomFade;
      const fill = '#' + wash.map((background, channel) =>
        Math.round(255 + (background + wave * ribbon[channel]) * edgeFade).toString(16).padStart(2, '0')
      ).join('');
      if (col > 0 && fill !== previous) {
        sheet.getRangeByIndexes(row, first, 1, col - first).format.fill = previous;
        first = col;
      }
      previous = fill;
      leftPx += width;
    }
    sheet.getRangeByIndexes(row, first, 1, columns - first).format.fill = previous;
    topPx += height;
  }
  return { rows, columns, canvasWidthPx: 60 + (columns - 2) * colPx, canvasHeightPx: topPx };
}
