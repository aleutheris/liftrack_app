# ICR Index

Registry of Liftrack's interface change requests (`icr/ICR-YYNNNN.md`), one row per record,
`Open` requests first. Status values are defined in
[`artifact-model.md`](../../generic/process/artifact-model.md) — this index is the **single
source of truth for each request's status**; do not restate it in overview documents.

> **2026-12-09:** Liftrack no longer consumes Crystord Engine ([ADR-260009](adr/ADR-260009.md)). ICR-260001, ICR-260003 and
> ICR-260004 were withdrawn unsubmitted; the paragraphs below are kept as written, for audit. ICR-260005 and ICR-260006 carry
> over into the engine's settings file.

**ICR-260001 and ICR-260003 are raised by Liftrack as a *consumer* of the Crystord Engine
GraphQL boundary, and Liftrack cannot decide either of them.** The interface belongs to the
Crystord Engine project; its project owner is the decision authority, and an approval is
recorded in that project's own ICR log. These records exist so that Liftrack's asks are argued,
costed and auditable on the consumer side — what it needs, why today's contract cannot give it,
what it does in the meantime, and how the workaround is removed when the ask lands. Both are
`Open`: filed as drafts, neither submitted to or decided by the engine's owner.

**ICR-260004 is different: it changes Liftrack's own one-party contract**
(`liftrack-atom-shape-contract.md`), so the repository owner decides it alone. **So is
ICR-260005**, which adds an optional file to the content formats that ADR-260008 defines.

They are sequenced deliberately (see each record's §7): the documentation half of ICR-260001
first, because it costs the engine one paragraph and no schema text; then ICR-260003 while the
engine's own request is still undecided, because its whole value is being timely; then
ICR-260001's signal half, once the cheap client-side workaround has shown whether it is
genuinely needed. A third candidate — batch retrieval by UUID set — was considered and not
filed: the atom shape denormalises what each screen needs, so the capability is not required
(see ADR-260006's Decision and `liftrack-atom-shape-contract.md` §4).

**Overlap with Crystord Engine ICR-260024.** The engine has its own filed-but-undecided request
(`ICR-260024`, filed 2026-09-08, schema `9.3.0` → `9.4.0`, additive/MINOR, recorded as
`pending` in the engine's index) that already proposes atom timestamps, `created`/`updated`
range filters, a whitelisted `sort`, and client-reachable `limit`/`offset`. Liftrack must not
re-propose any of that; where the two touch, the rows below say exactly which part is already
upstream and which part is Liftrack's own. Nothing in it may be treated as agreed — it is a
proposal in another project, awaiting that project owner's decision. Foreign IDs are qualified
as "engine ICR-…" throughout; they are not records in this index.

## Index

| ID | Title | Status | Record | Related | Notes |
| --- | --- | --- | --- | --- | --- |
| `ICR-260006` | A tendon label on exercises, shown on the workout page | `Implemented` | [`ICR-260006.md`](icr/ICR-260006.md) | Interface: the content formats of ADR-260008 (Decision); EPIC-260007 | **Decided by the repository owner alone.** An optional `"load": "light"` on an exercise shows a "Light weight only" badge by its name, so tendon-loading exercises can stay in the plan and the owner decides on the day. Additive; no field means no badge. **2026-12-09:** carried over by ADR-260009 into the engine's settings file. Marked `Implemented` on 2026-12-10 (`ba7f666`). |
| `ICR-260005` | A sets guide on every workout page, from a new optional content file | `Implemented` | [`ICR-260005.md`](icr/ICR-260005.md) | Interface: the content formats of ADR-260008 (Decision); EPIC-260007 | **Decided by the repository owner alone.** The owner's request of 2026-11-06: the rules for the four sets (60/90/95/100%) and for full-effort or moderate sessions belong on the page, because the private notes can't be opened in the gym. Additive: an optional `content/guide.json` with a title and sections (a table or a list each); no file means no panel, which is today's page. **2026-12-09:** carried over by ADR-260009 into the engine's settings file. Marked `Implemented` on 2026-12-10 (`ee3f81f`). |
| `ICR-260001` | Make `retrieve` result bounds reachable and truncation detectable | `Withdrawn` | [`ICR-260001.md`](icr/ICR-260001.md) | Interface: `crystord-graphql-contract.md` (`Query.retrieve`); REQ-CR-260003, ADR-260006; EPIC-260006 | Two asks, split by cost. **Documentation half (high priority, zero cost):** the published guide documents `listLabels`' 25-item cap and its missing truncation flag, but documents no cap for `retrieve` at all — so the default 25 (`inter_fundamentals.py:1406-1407`, applied `:1419`) reaches clients as silent data loss. One paragraph, no schema text, no version bump. **Signal half (medium):** a client cannot distinguish 25 rows from 25-of-800; asks for a sibling count over the same predicate. **Reachability is *not* asked for here** — engine ICR-260024 already proposes client-reachable `limit`/`offset`, and duplicating it would waste the engine's time. |
| `ICR-260003` | Atom timestamps and temporal filtering for session-by-date reads | `Withdrawn` | [`ICR-260003.md`](icr/ICR-260003.md) | Interface: `crystord-graphql-contract.md` (`Query.retrieve`, `AtomOutput`); REQ-FR-260005, REQ-CR-260003, ADR-260006, ADR-260001; EPIC-260006 | **A consumer endorsement of engine ICR-260024, not a rival proposal — it asks for no new interface shape.** `AtomOutput` carries no timestamp while workspace, dimension and value outputs all do, so "the session for 2026-09-12" is not expressible server-side. Liftrack's contribution is being a named consumer in that request's impact table before it is decided, plus the acceptance criteria it will verify. It also records the limit of the value claim: a created timestamp is record-time, not the date the workout happened, so Liftrack keeps the workout date as its own data and asks the engine for no domain event-time. |
| `ICR-260004` | Rename the planned day to a planned workout in the atom shape | `Withdrawn` | [`ICR-260004.md`](icr/ICR-260004.md) | Interface: `liftrack-atom-shape-contract.md` (label `LiftPlanDay`, rows `planday/v1`); ADR-260001, ADR-260008, REQ-FR-260002, REQ-FR-260003; EPIC-260001 | **Decided by the repository owner alone** — a one-party contract. Follows the owner's 2026-09-29 instruction that "workout is the right wording", already applied to the app, `content/plan.json` and ADR-260008. Free while no atom exists; a rewrite of every affected atom after EPIC-260001's first write, so decide before it. |

No request has been submitted to or decided by the Crystord Engine project owner.

## Tracking Rules

1. Keep this index synchronized with `icr/`, and keep `Open` requests listed first.
2. Update status as requests progress through their lifecycle; record the deciding authority
   and the date in the record's own Decision section, not here.
3. Link the contract or interface affected and the related requirement / ADR / epic.
4. Load on-demand when working with ICRs; open individual records only from this index.
