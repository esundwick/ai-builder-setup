# Style and Formatting Instructions

Follow user instructions, then intentional templates/references, then domain guidance. Defaults apply only to new sheets or authorized restyling.

Render before editing. Preserve unrelated content, layout, formatting and native features; values-only edits must not change formatting.

## Workbook color themes

Use the user’s colors or the supplied template first. Otherwise, choose one pair for the workbook. Each Cover style has a default pair below. Use **Dark Stone Blue and Light Stone Blue** for Wave, an original motif or a workbook without a Cover. Any style can take a different pair. The [color helper](container_tools/cover_colors.mjs) uses lowercase style names, e.g. `workbookThemes.wave`.

| Style | Primary for motif and main series | Secondary for cover fills, motifs and comparisons | Dark primary text on pale fills |
| --- | --- | --- | --- |
| Wave | Dark Stone Blue `#233B50` | Light Stone Blue `#336B87` | `#233B50` |
| Claw | Spruce `#445E59` | Camel `#9C7956` | `#445E59` |
| Grid | Midnight Navy `#01305C` | Cornflower `#677AB5` | `#01305C` |
| Sharkskin | Graphite `#5C5855` | Steel Blue `#557F97` | `#5C5855` |
| Pinstripe | Indigo `#677AB5` | Burnt Sienna `#A05C43` | `#596A9D` |
| Birdseye | Espresso `#523331` | Sage `#768966` | `#523331` |
| Contour | Cocoa `#6B594E` | Lake Blue `#377E96` | `#6B594E` |
| Fold | Dark Olive `#546243` | Ochre `#A5793F` | `#546243` |
| Halftone | Burgundy `#613541` | Dusty Rose `#AA7884` | `#613541` |
| Strata | Copper `#9D5C2E` | Slate Blue `#526B7D` | `#9D5C2E` |

- Use the dark text shade in the last column for Cover text and working-sheet headings on light fills. Either color can go in the cover art. Keep the area behind the title pale.
- For a small model with one level of sections, a light band with dark text is enough. When a model has two levels, use a dark primary band or rule for the main sections and a lighter secondary rule within each section. Use white text on a dark band if needed.
- Use the primary for the main chart series and the secondary for the comparison. Keep the same colors across charts. If two lines look alike, dash or label one. Keep body text dark, period headers neutral and existing Finance colors for inputs, formulas, links and status.

