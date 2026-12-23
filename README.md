# accessibility-visual-regression

> **Accessibility and visual regression tests where a green run means something: every check has a broken twin of the page that must fail it.**

[![CI](https://github.com/GeekingDEVIL/accessibility-visual-regression/actions/workflows/ci.yml/badge.svg)](https://github.com/GeekingDEVIL/accessibility-visual-regression/actions/workflows/ci.yml)
[![Report](https://img.shields.io/badge/report-GitHub%20Pages-2ea44f)](https://geekingdevil.github.io/accessibility-visual-regression/)
[![WCAG 2.1 AA](https://img.shields.io/badge/WCAG-2.1%20AA%20%2B%202.2%20AA-1d4ed8)](docs/wcag-coverage.md)
[![Playwright 1.63](https://img.shields.io/badge/Playwright-1.63-45ba4b?logo=playwright&logoColor=white)](playwright.config.ts)
[![axe-core 4.14](https://img.shields.io/badge/axe--core-4.14-6c3bd6)](tests/a11y/axe.spec.ts)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](tsconfig.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

<p align="center">
  <img src="docs/images/a11y-report.png" alt="Accessibility scan summary: clean pages pass with zero violations, broken twins detected with critical and serious impacts" width="920">
</p>
<p align="center"><em>Scan summary: the four clean pages pass, the four broken twins are detected with their worst impact</em></p>

<table>
  <tr>
    <td align="center"><img src="docs/images/playwright-report.png" alt="Playwright HTML report: 77 passed, axe-core and keyboard specs listed with durations" width="920"><br><em>Playwright report: 77 passed in 22.6 s, axe and keyboard specs</em></td>
  </tr>
</table>

Accessibility and visual regression testing for a merchant dashboard, built so that a green run means
something: every check is paired with a **broken twin** of the page that must fail it, and the pixel
comparison has a **negative control** that must reject a one-token CSS change. If a scanner upgrade, a
dropped tag or a loosened threshold ever silences a check, the suite goes red.

The fixture is a four-page "Ledgerly" dashboard (sign in, balances, new payout, settings) that mirrors the
wallet model of [fintech-payments-sandbox](https://github.com/GeekingDEVIL/fintech-payments-sandbox). It
is served by a 50-line static server, so the whole suite runs offline in about 15 seconds.

## At a glance

| | |
| --- | --- |
| **What** | axe-core scans, keyboard and focus walks, ARIA and reflow checks, and pixel baselines for a merchant dashboard |
| **Key numbers** | 77 tests (37 accessibility, 40 visual) across 4 Playwright projects, 4 pages plus 4 planted-defect twins, maxDiffPixels 40 |
| **Stack** | Playwright 1.63 · axe-core 4.14 · TypeScript strict · WCAG 2.1 AA + 2.2 AA · GitHub Actions |
| **What it proves** | Baselines captured in the CI container so they are reproducible, planted defects that prove the checks can fail, a summary report per page |
| **Run it** | `npm ci && npm test`, baselines with `npm run test:update` |

## Contents

- [What is tested](#what-is-tested)
- [How it fits together](#how-it-fits-together)
- [Why the baselines are trustworthy](#why-the-baselines-are-trustworthy)
- [Running it](#running-it)
- [What the suite caught while being written](#what-the-suite-caught-while-being-written)
- [Design decisions](#design-decisions)
- [Layout](#layout)
- [Author](#author)
- [Part of the QA engineering portfolio](#part-of-the-qa-engineering-portfolio)
- [License](#license)

## What is tested

| Area                     | How                                                                                                                                                                                                                                                                                      | Tests                              |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| **Automated WCAG rules** | axe-core on every page with `wcag2a wcag2aa wcag21a wcag21aa wcag22aa best-practice`; clean pages must have zero violations, broken twins must report their planted defects by rule id                                                                                                   | `tests/a11y/axe.spec.ts`           |
| **Keyboard**             | skip link appears on first Tab and moves focus to `main`; tab order equals visual order; every tab stop on every page has a visible focus indicator; the dialog opens with focus inside, keeps Tab away from the page behind it, closes on Escape and returns focus                      | `tests/a11y/keyboard.spec.ts`      |
| **Names, roles, states** | ARIA snapshots of the navigation and the payouts table; chart with name, description and a table twin; labels, hints and errors associated by `aria-describedby`, with the error joining the description only while shown; switches expose `aria-checked`; live regions announce results | `tests/a11y/semantics.spec.ts`     |
| **Motion, reflow, size** | ticker has a pause control that really pauses it and stops under `prefers-reduced-motion`; no horizontal scrolling at 320 px; 200 % text zoom; 1.4.12 text-spacing overrides clip nothing; every control ≥ 24 px, buttons ≥ 44 px                                                        | `tests/a11y/motion-reflow.spec.ts` |
| **Visual regression**    | full-page baselines of all four pages plus five component states (focus ring, invalid form, open dialog, switches, skip link), each in four projects: desktop, Pixel 7, dark scheme, forced colours; a negative control proves a changed `border-radius` is rejected                     | `tests/visual/pages.spec.ts`       |

| Project                                                          |   Tests |
| ---------------------------------------------------------------- | ------: |
| a11y                                                             |      37 |
| visual-desktop, visual-mobile, visual-dark, visual-forced-colors | 10 each |
| **Total**                                                        |  **77** |

Every planted defect in `site/broken/` is labelled with the success criterion it breaks, in the HTML or in
`site/broken/css/broken.css`. The full criterion-by-criterion map, including what still needs a person,
is in [docs/wcag-coverage.md](docs/wcag-coverage.md).

## How it fits together

```mermaid
flowchart LR
    subgraph Fixture["site/ (served by tools/serve.mjs)"]
        direction TB
        R[index · dashboard · payouts · settings]
        B[broken/ twins\neach defect labelled with its SC]
    end

    subgraph PW["Playwright 1.63"]
        direction TB
        A11Y[project a11y\naxe-core · keyboard · ARIA snapshots · motion · reflow]
        VD[visual-desktop 1280×800]
        VM[visual-mobile Pixel 7]
        VK[visual-dark]
        VF[visual-forced-colors]
    end

    subgraph Out["Outputs"]
        direction TB
        J[out/a11y/*.json\none per page]
        H[playwright-report/\nexpected · actual · diff]
        S[out/site/index.html\naxe summary → GitHub Pages]
        J --> S
        H --> S
    end

    R --> A11Y & VD & VM & VK & VF
    B --> A11Y
    A11Y --> J
    VD & VM & VK & VF --> H

    subgraph CI["GitHub Actions"]
        direction TB
        L[lint · tsc · eslint · prettier · html-validate · hadolint]
        T[tests in mcr.microsoft.com/playwright:v1.63.0-noble]
        U[update-baselines\nworkflow_dispatch → commit]
        L --> T
    end
    T --> Out
```

## Why the baselines are trustworthy

Pixel tests fail for three reasons that have nothing to do with the UI: a different browser build, different
fonts, and animation timing. Each is closed off:

- **Browser build**: the suite pins `@playwright/test@1.63.0`; CI runs inside `mcr.microsoft.com/playwright:v1.63.0-noble`,
  the image that ships exactly that Chromium. The Dockerfile uses the same image, and the
  **Update visual baselines** workflow regenerates screenshots inside it and commits them, so baselines
  never come from a developer's laptop by accident.
- **Fonts**: the fixture self-hosts Inter (`site/fonts/inter-latin.woff2`) and declares no other family,
  and every screenshot waits for `document.fonts.ready`.
- **Motion**: `animations: "disabled"`, `caret: "hide"`, and the one element that moves (the rate ticker)
  is masked.

With those closed, the budget can be absolute and small: `maxDiffPixels: 40`. The usual ratio setting was
tried first and the negative control caught it letting a 6 px border-radius change through on a full-page
screenshot.

## Running it

```bash
make install          # npm ci + Chromium
make test             # all five projects, ~15 s
make a11y             # accessibility project only
make visual           # the four visual projects
make report           # out/site: axe summary + Playwright report (what Pages publishes)
make lint             # eslint, prettier, tsc, html-validate

make docker-test      # same image as CI
make docker-update    # regenerate baselines inside that image
```

The report lists each page, its violations with axe's fix hints and selectors, and links to the Playwright
report with every screenshot and diff. CI writes the per-project counts and the per-page axe table to the
job summary.

## What the suite caught while being written

- **Hidden errors were being read out.** The error paragraphs were referenced by `aria-describedby` even
  while `hidden`, and accessible-description computation includes hidden referenced text, so a screen
  reader heard "Enter an amount greater than zero" on an untouched field. The script now adds the error id
  only while the error shows; the test asserts the description before, during and after.
- **The bold current-page link broke reflow by 2 px.** At 320 px the three-item nav measured 322 px because
  `aria-current` makes its link semibold. Found by the reflow check, fixed by letting the list wrap.
- **"Click On" would not have worked.** axe flagged `label-content-name-mismatch` as needs-review on the
  switches: their visible text (On/Off) was not part of their accessible name, which breaks voice control
  (2.5.3). The name now includes it.
- **The pause button wrapped onto two lines** inside the ticker's flex row. Seen in the first desktop baseline.
- **The pixel budget was too loose.** See above; the negative control is in the suite for exactly this.
- **Radios were 20 px.** The 24 × 24 check (2.5.8) failed on them; they are 24 px now, inside a 44 px row.

## Design decisions

- **Every check has a page that must fail it.** The `broken/` twins turn the suite from "we ran axe" into
  "we know axe would tell us". The expectation per twin is a list of rule ids with a comment naming the
  defect, so a future axe release that renames a rule is a visible, reviewable change.
- **Hand-written tests for what axe cannot see.** Automated rules cover a third of WCAG at best: they do
  not know whether Tab reaches the row actions, whether focus escapes a modal, whether the ticker's pause
  button pauses anything, or whether the page scrolls sideways at 320 px. Those are Playwright tests with
  real keyboard events and computed styles, not DOM inspection.
- **ARIA snapshots over role queries** for structure: one assertion shows the whole subtree a screen
  reader walks, and a regression shows as a readable diff.
- **One browser, four projects**, not three browsers. Dark scheme, forced colours and a phone viewport
  find more real regressions in a token-based UI than WebKit does, and keep the run under 20 seconds.
  Adding Firefox or WebKit is one `projects` entry and a baseline run.
- **Baselines in git, generated in the CI image.** Baselines next to the tests make a UI change a reviewable
  diff. Generating them in the pinned image removes the "works on my machine" class of failure.
- **Negative controls for the comparator too.** A visual suite can be silently neutered by a growing mask
  or a loosened threshold; the control test makes that a failing build.
- **The fixture is accessible on purpose, not by accident.** It follows the same rules the tests enforce:
  44 px targets, 16 px fields, labels above fields, one focus style, reduced-motion support, reflow to 320 px.
  It is also the reference implementation for anyone fixing a real page that fails the same test.

## Layout

```text
site/                 fixture: four pages, tokens in css/app.css, progressive enhancement in js/app.js
site/broken/          twins with labelled defects, broken.css undoes the accessibility work
tests/fixtures.ts     PAGES, axe runner (JSON per page), focus-indicator and tab-stop helpers
tests/a11y/           axe · keyboard · semantics · motion-reflow (37 tests)
tests/visual/         page and component baselines, negative control; __snapshots__/ per project
tools/serve.mjs       static server used by Playwright's webServer
tools/a11y-report.mjs out/site/index.html from out/a11y/*.json + the Playwright report
tools/ci-summary.mjs  Markdown for the GitHub job summary
.github/workflows/    ci.yml (lint → tests in the Playwright image → Pages), update-baselines.yml
docs/                 WCAG coverage map, runbook
```

## Author

**Akash Jadon** · SDET / QA Automation Engineer · Greater Noida (Delhi NCR), India

[![LinkedIn](https://img.shields.io/badge/LinkedIn-akash--jadon-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/akash-jadon-708aa3144)
[![GitHub](https://img.shields.io/badge/GitHub-GeekingDEVIL-181717?logo=github&logoColor=white)](https://github.com/GeekingDEVIL)

Four-plus years owning end-to-end quality for fintech and crypto payment platforms (a self-hosted stablecoin payments
product, a crypto and NFT marketplace), five-plus in tech: UI, API, mobile and webhook automation with Playwright,
Selenium, Appium and Rest Assured, the CI pipelines and reports around them, and lately LLM safety evaluation. This
portfolio is how I work: every suite targets a real system, finds real defects, and ships with its pipeline and its report.

## Part of the QA engineering portfolio

Fifteen repositories, one system under test, one way of working. Each suite is built to find real defects and ships with its pipeline and its report.

| Area | Repository | What it shows |
| --- | --- | --- |
| UI & BDD | [hrm-hybrid-test-framework](https://github.com/GeekingDEVIL/hrm-hybrid-test-framework) | Selenium 4 + Rest Assured + Cucumber/TestNG hybrid suite on OrangeHRM, Allure with history in CI |
| UI & BDD | [hrm-playwright-bdd-framework](https://github.com/GeekingDEVIL/hrm-playwright-bdd-framework) | Playwright + TypeScript + Cucumber BDD suite: UI, API and hybrid flows, traces on failure |
| UI & BDD | [mobile-appium-framework](https://github.com/GeekingDEVIL/mobile-appium-framework) | One screen model, two drivers: Android emulator, iOS simulator and device farms from one suite |
| UI & BDD | [selenium-grid-k8s-pipeline](https://github.com/GeekingDEVIL/selenium-grid-k8s-pipeline) | Selenium Grid on Kubernetes, nodes from zero with KEDA, timing-balanced shards, merged Allure |
| UI & BDD | **accessibility-visual-regression** (this repo) | axe + keyboard + ARIA + visual baselines, every check paired with a broken twin that must fail |
| System under test | [fintech-payments-sandbox](https://github.com/GeekingDEVIL/fintech-payments-sandbox) | Payments backend built to be tested: ledger, idempotency keys, signed webhooks, fault injection |
| API & integration | [payments-api-automation](https://github.com/GeekingDEVIL/payments-api-automation) | 143 pytest tests, in-process webhook receiver, contract checks against the live OpenAPI document |
| API & integration | [contract-testing-pact](https://github.com/GeekingDEVIL/contract-testing-pact) | Consumer-driven contracts with Pact, a broker and can-i-deploy in CI, WireMock for the vendor |
| API & integration | [webhook-testing-toolkit](https://github.com/GeekingDEVIL/webhook-testing-toolkit) | TypeScript library + CLI that tests both sides of a webhook: Stripe, GitHub and Standard Webhooks signatures |
| API & integration | [api-security-testing](https://github.com/GeekingDEVIL/api-security-testing) | OWASP API Top 10 checks against a hardened target and a vulnerable twin, Schemathesis fuzzing |
| Performance & data | [k6-performance-testing](https://github.com/GeekingDEVIL/k6-performance-testing) | Seven workload models, SLOs as thresholds, baseline regression gate, Grafana dashboard |
| Performance & data | [database-testing-testcontainers](https://github.com/GeekingDEVIL/database-testing-testcontainers) | PostgreSQL ledger tests on three majors: migrations, constraints, races, query plans, reconciliation |
| AI quality | [llm-eval-harness](https://github.com/GeekingDEVIL/llm-eval-harness) | 61-case safety and accuracy eval with a regression gate, run offline in CI with fake personas |
| Process & tooling | [qa-engineering-playbook](https://github.com/GeekingDEVIL/qa-engineering-playbook) | Strategy, risk-based plan, traceability, bug reports and metrics, generated from one CSV source |
| Process & tooling | [test-automation-toolkit](https://github.com/GeekingDEVIL/test-automation-toolkit) | The same test helpers in TypeScript and Python, held equal by a golden parity file |

All repositories: <https://github.com/GeekingDEVIL?tab=repositories>

## License

MIT.
