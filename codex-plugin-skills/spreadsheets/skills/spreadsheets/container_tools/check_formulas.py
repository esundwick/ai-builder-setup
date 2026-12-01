"""Check exported workbook formulas without saving the file.

Editable-case brief: check_formulas.py model.xlsx --require-cases --selector 'Cover!C5' --active 'Assumptions!F8:Q8'
Percentage-formatted quotients are inspected automatically. For other calculated rates repeat --percentage 'Bridge!D12:H12' for saved result and error-fallback checks.
For cells that carry a value, repeat --direct-link 'Output!D8:J8' to require a bare cell reference.
For ordinary totals, repeat --subtotal 'Build!D14:J14'. A declared total must sum the detail references directly.
Review IF conditions that use COUNT equality or compare status to OK, READY or VALID. Describe any business rule that requires the gate with --business-rule 'Sheet!A1:B1' 'Reason from the brief or input check'.
Narrow edits: repeat --scope 'Sheet!A1:B9' for the edited ranges. Always supply
every Active Selection range via --active when the model uses cases. Simple
selectors can use A1 references or defined names bound to a single absolute
in-workbook cell. Other defined-name expressions require separate verification.
"""
import argparse
from collections import Counter, defaultdict
from pathlib import Path
from functools import lru_cache
from runpy import run_path
import re
import sys
from xml.etree.ElementTree import ParseError
from zipfile import BadZipFile
from zlib import error as DecompressionError

from openpyxl import load_workbook
from openpyxl.formula import Tokenizer
from openpyxl.formula.tokenizer import TokenizerError
from openpyxl.utils.cell import column_index_from_string
from openpyxl.worksheet.cell_range import CellRange

CELL = r"\$?([A-Z]{1,3})\$?([1-9][0-9]{0,6})"
REFERENCE = re.compile(r"(?:(?P<sheet>'(?:[^']|'')+'|[\w.]+)!)?" + CELL, re.I)
COUNT_WRAPPED_LINK = re.compile(
    r'=\s*IF\s*\(\s*COUNT\s*\(\s*(?P<source>' + REFERENCE.pattern
    + r')\s*\)\s*=\s*1\s*,\s*(?P=source)\s*,\s*""\s*\)\s*', re.I)
QUOTED = re.compile(r'''"(?:[^"]|"")*"|'(?:[^']|'')*'|\[[^\[\]]*\]''')
FORBIDDEN = re.compile(r"(?<![\w.])(?:_xlfn\.)?ISNUMBER\s*\(", re.I)
COMMA = re.compile(r",(?=(?:[^']*'[^']*')*[^']*$)")


def sheet_name(s):
    return s[1:-1].replace("''", "'") if s.startswith("'") and s.endswith("'") else s


def ref_ok(s, sheets):
    match = REFERENCE.fullmatch(s.strip())
    if not match:
        return False
    sheet, col, row = match.groups()
    return (sheet is None or sheet_name(sheet).casefold() in sheets) and (
        column_index_from_string(col) <= 16384 and int(row) <= 1048576
    )


def cross_sheet_pulls(formula, current_sheet, sheets):
    """Find scalar wrappers even when a business calculation contains the call."""
    if "!" not in formula or not re.search(r"\b(?:IF|IFERROR|IFNA|SUM)\s*\(", formula, re.I):
        return
    try:
        tokens = [t for t in Tokenizer(formula).items if t.type != "WSPACE"]
    except (TokenizerError, IndexError):
        return  # Declared handoff ranges still require an exact reference.

    calls = []
    for i, token in enumerate(tokens):
        if token.subtype == "OPEN":
            calls.append((token.value.upper(), [i]))
        elif token.subtype == "ARG" and token.type == "SEP" and calls:
            calls[-1][1].append(i)
        elif token.subtype == "CLOSE" and calls:
            op, cuts = calls.pop()
            if op not in {"IF(", "IFERROR(", "IFNA(", "SUM("}:
                continue
            cuts.append(i)
            args = ["".join(t.value for t in tokens[a + 1:b]) for a, b in zip(cuts, cuts[1:])]
            if op == "IF(" and len(args) == 3:
                test, value, fallback = args
            elif (op == "SUM(" and len(args) == 1) or (op in {"IFERROR(", "IFNA("} and len(args) == 2):
                value = args[0]
            else:
                continue
            ref = REFERENCE.fullmatch(value)
            if not ref or not ref["sheet"] or not ref_ok(value, sheets):
                continue
            if sheet_name(ref["sheet"]).casefold() == current_sheet.casefold():
                continue
            if op == "IF(":
                guard = re.fullmatch(r"COUNT\((.+)\)=1", test, re.I)
                if guard and guard[1].casefold() == value.casefold():
                    yield "wrapped", value
                elif fallback == '""' and re.fullmatch(REFERENCE.pattern + r'="(?:OK|READY|VALID)"', test, re.I):
                    yield "review", value  # A status may be a genuine business condition.
            else:
                yield "wrapped", value


