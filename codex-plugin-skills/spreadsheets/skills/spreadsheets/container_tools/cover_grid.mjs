// All measurements are Artifact Tool layout pixels. The limits include both
// gutter columns, the title area and the feathered strip outside the viewport.
const maxRows = 100;
const maxColumns = 209;
export const titleHeights = new Map([[18, 48], [21, 32], [24, 20]]);

// End cells can both be partly visible. Only the cells strictly between them
// must fit inside the pane. The first index advances once per axis element.
function mostVisible(cells, pane, ordinarySize) {
  const sizes = cells.concat(Array(Math.ceil(pane / ordinarySize) + 1).fill(ordinarySize));
  let left = 0, interior = 0, count = 0;
  for (let right = 0; right < sizes.length; right++) {
    if (right > 1) interior += sizes[right - 1];
    while (right - left > 1 && interior >= pane) interior -= sizes[++left];
    count = Math.max(count, right - left + 1);
  }
  return count;
}

export function coverPane(nativePanePt, width, height, referenceWidth = 2304, referenceHeight = 1080) {
  const pane = nativePanePt ?? {width:1480 * Math.max(1, width / referenceWidth), height:607 * Math.max(1, height / referenceHeight)};
  if (![pane.width, pane.height].every(n => Number.isFinite(n) && n > 0)) {
    throw new RangeError('Supply the measured worksheet pane width and height in native points.');
  }
  // A scrolled view also contains ordinary cells beyond the paint. If that
  // region alone exceeds the limit, increasing the art tiles cannot fix it.
  if ((Math.ceil(pane.width / 48) + 1) * (Math.ceil(pane.height / 15) + 1) > 12000) {
    throw new RangeError('Even ordinary 48 × 15 pt worksheet cells exceed 12,000 visible positions in this pane.');
  }
  return pane;
}

export function visibleGrid(widths, heights, pane) {
  const visibleColumns = mostVisible(widths, pane.width, 48);
  const visibleRows = mostVisible(heights, pane.height, 15);
  return {visibleColumns, visibleRows};
}

export function coverGrid({widthPx = 2304, heightPx = 1080, fixedViewport = false, nativePanePt} = {},
                          pitch = 12, textRows = titleHeights, budget = maxRows * maxColumns) {
  if (![widthPx, heightPx, pitch, budget].every(n => Number.isFinite(n) && n > 0)) {
    throw new RangeError('Cover dimensions, cell size and cell budget must be positive finite numbers.');
  }
  const width = fixedViewport === true ? widthPx : Math.max(2304, widthPx);
  const height = fixedViewport === true ? heightPx : Math.max(1080, heightPx);
  const pane = coverPane(nativePanePt, width, height);
  const marginX = Math.max(96, width * 0.1);
  const marginY = Math.max(72, height * 0.1);
  const paddedWidth = width + marginX;
  const paddedHeight = height + marginY;
  let minRows = 24;
  let fixedHeight = 0;
  for (const [row, size] of textRows) {
    if (!Number.isInteger(row) || row < 1 || row > maxRows || !Number.isFinite(size) || size <= 0 || size > 546) {
      throw new RangeError('A Cover title row must fit the finite canvas and native row height.');
    }
    minRows = Math.max(minRows, row);
    fixedHeight += size;
  }

  const colLimit = Math.min(maxColumns, Math.floor(budget / minRows));
  if (colLimit < 3) throw new RangeError('The cell budget must fit both gutters and the title area.');
  const roughPitch = Math.max(pitch, Math.floor(Math.sqrt(paddedWidth * paddedHeight / budget)));
  let colPx = Math.max(roughPitch, Math.ceil((paddedWidth - 60) / (colLimit - 2)));
  let rowPx = roughPitch;
  for (;;) {
    const columns = 2 + Math.max(1, Math.ceil((paddedWidth - 60) / colPx));
    const rowLimit = Math.min(maxRows, Math.floor(budget / columns));
    const fluidRows = rowLimit - textRows.size;
    if (fluidRows === 0 && fixedHeight < paddedHeight) throw new RangeError('The fixed rows cannot span the requested Cover height.');
    rowPx = Math.max(rowPx, Math.ceil((paddedHeight - fixedHeight) / Math.max(1, fluidRows)));
    const rows = Math.max(minRows, textRows.size + Math.ceil((paddedHeight - fixedHeight) / rowPx));
    if (colPx > 1800 || rowPx > 546) throw new RangeError('The viewport exceeds native Excel cell dimensions within the Cover limits.');
    // In the calibrated Excel pane, 8 layout px exported as a 5 pt column
    // and 12 as 8 pt. Rounding down leaves room for width quantization.
    const widths = Array.from({length:columns}, (_, i) => i < 2 ? 20 : Math.max(1, Math.floor(colPx * 2 / 3)));
    const heights = Array.from({length:rows}, (_, i) => (textRows.get(i + 1) ?? rowPx) * 0.75);
    const {visibleColumns, visibleRows} = visibleGrid(widths, heights, pane);
    const positions = visibleColumns * visibleRows;
    if (positions <= 12000) {
      return {width, height, marginX, marginY, colPx, rowPx, rows, columns, visibleColumns, visibleRows};
    }
    const scale = Math.sqrt(positions / 12000);
    colPx = Math.ceil(colPx * scale);
    rowPx = Math.ceil(rowPx * scale);
  }
}
