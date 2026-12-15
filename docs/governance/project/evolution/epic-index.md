# Epic Index

Registry of Liftrack's epics (`epics/EPIC-YYNNNN.md`), one row per epic, **kept in priority
order**. Status values are defined in
[`artifact-model.md`](../../generic/process/artifact-model.md), and the scoring scheme behind
the Priority column in
[`epic-process.md`](../../generic/process/epic-process.md) — this index is the **single source
of truth for each epic's state and its ordering**. Task states live inline in the epic files and
are not repeated here.

Each Priority cell carries the score followed by the four inputs it was computed from
(UV = user value, Urg = urgency, Risk = risk reduction / learning value, Effort) so the ordering
can be audited and re-argued without opening a record.

Each epic's status is in its row. `EPIC-260007` passed the plan-review gate on 2026-09-21 and was closed as `Done` on 2026-12-10 (its row is under **Done** below);
EPIC-260009 to EPIC-260011 passed it on 2026-12-09 (EPIC-260009 closed as `Done` on 2026-12-10, EPIC-260010 on 2026-12-11), when the owner approved their task lists in session; every other epic is
`Ideation`.

**The original six epics are retired (2026-12-09).** They were parked on 2026-09-21, when the owner chose to start with a static
page fed from files (`EPIC-260007`), and they were planned around Crystord Engine, which [ADR-260009](adr/ADR-260009.md) replaces
with Liftrack's own engine. Their rows are under **Retired** below. Parking and retiring are project conventions within the generic
status model, not statuses of their own: a parked epic may resume, a retired one never does.

## Index

| Priority | ID | Title | Status | Record | Related | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 2.33 — UV 4 · Urg 1 · Risk 2 · Effort 3 | `EPIC-260008` | Free text in the workout prescription | `Ideation` | [`EPIC-260008.md`](epics/EPIC-260008.md) | ADR-260008, ADR-260001; `liftrack-atom-shape-contract.md`; REQ-FR-260003, REQ-FR-260002, REQ-QR-260001; EPIC-260007, EPIC-260004 | The owner's request of 2026-09-24: "The format is too strict with the sets and reps." Set ranges, timed holds, carries, one-side-only rows and per-set reps cannot be written today, so parts of the programme stay off the page or read as plain reps — high user value, and urgent because the owner edits the files now. Low effort: a content-format and card change behind the existing checks. Risk is modest: the format change is small and reversible, and the backend question it feeds (`planday/v2`) is decided by EPIC-260001, not here. Below EPIC-260007, whose page it changes. **Rescored 2026-12-09:** ADR-260009 moves the prescription into the engine's settings file, so the owner no longer edits the content files (urgency 4 → 1) and the change spans the engine and the app (effort 2 → 3). Re-scope against the settings file before resuming. |

## Done

Closed epics, newest first. Each keeps the score it had when it closed; its brief is frozen.

| Priority | ID | Title | Status | Record | Related | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 3.00 — UV 5 · Urg 4 · Risk 3 · Effort 4 | `EPIC-260011` | The thin app — generate, log and swap on the phone | `Done` | [`EPIC-260011.md`](epics/EPIC-260011.md) | ADR-260009, ADR-260007; every `Proposed` requirement (REQ-FR-260001 to REQ-FR-260005, REQ-QR-260001, REQ-QR-260002, REQ-OR-260001, REQ-OR-260002, REQ-CR-260002); EPIC-260007, EPIC-260010 | What the lifter touches. Below EPIC-260010 because it needs the engine's contract to start, which is a sequencing statement, not a value judgement. Also takes the 12-week plan and the owner's programme out of this public repository. **Done 2026-12-15:** live at https://aleutheris.github.io/liftrack_app/ on the engine; 36 browser tests in the pipeline; the retired records are archived. |
| 3.75 — UV 5 · Urg 5 · Risk 5 · Effort 4 | `EPIC-260010` | The engine — workouts generated from the saved history | `Done` | [`EPIC-260010.md`](epics/EPIC-260010.md) | ADR-260009; EPIC-260009, EPIC-260011 | Built in `liftrack_engine`, tracked here so one index shows the whole split; its own ADR and contract live in the engine's governance. Generation from the saved history, storage, the API, sign-in and deployment. Highest risk reduction: it proves the whole design. **Done 2026-12-11:** live at `https://engine.liftrack.eu/api`; the engine's repository is not created yet (see the record's closing note). |
| 5.50 — UV 2 · Urg 5 · Risk 4 · Effort 2 | `EPIC-260009` | Record the split into a thin app and Liftrack's own engine | `Done` | [`EPIC-260009.md`](epics/EPIC-260009.md) | ADR-260009; ADR-260001 to ADR-260008; every requirement and every ICR; both contracts; EPIC-260001 to EPIC-260008; LRN-260001 | Governance only: records the owner's 2026-12-09 decisions and retires what they contradict. Urgent because it gates both build epics; little direct user value. **Done 2026-12-10:** the owner approved ADR-260009 and every task. |
| 6.00 — UV 4 · Urg 5 · Risk 3 · Effort 2 | `EPIC-260007` | Workout days page from content files | `Done` | [`EPIC-260007.md`](epics/EPIC-260007.md) | ADR-260007, ADR-260008, ADR-260001; REQ-FR-260003, REQ-OR-260001, REQ-QR-260001, REQ-QR-260002; ICR-260005, ICR-260006; LRN-260002 | The owner's chosen starting point: every planned day — each exercise with two pictures, a cue, sets and reps — paged on a phone, from files in the repository, before sign-in or the backend. Also the first scaffold, test suite and Pages deploy, which is where the risk score comes from. Its content mirrors ADR-260001, so the backend can replace the files without a redesign. Plan amended by the owner 2026-09-21 (paging replaces the weekday rule). **2026-12-09:** its page is replaced by EPIC-260011 (ADR-260009). **Done 2026-12-10:** closed by the owner without a code review of each task; the checks on `main` pass (see the record's closing note). |