def formula_tokens(formula):
    try:
        return [t for t in Tokenizer(formula).items if t.type != "WSPACE"]
    except (TokenizerError, IndexError):
        return []


def ordinary_sum(formula):
    """A SUM over one or more references, including table and named ranges."""
    tokens = formula_tokens(formula)
    return (len(tokens) >= 3 and len(tokens) % 2 == 1
            and tokens[0].value.upper() == "SUM(" and tokens[-1].subtype == "CLOSE"
            and all(t.type == "OPERAND" and t.subtype == "RANGE" for t in tokens[1:-1:2])
            and all(t.type == "SEP" and t.subtype == "ARG" for t in tokens[2:-1:2]))


def guarded_condition(formula):
    """Find count equality and status tests inside IF conditions, including nested AND/OR."""
    if not re.search(r'\bIF\s*\(', formula, re.I) or not re.search(r'COUNT\s*\(|"(?:OK|READY|VALID)"', formula, re.I):
        return None
    tokens = formula_tokens(formula)
    # A source or decision check can report a text status without gating an amount.
    if (len(tokens) >= 6 and tokens[0].value.upper() == "IF(" and tokens[-1].subtype == "CLOSE"
            and [t.subtype for t in tokens[-5:-1]] == ["ARG", "TEXT", "ARG", "TEXT"]):
        return None
    frames = []
    kinds = set()
    for i, token in enumerate(tokens):
        previous = tokens[i - 1].value if i else None
        following = tokens[i + 1].value if i + 1 < len(tokens) else None
        if token.subtype == "OPEN":
            frames.append([token.value.upper(), 0, previous])
        elif token.type == "SEP" and token.subtype == "ARG" and frames:
            frames[-1][1] += 1
        elif token.subtype == "CLOSE" and frames:
            name, _, before = frames.pop()
            if name != "COUNT(" or "=" not in (before, following):
                continue
            if any(name == "IF(" and branch == 0 for name, branch, _ in frames):
                kinds.add("COUNT equality")
        elif (token.subtype == "TEXT" and token.value.upper() in {'"OK"', '"READY"', '"VALID"'}
              and any(name == "IF(" and branch == 0 for name, branch, _ in frames)):
            criteria = any(name in {"COUNTIF(", "COUNTIFS("} and branch % 2 == 1 for name, branch, _ in frames)
            if "=" in (previous, following) or criteria:
                kinds.add("status test")
    return " and ".join(sorted(kinds)) if kinds else None


def defined_refs(book, ws, sheets):
    names = {}
    for owner in [book, *book.worksheets]:
        for name in owner.defined_names.values():
            expr = (name.attr_text or "").lstrip("=")
            simple = (ref_ok(expr, sheets) and (owner is not book or "!" in expr)
                      and bool(re.search(r"\$[A-Z]{1,3}\$[1-9]\d*$", expr, re.I)))
            key = name.name.casefold()
            if owner is book or owner is ws:
                names[key] = simple
            if owner is not book:
                names[f"{owner.title.casefold()}!{key}"] = simple
    return names


class UnverifiedName(ValueError):
    """A defined name exists, but requires separate resolution in the target engine."""


def selected_formula(formula, sheets, names=None):
    def input_ref(arg):
        if ref_ok(arg, sheets):
            return True
        tab, bang, name = arg.rpartition("!")
        key = (sheet_name(tab) + bang + name).casefold()
        if names and key in names:
            if names[key]:
                return True
            raise UnverifiedName(arg)
        return False

    call = re.fullmatch(r"=\s*(CHOOSE|OFFSET)\s*\((.*)\)\s*", formula, re.I | re.S)
    if not call:
        return False
    args = [arg.strip() for arg in COMMA.split(call[2])]
    if call[1].upper() == "CHOOSE":
        return 3 <= len(args) <= 255 and all(input_ref(arg) for arg in args)
    if not 3 <= len(args) <= 5 or not input_ref(args[0]):
        return False
    if any(arg != "1" for arg in args[3:]):
        return False  # Each active cell returns a single driver.
    has_selector = False
    for offset in args[1:3]:
        if re.fullmatch(r"[+-]?\d+", offset):
            continue
        ref = re.sub(r"\s*[+-]\s*1$", "", offset)
        if not input_ref(ref):
            return False
        has_selector = True
    return has_selector


