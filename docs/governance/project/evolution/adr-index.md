# ADR Index

Registry of Liftrack's architectural decision records (`adr/ADR-YYNNNN.md`), one row per record.
Status values are defined in
[`artifact-model.md`](../../generic/process/artifact-model.md) — this index is the **single
source of truth for each ADR's status**; do not restate it in overview documents.

Each ADR's status is in its row, not in this sentence. [ADR-260009](adr/ADR-260009.md) (2026-12-09) splits Liftrack into a thin app and its own engine; it supersedes or withdraws every
Crystord-era ADR except ADR-260007. ADR-260007 and ADR-260009 are in force and implemented: the app by EPIC-260011, the engine
by EPIC-260010. The others are archived in `adr/superseded/` (2026-12-14).

## Index

| ID | Title | Status | Record | Related | Notes |
| --- | --- | --- | --- | --- | --- |
| `ADR-260001` | Workout domain model on the Crystord Atom model | `Superseded by ADR-260009` | [`ADR-260001.md`](adr/superseded/ADR-260001.md) | ADR-260009 | Archived 2026-12-14; full row under Superseded. |
| `ADR-260002` | Static single-page frontend on GitHub Pages | `Superseded by ADR-260009` | [`ADR-260002.md`](adr/superseded/ADR-260002.md) | ADR-260009 | Archived 2026-12-14; full row under Superseded. |
| `ADR-260003` | Online-only MVP without a local offline store | `Superseded by ADR-260009` | [`ADR-260003.md`](adr/superseded/ADR-260003.md) | ADR-260009 | Archived 2026-12-14; full row under Superseded. |
| `ADR-260004` | Backend schema-compatibility handshake and version pinning | `Withdrawn` | [`ADR-260004.md`](adr/superseded/ADR-260004.md) | withdrawn by ADR-260009 | Archived 2026-12-14; full row under Superseded. |
| `ADR-260005` | Session token storage and re-authentication in a static browser client | `Superseded by ADR-260009` | [`ADR-260005.md`](adr/superseded/ADR-260005.md) | ADR-260009 | Archived 2026-12-14; full row under Superseded. |
| `ADR-260006` | Capability-adaptive use of an evolving backend contract | `Withdrawn` | [`ADR-260006.md`](adr/superseded/ADR-260006.md) | withdrawn by ADR-260009 | Archived 2026-12-14; full row under Superseded. |
| `ADR-260007` | Frontend stack — TypeScript, React and Vite | `Accepted` | [`ADR-260007.md`](adr/ADR-260007.md) | REQ-OR-260001, REQ-QR-260002; ADR-260002, ADR-260008; EPIC-260007 | **Accepted 2026-09-21** — chosen by the owner in session over plain HTML/CSS/JS, Astro and Svelte. Same toolchain and Pages workflow as `crystord_app`; two flagged differences (Node pinned from `.nvmrc` in CI, checks before publishing). **2026-12-09:** kept by ADR-260009; its links to ADR-260002 and ADR-260008 are history. |
| `ADR-260008` | First-slice workout content from repository files, behind a replaceable source | `Superseded by ADR-260009` | [`ADR-260008.md`](adr/superseded/ADR-260008.md) | ADR-260009 | Archived 2026-12-14; full row under Superseded. |
| `ADR-260009` | A thin app on Liftrack's own GraphQL engine, which builds each workout from the history | `Accepted` | [`ADR-260009.md`](adr/ADR-260009.md) | Supersedes ADR-260001, ADR-260002, ADR-260003, ADR-260005, ADR-260008; withdraws ADR-260004, ADR-260006; keeps ADR-260007; EPIC-260009, EPIC-260010, EPIC-260011 | **Accepted 2026-12-09**: the owner's decisions in session, recorded by Claude; the owner approved the text on 2026-12-10. All logic and data move to `liftrack_engine` (Python, Ariadne GraphQL, Docker behind Traefik at `engine.liftrack.eu/api`); the app stays a static Pages build. Filters with slots per group, fair share over the saved history, a `non repeated sessions` window, last-set logging, swaps, one settings file per user. |

## Superseded

