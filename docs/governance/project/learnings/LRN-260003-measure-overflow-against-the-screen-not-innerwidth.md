# Learning Record: LRN-260003 `Measure overflow against the screen, not window.innerWidth`

## 1. Context

- Date discovered: `2026-12-11`
- Discovered by: Claude, while writing EPIC-260011's end-to-end suite (task 8)
- Area: the layout checks in `e2e/layout.spec.ts`
- Trigger: a check that could not fail

## 2. What Happened

The check for sideways overflow compared `document.documentElement.scrollWidth` with `window.innerWidth`. It passed while an open
Swap panel was 241 px wider than the 360 px screen. The browser runs as a phone (`isMobile: true`), and on a phone content wider
than the screen widens the layout viewport with it: `innerWidth` grew to match the page, so the difference stayed 0 whatever the
page did. The fault had also passed the manual checks of tasks 4 and 6, which measured heights only.

## 3. Why It Happened

- The check was written for a desktop browser, where `innerWidth` is fixed by the window.
- It was never run against a page known to overflow, so nothing showed that it could not fail.

## 4. Impact

- User impact: medium, had it shipped. On the phone the page zooms out to fit, so every control shrinks below its 48 px target and
  the page scrolls sideways mid-workout.
- Delivery impact: found and fixed before the deploy (`min-width: 0` on the Swap selects); two approved tasks had missed it.
- Quality impact: a layout check that passed every page, including broken ones.

## 5. Prevention and Guardrails

- Preventive action 1: measure overflow against the configured screen, `page.viewportSize().width`, as `sidewaysOverflow` in
  `e2e/layout.spec.ts` now does.
- Preventive action 2: open the widest content the page can show before measuring; the check opens Swap on the muscle holding the
  longest exercise name, so it does not depend on what a random workout happens to show.
- Verification signal: with the fix removed, the check fails with "Received: 241".

## 6. What To Do Next Time

For any check on a phone-sized page, first break the page on purpose and see the check fail. A measurement made with the browser's
own idea of the screen can follow the fault it is meant to catch.

## 7. Cross-References

- Related epics / requirements: [EPIC-260011](../evolution/epics/EPIC-260011.md), [REQ-QR-260001](../evolution/requirements/REQ-QR-260001.md)
- Related ADRs: N/A
- Related ICRs / contracts: N/A

## 8. Status

- Status: `Active`
- Superseded by: N/A
