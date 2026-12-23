# WCAG coverage

Which success criteria the suite checks, how, and where. "axe" means the rule runs in `tests/a11y/axe.spec.ts`
on every page with the tags `wcag2a wcag2aa wcag21a wcag21aa wcag22aa best-practice`; everything else is a
hand-written Playwright test. Criteria that need human judgement (1.3.3 sensory characteristics, 2.4.6 heading
quality, 3.1.5 reading level and the like) are listed at the end so nobody mistakes a green run for a full audit.

| SC     | Name                         | Level    | How it is checked                                                                                                   | Test                                      |
| ------ | ---------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 1.1.1  | Non-text content             | A        | axe `image-alt`, `svg-img-alt`, `button-name`; chart has name + description + table twin                            | axe, `semantics.spec.ts` chart            |
| 1.3.1  | Info and relationships       | A        | axe `label`, `th-has-data-cells`, `list`, `definition-list`; ARIA snapshots of nav and table; fieldset/legend group | axe, `semantics.spec.ts`                  |
| 1.3.2  | Meaningful sequence          | A        | tab order equals visual order                                                                                       | `keyboard.spec.ts` tab order              |
| 1.3.4  | Orientation                  | AA       | no orientation lock in CSS (reviewed; nothing to assert)                                                            | —                                         |
| 1.3.5  | Identify input purpose       | AA       | axe `autocomplete-valid`; email/password carry `autocomplete`                                                       | axe                                       |
| 1.4.1  | Use of colour                | A        | errors carry text and an icon, not colour alone (reviewed); status chips have text                                  | manual                                    |
| 1.4.3  | Contrast (minimum)           | AA       | axe `color-contrast` in light and dark schemes                                                                      | axe                                       |
| 1.4.4  | Resize text                  | AA       | 200 % root font size keeps the payout form usable with no horizontal scroll                                         | `motion-reflow.spec.ts`                   |
| 1.4.10 | Reflow                       | AA       | every page at 320 px: `scrollWidth <= clientWidth`; the broken twin overflows                                       | `motion-reflow.spec.ts`                   |
| 1.4.11 | Non-text contrast            | AA       | focus ring and borders use tokens at ≥ 3:1 (reviewed; axe has no complete rule)                                     | manual                                    |
| 1.4.12 | Text spacing                 | AA       | spacing overrides injected; no element clips its content                                                            | `motion-reflow.spec.ts`                   |
| 1.4.13 | Content on hover or focus    | AA       | nothing appears on hover; skip link on focus is dismissible by moving on                                            | `keyboard.spec.ts` skip link              |
| 2.1.1  | Keyboard                     | A        | every control reachable by Tab; row actions in the broken twin are not                                              | `keyboard.spec.ts`                        |
| 2.1.2  | No keyboard trap             | A        | dialog closes on Escape and returns focus                                                                           | `keyboard.spec.ts` dialog                 |
| 2.1.4  | Character key shortcuts      | A        | none defined                                                                                                        | —                                         |
| 2.2.2  | Pause, stop, hide            | A        | the rate ticker has a pause control that sets `animation-play-state: paused`                                        | `motion-reflow.spec.ts`                   |
| 2.3.3  | Animation from interactions  | AAA      | `prefers-reduced-motion` removes the animation (done anyway)                                                        | `motion-reflow.spec.ts`                   |
| 2.4.1  | Bypass blocks                | A        | skip link is first tab stop, visible on focus, moves focus to `main`; axe `region`, `bypass`                        | `keyboard.spec.ts`, axe                   |
| 2.4.2  | Page titled                  | A        | axe `document-title`                                                                                                | axe                                       |
| 2.4.3  | Focus order                  | A        | tab order; dialog opens with focus inside                                                                           | `keyboard.spec.ts`                        |
| 2.4.4  | Link purpose                 | A        | row links named "View payout po_…" (axe `link-name`)                                                                | axe, ARIA snapshot                        |
| 2.4.7  | Focus visible                | AA       | every tab stop has an outline or box-shadow when focused; broken twin has none                                      | `keyboard.spec.ts`, visual `button-focus` |
| 2.4.11 | Focus not obscured           | AA (2.2) | skip link and dialog screenshots show focus unobscured                                                              | visual                                    |
| 2.5.3  | Label in name                | A        | axe `label-content-name-mismatch`; switches include the visible On/Off in their name                                | axe                                       |
| 2.5.8  | Target size (minimum)        | AA (2.2) | axe `target-size`; every control ≥ 24 px, buttons ≥ 44 px                                                           | axe, `motion-reflow.spec.ts`              |
| 3.1.1  | Language of page             | A        | axe `html-has-lang`, `html-lang-valid`                                                                              | axe                                       |
| 3.2.1  | On focus                     | A        | focusing changes nothing (reviewed)                                                                                 | manual                                    |
| 3.2.2  | On input                     | A        | selecting a wallet or network changes nothing until submit (reviewed)                                               | manual                                    |
| 3.3.1  | Error identification         | A        | errors shown in text, `aria-invalid`, focus moves to the first invalid field                                        | `semantics.spec.ts`                       |
| 3.3.2  | Labels or instructions       | A        | axe `label`; hints linked by `aria-describedby`                                                                     | axe, `semantics.spec.ts`                  |
| 3.3.3  | Error suggestion             | AA       | messages say what a valid value looks like                                                                          | `semantics.spec.ts`                       |
| 3.3.4  | Error prevention (financial) | AA       | payout review step and rotate-key confirmation dialog                                                               | `keyboard.spec.ts` dialog                 |
| 4.1.2  | Name, role, value            | A        | axe `aria-*` rules; switches expose `aria-checked`; dialog has name and description                                 | axe, `semantics.spec.ts`                  |
| 4.1.3  | Status messages              | AA       | `role="status"` live regions announce sign-in, payout review and key rotation                                       | `keyboard.spec.ts`, `semantics.spec.ts`   |

## Needs a person

- **1.3.3, 1.4.1 (partly), 2.4.6, 3.1.5**: wording, heading quality, reliance on colour or position.
- **axe "needs review" items**: the chart's day labels are SVG text over a filled rectangle, so axe cannot compute
  their background. Checked by hand: `#1b1f24` on `#f4f6f8` is 15.4:1, dark scheme `#e6edf3` on `#1b222b` is
  13.2:1. The labels are also `aria-hidden` duplicates of the table.
- **Screen reader behaviour**: ARIA snapshots assert the accessibility tree, not what NVDA or VoiceOver says.
