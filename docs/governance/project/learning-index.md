# Learnings Index

Registry of Liftrack's learning records (`learnings/LRN-YYNNNN-short-title.md`), one row per
record. Status values are defined in
[`artifact-model.md`](../generic/process/artifact-model.md) — this index is the **single
source of truth for each learning's status**; do not restate it in overview documents.

This index sits beside [`learnings/`](learnings/), which is durable knowledge and deliberately
kept outside `evolution/`.

Four learnings are recorded: two from independent reviews on 2026-12-10, and two from EPIC-260011's end-to-end suite.

## Index

| ID | Title | Category | Status | Record | Related | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `LRN-260001` | Sweep every active record when a direction is retired | governance records | `Active` | [`LRN-260001-sweep-active-records-when-a-direction-is-retired.md`](learnings/LRN-260001-sweep-active-records-when-a-direction-is-retired.md) | EPIC-260009, EPIC-260011; ADR-260009 | Found by an independent review on 2026-12-10: five requirements, four other records and the root README still described Crystord with no note. Search every active record, and give each success metric a task that checks it. |
| `LRN-260002` | Hold the implementation review when the work ships | epic lifecycle, delivery | `Active` | [`LRN-260002-hold-the-implementation-review-when-the-work-ships.md`](learnings/LRN-260002-hold-the-implementation-review-when-the-work-ships.md) | EPIC-260007, EPIC-260011; ADR-260008; ICR-260005, ICR-260006 | EPIC-260007 shipped in September 2026 but stayed `Ready` for 11 weeks with every task `In Review`, and its record went stale. Update commit references as they land, and ask for the closing decision when the last task does. |
| `LRN-260003` | Measure overflow against the screen, not window.innerWidth | testing, layout | `Active` | [`LRN-260003-measure-overflow-against-the-screen-not-innerwidth.md`](learnings/LRN-260003-measure-overflow-against-the-screen-not-innerwidth.md) | EPIC-260011; REQ-QR-260001 | On a phone-emulated page, `innerWidth` grows with content wider than the screen, so a check against it passed a Swap panel 241 px too wide. Measure against the viewport, and break the page on purpose first. |
| `LRN-260004` | Check a test's assumptions about the engine's data | testing | `Active` | [`LRN-260004-check-a-tests-assumptions-about-the-data.md`](learnings/LRN-260004-check-a-tests-assumptions-about-the-data.md) | EPIC-260011; REQ-FR-260003, REQ-FR-260006; ADR-260009 | A test relying on where Swap opens passed on a Monday and failed on a Tuesday; a script reading only `reps` missed the demo's four ranges. Choose generated data by hand in tests, and read the field the claim is about. |

## Tracking Rules

1. Keep this index synchronized with `learnings/`.
2. Update status as records progress through their lifecycle; a superseded learning is marked
   in place and stays readable.
3. Link related records (ADR / requirement / ICR / contract / epic) where relevant.
4. Never delete a row and never reuse an ID.
5. Load on-demand when a learning is recorded or consulted; open individual records only from
   this index.
6. Use the **Category** column for the area the learning came from (for example: backend
   contract, delivery, client data handling), so related lessons group without a full read.
