#!/usr/bin/env node
// Builds out/site/index.html: one page summarising the axe scans (out/a11y/*.json) with a link to the Playwright report.
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync, cpSync } from "node:fs";
import { join } from "node:path";

const A11Y = "out/a11y";
const SITE = "out/site";
mkdirSync(SITE, { recursive: true });

const scans = existsSync(A11Y)
  ? readdirSync(A11Y)
      .filter((f) => f.endsWith(".json"))
      .map((f) => JSON.parse(readFileSync(join(A11Y, f), "utf8")))
      .sort((a, b) => a.page.localeCompare(b.page))
  : [];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const impactOrder = { critical: 0, serious: 1, moderate: 2, minor: 3 };

const rows = scans
  .map((s) => {
    const broken = s.page.startsWith("broken-");
    const worst = s.violations.map((v) => v.impact).sort((a, b) => impactOrder[a] - impactOrder[b])[0] ?? "none";
    return `<tr>
      <th scope="row"><a href="#${esc(s.page)}">${esc(s.page)}</a></th>
      <td>${broken ? "planted defects" : "must be clean"}</td>
      <td class="num">${s.counts.violations}</td>
      <td class="num">${s.counts.passes}</td>
      <td class="num">${s.counts.incomplete}</td>
      <td><span class="impact ${esc(worst)}">${esc(worst)}</span></td>
      <td>${broken ? (s.counts.violations > 0 ? "✔ detected" : "✘ nothing detected") : s.counts.violations === 0 ? "✔ pass" : "✘ fail"}</td>
    </tr>`;
  })
  .join("\n");

const details = scans
  .map(
    (s) => `<section id="${esc(s.page)}">
  <h2>${esc(s.page)} <small>${esc(s.url)}</small></h2>
  ${
    s.violations.length === 0
      ? "<p>No violations.</p>"
      : `<ul class="violations">${s.violations
          .map(
            (v) => `<li>
      <span class="impact ${esc(v.impact)}">${esc(v.impact)}</span>
      <strong><a href="${esc(v.helpUrl)}">${esc(v.id)}</a></strong>: ${esc(v.help)}
      <small>${v.tags.filter((t) => /^wcag\d|best-practice/.test(t)).join(", ")}</small>
      <ol>${v.nodes.map((n) => `<li><code>${esc(n.target.join(" "))}</code><pre>${esc(n.html)}</pre></li>`).join("")}</ol>
    </li>`,
          )
          .join("")}</ul>`
  }
  ${s.incomplete.length ? `<p class="muted">Needs review: ${s.incomplete.map((i) => `${esc(i.id)} (${i.nodes})`).join(", ")}</p>` : ""}
</section>`,
  )
  .join("\n");

const generated = new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC";
const engine = scans[0]?.engine ?? "n/a";

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Accessibility scan summary</title>
<style>
  :root { color-scheme: light dark; --border: #d0d7de; --muted: #57606a; }
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 72rem; margin: 2rem auto; padding: 0 1rem; }
  table { border-collapse: collapse; width: 100%; } th, td { text-align: left; padding: .5rem .75rem; border-bottom: 1px solid var(--border); }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .impact { display: inline-block; padding: 0 .5rem; border-radius: 999px; font-size: .875rem; border: 1px solid currentColor; }
  .impact.critical { color: #b91c1c; } .impact.serious { color: #c2410c; } .impact.moderate { color: #a16207; } .impact.minor, .impact.none { color: var(--muted); }
  .violations > li { margin: 1rem 0; } pre { white-space: pre-wrap; font-size: .8125rem; background: rgb(127 127 127 / .12); padding: .5rem; border-radius: 4px; }
  small, .muted { color: var(--muted); } section { margin-top: 2.5rem; } a:focus-visible { outline: 3px solid #b45309; outline-offset: 2px; }
</style>
</head>
<body>
<h1>Accessibility scan summary</h1>
<p>axe-core ${esc(engine)} · tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice · generated ${generated}</p>
<p><a href="playwright/index.html">Playwright report</a> (keyboard, semantics, motion, reflow and visual regression results, with screenshots and diffs)</p>
<table>
  <caption>Pages scanned</caption>
  <thead><tr><th scope="col">Page</th><th scope="col">Expectation</th><th scope="col" class="num">Violations</th><th scope="col" class="num">Passes</th><th scope="col" class="num">Needs review</th><th scope="col">Worst impact</th><th scope="col">Result</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
${details}
</body>
</html>`;

writeFileSync(join(SITE, "index.html"), html);
if (existsSync("playwright-report")) cpSync("playwright-report", join(SITE, "playwright"), { recursive: true });
console.log(`wrote ${SITE}/index.html (${scans.length} scans)`);