def regions(specs, sheets):
    output = defaultdict(list)
    for spec in specs:
        tab, separator, address = spec.rpartition("!")
        actual = sheets.get(sheet_name(tab).casefold())
        if not separator or actual is None:
            raise ValueError(f"Unknown or missing worksheet in {spec!r}")
        if not re.fullmatch(CELL + "(?::" + CELL + ")?", address, re.I):
            raise ValueError(f"Expected an A1 cell or finite rectangle in {spec!r}")
        area = CellRange(address)
        if area.max_col > 16384 or area.max_row > 1048576:
            raise ValueError(f"Out-of-bounds range {spec!r}")
        output[actual].append(area)
    return output


def case_selector_issue(book, spec, sheets):
    if not spec:
        return "Supply --selector SHEET!CELL for the editable case dropdown."
    sheet, ranges = next(iter(regions([spec], sheets).items()))
    area = ranges[0]
    if area.min_row != area.max_row or area.min_col != area.max_col:
        return f"{spec}: select one cell"
    ws = book[sheet]
    cell = ws.cell(area.min_row, area.min_col)
    if (ws.sheet_state != "visible" or ws.row_dimensions[cell.row].hidden or
            any(col.hidden and col.min <= cell.column <= col.max for col in ws.column_dimensions.values())):
        return f"{spec}: selector must be visible"
    if cell.value in (None, "") or cell.data_type in ("f", "e") or (ws.protection.sheet and cell.protection.locked):
        return f"{spec}: expected an editable selected case"
    for dv in ws.data_validations.dataValidation:
        if dv.type != "list" or dv.showDropDown or not dv.formula1 or cell.coordinate not in dv.sqref:
            continue
        source = dv.formula1.strip()
        if source.startswith('"') and source.endswith('"'):
            options = {option.strip().casefold() for option in source[1:-1].split(",") if option.strip()}
            if len(options) < 2 or str(cell.value).strip().casefold() not in options:
                return f"{spec}: expected a selected member of a list with at least two cases"
        return None  # Range-backed lists and case switching are exercised in the target engine.
    return f"{spec}: expected a visible case dropdown"