## Parked

None.

## Retired

Parked by the owner on 2026-09-21 and retired on 2026-12-09 by [ADR-260009](adr/ADR-260009.md), in their previous priority order.
Each keeps its status and score; each record's opening note says what, if anything, continues it.

| Priority | ID | Title | Status | Record | Related | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 6.50 — UV 3 · Urg 5 · Risk 5 · Effort 2 | `EPIC-260001` | Agree the workout domain model and backend contract | `Ideation` | [`EPIC-260001.md`](epics/EPIC-260001.md) | ADR-260001, ADR-260004; `liftrack-atom-shape-contract.md`, `crystord-graphql-contract.md`; REQ-FR-260002, REQ-FR-260004, REQ-FR-260005, REQ-CR-260001 | First because every other epic inherits its answer. How a session, its exercises and their sets are stored decides how many atoms a read returns, which decides whether a read is silently truncated. The shape is cheap to change while nothing is written and expensive afterwards — the engine stores list content opaquely and can neither validate nor migrate it. |
| 5.50 — UV 2 · Urg 5 · Risk 4 · Effort 2 | `EPIC-260002` | Project scaffold and GitHub Pages delivery | `Ideation` | [`EPIC-260002.md`](epics/EPIC-260002.md) | ADR-260002, ADR-260004; REQ-OR-260001, REQ-OR-260002, REQ-CR-260002 | Low direct user value, high urgency: nothing can be shown to the owner until a static build reaches a URL over HTTPS, and the hosting target chosen here also decides the token-storage and sign-in questions in EPIC-260003. |
| 5.00 — UV 3 · Urg 4 · Risk 3 · Effort 2 | `EPIC-260003` | Account access | `Ideation` | [`EPIC-260003.md`](epics/EPIC-260003.md) | ADR-260005, ADR-260004; REQ-FR-260001, REQ-CR-260002 | Every other read and write needs a session token first. Carries the mid-workout expiry case: the engine's token expires on its own schedule and, with no offline queue, a re-authentication between typing a weight and saving it loses the entry. |
| 3.33 — UV 4 · Urg 4 · Risk 2 · Effort 3 | `EPIC-260004` | Upfront plan authoring | `Ideation` | [`EPIC-260004.md`](epics/EPIC-260004.md) | ADR-260001; REQ-FR-260002, REQ-FR-260005 | The owner's "all of this was planned upfront". Ranks below the enabling epics only on effort and risk — the design risk it carries is settled by EPIC-260001, not by this epic. |
| 3.25 — UV 5 · Urg 5 · Risk 3 · Effort 4 | `EPIC-260005` | Today's workout and set logging | `Ideation` | [`EPIC-260005.md`](epics/EPIC-260005.md) | ADR-260001, ADR-260003; REQ-FR-260003, REQ-FR-260004, REQ-FR-260005, REQ-QR-260001, REQ-QR-260002 | The product the owner actually asked for, and low in the ordering purely on effort — it is the largest epic and the one that depends on all four above it. A low score here is a sequencing statement, not a value judgement. |
| 3.00 — UV 1 · Urg 2 · Risk 3 · Effort 2 | `EPIC-260006` | Raise Liftrack's read-pattern needs into the Crystord contract | `Ideation` | [`EPIC-260006.md`](epics/EPIC-260006.md) | ICR-260001, ICR-260003; REQ-CR-260001, REQ-CR-260003; ADR-260006; `crystord-graphql-contract.md` | Last, deliberately: it delivers the lifter nothing directly, so user value is at the floor of the scale and it does not gate any product epic above it — EPIC-260001's domain model is designed to fit the backend unmodified (see that epic's Links). Urgency is real but modest: the engine's own request is undecided and a named consumer's input has more weight before that decision than after, but nothing here blocks shipping. Revisit urgency upward if the engine's decision looks imminent. |

## Tracking Rules

1. Keep this index synchronized with `epics/`, and keep rows in priority order.
2. Update an epic's status here as it moves through its lifecycle; task states stay inline in
   the epic file.
3. Link the records each epic spawns or depends on (requirement / ADR / ICR / contract).
4. Never delete a row. A `Done` epic's brief is frozen in place and its row stays listed, per
   [`artifact-model.md`](../../generic/process/artifact-model.md).
5. Load on-demand when planning or prioritizing; open individual epics only from this index.
6. Rescore and reorder when the inputs change, and record why in the epic's own record.
7. Park an epic only on the owner's decision: keep its status and score, move its row to
   **Parked**, and add a dated note to its record. Resuming moves the row back, rescored.
8. Retire an epic only on the owner's decision: keep its status and score, move its row to **Retired**, and add a dated note
   to its record naming what, if anything, continues it. A retired epic never resumes.
