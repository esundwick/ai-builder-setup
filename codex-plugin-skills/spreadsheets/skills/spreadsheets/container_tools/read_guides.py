"""Display one page of the spreadsheet guides and the command for the next page."""
import argparse
import os
from pathlib import Path
import shlex
import sys


PACKAGE = Path(__file__).resolve().parents[1]
GUIDES = ("style_guidelines.md", "formula_guidelines.md", "writing_quality_instructions.md")
DOMAINS = {
    "finance": "domain_guidance/financial_models.md",
    "healthcare": "domain_guidance/healthcare.md",
    "marketing": "domain_guidance/marketing_advertising.md",
    "science": "domain_guidance/scientific_research.md",
}
PAGE_BYTES = 26_000


def guide_pages(paths):
    for path in paths:
        lines = (PACKAGE / path).read_bytes().splitlines(keepends=True)
        first = 0
        size = 0
        for index, line in enumerate(lines):
            if size and size + len(line) > PAGE_BYTES:
                yield path, first + 1, index, b"".join(lines[first:index])
                first = index
                size = 0
            size += len(line)
        if size:
            yield path, first + 1, len(lines), b"".join(lines[first:])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--domain", nargs="+", choices=["general", *DOMAINS], required=True)
    parser.add_argument("--workflow", choices=("create", "edit"), help="Include the applicable workflow and API quick start.")
    parser.add_argument(
        "--artifact-tool-docs",
        default=os.environ.get("ARTIFACT_TOOL_DOCS"),
        help="Installed spreadsheet docs directory (defaults to ARTIFACT_TOOL_DOCS).",
    )
    parser.add_argument("--include-skill", action="store_true", help="Include the full main skill after the guides when its first read was truncated.")
    parser.add_argument("--page", type=int, default=1)
    args = parser.parse_args()
    domains = list(dict.fromkeys(args.domain))
    paths = [*GUIDES, *(DOMAINS[d] for d in domains if d != "general")]
    if args.workflow:
        if not args.artifact_tool_docs:
            parser.error("--workflow requires --artifact-tool-docs or ARTIFACT_TOOL_DOCS")
        docs_dir = Path(args.artifact_tool_docs).resolve()
        paths.extend([f"workflows/{args.workflow}_workflows.md", docs_dir / "API_QUICK_START.md"])
    if args.include_skill:
        paths.append("SKILL.md")
    try:
        pages = list(guide_pages(paths))
    except OSError as error:
        parser.exit(1, f"{parser.prog}: {error}\n")
    if not 1 <= args.page <= len(pages):
        parser.error(f"Choose a page from 1 to {len(pages)}.")
    path, start, end, body = pages[args.page - 1]
    print(f"Page {args.page} of {len(pages)} | {path} | lines {start}–{end}", flush=True)
    sys.stdout.buffer.write(body)
    sys.stdout.buffer.flush()
    command = [sys.executable, str(Path(__file__).resolve()), "--domain", *domains]
    if args.workflow:
        command.extend(["--workflow", args.workflow, "--artifact-tool-docs", str(docs_dir)])
    if args.include_skill:
        command.append("--include-skill")
    command.append("--page")
    if args.page < len(pages):
        print(f"\nRead page {args.page + 1} of {len(pages)} in a new tool response with an 8,000-token output budget:")
        print(shlex.join([*command, str(args.page + 1)]))
    else:
        print("\nEnd of required guides.")


if __name__ == "__main__":
    main()