def audit(book, active_specs, scope_specs, require_cases=False, selector=None, direct_specs=(), subtotal_specs=(), business_specs=()):
    sheets = {ws.title.casefold(): ws.title for ws in book.worksheets}
    active, scope = regions(active_specs, sheets), regions(scope_specs, sheets)
    direct = regions(direct_specs, sheets)
    subtotals = regions(subtotal_specs, sheets)
    business = regions(business_specs, sheets)
    counts, examples = Counter(), defaultdict(list)
    status_examples = []

    def report(kind, place, count=1):
        counts[kind] += count
        if len(examples[kind]) < 6:
            examples[kind].append(place)

    def check_text(text, place):
        if isinstance(text, str):
            expression = QUOTED.sub(" ", text)
            if FORBIDDEN.search(expression):
                report("ISNUMBER expression", place)
            if "#REF!" in expression.upper():
                report("broken #REF! reference", place)

    if require_cases or selector:
        selector_issue = case_selector_issue(book, selector, sheets)
        if selector_issue:
            report("missing or invalid case selector", selector_issue)
        if not active:
            report("missing Active Selection scope", "Supply --active for each required driver range.")

    for ws in book.worksheets:
        areas = scope.get(ws.title, [])
        link_ranges = set(direct.get(ws.title, ()))
        link_cells_seen = Counter()
        sum_ranges = set(subtotals.get(ws.title, ()))
        sum_cells_seen = Counter()
        cells = ws._cells  # Existing cells only; iter_rows can expand a sparse used range.
        for area in areas:
            if not any(cell.value is not None and cell.coordinate in area for cell in cells.values()):
                print(f"{ws.title}!{area}: no populated cells in --scope", file=sys.stderr)
        for cell in cells.values():
            declared = [area for area in link_ranges if cell.coordinate in area]
            if declared:
                link_cells_seen.update(declared)
                if not (cell.data_type == "f" and isinstance(cell.value, str)
                        and cell.value.startswith("=") and ref_ok(cell.value[1:], sheets)):
                    report("invalid direct link", f"{ws.title}!{cell.coordinate}: expected a bare cell reference")
            declared_sums = [area for area in sum_ranges if cell.coordinate in area]
            if declared_sums:
                sum_cells_seen.update(declared_sums)
                if not (cell.data_type == "f" and isinstance(cell.value, str) and ordinary_sum(cell.value)):
                    report("invalid ordinary total", f"{ws.title}!{cell.coordinate}: sum its detail references directly")
            if cell.data_type == "f" and (not scope or any(cell.coordinate in r for r in areas)):
                formula = getattr(cell.value, "text", cell.value)
                place = f"{ws.title}!{cell.coordinate}"
                check_text(formula, place)
                if isinstance(formula, str) and not any(cell.coordinate in r for r in business.get(ws.title, ())):
                    condition = guarded_condition(formula)
                    if condition:
                        report("unreviewed IF condition", f"{place} ({condition})")
                wrapped = COUNT_WRAPPED_LINK.fullmatch(formula) if isinstance(formula, str) else None
                if not declared and wrapped and ref_ok(wrapped["source"], sheets):
                    report("COUNT-wrapped direct link", f"{place} should use ={wrapped['source']}")
                elif not declared and isinstance(formula, str):
                    for kind, source in cross_sheet_pulls(formula, ws.title, sheets):
                        if kind == "wrapped":
                            report("wrapped cross-sheet value", f"{place}: use {source} directly in this expression")
                            break
                        if len(status_examples) < 6:
                            status_examples.append(f"{place}: {source}")

        for area in sum_ranges:
            size = (area.max_row - area.min_row + 1) * (area.max_col - area.min_col + 1)
            missing = size - sum_cells_seen[area]
            if missing:
                report("invalid ordinary total", f"{ws.title}!{area}: {missing} absent cells", missing)

        for area in link_ranges:
            size = (area.max_row - area.min_row + 1) * (area.max_col - area.min_col + 1)
            missing = size - link_cells_seen[area]
            if missing:
                report("invalid direct link", f"{ws.title}!{area}: {missing} absent cells", missing)

        names = defined_refs(book, ws, sheets) if ws.title in active else {}
        for area in active.get(ws.title, []):
            checked = 0
            for cell in cells.values():
                if not (area.min_row <= cell.row <= area.max_row and
                        area.min_col <= cell.column <= area.max_col):
                    continue
                checked += 1
                place = f"{ws.title}!{cell.coordinate}"
                try:
                    valid = (cell.data_type == "f" and isinstance(cell.value, str)
                             and selected_formula(cell.value, sheets, names))
                except UnverifiedName as exc:
                    report("Active Selection requires defined-name verification", f"{place} ({exc})")
                    continue
                if not valid:
                    report("invalid Active Selection", place)
            missing = (area.max_row - area.min_row + 1) * (area.max_col - area.min_col + 1) - checked
            if missing:
                report("invalid Active Selection", f"{ws.title}!{area}: {missing} absent cells", missing)

        def included(ranges):
            return not scope or any(not r.isdisjoint(s) for r in ranges for s in areas)

        for dv in ws.data_validations.dataValidation:
            if included(dv.sqref.ranges):
                for text in (dv.formula1, dv.formula2):
                    check_text(text, f"{ws.title}!{dv.sqref} data validation")
        for block in ws.conditional_formatting:
            if included(block.sqref.ranges):
                for rule in ws.conditional_formatting[block]:
                    for text in rule.formula:
                        check_text(text, f"{ws.title}!{block.sqref} conditional formatting")
                    for scale in (rule.colorScale, rule.dataBar, rule.iconSet):
                        if scale is not None:
                            for point in scale.cfvo:
                                if point.type == "formula":
                                    check_text(point.val, f"{ws.title}!{block.sqref} formatting threshold")
        for table in ws.tables.values():
            bounds = CellRange(table.ref)
            for col, field in enumerate(table.tableColumns, start=bounds.min_col):
                column = CellRange(min_col=col, max_col=col, min_row=bounds.min_row, max_row=bounds.max_row)
                if included([column]):
                    for formula in (field.calculatedColumnFormula, field.totalsRowFormula):
                        if formula is not None:
                            check_text(formula.attr_text, f"{ws.title}!{table.name}[{field.name}]")
        if not scope:
            for name in ws.defined_names.values():
                check_text(name.attr_text, f"{ws.title} defined name {name.name}")
    if not scope:
        for name in book.defined_names.values():
            check_text(name.attr_text, f"workbook defined name {name.name}")
    if status_examples:
        print("Review status-gated values. If the condition only verifies the source, "
              "use a direct link. Keep conditions required by the business rule. "
              + ", ".join(status_examples), file=sys.stderr)
    return counts, examples


