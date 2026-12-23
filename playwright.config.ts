import { defineConfig, devices } from "@playwright/test";

const port = 4173;
const inCI = !!process.env.CI;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: inCI,
  retries: 0, // a flaky visual test is a bug in the test, not something to retry away
  ...(inCI ? { workers: 2 } : {}),
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
    ["json", { outputFile: "out/results.json" }],
    ["junit", { outputFile: "out/junit.xml" }],
  ],
  outputDir: "test-results",
  snapshotPathTemplate: "{testDir}/{testFileDir}/__snapshots__/{testFileName}/{arg}-{projectName}{ext}",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "en-GB",
    timezoneId: "UTC",
  },
  expect: {
    toHaveScreenshot: {
      // Same browser build and self-hosted fonts in CI and locally, so the budget is absolute and small: a ratio
      // of the page area (the usual setting) let a 6 px border-radius change through on a full-page shot.
      maxDiffPixels: 40,
      threshold: 0.2,
      animations: "disabled",
      caret: "hide",
      scale: "css",
    },
  },
  webServer: {
    command: `node tools/serve.mjs ${port}`,
    url: `http://127.0.0.1:${port}/index.html`,
    reuseExistingServer: !inCI,
    timeout: 15_000,
  },
  projects: [
    {
      name: "a11y",
      testDir: "tests/a11y",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "visual-desktop",
      testDir: "tests/visual",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      name: "visual-mobile",
      testDir: "tests/visual",
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "visual-dark",
      testDir: "tests/visual",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, colorScheme: "dark" },
    },
    {
      name: "visual-forced-colors",
      testDir: "tests/visual",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        contextOptions: { forcedColors: "active" },
      },
    },
  ],
});