Archived on 2026-12-14 by [EPIC-260011](epics/EPIC-260011.md), once no active record relied on them: the files are in `adr/superseded/`. Their full rows, as they stood:

| ID | Title | Status | Record | Related | Notes |
| --- | --- | --- | --- | --- | --- |
| `ADR-260001` | Workout domain model on the Crystord Atom model | `Superseded by ADR-260009` | [`ADR-260001.md`](adr/superseded/ADR-260001.md) | REQ-FR-260002, REQ-FR-260003, REQ-FR-260004, REQ-FR-260005, REQ-CR-260003; `liftrack-atom-shape-contract.md`; ADR-260006; EPIC-260001 | Maps session ▸ performed exercise ▸ set onto atoms, labels and typed list content. **Accepted 2026-09-12** by the owner, no amendment. States once, for the owner to correct, that their word "sequence" is the standard gym term **set**. |
| `ADR-260002` | Static single-page frontend on GitHub Pages | `Superseded by ADR-260009` | [`ADR-260002.md`](adr/superseded/ADR-260002.md) | REQ-OR-260001, REQ-OR-260002, REQ-CR-260002; EPIC-260002 | Records the owner's hosting constraint: a purely static SPA with no server runtime of its own and build-time configuration. Hosting target and routing style are open questions inside the record. Its backend-facing parts wait with EPIC-260002 (parked 2026-09-21); the first slice uses only a static build (ADR-260007). |
| `ADR-260003` | Online-only MVP without a local offline store | `Superseded by ADR-260009` | [`ADR-260003.md`](adr/superseded/ADR-260003.md) | REQ-FR-260005, REQ-QR-260002; EPIC-260005 | Settled scope decision: no offline store, no write queue, no sync or conflict handling in MVP. Its cost is that a set is not logged until the mutation returns. |
| `ADR-260004` | Backend schema-compatibility handshake and version pinning | `Withdrawn` | [`ADR-260004.md`](adr/superseded/ADR-260004.md) | REQ-CR-260001, REQ-OR-260002, REQ-FR-260001; `crystord-graphql-contract.md`; EPIC-260003, EPIC-260006 | `schemaInfo` checked before any other call, and the pin policy that follows from a backend that is still moving. |
| `ADR-260005` | Session token storage and re-authentication in a static browser client | `Superseded by ADR-260009` | [`ADR-260005.md`](adr/superseded/ADR-260005.md) | REQ-FR-260001, REQ-CR-260002; EPIC-260003 | Where the engine's expiring bearer token lives when there is no server to set a cookie, and how a mid-workout expiry is handled without losing the entry being typed. |
| `ADR-260006` | Capability-adaptive use of an evolving backend contract | `Withdrawn` | [`ADR-260006.md`](adr/superseded/ADR-260006.md) | REQ-CR-260001, REQ-CR-260003, REQ-FR-260003; ICR-260001, ICR-260003; EPIC-260006 | How Liftrack works within today's contract while keeping each workaround thin, named and removable, and pushes its own needs into the engine's ICR pipeline instead of absorbing them. |
| `ADR-260008` | First-slice workout content from repository files, behind a replaceable source | `Superseded by ADR-260009` | [`ADR-260008.md`](adr/superseded/ADR-260008.md) | REQ-FR-260003, REQ-QR-260001, REQ-QR-260002; ADR-260001, ADR-260007; `liftrack-atom-shape-contract.md`; ICR-260004; EPIC-260007 | Two JSON files and a picture folder mirroring ADR-260001, bundled and checked at build time; every planned workout paged in file order (the owner's amendment, which replaced the weekday rule; called a day until the 2026-09-29 amendment). **Accepted 2026-09-21** at EPIC-260007's plan review. |

## Tracking Rules

1. Keep this index synchronized with `adr/`.
2. Update status as records progress through their lifecycle.
3. Link related records (requirement / ICR / contract / epic) where relevant.
4. Never delete a row. On a terminal status, keep a tombstone link and move the row into the
   **Superseded** section above, per
   [`artifact-model.md`](../../generic/process/artifact-model.md).
5. Load on-demand when working with ADRs; open individual records only from this index.
