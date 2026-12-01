#!/usr/bin/env node
// Verify a required numeric input on an in-memory copy of the saved workbook.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const usage = 'Usage: node check_required_input.mjs workbook.xlsx "Inputs!C8" "Input needed" "Bridge!C10=100" ["Bridge!C11=text:n.a." ...] [--keep "Sales!C9=150"]';

function cell(workbook, spec) {
  const split = spec.lastIndexOf("!");
  const address = spec.slice(split + 1);
  if (split < 1 || !/^\$?[A-Z]{1,3}\$?[1-9]\d*$/i.test(address)) {
    throw new Error(`Expected a single Sheet!A1 cell, received ${spec}`);
  }
  let sheet = spec.slice(0, split);
  if (sheet.startsWith("'") && sheet.endsWith("'")) sheet = sheet.slice(1, -1).replaceAll("''", "'");
  return workbook.worksheets.getItem(sheet).getRange(address.replaceAll("$", ""));
}

function matches(value, expected) {
  if (typeof expected === "string") return (value ?? "") === expected;
  return Number.isFinite(value) && Math.abs(value - expected) <= 1e-9 * Math.max(1, Math.abs(expected));
}

async function run([file, source, missing, ...specs]) {
  const { positionals, values: options } = parseArgs({
    args: specs, allowPositionals: true, options: { keep: { type: "string", multiple: true, default: [] } },
  });
  if (!file || !source || missing === undefined || !positionals.length) throw new Error(usage);
  if (missing && (missing.trim() === "" || missing.startsWith("#") || Number.isFinite(Number(missing)))) {
    throw new Error("Use an empty string or the workbook’s explicit missing-input message.");
  }
  // The authoring directory contains the bundled node_modules link.
  const require = createRequire(resolve("package.json"));
  const { FileBlob, SpreadsheetFile } = await import(pathToFileURL(require.resolve("@oai/artifact-tool")).href);
  const book = await SpreadsheetFile.importXlsx(await FileBlob.load(file));
  const input = cell(book, source);
  const baseline = input.values[0][0] ?? null;
  const emptySource = baseline === null || baseline === "";
  if ((!emptySource && !Number.isFinite(baseline)) || input.formulas[0][0]) {
    throw new Error(`${source} must be an editable input containing a number or a blank.`);
  }
  function output(spec, keep) {
    const separator = spec.lastIndexOf("=");
    const name = spec.slice(0, separator);
    const raw = spec.slice(separator + 1);
    const zero = raw.startsWith("text:") ? raw.slice(5) : Number(raw);
    if (separator < 1 || raw.trim() === "") throw new Error(usage);
    if (typeof zero === "string") {
      if (zero && (zero.trim() === "" || zero.startsWith("#") || Number.isFinite(Number(zero)))) throw new Error(usage);
    } else if (!Number.isFinite(zero)) throw new Error(usage);
    const range = cell(book, name);
    if (!range.formulas[0][0]) throw new Error(`${name} must contain a formula.`);
    if (keep && zero === "") throw new Error("--keep needs a known value.");
    return { name, range, zero, keep };
  }
  const outputs = [...positionals.map(spec => output(spec, false)), ...options.keep.map(spec => output(spec, true))];
  const values = () => outputs.map(o => o.range.values[0][0] ?? null);
  const observations = {};
  for (const [state, value] of [["original", baseline], ["missing", null], ["zero", 0], ["restored", baseline]]) {
    if (state !== "original") input.values = [[value]];
    book.recalculate();
    observations[state] = values();
  }
  const failures = [];
  outputs.forEach(({ name, zero, keep }, i) => {
    if (keep) {
      for (const [state, results] of Object.entries(observations)) {
        if (!matches(results[i], zero)) failures.push(`${name} at ${state} returned ${JSON.stringify(results[i])}, expected ${JSON.stringify(zero)}.`);
      }
      return;
    }
    const { original, missing: absent, zero: atZero, restored } = observations;
    const validOriginal = emptySource ? matches(original[i], missing)
      : baseline === 0 ? matches(original[i], zero) : Number.isFinite(original[i]);
    if (!validOriginal) {
      failures.push(`${name} had an unexpected original result.`);
    }
    if ((absent[i] ?? "") !== missing) failures.push(`${name} with a missing source returned ${JSON.stringify(absent[i])}.`);
    if (!matches(atZero[i], zero)) failures.push(`${name} at zero returned ${JSON.stringify(atZero[i])}, expected ${JSON.stringify(zero)}.`);
    if (!matches(restored[i], original[i] ?? "")) failures.push(`${name} failed to return to its original value.`);
  });
  console.log(JSON.stringify({ source, outputs: outputs.map(o => o.name), observations, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
}
run(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 2;
});
