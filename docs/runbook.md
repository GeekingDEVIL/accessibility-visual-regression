# Runbook

## A visual test failed

1. Open the Playwright report (`playwright-report/index.html` locally, the Pages site in CI) and look at the
   expected / actual / diff triplet. The `visual-diffs` artifact holds the same images.
2. Decide: **regression** (fix the CSS) or **intended change** (update the baseline).
3. To update: run the **Update visual baselines** workflow on your branch. It regenerates every screenshot in
   the same container CI tests in and pushes a commit; review that commit's images like any other diff.
   Locally, `make docker-update` does the same through Docker, and `make update` uses your own Chromium
   (fine on Linux with Playwright 1.63; other platforms render fonts differently).
4. Never raise `maxDiffPixels` to make a failure go away. The negative control in `pages.spec.ts` exists
   because a loose budget passed a border-radius change once.

## An axe test failed on a clean page

The assertion message lists each rule, its impact, the selector and axe's own fix hint. The rule id links
to dequeuniversity.com in the report. Fix the markup; do not add the rule to a disable list. If a rule
really does not apply, disable it for that one element with a comment saying why, and record it here.

## A negative control failed

`broken-* reports its planted defects` or `a changed border radius is rejected` failing means the scanner or
the comparator has gone quiet: an axe upgrade renamed a rule, a tag was dropped from `AXE_TAGS`, a mask grew,
or a threshold was loosened. Treat it as a broken alarm, not a broken page.

## Adding a page

Add it to `PAGES` in `tests/fixtures.ts`. It gets an axe scan, a reflow check and four visual baselines
automatically. Give it a `broken/` twin only if it introduces a pattern the existing twins do not cover.

## Running against a deployed site

`baseURL` comes from `playwright.config.ts`. Point it at any origin that serves the same routes and skip the
web server: `PW_BASE_URL=https://staging.example.com npx playwright test --project=a11y`, after making the
config read that variable. Visual baselines are per-origin by nature; keep them for the fixture site.
