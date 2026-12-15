# Learning Record: LRN-260004 `Check a test's assumptions about the engine's data`

## 1. Context

- Date discovered: `2026-12-15`
- Discovered by: the deploy pipeline, then Claude
- Area: the end-to-end suite in `e2e/`, which runs against the engine's demo settings
- Trigger: a test failure in CI, the day after the test passed

## 2. What Happened

Two assumptions about the engine's data went unchecked during EPIC-260011:

- **The day decides the workout.** The whole-session test in `e2e/security.spec.ts` opened Swap and tapped "Swap in" at once,
  assuming the panel always offers an exercise. It passed twice on Monday 2026-12-14, when the suggested filter is Upper. On
  Tuesday the suggested filter is All, the panel opened on a muscle whose every exercise was already in the workout ("Nothing else
  here"), and the test failed in the pipeline. Nothing was published: the pipeline stops before the deploy.
- **The settings hold what they hold.** A quick script read each exercise's `reps` and concluded that the demo settings have no
  range of reps, and the test data was adjusted to add one. The settings do have four ranges, in `reps_max`, which the script never
  printed. The adjustment is still needed for another reason (no exercise with a side has a range or the light label), but the
  reason written down was wrong until 2026-12-15.

## 3. Why It Happened

- The engine chooses the workout from the date, the weekday's filter and the history, so a test that relies on what Generate
  returns depends on the day it runs. Running the suite twice on one day proved only that day.
- The data was read through a script that answered a narrower question than the one asked.

## 4. Impact

- User impact: none.
- Delivery impact: one failed pipeline run and a fix commit (`d2459d4`); one wrong statement in a code comment and the README.
- Quality impact: a test that would have failed on some weekdays and passed on others.

## 5. Prevention and Guardrails

- Preventive action 1: a test that needs a particular exercise chooses it by hand from the swap tree, as `e2e/swap.spec.ts` and
  `e2e/security.spec.ts` now do; it never relies on where Swap opens or what Generate returns, unless that is what it checks.
- Preventive action 2: before stating what the data holds, read the field in question, not a neighbouring one.
- Verification signal: no `swapIn.click()` in `e2e/` without an explicit choice before it.

## 6. What To Do Next Time

When a test depends on generated data, ask what it would see on another weekday or with another history, and make it choose what
it needs. When describing test data, quote the field that proves the claim.

## 7. Cross-References

- Related epics / requirements: [EPIC-260011](../evolution/epics/EPIC-260011.md), [REQ-FR-260003](../evolution/requirements/REQ-FR-260003.md), [REQ-FR-260006](../evolution/requirements/REQ-FR-260006.md)
- Related ADRs: [ADR-260009](../evolution/adr/ADR-260009.md)
- Related ICRs / contracts: N/A

## 8. Status

- Status: `Active`
- Superseded by: N/A
