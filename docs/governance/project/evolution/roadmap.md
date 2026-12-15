# Roadmap — Architecture Direction

Living architecture-direction narrative for Liftrack — not an index and not a per-item record. The
canonical registries are [`adr-index.md`](adr-index.md), [`requirement-index.md`](requirement-index.md),
[`icr-index.md`](icr-index.md), [`contract-index.md`](contract-index.md) and
[`epic-index.md`](epic-index.md). When a direction here hardens into a decision, record the ADR and
link it. Kept short by design.

## Current shape

**Built:**
- The engine (EPIC-260010), live at `engine.liftrack.eu/api`.
- The thin app (EPIC-260011, closed 2026-12-15): a static Vite + React + TypeScript page on GitHub Pages
  that signs in, generates today's workout from the engine, logs each exercise and swaps one. The
  first slice's 12-week pager, its plan generator and its content files were removed on
  2026-12-11; `content/` keeps only the pictures and their credits.

**Decided on 2026-12-09** ([ADR-260009](adr/ADR-260009.md)):
- Liftrack splits into this thin app and its own engine, `liftrack_engine`: Python with Ariadne
  GraphQL, in Docker behind Traefik at `engine.liftrack.eu/api`.
- The engine generates each workout from the saved history and the lifter's settings file. The app
  shows, logs and swaps.
- The Crystord direction is retired (ADR-260001 to ADR-260006, with their contracts and requests).

## Near-term direction

1. **Record the split** ([EPIC-260009](epics/EPIC-260009.md)): governance only.
2. **The engine** ([EPIC-260010](epics/EPIC-260010.md)): settings, storage, the algorithm, the API,
   sign-in and deployment.
3. **The thin app** ([EPIC-260011](epics/EPIC-260011.md)): it runs on the engine, and removes the
   12-week plan and the content files the engine replaces.
4. **Free-text prescriptions** ([EPIC-260008](epics/EPIC-260008.md)): re-scoped against the settings
   file once the engine exists.

## Major pending decisions

- **The engine's storage layout and its first GraphQL contract:** the engine's own ADR and contract
  record (EPIC-260010).
- **The requirements:** every `Proposed` requirement is rewritten to the new behaviour, or withdrawn,
  and put to the owner for ratification (EPIC-260011).
- **A version handshake between app and engine:** not needed while one owner deploys both. Revisit
  if they drift apart.

## Later, named by the owner

Named by the owner, but not planned:
- editing the settings (rotation, step, default reps) in the app, per user;
- a database instead of files;
- filters that go down to muscles, to rotate within one muscle (the algorithm may already support
  them);
- tag-based filtering for swaps;
- a crew of agents with a navigator and bays, as in Argo/Crystord, where the engine would become a
  bay.

## Deliberately deferred

- notes, per exercise or per workout;
- weight or rep recommendations: the app shows last time's set and the lifter decides;
- offline use and a write queue;
- more than one user, and real accounts beyond `demo`.
