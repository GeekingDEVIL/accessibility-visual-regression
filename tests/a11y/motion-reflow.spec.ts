import { expect, test } from "../fixtures.js";

const REAL = ["/index.html", "/dashboard.html", "/payouts.html", "/settings.html"];

async function animationState(page: import("@playwright/test").Page): Promise<{ name: string; playState: string }> {
  return page.locator("#ticker-track").evaluate((el) => {
    const s = getComputedStyle(el);
    return { name: s.animationName, playState: s.animationPlayState };
  });
}

test.describe("2.2.2 pause and 2.3.3 reduced motion", () => {
  test("the rate ticker has a pause control that really pauses it", async ({ page }) => {
    await page.goto("/dashboard.html");
    expect((await animationState(page)).playState).toBe("running");
    const toggle = page.locator("#ticker-toggle");
    await expect(toggle).toHaveAccessibleName("Pause rates");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toHaveAccessibleName("Resume rates");
    expect((await animationState(page)).playState).toBe("paused");
  });

  test("prefers-reduced-motion stops the ticker", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/dashboard.html");
    expect((await animationState(page)).name).toBe("none");
    await context.close();
  });

  test("broken dashboard: no pause control and the animation ignores reduced motion", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/broken/dashboard.html");
    await expect(page.getByRole("button", { name: /Pause/ })).toHaveCount(0);
    expect((await animationState(page)).name).toBe("ticker");
    await context.close();
  });
});

test.describe("1.4.10 reflow and 1.4.4 resize text", () => {
  for (const path of REAL) {
    test(`${path} needs no horizontal scrolling at 320 px`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto(path);
      const widths = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(widths.scroll, JSON.stringify(widths)).toBeLessThanOrEqual(widths.client);
    });
  }

  test("broken dashboard overflows at 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/broken/dashboard.html");
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(widths.scroll).toBeGreaterThan(widths.client);
  });

  test("200% text zoom keeps the payout form usable", async ({ page }) => {
    await page.goto("/payouts.html");
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const amount = page.getByLabel("Amount");
    await expect(amount).toBeVisible();
    const box = await amount.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(widths.scroll).toBeLessThanOrEqual(widths.client);
  });

  test("1.4.12 text spacing overrides do not clip content", async ({ page }) => {
    await page.goto("/dashboard.html");
    await page.addStyleTag({
      content:
        "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }",
    });
    const clipped = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>("main *"))
        .filter((el) => {
          const s = getComputedStyle(el);
          const visuallyHidden = el.getBoundingClientRect().width <= 1; // the .visually-hidden pattern
          return (
            !visuallyHidden &&
            s.overflow === "hidden" &&
            el.scrollHeight > el.clientHeight + 1 &&
            !el.closest(".ticker")
          );
        })
        .map((el) => el.tagName + (el.className ? `.${el.className}` : "")),
    );
    expect(clipped).toEqual([]);
  });

  test("2.5.8 every control is at least 24 × 24 CSS px, and primary actions 44", async ({ page }) => {
    await page.goto("/payouts.html");
    const small = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>("a, button, input, select, summary"))
        // Links inside a sentence are exempt from 2.5.8 (the "inline" exception); everything else must measure up.
        .filter((el) => !(el.tagName === "A" && getComputedStyle(el).display === "inline"))
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            el: `${el.tagName}:${(el.textContent || el.id).trim().slice(0, 20)}`,
            width: r.width,
            height: r.height,
          };
        })
        .filter((r) => r.width > 0 && (r.width < 24 || r.height < 24)),
    );
    expect(small, JSON.stringify(small)).toEqual([]);
    const buttons = await page
      .getByRole("button")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    expect(buttons.every((h) => h >= 44)).toBe(true);
  });
});
