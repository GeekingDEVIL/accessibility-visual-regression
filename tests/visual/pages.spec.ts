import { PAGES, expect, test } from "../fixtures.js";

/**
 * Pixel baselines per page and per project (desktop, mobile, dark, forced colours). The ticker's moving
 * track is masked; everything else must match to within a handful of anti-aliased pixels.
 */
test.describe("page baselines", () => {
  for (const page of PAGES) {
    test(page.name, async ({ page: pw }) => {
      await pw.goto(page.path);
      await pw.evaluate(() => document.fonts.ready);
      await expect(pw).toHaveScreenshot(`${page.name}.png`, {
        fullPage: true,
        mask: [pw.locator("#ticker-track")],
      });
    });
  }
});

test.describe("component states", () => {
  test("primary button: keyboard focus ring", async ({ page }) => {
    await page.goto("/index.html");
    await page.evaluate(() => document.fonts.ready);
    const button = page.getByRole("button", { name: "Sign in" });
    await button.focus();
    await page.keyboard.press("Shift"); // a key event keeps :focus-visible on, as a real keyboard user would have it
    await expect(button).toHaveScreenshot("button-focus.png");
  });

  test("form: invalid state after submit", async ({ page }) => {
    await page.goto("/payouts.html");
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole("button", { name: "Review payout" }).click();
    await expect(page.locator("#payout")).toHaveScreenshot("payout-form-invalid.png");
  });

  test("dialog: open", async ({ page }) => {
    await page.goto("/settings.html");
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole("button", { name: "Rotate API key" }).click();
    await expect(page).toHaveScreenshot("settings-dialog-open.png", { fullPage: true });
  });

  test("switch: on and off", async ({ page }) => {
    await page.goto("/settings.html");
    await page.evaluate(() => document.fonts.ready);
    const group = page.getByRole("group", { name: "Notifications" });
    await expect(group).toHaveScreenshot("switches.png");
  });

  test("skip link: visible on focus", async ({ page }) => {
    await page.goto("/dashboard.html");
    await page.evaluate(() => document.fonts.ready);
    await page.keyboard.press("Tab");
    await expect(page.locator("header.site")).toHaveScreenshot("skip-link-visible.png");
  });
});

/**
 * Negative control: proves the comparison can fail. A visual suite whose threshold is too loose, or whose mask
 * covers the page, passes forever and catches nothing. One token changes and the baseline must reject it.
 * Skipped while baselines are regenerated, so the altered page can never become the baseline.
 */
test.describe("negative control", () => {
  test("a changed border radius is rejected by the sign-in baseline", async ({ page }, testInfo) => {
    test.skip(testInfo.config.updateSnapshots !== "missing", "not while updating baselines");
    await page.goto("/index.html");
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: ".button { border-radius: 0 !important; }" });
    await expect(
      expect(page).toHaveScreenshot("sign-in.png", {
        fullPage: true,
        mask: [page.locator("#ticker-track")],
        timeout: 3_000,
      }),
    ).rejects.toThrow(/pixels|Screenshot comparison failed/);
  });
});
