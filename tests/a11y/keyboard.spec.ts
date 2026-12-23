import { expect, focusIndicator, tabStops, test } from "../fixtures.js";

test.describe("keyboard: reach, see, escape", () => {
  test("first Tab reveals the skip link and it moves focus to main", async ({ page }) => {
    await page.goto("/dashboard.html");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
    // The next Tab lands on the first control inside main, not back in the header.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Pause rates" })).toBeFocused();
  });

  test("broken dashboard has no skip link", async ({ page }) => {
    await page.goto("/broken/dashboard.html");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Ledgerly" })).toBeFocused();
  });

  test("tab order follows the visual order on the dashboard", async ({ page }) => {
    await page.goto("/dashboard.html");
    const stops = await tabStops(page);
    expect(stops.slice(0, 7)).toEqual([
      "a:Skip to main content",
      "a:Ledgerly",
      "a:Dashboard",
      "a:Payouts",
      "a:Settings",
      "button:Pause rates",
      "summary:Show the volume figures as a table",
    ]);
    expect(stops).toContain("a:View payout po_7f3a");
    expect(stops.at(-1)).toBe("a:Sign out");
  });

  test("broken dashboard's row actions cannot be reached by keyboard", async ({ page }) => {
    await page.goto("/broken/dashboard.html");
    const stops = await tabStops(page);
    expect(stops.some((s) => s.includes("View"))).toBe(false);
  });

  test("every tab stop on every page shows a visible focus indicator", async ({ page }) => {
    for (const path of ["/index.html", "/dashboard.html", "/payouts.html", "/settings.html"]) {
      await page.goto(path);
      await page.locator("body").focus();
      const seen = new Set<string>();
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press("Tab");
        const indicator = await focusIndicator(page);
        const key = `${indicator.tag}:${indicator.text}`;
        if (indicator.tag === "body" || seen.has(key)) break;
        seen.add(key);
        expect(indicator.visible, `${path} ${key} has no visible focus indicator`).toBe(true);
      }
      expect(seen.size, `${path} should have tab stops`).toBeGreaterThan(3);
    }
  });

  test("broken sign-in removes the focus indicator", async ({ page }) => {
    await page.goto("/broken/index.html");
    await page.getByRole("button", { name: "Sign in" }).focus();
    expect((await focusIndicator(page)).visible).toBe(false);
  });

  test("positive tabindex on the broken settings page scrambles the order", async ({ page }) => {
    await page.goto("/broken/settings.html");
    const stops = await tabStops(page, 3);
    expect(stops[0]).toBe("button:Rotate API key"); // tabindex=1 jumps the whole header
  });

  test.describe("dialog", () => {
    test("opens with focus inside, traps Tab, closes on Escape and returns focus", async ({ page }) => {
      await page.goto("/settings.html");
      const open = page.getByRole("button", { name: "Rotate API key" });
      await open.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Rotate API key?" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
      // Tab never reaches anything behind the dialog. (From the last control the browser moves focus to its own
      // UI, which the page sees as <body>, then back into the dialog: that is the modal behaviour, not a leak.)
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press("Tab");
        const where = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return "browser";
          return el.closest("dialog") ? "dialog" : `page:${el.tagName}`;
        });
        expect(where, `tab stop ${i + 1} reached content behind the dialog`).not.toMatch(/^page:/);
      }
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(open).toBeFocused();
    });

    test("confirming announces the result in a live region", async ({ page }) => {
      await page.goto("/settings.html");
      await page.getByRole("button", { name: "Rotate API key" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Rotate key" }).click();
      await expect(page.getByRole("status")).toHaveText("API key rotated. Update your integrations.");
    });

    test("broken fake modal lets focus escape and ignores Escape", async ({ page }) => {
      await page.goto("/broken/settings.html");
      await page.getByRole("button", { name: "Rotate API key" }).click();
      const modal = page.locator("#rotate-dialog");
      await expect(modal).toBeVisible();
      expect(await page.evaluate(() => document.activeElement?.closest("#rotate-dialog") !== null)).toBe(false);
      await page.keyboard.press("Escape");
      await expect(modal).toBeVisible();
    });
  });
});
