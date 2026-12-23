import { BROKEN_PAGES, PAGES, expect, formatViolations, runAxe, test } from "../fixtures.js";

test.describe("axe-core: WCAG 2.1 AA + 2.2 AA + best practices", () => {
  for (const page of PAGES) {
    test(`${page.name} has no violations`, async ({ page: pw }, testInfo) => {
      await pw.goto(page.path);
      const results = await runAxe(pw, testInfo, page.name);
      expect(results.violations, `\n${formatViolations(results.violations)}`).toEqual([]);
      expect(results.passes.length, "the scan must actually have checked something").toBeGreaterThan(20);
    });
  }

  /**
   * Negative controls. Each broken page carries defects we put there on purpose; if the scanner stops
   * reporting one of them, the scanner (or its configuration) is broken, not the page.
   */
  const expectedOnBroken: Record<string, string[]> = {
    "broken-sign-in": [
      "html-has-lang", // no lang attribute
      "meta-viewport", // user-scalable=no
      "label", // password field with no label of any kind
      "autocomplete-valid", // autocomplete="mail"
      "color-contrast", // lightened muted text and primary button
      "landmark-one-main", // content in a div, no <main>
      "region",
    ],
    "broken-dashboard": [
      "html-has-lang",
      "heading-order", // h1 then h3
      "svg-img-alt", // chart with role=img and no name
      "button-name", // icon button with aria-label=""
      "color-contrast",
      "landmark-one-main",
      "region",
    ],
    "broken-payouts": ["color-contrast"],
    "broken-settings": [
      "aria-required-attr", // role=switch without aria-checked
      "tabindex", // positive tabindex values
      "color-contrast",
    ],
  };

  for (const page of BROKEN_PAGES) {
    test(`${page.name} reports its planted defects`, async ({ page: pw }, testInfo) => {
      await pw.goto(page.path);
      const results = await runAxe(pw, testInfo, page.name);
      const ids = results.violations.map((v) => v.id);
      for (const id of expectedOnBroken[page.name] ?? []) {
        expect(ids, `expected rule ${id} to fail on ${page.name}; got ${ids.join(", ")}`).toContain(id);
      }
      await testInfo.attach("violations.txt", {
        body: formatViolations(results.violations),
        contentType: "text/plain",
      });
    });
  }
});
