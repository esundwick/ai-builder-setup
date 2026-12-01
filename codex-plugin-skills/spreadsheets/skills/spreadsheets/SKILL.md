---
name: "Spreadsheets"
description: "Use skill when user requests to create, modify, analyze, visualize, or work with spreadsheet files (`.xlsx`, `.xls`, `.csv`, `.tsv`) or Google Sheets with formulas, formatting, charts, tables, and recalculation. Do not use for live controlling Microsoft Excel app or a live Excel session."
---

# Spreadsheets skill
Read entirely for spreadsheet creation, editing, analysis, or visualization.

## Important Instructions

Read this skill and the [Style](style_guidelines.md), [Formula](formula_guidelines.md) and [Writing](writing_quality_instructions.md) guides in full before you build. Add [Finance](domain_guidance/financial_models.md) for a model, forecast or valuation. A project tracker for the same team uses general guidance. Add another [domain](#domain-requirements) when the work calls for it.

Read every line of each required file in order before you start the workbook. Never shorten a required read with `head` or `tail`, keyword matches (`rg`, `grep`, `.match()`) or a preview such as `.slice()`. Return the actual text of every page to the conversation. A filename, line count, summary or success message cannot stand in for the text.

**Check Actuals and Assumptions at the source.** Link each value directly into the Build, for example `=Actuals!G9`. Calculate from the local rows using `=G9*(1+H10)` for growth, `=I9-I13` for a difference and `=SUM(H9:H13)` for a total. The Output links directly to the Build, for example `=Build!F20`. A source check can flag a gap while the Build and Output calculate normally. Use a condition when the business rule requires it and handle an expected calculation error where it occurs.

If any lines are missing or the output is clipped, stop and start the required reading again at page one. If you already started the workbook, set that draft aside. After the full read, redo the requested work from the original inputs. For an edit, start from a fresh copy of the user's workbook and redo only the requested changes.

Set `ARTIFACT_TOOL_DOCS` as described in [Artifact Tool API documentation](#artifact-tool-api-documentation). For a new financial model, run this from the skill directory:

```sh
python3 container_tools/read_guides.py --domain finance --workflow create --artifact-tool-docs "$ARTIFACT_TOOL_DOCS"
```

Read each page in a separate tool response with an 8,000-token output budget. Run the next command printed below the page. Finish when you have seen the full text of every page through `End of required guides`. If the tool keeps cutting off the text, or the reader is unavailable, open each required file in smaller consecutive sections from its first line to its last.

Choose `general` or the applicable domains. Use `--workflow edit` when editing an existing workbook. For a read-only review, omit the workflow option and follow the [Q&A guidance](references/read_only_qna.md). If the first read of SKILL.md was incomplete, add `--include-skill` when starting at page one.

Follow the user and supplied template first. For an unbranded workbook, use the neutral header style and keep the financial input and link colors. Use one font family throughout. Default to Helvetica Neue for new workbooks. On standard working sheets, use 14 pt for the row 2 worksheet title and 10 pt for body cells, including dashboard numbers, prices and decision labels. On a scoped addition, follow the typography of the retained sheets. Preserve unrelated work.

Before delivery, [check the saved workbook](#verification-rules). Trace Excel errors back to the source. Reconcile actuals as supplied. Change an editable driver on a copy and follow it through the Build to the Output, then restore it. Where a missing driver or zero changes a decision, [test that behavior](formula_guidelines.md#required-model-inputs) at its source. Check that an independent figure still holds. For [costs reported on different bases](formula_guidelines.md#comparing-amounts-reported-on-different-bases), test each raw cost and adjustment. Use the [percentage rule](formula_guidelines.md#calculated-percentages) for an undefined rate.

## Decision Boundary
- Google Sheets targeted outputs also require `routing/google_sheets.md`. Otherwise, author local files with artifact tool.

## Tools + Contract Requirements
- Author the spreadsheet with `@oai/artifact-tool` JS and only `load_workspace_dependencies` executables/dependencies, never repo-local deps. If unavailable, check `~/.cache/codex-runtimes/codex-primary-runtime/dependencies/`. Never modify dependency directories.
- In a writable, conversation-specific or tmp directory, create a `node_modules` symlink or Windows junction to the loader `node_modules`.
- Prefer to patch/rerun one `.mjs` builder. No heredocs or duplicate builders.
- Use the provided API reference for supported syntax. Its examples do not set workbook structure, formatting or formula defaults. Do not inspect package internals or prototypes. If blocked, run at most one targeted `workbook.help("<api_or_feature>")` query.
- No `openpyxl`, `xlsxwriter`, or `pandas.ExcelWriter` authoring unless asked, or  `@oai/artifact-tool` is unavailable.
- Read workbook inputs with a typed spreadsheet reader. Preserve numbers, dates, text and blanks through the import. If you copy a block of amounts, compare a sum of the saved values with the source. Use JS or bundled Python for analysis.
- Use `update_plan` for complex work.
- In your final response, omit builders, previews, or other support files unless requested.
- For an inline sheet preview in `artifact_session.js`, declare `let previewBytes` before `artifactSession.run(...)`. After editing the sheet inside the callback, capture the PNG with `const preview = await workbook.render({ sheetName, range, format: "png" })` and `previewBytes = await preview.arrayBuffer()`. When the run returns `status: "succeeded"`, call `await nodeRepl.emitImage(previewBytes)`.

## Artifact Tool API documentation

Set `ARTIFACT_TOOL_DOCS` to `@oai/artifact-tool/docs/spreadsheets` under the Node packages directory returned by `load_workspace_dependencies`. If an existing Artifact Session uses another runtime, use its docs. If a document is missing, report its path.

Before writing Artifact Tool code, read `$ARTIFACT_TOOL_DOCS/API_QUICK_START.md` in full. If the output is truncated, continue where it stopped.

## Spreadsheet (Workbook) Complexity: Workbook Structure & Formulas

A focused task needs one main answer and the inputs and calculations that support it, even if the source has many rows. Keep separate schedules when they serve different readers or update needs. Preserve the requested detail, supplied layout and edit scope.

## Workbook Structure

Use one [workbook color theme](style_guidelines.md#workbook-color-themes) across the Cover, working tabs and charts. Follow the user’s colors or supplied branding first.

### Tab Types & Relationships

Tab types describe the role each part of the workbook plays. They do not require separate tabs. A simple workbook can combine inputs, assumptions, builds and outputs in clearly labeled sections on one worksheet.

**Inputs/Sources and Assumptions feed Builds; Builds calculate results and feed Outputs.** These relationships describe how calculations flow, not the physical tab order. The same rules apply when roles share a tab.

**Input / Sources** contain the data the workbook starts from. Keep dedicated raw source or Actuals areas intact, with original values and source meaning separate from prepared calculations. Cleaning, mapping and source summaries may have their own labeled areas with clear provenance. Put business calculations, including historical calibration from actuals, in the build. Raw source data does not read results back from downstream areas.

**Assumptions** hold the editable drivers and controls used by the builds. When cases are needed, keep one authoritative Case selector on Cover or the main Output tab. Group each driver with its `Active Selection` row first, followed by its labeled case inputs, such as Base and Downside, sharing the same period columns. Prefer these driver groups to separate whole-case blocks for new designs. Select each active driver as described in the [formula guide](formula_guidelines.md). The build links directly to each period's active input. Preserve a supplied layout during narrow edits, and do not add cases or a separate tab when the task does not need them.

Link the displayed case on each worksheet to the one editable selector. The selected assumptions drive one forecast build. On Assumptions, show historical ratios once, linked to the same periods on the actuals build. Keep them separate from the forward-looking drivers.

**Build** tabs pull source inputs and assumptions to combine historical analysis, current results and/or a forecast. Bring the relevant inputs and applicable assumptions into clearly labeled rows or columns, then calculate the results on the build. Keep periods aligned and chronological. Show meaningful steps, subtotals and totals so readers can follow the logic—for example, headcount and compensation driving personnel cost, or revenue less COGS producing gross profit. Each step should do useful work. Do not hide the whole calculation in one dense formula or make the build merely repeat finished results from elsewhere.

For a simple calculation, a small labeled assumption block can sit beside it. For a larger build, link important drivers from their control area and show the useful calculation steps. Use one set of forecast schedules driven by the active assumptions, organized by the business sequence, such as revenue, headcount, vendors and cash. On the detailed build, do not mirror the Assumptions grid or add parallel case columns or forecasts. Apply the selector to the drivers before calculating results.

When the reader needs to compare current cases, show the results together on the saved summary. If the requested simultaneous current results cannot be produced with the supported single-build design, explain the limitation and agree on the calculation or refresh method before building the comparison. Do not omit it, link both cases to the active result, or silently substitute snapshots, `TABLE`, arrays, dense formulas or a hidden second build. Preserve explicit user/template requirements and the separately authorized native-feature and capture workflows below.

**Output / Summary** tabs consolidate the builds and tell the main story. These should link off of Build tabs and might be named “Overview,” “Summary,” “Exec Sum” or “Dashboard,” depending on the task. Bring across finished build results, show how matching totals roll into higher-level totals and put the main summary above the detail. Readers should be able to trace a headline result to its supporting build without finding the same calculation repeated elsewhere. Keep input retrieval and detailed business logic in the owning build/control area. Do not route forecast results through Assumptions before presenting them. Historical references used to set drivers and linked case/period displays remain allowed.

**Check / Audit** tabs review source data and builds for completeness, consistency and reconciliation. They may calculate their own diagnostics, but do not own business calculations or feed assumptions, builds or outputs. Nothing outside the check/audit area should depend on its results.

**Cover** Put a Cover first when creating or explicitly redesigning a branded company-specific financial or operating model or valuation, including a full DCF with one main output. Save it as the active tab. An optional Cover can orient readers in a larger, recurring or shared model or analysis. For a workbook-level request for “graphics” or a “highly visual” workbook, read the [Cover instructions](cover_instructions.md) and include a Cover when it serves the brief. A request for a chart on a particular sheet belongs there. Honor a supplied opening layout, a request to skip the Cover, and the scope of an edit. Open focused or unbranded tasks on the main output by default. When adding a Cover, read [Cover instructions](cover_instructions.md).

**START.HERE, if useful** For workbooks that are new or need refresh instructions, see [the optional START.HERE tab](#writing-structure).
Apply [Style guidance](style_guidelines.md) to these tab and section roles, so formatting helps readers distinguish the main answer, editable inputs and supporting calculations.

### Tab Names

Use concise names that describe each tab's purpose, such as `Check` or `Audit` for a reconciliation tab. Preserve established names during unrelated edits. For new forecast work, use `Forecast review` for review checks, `Forecast variance` for comparisons with a prior forecast, or `Sensitivity` for assumption tests. Do not label these tabs or views `Movement` or `Forecast movement`.

### Tab Order & Progression

For a focused task, start with one view. Use two tabs if the original source needs to stay separate. Add a tab for a distinct reader, substantial calculation, source or refresh step. Keep a short note or check by the task it supports. For examples across industries, see [focused workbook examples](references/workbook_structure_examples.md#focused-workbook-examples-by-domain).


One output worksheet can contain several useful sections. Keep original sources and substantial builds separate when needed; do not create multiple output tabs for the same answer.

The optional Cover comes first on larger or recurring models and analyses when it helps the reader. Follow the [Cover guidance](cover_instructions.md) when using one. Keep the output tabs together on the left, immediately after any Cover. Lead the outputs with the main decision or summary, then other outputs such as financial statements. Outputs can use different columns, such as annual results on a summary and monthly detail on Statements. If there's a separate Assumptions tab, put it next, right beside the first build it drives. Keep the same periods in the same columns across those two tabs. Put historical data and other source inputs to the right of the builds, followed by Checks and any separate update guide. When the two tabs are an output and its input, put them in that order. Within a horizontal build, factors may feed intermediate results from left to right; preserve chronological period columns. Within a single worksheet, inputs and supporting calculations below can feed the main answer above. Preserve an intentional user/reference layout; do not reorganize a narrow edit to enforce this default.

#### Checks and Audit

Checks/Audit are terminal review areas and are not required for focused tasks. They read source/build evidence and may calculate or summarize their own diagnostics within that area. No formula outside a terminal check/audit area may use its results, directly or through helpers, names or dynamic references. This includes assumptions, business calculations, summaries, presented outputs, displayed statuses and output gates. Keep necessary input validation in the owning input/build logic; checks observe it independently. Put a separate Checks or Audit tab after the sources. A separate update guide goes last. In complex workbooks, a divider such as `Internal >>` can group them with source data; follow [Style guidance](style_guidelines.md) for divider and child-tab colors. Preserve useful supplied controls and notes, but do not add separate tabs for a few lines.


### Build Structure and Formula Flow

Arrange labeled rows and columns so a reader can follow starting data, assumptions, useful calculation steps, subtotals and results. Follow the physical layout above; the logical sequence of inputs to results does not require every build to run from top to bottom.

- **Row progression:** make the useful business steps visible, such as quantity × rate, capacity used ÷ capacity available, or a balance plus its movements. Link the clean input and applicable assumption into their own labeled rows, then calculate the result on that build. Do not add trivial steps just to create more rows.
- **Active assumptions:** select the active assumptions once in the control area. In each forecast period, link the labeled driver cell on the Build tab directly to the same period’s Active Selection cell on Assumptions. For example, if Assumptions!H10 holds the selected sales growth rate, enter `=Assumptions!H10` in Build!H9 and use `=G8*(1+H9)` in Build!H8 to forecast sales. Do not bypass the active row, repeat case selection across schedules, put a forecast inside Assumptions or maintain parallel case builds. Resolve a required comparison's calculation and refresh method as described in [Tab Types & Relationships](#tab-types--relationships).
- **Historical reference:** For each available historical driver, link the historical cell on Assumptions directly to the same period’s measure calculated from actuals on the Build tab. Trace the cells: this actuals-only reference must not create a feedback loop from the forecast into its own assumptions.
- **Column progression:** keep comparable items, scenarios and periods aligned. Use the shared headers and controls described in [Anchoring](formula_guidelines.md#anchoring) and [Dates and Time Periods](formula_guidelines.md#dates-and-time-periods), rather than repeating them beside each calculation.
- **Roll-forwards:** show opening balance, relevant movements and closing balance. Normally link each new period's opening balance to the prior period's closing balance, preserving the model's actual timing and conventions.
- **Reuse:** keep one place that owns each calculation, then link matching results into summaries and useful output views. Apply the matching-input, period, unit, rounding and override conditions in [Formula Construction](formula_guidelines.md#formula-construction).

Linking to finished results is useful when a view serves a distinct reader or source workflow. Combine duplicate views within the requested scope.

### Workbook Structure Examples

Use the [worked examples](references/workbook_structure_examples.md) when choosing a layout, from a one-tab tracker to a multi-schedule operating plan.

## Formulas

The [formula guide](formula_guidelines.md) covers construction, anchoring, dates, case selection, project timelines, missing inputs and worked examples. Apply it to formulas you add or edit and their affected dependencies.

## Writing Structure

Give each working tab a short name that describes its job. Leave row 1 empty at its default height. Set column A to Excel width **2.00** when it is a [navigation gutter](style_guidelines.md#gutters). Put the descriptive title in B2 and the exact worksheet tab name in B3. With [A:B gutters](style_guidelines.md#gutters), set A and B to **2.00 each** and start content in C2 and C3. Draw a thin bottom border along row 2 from the title through the last active content column, including intervening blank cells. Match the workbook branding when available. For example, a compact sheet titled `Budget vs Actuals` with a tab named `BvA` shows `Budget vs Actuals` in B2 and `BvA` in B3. Keep the supplied layout on templates and leave raw tables intact. On the main output, give the requested result or decision where the reader first sees the numbers. State the period, comparison and material condition beside the result. When a conclusion should change as the user edits the workbook, link its wording to the same inputs as its figures. Preserve dated source commentary as such.

When someone else will refresh a workbook, check whether they can find what to update and how to verify it. If the update takes several steps across tabs, put them on a `START.HERE` tab at the far right. Use `Start here | For your agent (and you)` in the same title position as the working tabs or in the template’s title cell. Use this exact title for the handoff tab. Identify the source and cells to update, the output affected, and the check that confirms the change. Use a nearby note when it covers the update.

## Workflows
Required:
- `workflows/edit_workflows.md` for existing files/follow-ups.
- `workflows/create_workflows.md` for new files

## Resources
Read the following BEFORE starting the task:

Required:
- `$ARTIFACT_TOOL_DOCS/API_QUICK_START.md` for `artifact_tool` JS API documentation. Read entirely.
- The style, formula and applicable domain guides specified under [Important Instructions](#important-instructions).

As applicable:
- Follow a supplied reference or a request to start from scratch. Use [template selection](references/template-elicitation.md) when the user asks to browse or upload templates. For a recurring team workbook or “use our usual format” without a named reference, look in accessible Drive, recent Google Sheets or Excel workbooks, or local project files. Open the closest match by audience and purpose. Borrow its layout and formatting. Use current sources for figures and assumptions. Link the example in the handoff and say what you borrowed. If none is available, say so and use the workbook defaults unless an exact match is required. For other new workbooks without design direction, use the template picker.
- `references/image-references.md`: if a reference image or screenshot is provided.
- `references/read_only_qna.md`: for Q&/audits
- `features/charts.md`: for creating or editing charts.

<a id="domain-requirements"></a>

## Role and Domain Guidance
Choose a domain by what the workbook needs to calculate. For example, a clinical trial budget may need both Healthcare for patient visits and Finance for spending. A tracker of owners and deadlines can use general guidance.

Guides:
- Finance, corporate finance and FP&A, financial modeling, valuation and investment banking: [Financial models](domain_guidance/financial_models.md). Read the relevant financial requirements below the shared structure, formula and style rules.
- Healthcare: [Healthcare](domain_guidance/healthcare.md)
- Marketing and advertising: [Marketing advertising](domain_guidance/marketing_advertising.md)
- [Scientific research](domain_guidance/scientific_research.md) covers research and product A/B tests, including launch decisions (`--domain science`).

## Create and Edits
For any task that requires modifying or creating a workbook:

See the [style guide](style_guidelines.md#data-formatting-rules) for typed values, date display, number formats and precision.

### Verification Rules

For a workbook with editable cases, test the saved model on a copy. Switch to each requested case and trace the change through the operating schedules to the reported decision, cash and checks. Test a missing selected driver, an unselected blank and a permitted zero. Restore the starting case. Open the intended summary and confirm its formulas and figures survived export.
Use Artifact Tool to verify requested features and results within the authorized changes and their affected dependencies. Match coverage to the scope, complexity and risk. Report unrelated pre-existing defects without repairing them. Reuse checks for unchanged content and keep authoring-only tests out of the delivered workbook.

After completing all edits, call `workbook.recalculate()` once before the final checks below and export. If you make further edits, recalculate again before repeating affected checks and exporting.
```js
workbook.recalculate();
```

1. Inspect labels, values and formulas in key ranges:
```js
const check = await workbook.inspect({
  kind: "table",
  range: "Dashboard!A1:H20",
  include: "values,formulas",
  tableMaxRows: 20,
  tableMaxCols: 12,
});
console.log(check.ndjson);
```

Check what each source row represents, units, reporting periods, and numerators and denominators for rates. Spot-check representative metrics against source data or an independent calculation. Trace headline results through the build to inputs, including named and dynamic references. Confirm the build does useful calculations and does not depend on terminal Checks/Audit. When cases are used, trace each period to its active assumptions. Summary should link to finished results without repeating the build or routing results through Assumptions. An actuals-only historical calibration reference is allowed.

Check formula copying across and down at first, middle and later rows/periods. When the workflow promises extensions, test the next record, period or requested case. Keep notes and overrides tied to stable record IDs after supported sorts or refreshes. Reconcile key totals to independent source controls using the right period aggregation. Apply tolerances appropriate to the units and precision, but compare identifiers, counts and categories exactly. Investigate double-counting or conflicting data and fix confirmed errors within scope.

2. Scan formula errors:
```js
const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!",
  options: { useRegex: true, maxResults: 300 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);
```

Check wrong or shifted references and unintended cycles as well as reported errors. Distinguish deliberate missing-data markers from unexpected failures. Trace unavailable results and zero issue counts through their prerequisites: a failed detail calculation must not disappear into a healthy zero or an understated summary.

3. Verify applicable recalculation in the intended engine. Test representative input changes and boundaries in a disposable copy or restore every temporary edit before delivery. Include blank versus zero, missing/duplicate keys, period cutoffs, overrides and rounding. For cases, change the selector and a later-period driver. Confirm the same build and linked outputs update while actuals remain unchanged. A blank unselected input must not block a valid active case; selecting that case must expose the missing input. Verify any agreed comparison refresh and stale-state behavior separately. Report any engine checks that could not be performed.

For workflows, check that required human inputs have editable fields and that completion guidance accounts for every prerequisite. Complete one prerequisite while leaving another open and confirm the remaining action stays visible. For input-driven rankings and action lists, change an input that should alter the order or included records and verify the list updates. Verify affected charts, status text, validation and conditional formatting react to edits. A saved value, static matrix or unchanged PASS cell is not recalculation proof.

4. Render sheets/ranges to verify visual output. Skip only when the rendered view and its data/formula dependencies are unchanged:
```js
const blob = await workbook.render({ sheetName: "Sheet1", range: "A1:H20", scale: 2 });
```
For creation or broad authorized restructuring, visually review every sheet. For a narrow edit, review the changed view and affected dependencies, then compare all tabs with the source for unintended value, formula, object, validation or style changes. Do not repeatedly render unchanged tabs; investigate any scope-preservation failure.

Inspect at normal zoom with cells unselected. Fix blank/broken charts, low-contrast text, unreadable fonts, clipped headers/numbers, `####`, awkward wrapping, truncated chart labels, default blank sheets and content outside the working area. Check effective cell/chart fonts, fitted row heights and widths, pane boundaries and conditional-format ranges. Logical titles and labels should appear once with a clear layout. Valid check values should stay neutral, with errors and missing inputs visibly distinct. Do not shrink content to force a fit.

Keep output compact: avoid arbitrary formula-count checks, assumptions about file storage and huge NDJSON dumps.

5. Export:
```js
await fs.mkdir(outputDir, { recursive: true });
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(`${outputDir}/output.xlsx`);
```

6. Check the saved XLSX with the bundled Python and the tools in this skill. Use the actual ranges in the workbook.
   - Apply the [Excel calculation settings](formula_guidelines.md#circular-references-and-iterative-calculation) to every saved XLSX. For an edit, run `python3 container_tools/set_default_font.py output.xlsx --calculation-only`. For a new workbook, the formatter below applies them. If the user specifies other settings, apply and verify those instead (pass `--keep-calculation` to the new-workbook formatter).
   - On a **new** XLSX export, run `python3 container_tools/set_default_font.py output.xlsx --middle` to set the workbook font defaults and vertical Middle across each sheet. Choose a [print role for each new tab](style_guidelines.md#print-layout). Pass the same roles to the formatter and the saved-workbook check. Then run `python3 container_tools/check_style.py output.xlsx --middle --title 'Summary!B2:D2' --gutter 'Summary!A'`. Repeat `--title` for every titled working sheet using its intended content width. For every authored tab with navigation gutters, pass `--gutter 'Sheet!A'` or `--gutter 'Sheet!A:B'`. Pass each visible time-series header, e.g. `--period-header 'Summary!C6:H6'`. If a calculation-only row sits above it, group that row using the formatter's [time helper option](style_guidelines.md#use-a-visually-clear-layout). Check default neutral section and period bands too, e.g. `--neutral-header 'Summary!B7:G7'`. Exclude editable inputs and status cells. For financial statements and summaries, pass each supporting growth or margin label range to **both commands**, e.g. `--supporting-labels 'Summary!B16:B17'`. The first command sets the Excel indent and the second checks the saved cells. For each comparison block that mixes numeric and text results, also pass its value cells, e.g. `--result-body 'Review!C6:D17'`. Exclude headers, row labels and notes. Pass the same `--font` to both tools only when the user or design template specifies a family. On a narrow styling edit, inspect just the affected ranges against the same rules.
   - After setting column widths and styling totals, set the single-line rows in each 10 pt working table to 14 pt, e.g. `sheet.getRange("B8:G12").format.rowHeight = 14`. For a wrap-enabled table row, fit its content at the final column widths (e.g. `row.format.autofitRows()` for an unmerged row) and inspect the rendered text. Keep the row at 14 pt when it fits on one line. If more lines are visible, fit just that row and check the last line, especially in merged cells. Export and rerun the saved style check. Pass rows you confirmed fit one line to `--single-line-rows 'Sheet!B8:G12'` when they have Wrap Text on. Use `--preserve-row-heights SHEET` only for dimensions set by the user or a supplied template.
   - Check the saved font sizes of any custom decision block, including its labels and numeric values, e.g. `python3 container_tools/check_style.py output.xlsx --decision-range 'Review!B5:C9'`. The `--title` and `--print-output` scopes also check numeric body values. Pass `--body-size` with the required size when an explicit template or user instruction overrides the standard 10 pt.
   - After all writes, run `python3 container_tools/check_formulas.py output.xlsx`. Pass the ranges that only carry values with repeatable `--direct-link` arguments, e.g. `--direct-link 'Output!D8:J8'`. Pass ordinary total rows with `--subtotal 'Build!F14:J14'`. Resolve flagged count and status conditions. Use the math directly, or give the specific business requirement and cells with `--business-rule 'Output!B10' 'All 12 months must be reported to certify the year'`. When the brief requires cases, pass `--require-cases --selector 'Cover!C5'` with the actual case cell. For a case model, add `--active 'Assumptions!D10:O10'` for **each** active driver range, including single-cell drivers. For a narrow edit, use `--scope 'Sheet!B4:H12'` for each edited range and inspect any changed workbook-level expressions separately. Resolve every reported violation of the [formula guide](formula_guidelines.md) in the authored ranges.
   - For a native Google Sheet, check the authored formulas, font and title borders on the saved sheet.

   Use native hyperlink relationships for fixed source URLs. When a link target must be calculated, verify that the saved formula has a valid display value. Excel can demand repair if an exporter writes diagnostic prose as an error value. Correct the export and rerun the saved-workbook checks. Preserve existing native links during edits. If a feature requires direct worksheet XML editing, insert its element in schema order. In particular, `hyperlinks` belongs before `printOptions`, `pageMargins`, `pageSetup` and drawings. Appending it after existing margins can cause Excel to replace the entire sheet on open.

   To diagnose worksheet order alone, run `python3 container_tools/check_worksheet_order.py output.xlsx`. A failure names the worksheet part and misplaced element. Correct the writer, export again and check the new file. If Excel requests recovery, treat the export as failed and verify the fix by reopening the file and inspecting the affected sheet and feature.

Inspect the saved file when an affected feature or export concern requires it. Verify requested or preserved native features in the intended engine, including any explicitly required Data Table input/output behavior. Check iteration and capture behavior separately when used.

Finalize only after successful export and the applicable checks. Report what was performed and any remaining limitations. Formula text, a preview and a successful export do not establish native-application behavior.
- Do not export extra `.xlsx` variants unless asked.

### Citation Requirements
These are defaults for new workbooks: user instructions, reference/template conventions and domain guidance take precedence. For edits, follow the workbook’s existing citation practices.
- Cite real sources when they exist. Use native hyperlinks for fixed web citations. Use a formula when a link changes with an input. Inspect the saved target or formula for each authored citation, including links with section anchors. Preserve source fields that are intentionally literal text.
- Keep citations and sources in one place: an existing input tab (sources or data tab) or in the correct input section in a tab, alongside the input data.
- There are two ways to cite a source:
  1. (Preferred) Inline in the input tab when the tab exists.
    - If there are multiple unique sources (different pages/lines don't count), inline them in an adjacent cell at the table's end, with one column as a buffer, when a table exists
    - If there is a single source, just have a single cell above the data, left aligned.
  2. (Fallback) Cell note, not a comment/thread, with the citation
    Only do this for hardcoded inputs not on a separate input tab, such as an input area on a build sheet. For adjacent cells in the same row or column that come from the same source, do not add duplicate cell notes. Never add citation notes to titles or headers.
- If there is no clear place for sources, return sources in chat. Do not add a tab just for citations.
- Citation format should follow best practice for domain, default to `(Source: Company 10-K, FY2026, Page 20, Revenue Note, [URL LINK])`. For URLs, be sure to underline the text to indicate the link to the user.
- Do not add citations, comments or notes to cover/presentation tabs or output regions unless requested. On a mixed-use sheet, citations may sit beside the input data, outside the output region.
- When comments are requested, keep them succinct, minimal and easy to read.
- Do not add a different annotation type to a cell that already has one. Update an existing note/comment/thread rather than layering another system over it.
- Do not add cell comments unless the user requests them. Preserve existing annotations.

## Completion Criteria
### Criteria for Question / Read only requests
- Answer from the available workbook context. Do not edit or overwrite unless the user asks for a workbook change.

### Criteria for all create and edit requests
Complete only when:
- Content is populated, addresses the user's request, and formulas compute, with no obvious formula errors in key scanned ranges (including bad-reference, off-by-one or circular errors).
- Deliverable is saved as an `.xlsx` in `outputs/<unique_thread_id>/`.
- Visual verification passes: organized, legible layout matches requested style or default/existing edit baseline; all important numbers/callouts are visible; numbers, text, charts and content are unclipped without awkward wrapping.
- Required controls, charts, panes and requested features exist.

## Error Recovery
On first tool or API error:
1. Read error text.
2. Consult the selected workflow's targeted help or schema discovery only if needed.
3. Retry with minimal patch (not full rewrite).
4. Continue from existing workbook state.

Do not loop indefinitely on similar failures.

## Final response

### Final Response Citations

- **Create/edit:** for created or edited spreadsheets, cite each final deliverable exactly once with `purpose="output"`, in its own paragraph. Briefly describe the result without repeating its filename, path, or link. Never put output directives inside prose or list items.
- **Q&A and summaries:** Every file whose contents you summarize or use to support an answer MUST receive a `:codex-file-citation{...}` with `purpose="source"` in the final response. Use the source citation in place of the filename, wherever the filename would appear. Do not write the filename separately and append its citation at the end. Files merely inspected but not used in the answer need no citation. Do not emit output citations for unchanged files or read-only answers.

- Emit `:codex-file-citation{...}` directly, without backticks, code fences, or a Markdown-link wrapper. Use verified targets only. No need to cite or reference intermediate work.

For file citations, set `path` to the verified absolute file path on the task host. Omit `mode`.

Some illustrative examples, real responses use verified targets outside code fences.

```text
:codex-file-citation{path="/abs/path/book.xlsx" artifact_kind="workbook" purpose="output"}
```

```text
The review of :codex-file-citation{path="/abs/path/book.xlsx" artifact_kind="workbook" purpose="source"} is due Friday.
```

### Additional citation guidance


For substantive whole-workbook claims, use a plain source citation. Otherwise use the narrowest reliable `sheet` + `range`, including the exact cell for a discrete value. Cite discontiguous cells separately where they support the answer. For objects, use `sheet` + exact inspected `object_id`; add `object_kind`/`label` only when useful. Never cite a sheet alone or guess locators. Cite only distinct inputs, drivers, formulas, or results the answer needs.

```text
Revenue falls because the growth assumption is negative in :codex-file-citation{path="/abs/path/book.xlsx" purpose="source" artifact_kind="workbook" sheet="Revenue Model" range="C27"}.
```

- Calculations: cite only distinct inputs, drivers, formulas, or results the answer needs.



## Comment Author
- If the authenticated/user profile or env context provides a user display name, use it as the threaded comment display name unless the user requests another name. Default to `User`.

## Source, PDF, and Attachment Processing
- For attachment references, include only the file/section/table details needed to locate supporting data. Do not paste large PDF excerpts unless requested.
- Bundled Python libraries available in the bundled runtime environment for extraction/analysis include `pandas`, `numpy`, `pypdf`, `python-docx`, and `reportlab`. You may read/extract in separate scripts if needed.
- Bundled JS libraries available for document/PDF work include `docx`, `pdf-lib`, and `pdfjs-dist`.
