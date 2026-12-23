import { expect, test } from "../fixtures.js";

test.describe("names, roles, states and announcements", () => {
  test("primary navigation exposes the current page", async ({ page }) => {
    await page.goto("/payouts.html");
    await expect(page.getByRole("navigation", { name: "Primary" })).toMatchAriaSnapshot(`
      - navigation "Primary":
        - list:
          - listitem:
            - link "Dashboard"
          - listitem:
            - link "Payouts"
          - listitem:
            - link "Settings"
    `);
    await expect(page.getByRole("link", { name: "Payouts" })).toHaveAttribute("aria-current", "page");
  });

  test("recent payouts table has column and row headers", async ({ page }) => {
    await page.goto("/dashboard.html");
    await expect(page.getByRole("table", { name: "Recent payouts" })).toMatchAriaSnapshot(`
      - table "Recent payouts":
        - rowgroup:
          - row "Reference Destination Amount Status Actions":
            - columnheader "Reference"
            - columnheader "Destination"
            - columnheader "Amount"
            - columnheader "Status"
            - columnheader "Actions"
        - rowgroup:
          - row /po_7f3a…c21e TR…9kQ2 \\(TRC20\\) 250.00 USDT Completed View payout po_7f3a/:
            - rowheader "po_7f3a…c21e"
            - cell "TR…9kQ2 (TRC20)"
            - cell "250.00 USDT"
            - cell "Completed"
            - cell "View payout po_7f3a":
              - link "View payout po_7f3a"
    `);
  });

  test("chart has a text alternative and a table twin", async ({ page }) => {
    await page.goto("/dashboard.html");
    const chart = page.getByRole("img", { name: /Payout volume, last 7 days/ });
    await expect(chart).toBeVisible();
    await expect(chart).toHaveAccessibleDescription(/Highest on Thursday at 9,800 dollars/);
    await page.locator("summary", { hasText: "Show the volume figures as a table" }).click();
    await expect(page.getByRole("table", { name: "Payout volume by day" }).getByRole("row")).toHaveCount(8);
  });

  test("payout form: labels, hints and errors are programmatically associated", async ({ page }) => {
    await page.goto("/payouts.html");
    const amount = page.getByLabel("Amount");
    await expect(amount).toHaveAccessibleDescription("Net amount the recipient receives. Up to 8 decimals.");
    await page.getByRole("button", { name: "Review payout" }).click();
    await expect(amount).toBeFocused();
    await expect(amount).toHaveAttribute("aria-invalid", "true");
    // The error joins the description only while it is shown; the hint stays first.
    await expect(amount).toHaveAccessibleDescription(
      /^Net amount.*Enter an amount greater than zero, for example 25\.00\.$/,
    );
    await expect(page.getByRole("group", { name: "Network" }).getByRole("radio")).toHaveCount(3);

    await amount.fill("25.00");
    await page.getByLabel("Destination address").fill("TContractDashboardPayout1111111111");
    await page.getByRole("button", { name: "Review payout" }).click();
    await expect(amount).toHaveAttribute("aria-invalid", "false");
    await expect(amount).toHaveAccessibleDescription("Net amount the recipient receives. Up to 8 decimals.");
    await expect(page.getByRole("status")).toHaveText("Ready to review: 25.00 plus a fee of 0.125.");
  });

  test("broken payout form loses the hint and the group", async ({ page }) => {
    await page.goto("/broken/payouts.html");
    await expect(page.getByLabel("Amount")).toHaveAccessibleDescription("");
    await expect(page.getByRole("group", { name: "Network" })).toHaveCount(0);
  });

  test("switches report their state", async ({ page }) => {
    await page.goto("/settings.html");
    const sw = page.getByRole("switch", { name: "Email me when a deposit arrives" });
    await expect(sw).toHaveAttribute("aria-checked", "false");
    await sw.focus();
    await page.keyboard.press("Space");
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await expect(sw).toHaveText("On");
  });

  test("broken switches announce a role but no state and take no focus", async ({ page }) => {
    await page.goto("/broken/settings.html");
    const switches = page.getByRole("switch");
    await expect(switches).toHaveCount(3);
    for (const sw of await switches.all()) {
      await expect(sw).not.toHaveAttribute("aria-checked", /.+/);
    }
    await switches.first().focus();
    await expect(switches.first()).not.toBeFocused(); // a div: nothing to focus
    // The third one is reachable only because of its positive tabindex, which the tabindex rule flags.
  });

  test("sign-in errors move focus to the first invalid field", async ({ page }) => {
    await page.goto("/index.html");
    await page.getByLabel("Password").fill("short");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByLabel("Email address")).toBeFocused();
    await expect(page.getByLabel("Email address")).toHaveAccessibleDescription(/Enter the email address/);
    await page.getByLabel("Email address").fill("merchant@example.com");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByLabel("Password")).toBeFocused();
    await expect(page.getByLabel("Password")).toHaveAccessibleDescription(
      /At least 12 characters.*at least 12 characters/s,
    );
  });
});
