# Cover instructions

Group the company or project name, workbook title and at most one useful period or as-of date. Use an authentic logo only when a suitable asset is available. Keep analysis on the main Output. Follow the [workbook structure](SKILL.md#workbook-structure) to decide whether to use a Cover.

Follow the user's color choice, then the supplied workbook, template or brand materials. When the brief calls for public-company research, the company's own filings, investor materials or official brand guide can establish its palette. Use a solid tint for monochrome branding.

Use the [workbook color theme](style_guidelines.md#workbook-color-themes). Either color can go in the pattern. Set the title, subtitle and date in the dark primary text shade on a pale background.

For a Cover, start with a bounded background such as `A1:AZ100`, including gutter columns, and size it for the intended opening viewport at 100% zoom. Column letters alone do not guarantee coverage: use the actual column widths and row heights. Keep the entire design within 100 rows and 209 columns (A1:HA100), including gutters, titles and faded edges. Aim for about 10,000 visible cells in the opening view of a new Cover. At 100% zoom, 12,000 visible cell positions is the hard maximum in any view of the target pane. Count the visible rows times the visible columns, including partly visible cells and ordinary cells beyond the painted edge. A larger total design can fit this limit. For a wider or taller viewport, enlarge the cells to cover the frame within those limits. Cover gutters still provide spacing but may carry the background fill.

Choose a treatment that fits the brief. Use Wave by default on a new branded model when the brief gives no stronger design direction. Grid is the standard second option and uses orderly rows and columns of tiles. Follow a requested solid or provided design directly. In Finance, if the design is discretionary and a tailored, institutional look suits the audience, a quiet fabric pattern is a useful option.

## Visual treatments

Render the chosen treatment in the cover artwork. Keep its name and layout directions out of visible cover text unless the user or supplied template explicitly calls for those words to appear.

These examples can be adapted or combined. Create a different motif when it suits the brief or identity better. Use whole rectangular cell fills in a limited part of the sheet. Fade both the background tint and the pattern gradually to the left into the title paper. Keep the spacing of the motif steady through the fade, with its clearest color on the right.

- **Wave** uses one broad, faint curve that enters near the upper right, bends left and carries on toward the lower center. It fades smoothly into a near-white field on either side.
- **Claw** suggests a hand reaching in from the left. On a 60-by-36 field of seven tints, three or four diagonal fingers meet a broad, deeper wash on the right. The adjoining fills share edges.
- **Grid** uses an orderly field of roughly 12 by 14 rectangular tiles. Keep their edges lined up and vary the brand tints across the panel.
- **Sharkskin** uses two close tones on a coarser 16-layout-pixel grid, in two-cell-wide rectangular picks offset one cell on the next row, like finely woven suiting.
- **Pinstripe** uses one-cell-wide pale vertical stripes, about 3.6% of the opening width apart, on a flat field.
- **Birdseye** uses tiny equal-size square flecks at a constant pitch, with alternate rows offset half a repeat, like a quiet woven cloth.
- **Contour** uses four or five elongated nested outlines running off the right edge. Leave generous space between the lines.
- **Fold** uses three large paper-like facets that meet at one crease on the right.
- **Halftone** uses an evenly spaced five-cell grid of square dots that grow in steps from one cell to three across, darkening toward the right.
- **Strata** uses three broad layers low on the right, with a few quiet changes of slope.

## Native cells

In Artifact Tool, use [paintCoverStyle](container_tools/paint_cover_style.mjs) before adding text. For example, call `paintCoverStyle(cover, {style: 'grid', accent: verifiedBrandHex})`. For a secondary-color Wave, use `const t = workbookThemes.wave`, call `paintCoverStyle(cover, {style: "wave", accent: t.secondary})`, then set `cover.getRange(anchor).format.font.color = t.title` at each anchor returned by `prepareCoverTitles`. The Wave option calls the original [Wave painter](container_tools/paint_cover_wave.mjs). The optional `paper` is a background hex for patterned treatments. Claw can take seven supplied `tints` from palest to deepest. For an original motif, pass a function as `style`. It receives each cell’s center as `u` and `v` (0–1 in the opening frame) and its zero-based `row` and `col`. Return a number from 0 for paper to 1 for the accent.

Budget up to 30 seconds to create a Cover, including labels and its share of export time. Use the existing painter and reuse its fills and adjoining rectangles. For an original, use a small, pure function of position with bounded arithmetic; keep research, loops over data and I/O outside it. Precompute any needed colors or geometry once. For a large or expensive pattern, make each cell or repeat larger and keep its overall shape. Time the painter and labels, allowing for export. In skill QA, or when a prior plain workbook is already available, compare elapsed time and file size. Avoid a second full-model export just for benchmarking. Use the simpler version if detail pushes the time past 30 seconds or adds disproportionate file size.

The new desktop canvas covers at least 2304 × 1080 Artifact Tool layout pixels. A larger `widthPx` or `heightPx` extends that dimension. Pass `fixedViewport: true` with both dimensions only for a size specified by the user or template, or measured in Excel at 100%. The default native worksheet pane is 1,480 × 607 points at 100% on a Mac. Supply a measured alternative as `nativePanePt: {width, height}`. Larger layout frames scale the reference pane when a measurement is unavailable. Check the saved file with `check_style.py`, which checks Cover automatically and checks custom cover names supplied with `--print-cover`. Use `--cover-pane-pt WIDTHxHEIGHT` for another native pane and `--cover-digit-pt` when its Normal font uses a different digit width. Inspect the densest scrolled view in Excel as well as the opening view. Keep the fills, labels and any inputs editable.

On Covers only, use 24–32 pt for the main heading and 14–18 pt for the secondary title. The main heading may be the company/project name or workbook title; keep the other directly beneath it. Keep supporting details and controls at the workbook's standard body size. Italicize the Cover date or as-of line. Keep the title block compact and readable at 100% zoom, with sufficient row height to prevent clipping. All other tabs retain the existing font-size rules. Explicit user instructions and supplied templates take precedence.

Call `prepareCoverTitles(cover, options)` from the same helper before adding text. Write each label once at its returned anchor. Wave and most patterns use C18, C21 and C24. Claw uses C7, C10 and C12 in its 60-column by 36-row canvas. Sharkskin, Contour and Halftone need even rows throughout the art. Their labels occupy three short native merged regions on the pale left. The helper sizes them in layout pixels and returns their anchors for the current grid. For a long heading, pass the measured text width as `titleWidthPx` so it has printing slack. Check the entire title in Print Preview. Leave the artwork cells separate and use left-aligned text with wrapping off. Keep conclusions on the main Output.

Set the [Cover print area and margins](style_guidelines.md#print-layout) for the actual landscape paper.

Inspect the whole intended opening viewport, including beyond the previous fill boundary. A wave must show a visible curved sweep and smooth neighboring shades in both directions, with no broad stepped squares, triangles or vertical bands outside the deliberately quiet title/control area. Verify legibility and right-edge coverage; a cropped preview, color count or successful export alone does not establish those checks. Fix placement or rendering problems during authoring, then export and check again.