def percentage_formula_issues(formula):
    """Check the written quotient policy. A raw-input edit independently verifies the actual denominator."""
    if not isinstance(formula, str) or not ("/" in formula or "IFERROR" in formula.upper()):
        return False, []
    # Build only the argument boundaries. Quoted text, quoted sheets and structured references remain tokens.
    args = [[]]
    parents = []
    has_quotient = False
    try:
        for token in Tokenizer(formula).items:
            if token.type == "OPERATOR-INFIX" and token.value == "/":
                has_quotient = True
            if token.type == "WSPACE":
                continue
            if token.subtype == "OPEN":
                child = [[]]
                args[-1].append((token.value.upper(), child))
                parents.append(args)
                args = child
            elif token.subtype == "CLOSE":
                args = parents.pop()
            elif token.type == "SEP" and token.subtype == "ARG":
                args.append([])
            else:
                args[-1].append(token.value)
    except (TokenizerError, IndexError):
        return has_quotient, ["unsupported percentage formula syntax; verify the denominator"]
    if parents:
        return has_quotient, ["unbalanced percentage formula; verify the denominator"]

    issues = set()
    def inspect(terms, protected=False):
        for i, term in enumerate(terms):
            if isinstance(term, tuple):
                op, branches = term
                fallback = branches[-1]
                guarded = op == "IFERROR(" and len(branches) == 2 and fallback == ['"n.a."']
                if op == "IFERROR(" and len(fallback) == 1 and isinstance(fallback[0], str):
                    if fallback[0] == '""' or re.fullmatch(r"0+(?:\.0*)?|\.0+", fallback[0]):
                        issues.add("IFERROR masks a percentage error as zero or empty text")
                for idx, branch in enumerate(branches):
                    inspect(branch, protected or (guarded and idx == 0))
            elif term == "/" and not protected:
                # An explicit positive constant such as /100 can never be a zero denominator.
                divisor = terms[i + 1] if i + 1 < len(terms) else None
                if not (isinstance(divisor, str) and re.fullmatch(r"(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?", divisor, re.I) and float(divisor) != 0):
                    issues.add("percentage division needs IFERROR with the text fallback n.a.")
    inspect(args[0])
    return has_quotient, sorted(issues)


@lru_cache(maxsize=512)
def percentage_format(code):
    # Strip literal, escaped, alignment-fill and bracket tokens before reading numeric format sections.
    raw = re.sub(r'"(?:[^"\\]|\\.)*"|\\.|_.|\*.|\[[^]]*\]', '', code or "")
    return any("%" in section for section in raw.split(";")[:3])


def percentage_issues(book, cached, specs, scope_specs):
    """Check explicit outputs and percentage-formatted quotient formulas inside the current scope."""
    sheets = {ws.title.casefold(): ws.title for ws in book.worksheets}
    declared, scope = regions(specs, sheets), regions(scope_specs, sheets)
    for ws in book.worksheets:
        found = Counter()
        for cell in ws._cells.values():
            if cell.data_type != "f":
                continue
            explicit = {r for r in declared.get(ws.title, []) if cell.coordinate in r}
            found.update(explicit)
            if not explicit and (not percentage_format(cell.number_format)
                                 or scope and not any(cell.coordinate in r for r in scope.get(ws.title, []))):
                continue
            quotient, issues = percentage_formula_issues(getattr(cell.value, "text", cell.value))
            if not explicit and not quotient:
                continue
            address = f"{ws.title}!{cell.coordinate}"
            result = cached[ws.title][cell.coordinate]
            if not (result.data_type == "s" and result.value == "n.a."
                    or result.data_type == "n" and type(result.value) in (int, float)):
                yield f"{address}: expected a saved number or the text n.a., found {result.value!r}"
            for issue in issues:
                yield f"{address}: {issue}"
        for area in set(declared.get(ws.title, [])):
            expected = (area.max_row - area.min_row + 1) * (area.max_col - area.min_col + 1)
            if found[area] < expected:
                yield f"{ws.title}!{area}: {expected - found[area]} declared percentage cells lack a formula"


