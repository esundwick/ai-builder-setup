---
name: obsidian-source-capture
description: Capture web resources into Obsidian or repair link-only and incomplete clippings, using the built-in browser when normal retrieval fails. Preserve source identity, citations, and existing note content across recaptures.
---

# Obsidian source capture

Use this for a requested resource or collection of clippings, regardless of where the links originated. Identify the intended vault and folder from the task or existing note; ask only if the destination cannot be determined. An import-specific skill can supply selection rules and citation metadata.

## Retrieve and verify the source

- Inspect the existing note before recapturing it. Record its source URL, citations, metadata, internal links, and any user annotations. For a batch, inventory link-only, partial, and summary captures separately; a summary is not missing text unless the user wants a fuller capture.
- Try normal readable retrieval through an appropriate available tool. A 403, failed extraction, or application shell is a reason to try the built-in browser, not a reason to ask the user to open the URL.
- Reuse an already-open matching tab when available; otherwise open the source in the built-in browser yourself. Use the current computer-use APIs and their returned documentation. Read the rendered article, not hidden application state. Follow browser completion and tab-cleanup requirements.
- Confirm the title, byline, publication date, resource type, and substantive text. Distinguish original publication from updates and capture dates. Check whether a redirect leads to the same article, a homepage, another report edition, or a product page. A successful HTTP response alone is not evidence of a successful capture.
- For rolling reports, use visible edition navigation or in-page headings to find the cited edition. For a broken URL, follow a source-provided link or make one focused search for the article. Do not silently substitute a newer edition or vaguely related resource.
- When the browser exposes the text, continue without user intervention. For sign-in, CAPTCHA, or another step requiring manual action, use the documented browser takeover mechanism and explain the exact remaining step. Do not bypass access controls. If normal retrieval and one browser attempt still cannot expose the intended text, leave an accurate limitation and stop retrying that URL unless new evidence supports another route. Continue unaffected items in a batch.

## Save an honest capture

Match the representation to the source and applicable reuse permissions:

- Save full text only when permitted, such as user-provided content or appropriately licensed material. Preserve required attribution and relevant correction or update notices.
- Otherwise write a concise original summary with the original source link. State that it is a summary, not a full-text export. A user opening a copyrighted article in the browser does not itself establish permission to reproduce it in full.
- If only an abstract, publisher summary, or excerpt is accessible, label that limitation. Do not infer a complete article from its headline or a referring newsletter's description.
- Treat claims as belonging to the source. Preserve distinctions such as forecast versus observed result, executive perceptions versus measured skill changes, and corporate communications versus independent reporting. Note material evidence limits briefly when they change how the clipping should be understood.

Reuse the note's metadata conventions. Useful statuses include `Link only`, `Web page`, `PDF text`, `Web page summary`, `Partial web page summary`, and `Public abstract summary`; use only the status that describes what was actually saved. Preserve the original creation date. Add publication and recapture dates only when supported. Record browser-based recovery when that explains how the text was accessed.

Remove the stale failure placeholder after successful recovery. Keep the source URL, all citing briefs or documents, aliases, tags, concept and tool links, existing References sections, and annotations. Insert or replace only the capture area; do not assume that everything after a failure marker is disposable. Avoid a repeated H1 when Obsidian already displays the note title. Do not download media merely to bypass display restrictions.

## Source identity and links

- Search existing notes for the original and resolved URLs before creating a new clipping. Different URLs can lead to the same article; the same rolling URL can yield different editions. Check captured content as well as titles.
- Keep the original cited URL and a useful resolved URL. Do not remove query parameters or fragments indiscriminately: some distinguish resources. Preserve alternate publication URLs when consolidating is authorized.
- Recapture does not authorize merging, deleting, or renaming other notes. When the user requests consolidation, preserve the union of citations and intentional links, repair incoming links, and check any importer's source index before removing the redundant note. Use a recoverable backup. Do not rewrite historical publisher articles or archival artifacts unless requested.
- For clipping-to-clipping citations, preserve external links in the captured body. Add a `References` section with Obsidian links and short explanations in the citing note. Use native backlinks for the reverse direction; do not add a duplicate `Referenced by` section. This convention does not change separately established concept/tool linking rules.
- For internal section links, add unique descriptive headings at the actual section starts, not at the table of contents. Confirm each target resolves to the intended text.

## Verify and report

Verify the saved note by reading it back: correct source and edition, accurate capture status, preserved citations and annotations, and existing targets for any new internal links. Check for unintended body or metadata changes. For consolidation, also verify alternate source URLs resolve to the retained note in any applicable importer.

Report how many captures were recovered, which are summaries or partial captures, and which remain blocked. For a batch, keep a current inventory with note links and concrete next actions. A stale cleanup report is not proof of current note status; derive counts from the vault. Do not imply a durable browser fallback is implemented inside an unattended script just because this skill instructs an interactive agent to use it.
