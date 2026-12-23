import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page, type TestInfo } from "@playwright/test";
import type { AxeResults, Result } from "axe-core";

/** The pages under test. `broken` twins carry deliberate defects so the checks can be shown to fail. */
export const PAGES = [
  { name: "sign-in", path: "/index.html" },
  { name: "dashboard", path: "/dashboard.html" },
  { name: "payouts", path: "/payouts.html" },
  { name: "settings", path: "/settings.html" },
] as const;

export const BROKEN_PAGES = PAGES.map((p) => ({ name: `broken-${p.name}`, path: `/broken${p.path}` }));

export type PageSpec = (typeof PAGES)[number] | (typeof BROKEN_PAGES)[number];

/** WCAG 2.1 AA is the bar; 2.2 AA (target size, focus appearance) and axe best practices are run as well. */
export const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const OUT_DIR = join(process.cwd(), "out", "a11y");

export function formatViolations(violations: Result[]): string {
  return violations
    .map((v) => {
      const nodes = v.nodes
        .slice(0, 5)
        .map((n) => `      ${n.target.join(" ")}  ${n.failureSummary?.split("\n")[1]?.trim() ?? ""}`)
        .join("\n");
      return `  [${v.impact ?? "n/a"}] ${v.id}: ${v.help} (${v.nodes.length} node${v.nodes.length === 1 ? "" : "s"})\n${nodes}`;
    })
    .join("\n");
}

export async function runAxe(page: Page, testInfo: TestInfo, pageName: string): Promise<AxeResults> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const summary = {
    page: pageName,
    url: results.url,
    timestamp: results.timestamp,
    engine: results.testEngine.version,
    counts: {
      violations: results.violations.length,
      passes: results.passes.length,
      incomplete: results.incomplete.length,
      inapplicable: results.inapplicable.length,
    },
    violations: results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      helpUrl: v.helpUrl,
      tags: v.tags,
      nodes: v.nodes.map((n) => ({ target: n.target, html: n.html, summary: n.failureSummary })),
    })),
    incomplete: results.incomplete.map((v) => ({ id: v.id, help: v.help, nodes: v.nodes.length })),
  };
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, `${pageName}.json`), JSON.stringify(summary, null, 2));
  await testInfo.attach(`axe-${pageName}`, { body: JSON.stringify(summary, null, 2), contentType: "application/json" });
  return results;
}

/** Focus the element that currently has focus and describe its visible focus indicator. */
export async function focusIndicator(page: Page): Promise<{ tag: string; text: string; visible: boolean }> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return { tag: "body", text: "", visible: false };
    const style = getComputedStyle(el);
    const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
    const shadow = style.boxShadow !== "none";
    return {
      tag: el.tagName.toLowerCase(),
      text: (el.getAttribute("aria-label") ?? el.textContent).trim().slice(0, 60),
      visible: outline || shadow,
    };
  });
}

/** Everything a keyboard user can reach, in DOM order, with the text they would hear. */
export async function tabStops(page: Page, max = 40): Promise<string[]> {
  const stops: string[] = [];
  await page.locator("body").focus();
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const label = el.getAttribute("aria-label") ?? el.getAttribute("aria-labelledby") ?? el.textContent;
      return `${el.tagName.toLowerCase()}:${label.trim().replace(/\s+/g, " ").slice(0, 60)}`;
    });
    if (stop === null || stops.includes(stop)) break; // wrapped around to the browser chrome or cycled
    stops.push(stop);
  }
  return stops;
}

export const test = base;
export { expect };
