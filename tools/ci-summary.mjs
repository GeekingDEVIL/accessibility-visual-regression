#!/usr/bin/env node
// Markdown for the GitHub step summary: test counts per project from out/results.json and the axe table.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const lines = ["## Accessibility and visual regression", ""];
if (existsSync("out/results.json")) {
  const results = JSON.parse(readFileSync("out/results.json", "utf8"));
  const perProject = new Map();
  const walk = (suite) => {
    for (const spec of suite.specs ?? [])
      for (const t of spec.tests) {
        const p = perProject.get(t.projectName) ?? { passed: 0, failed: 0, skipped: 0 };
        const status = t.status === "expected" ? "passed" : t.status === "skipped" ? "skipped" : "failed";
        p[status]++;
        perProject.set(t.projectName, p);
      }
    for (const s of suite.suites ?? []) walk(s);
  };
  for (const s of results.suites) walk(s);
  lines.push("| Project | Passed | Failed | Skipped |", "|---|---:|---:|---:|");
  for (const [name, c] of [...perProject].sort()) lines.push(`| ${name} | ${c.passed} | ${c.failed} | ${c.skipped} |`);
  lines.push("");
}
if (existsSync("out/a11y")) {
  lines.push("| Page | Violations | Passes | Needs review |", "|---|---:|---:|---:|");
  for (const f of readdirSync("out/a11y")
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    const s = JSON.parse(readFileSync(join("out/a11y", f), "utf8"));
    lines.push(`| ${s.page} | ${s.counts.violations} | ${s.counts.passes} | ${s.counts.incomplete} |`);
  }
}
console.log(lines.join("\n"));