## Tab Structure Defaults
- Follow [Workbook Structure](SKILL.md#workbook-structure) and [Build Structure and Formula Flow](SKILL.md#build-structure-and-formula-flow). Roles do not require separate tabs: keep simple workbooks basic and apply role styling by section on mixed-use tabs.
- Keep primary outputs and the assumptions control panel easy to find. If the user or template supplies a brand color, use a darker shade on output tabs and a lighter one on Assumptions. Otherwise use neutral shades. Use light tan for standalone Finance Actuals tabs. Preserve intentional user/reference colors.
- For complex workbooks with several source/internal tabs after the working views, place a divider before that group. Do not add dividers for focused tasks. Choose a plain name that fits the group, such as `Data >>`, `Internal >>` or `Inputs >>`. Color the divider and leave its children uncolored, overriding individual role colors. Give any `START.HERE` tab a distinct muted color, including within a divider group. Leave other tabs uncolored unless color clarifies navigation.

## Gutters

On working tabs, leave row 1 empty at its default height. Set navigation gutters to **2.00 in Excel’s Column Width dialog**. When content starts in B2, set only A to 2.00 and size B for its labels. When a large tab uses A and B for navigation, set each to 2.00 and start content in C2. Apply the gutter widths after any autofit. For the default Helvetica Neue 11 pt Normal style in Excel for Mac, set the artifact-tool gutter range’s `format.columnWidth = 2.83203125`. Excel includes padding in the saved width and shows **2.00** in its dialog. If a template uses a different Normal font or size, use its native 2.00 measurement and pass the corresponding measured digit width to `check_style.py --gutter-digit-px`. Align titles, row labels and tables to that left edge. Preserve supplied templates and raw source tables in place.

On working tabs, column A is the default elevator. Put a faint lowercase `x` in A beside every major and minor section heading. When B is a second gutter, also put an `x` in B beside major headings only. Leave all other gutter cells empty so readers can jump down A to visit every section or down B to visit just the major sections.

On working tabs, left-align the descriptive title in B2 or C2. Apply one continuous thin bottom border on row 2, starting at the title and ending at the last column of the visible content, including any chart or notes column in that view. Include blank cells between the two ends. For a view spanning B:D, apply the bottom edge to B2:D2, even when only B2 contains text. Leave the gutter and unused columns clear. Use the light rule tint from the workbook theme or the supplied template. Directly below it, put the exact tab name in B3 or C3. If you rename the tab, update that cell to match. Leave row 4 visible and empty on every titled worksheet. Start selectors, notes, headers and data on row 5 or below.

## Reader-facing sheet layout

For new reader-facing working sheets or authorized restyling of those sheets, use a compact, presentation-style opening view: a concise unfilled title, modest whitespace and the main results. Choose a table, chart or both to suit the task. Covers follow the front-page guidance in [Workbook Structure](SKILL.md#workbook-structure).

### Cover

For a Cover, read the [Cover instructions](cover_instructions.md). The working-sheet gutters, title border and row layout below apply to working sheets.

### Working sheets

- On working tabs, keep the title unfilled and the space before the main content compact. Put any essential period or unit beside the figures it describes.
- Add a note only when the reader needs it to interpret a result. Keep essential units, warnings and exceptions beside the affected figure. State each assumption, dependency or exception once. Put the condition and what it changes together beside the item it affects. Skip notes that repeat a label or narrate a formula. If several rows need notes, use ordinary cells to the right of the table with a blank spacer column, outside the header fill and borders. Keep those notes on one line. Shorten the text or widen its column to fit. Give a longer required explanation its own space on the sheet where it can wrap. Omit setup and footer blocks. Follow [Citation Requirements](SKILL.md#citation-requirements) for sources and Excel Notes and Comments.
- Add summary/KPI cards only when they clarify the requested decision; do not duplicate a small table or make oversized cards. Name the measure and its benchmark in a comparison heading. Use a neutral label or link its direction to the result when either value can change.
- Choose cards, tables and charts for the task; keep useful trends and comparisons rather than defaulting every summary to a table. Use the width of an analytical Summary: place a compact table beside a useful chart and monthly detail below when that fits the content. Do not turn it into a tall page of prose or shrink fonts to force a layout.

## Use a visually clear layout
When a rule says to format a row or column, apply the format only across the active table or model range, including any deliberately reserved cells. For example, if period keys run from D7 to O7, format D7:O7. Selecting an entire Excel row or column for cell formatting can slow the workbook.

- On working tabs, distinguish headers, inputs, calculations and notes consistently. Use the colors in the supplied template or brand guidance. Without a supplied palette, start with dark text on white. Use the [workbook theme](#workbook-color-themes) for section bands and dividers. Use a neutral fill (#F2F2F2) for ordinary period headers. Use `--neutral-header` on the ranges that use the standard header fill. Check a mixed actual/estimate year against the Finance guide’s active-year fill. Preserve domain styling defaults, like finance input/formula/source colors and dynamic statuses.
- When cases are used, including outside Finance, show `Case Selected:` and the linked case value (for example, `Base`) prominently near the top of each output and build tab. Set the editable case dropdown cell and every linked cell that displays the selected case on another tab to horizontal Center and vertical Middle. Put the restrained dashed or dotted outline around the value cell, close to the content. Keep one editable selector and distinguish the active case from actuals and named comparison cases. On Assumptions, put the linked case value and only essential global inputs directly above the driver table. Emphasize each driver's Active Selection row over its case inputs. Include a short case-number key only for numeric selectors. Do not add unused Owner columns or setup sections, and preserve meaningful existing owners.
- Put purely technical helper rows, such as period keys, immediately above the visible period header. Include a row that numbers months 0, 1, 2 for a lookup, runway hurdle or depreciation schedule. Italicize the populated helper cells. On a new XLSX, group the rows with the export formatter, e.g. `--time-helpers "Forecast!7:7"` when row 8 has the dates. Open the outline, confirm the keys appear in italics, then collapse it before delivery. Keep them inspectable but out of business headers and chart labels. Do not hide useful business calculation steps as helpers.
- In working-sheet tables with 10 pt text, use a 14 pt row height for single-line headers, detail rows and totals. Follow a supplied template’s row dimensions. Use bold or a rule to distinguish a total. Set column widths first. Start each 10 pt table row at 14 pt, even with Wrap Text on. At the final column widths, increase the height only where the displayed text actually runs to another line. Keep the specified font size, exclude off-table notes from row autofit, and check the result at 100% in Excel.
- Keep working titles, headers and input/calculation areas unmerged. Presentation merges require user/template intent; never overwrite content or combine distinct table columns. In reader-facing tables, center column headers horizontally and vertically. For one heading spanning several otherwise empty header cells, use Center Across Selection where supported, or simplify the layout to one header cell. Treat the span as one header group with no internal borders or blank outlined header boxes; never center across distinct headings or populated cells. Working builds may retain useful blank column headers and genuine spacer columns.
- Use yellow/amber for inputs. Follow documented exception styles for overrides, special formulas and one-offs. Put routine instructions about input colors in the reply and not in the file.
- Dark column headers: white text with thin white separators between actual headings, including dates. When a unit or period caption precedes the dates, left-align it on plain fill and start the period band at the first date.
- Section bands: continuous fill and one outside outline, without internal borders; exclude gutters. Keep genuine spacer columns between separate tables or sections blank and unfilled, including their header cells. Use a shallow blank row (about 6 pt) between a section band and the field headers below it. Keep the field headers next to the first data row.
- Give adjacent tables their own heading spans and end each subtotal fill at its table edge. Left-align a long table title over its own columns and check it at 100% zoom.
- Prefer thin/light structural borders, stronger section breaks and no full body-cell grid. Do not apply borders around every filled cell.
- Hide worksheet gridlines by default on new sheets, including inputs, builds and outputs. Preserve an intentional user/reference setting and do not change gridlines during unrelated edits. Gridline visibility is separate from selective structural borders.
- Put needed context in separate cells or ordinary punctuation. Preserve meaningful financial/mathematical labels and symbols, required source quotes, intentional reference conventions and the expressly specified plain `x` navigation markers.
- Use bounded conditional formatting for status, risk, variance and exception cues that must react to edits. Reuse the workbook's existing rules rather than inventing business logic for color. Emphasize affected missing/invalid inputs or failed checks, for example with light-red fill and bold red text for critical errors. Keep valid check values neutral. Do not substitute static error paint or decorative PASS fills.
- On a Gantt, show the full status once beside each task. Use a continuous fill in that status color across its scheduled weeks. Put one legend directly above the week headers with matching colors and live counts for every status, including zero. Show a date warning beside a task only when its dates need attention. Change a status and a finish date to check the counts, bar color and length. Scroll right and check that the legend stays visible.

## Freeze panes

- On a Build, Assumptions or other working tab with a continuous time series, freeze through the visible period-header row so one set of dates serves the schedule as you scroll down. For other long tables, freeze through the field headers. When laying out a source table, place a long document list outside the frozen rows so the field headers stay visible without pinning the whole list.
- When periods, scenarios or other analysis extend to the right, also freeze through the last column needed to identify each row. If A:B are gutters and C holds the labels, freeze A:C. With period headers in row 8, for example, D9 is the first scrollable cell.
- Check both directions in the saved workbook. At a later period and a lower row, the period heading and row label should still be visible together.
- Do not move content or add tabs to accommodate freezing. Preserve existing panes during unrelated edits.
- Do not freeze compact summary, dashboard or cover sheets unless scrolling requires preserving shared headers or row labels.

## Print layout

For each new or restyled tab, choose a print role by what the reader would print. Follow explicit page settings and supplied templates. Use landscape with 0.25-inch margins on all four sides by default. Pass the same role arguments to `set_default_font.py` and `check_style.py` on the saved workbook.

- **Cover.** Use `--print-cover 'Cover!B2:BG40'` with the actual artwork range for this cover. Frame the artwork and title for one landscape page in both directions, centered within the margins. Use the printable aspect of the actual paper. Letter landscape has 10.5 by 8 inches inside quarter-inch margins. Keep the title legible at normal print size. Exclude empty navigation gutters, column/row headings, gridlines, headers and footers. Use widescreen paper or artwork dimensions when requested.
- **Outputs.** Use `--print-output 'Valuation'`. Fit one page across, with height automatic. Repeat exactly the rows above the horizontal freeze line on every printed page: four frozen rows repeat `$1:$4`. A freeze line above row 7 repeats `$1:$6`. With only frozen columns, or no freeze, repeat no rows. Inspect a continuation page to make sure the repeated heading, periods and units are legible.
- **Assumptions, raw data and Actuals.** Reserve blank A1 on new tabs. Use `--print-input 'Assumptions'` to set the print area to `$A$1`. If A1 is already occupied or merged, the formatter preserves it, chooses the nearest available blank cell and reports its address.
- **Builds.** Use the Output role for an existing annual or quarterly model view that fits legibly. Large monthly builds usually use the Input role so their detail stays available in Excel without filling the printed packet. Keep the original periods and calculations. Assign Checks, readme and other supporting tabs with `--print-support 'Checks'` to use landscape and quarter-inch margins while keeping their paper size and print scope. Use the Output role when one of these tabs is intended for readers in the printed packet.

For an explicit schedule layout, the formatter also accepts `--print-repeat-labels 'Schedule!B:D'` and `--print-repeat-headers 'Schedule!6:7'`. Use either these overrides or a role on the same tab. Inspect the first and last printed pages in Excel Print Preview or a PDF, including a continuation when present. Check the Cover fits to its margins and each intended output prints in full. For a Gantt, check that task names, legend and weeks stay together on its last page.

## Table alignment

- Horizontally center the value in each key case selector, linked case display and standalone decision cell. For example, center a short launch verdict in its own cell and left-align the recommendation beside it. Check each such value in the saved workbook with `python3 container_tools/check_style.py output.xlsx --center-value 'Summary!B5'`.
- Left-align row labels and narrative text. In financial tables, use Excel’s native indent on both the statements and their summaries. Give supporting growth and margin labels two levels of indent and type the label without leading spaces. Follow the [finance guide](domain_guidance/financial_models.md#finance-presentation) for other rows. Right-align the body of each numeric, scenario or period result column as a range. Keep short text results such as “Preserved”, “None”, “Input needed” and “n.a.” on the same right edge as the numbers, whether typed or returned by a formula. Apply horizontal alignment explicitly so it holds when a result changes type.
- Center column headers, including visible dates and periods. Set the sheet-wide vertical alignment to Middle before authoring. On a new XLSX, use the saved-workbook `--middle` option after export to cover blank and populated cells without expanding the used range. After formatting, check a text result and an adjacent number in each mixed result block. Preserve formulas, date types and number formats.
- Keep numbers/dates typed with explicit, appropriate formats and clear units. Adjust widths/heights so final content with formatting fits (including signs, parenthesis and units); never stringify values for appearance.
- Italicize brief context/scope/unit notes—not headers, controls, statuses or warnings. In authored labels and numeric commentary, use the source currency symbol for money, % for rates and relative changes, and pts for percentage-point differences. Use # when a count label needs a unit. A label such as “Net hires” stands alone. Write a thousands caption as `($ in 000s)` and a millions caption as `($M)`. Identify the currency when the symbol alone is ambiguous.

## Data formatting rules

- Store numbers, currency, percentages and dates as typed values. Keep true identifiers such as ZIP codes, account IDs and SKUs as text.
- Apply Excel-invariant format codes. Use `#,##0` for counts, `#,##0.0` for one decimal and `"$"#,##0.00` when cents matter. Excel handles local decimal and thousands separators.
- Match the source, template or domain's reporting precision. As a default, use one decimal for analytical percentages, whole percentages for dashboards and two decimals when small differences matter.
- Preserve source dates as numeric, sortable dates. Use a short display appropriate to the workbook's language or location, such as `mm/dd/yy` for the US. Fit the widest date at the saved zoom, including editable date controls above the grid. Check for `#####`. See [Dates and Time Periods](formula_guidelines.md#dates-and-time-periods) for period calculations.

## Typography - Use intentionally but conservatively

- Use one font family across the workbook, including source tabs, summaries, PivotTables and charts. Default to **Helvetica Neue** for new workbooks unless the user or design template specifies a family. When adding a tab to an existing workbook whose formatting is outside the edit, match the established family on the retained tabs. Preserve source values, formulas and types. Set the Normal style and theme heading and body fonts to the chosen family when workbook-wide formatting is in scope.
- Run `check_style.py` against the saved workbook with the chosen family. For PivotTables, refresh on a copy in Excel, save, reopen and run the same font check again. Inspect a populated header, value and total on each refreshed view. If the preview lacks the chosen font, retain its name in the file and report the rendering limitation. Inspect the first working tab at normal zoom for its gutters, unfilled title, continuous row-2 border and centered time headers.
- In a bilingual worksheet title on one line, separate the translations with a spaced pipe, e.g. `行程 | Itinerary`. For stacked translations, insert an in-cell line break, turn on Wrap Text and fit the row so both languages are visible in the requested order. Use `--stacked-text` on those cells and inspect them in Excel, especially merged headings.
- Keep decorative middle dots and inline bullets out of authored headings, labels and decision messages. Use separate cells or a sentence. Run `check_style.py output.xlsx --authored-prose 'Decision!B5:C6'` on the relevant prose ranges. Exclude quotations, source text and technical notation.
- Use **10 pt** for working-sheet text and numbers, including table headers, dashboard metrics and decision boxes. Reserve **14 pt** for the worksheet title in row 2. Follow an explicit user or template size. See [Cover title sizes](cover_instructions.md#native-cells).
- To call out a price or result, bold it or add a thin rule. Keep its label and value the same size as the rest of the table.

## Live inputs and visuals

- Turn off major and minor vertical gridlines on every chart you create or restyle, including charts with secondary axes. When horizontal gridlines help readers judge values, use thin, solid lines in the lightest gray (Excel’s `White, Background 1, Darker 5%`).
- Drive dependent values, charts and status text from editable cells. Use categorical validation where feasible and the dynamic-state formatting above. Invalid/missing inputs must not appear as plausible zeros or success states.
- Prefer compact, formula-linked summaries. Preserve required outputs; avoid redundant tables and oversized KPI cards. Inline bars require explicit request. Follow `features/charts.md` for charts.