def cached_errors(cached, scope_specs):
    areas = regions(scope_specs, {ws.title.casefold(): ws.title for ws in cached.worksheets})
    for ws in cached.worksheets:
        for result in ws._cells.values():
            if result.data_type == "e":
                if not areas or any(result.coordinate in r for r in areas.get(ws.title, [])):
                    yield f"{ws.title}!{result.coordinate}: {result.value}"


def calculation_issues(settings, args):
    # Excel can omit attributes that equal the file format's defaults.
    for field, default, expected in (
            ("calcMode", "auto", args.calc_mode),
            ("iterate", False, args.iteration == "on"),
            ("iterateCount", 100, args.max_iterations),
            ("iterateDelta", 0.001, args.max_change)):
        value = getattr(settings, field, None)
        actual = default if value is None else value
        if actual != expected:
            yield f"{field} is {actual!r}, expected {expected!r}"


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("workbook")
    calc = parser.add_argument_group("Expected workbook settings (override only when requested)")
    calc.add_argument("--calc-mode", choices=("autoNoTable", "auto", "manual"), default="autoNoTable")
    calc.add_argument("--iteration", choices=("on", "off"), default="on")
    calc.add_argument("--max-iterations", type=int, default=100)
    calc.add_argument("--max-change", type=float, default=0.001)
    parser.add_argument("--require-cases", action="store_true",
                        help="The brief requires editable operating cases. Require a selector and nonempty active driver scope.")
    parser.add_argument("--selector", metavar="SHEET!CELL", help="The visible editable case dropdown.")
    parser.add_argument("--active", action="append", default=[], metavar="SHEET!RANGE")
    parser.add_argument("--scope", action="append", default=[], metavar="SHEET!RANGE")
    parser.add_argument("--direct-link", action="append", default=[], metavar="SHEET!CELL[:CELL]",
                        help="Require each declared cell to contain only an in-workbook A1 reference.")
    parser.add_argument("--subtotal", action="append", default=[], metavar="SHEET!RANGE",
                        help="Require ordinary totals to be a simple SUM of references.")
    parser.add_argument("--business-rule", action="append", nargs=2, default=[], metavar=("SHEET!RANGE", "REASON"),
                        help="An explicit business requirement or source check that needs the identified count or status condition.")
    parser.add_argument("--percentage", action="append", default=[], metavar="SHEET!RANGE",
                        help="Require a formula and verify its saved result in every declared calculated percentage cell.")
    args = parser.parse_args()
    if any(not reason.strip() for _, reason in args.business_rule):
        parser.error("--business-rule needs the reason the specified cells require this condition")
    # Check serialized worksheet structure before the workbook reader normalizes it.
    check_workbook = run_path(str(Path(__file__).with_name("check_worksheet_order.py")))["check_workbook"]

    try:
        _, order_issues = check_workbook(args.workbook)
        if order_issues:
            parser.exit(1, "\n".join(order_issues) + "\n")
        book = load_workbook(args.workbook, data_only=False)
        try:
            counts, examples = audit(book, args.active, args.scope, args.require_cases, args.selector, args.direct_link,
                                     args.subtotal, [area for area, _ in args.business_rule])
            cached = load_workbook(args.workbook, data_only=True)
            try:
                for label, issues in (
                        ("incorrect workbook calculation settings", calculation_issues(book.calculation, args)),
                        ("saved Excel error", cached_errors(cached, args.scope)),
                        ("invalid calculated percentage", percentage_issues(book, cached, args.percentage, args.scope))):
                    for issue in issues:
                        counts[label] += 1
                        if len(examples[label]) < 6:
                            examples[label].append(issue)
            finally:
                cached.close()
        finally:
            book.close()
    except (OSError, ValueError, LookupError, BadZipFile, ParseError,
            DecompressionError, EOFError, RuntimeError) as exc:
        parser.exit(2, f"Could not verify {args.workbook}: {exc}\n")
    for kind, total in counts.items():
        print(f"{kind}: {total}; examples: {', '.join(examples[kind])}", file=sys.stderr)
    if counts["incorrect workbook calculation settings"]:
        print("Apply the requested settings to the saved XLSX and rerun this check. "
              "For the skill defaults, run set_default_font.py on the file with --calculation-only.", file=sys.stderr)
    for area, reason in args.business_rule:
        print(f"Business rule reviewed for {area}: {reason}")
    if not counts:
        print(f"Formula checks passed ({len(args.active)} declared Active Selection ranges).")
        if args.direct_link:
            print(f"Direct links passed ({len(args.direct_link)} declared ranges).")
    return int(bool(counts))


if __name__ == "__main__":
    sys.exit(main())
