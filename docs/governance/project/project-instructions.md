# Liftrack — Project Instructions (Instantiation)

Instantiated from `docs/governance/generic/process/project-instructions.md`. This file holds
project instantiation details only; foundational policy lives in the generic governance tree
(do not duplicate it here).

> **Direction note (2026-12-09).** The owner split Liftrack into a thin app (this repository) and
> its own GraphQL engine, `liftrack_engine` ([ADR-260009](evolution/adr/ADR-260009.md)). The
> Crystord backend this file used to describe is retired, and so are the records written for it
> (the indexes hold each status). What is built is still the first slice (EPIC-260007): a static
> page that pages through a 12-week plan read from files. Sections 2, 4 and 5 open with what
> exists, then describe the target that
> [EPIC-260010](evolution/epics/EPIC-260010.md) (engine) and
> [EPIC-260011](evolution/epics/EPIC-260011.md) (app) build.

## Source of Truth (Do Not Duplicate)

- Foundation policy and agent behavior: `docs/governance/generic/process/framework.md`
- Engineering depth (SOLID, taxonomy, verification): `docs/governance/generic/process/framework-reference.md`
- Record model, naming, indexing, archival: `docs/governance/generic/process/artifact-model.md`
- Epic/task planning policy: `docs/governance/generic/process/epic-process.md`
- Interface approval workflow template: `docs/governance/generic/templates/interface-change-request.template.md`

Rule: This file must contain project instantiation details only. Do not copy policy text from the
source files above.

## 1. Project Profile

- Project name: `Liftrack`
- Governance version: `v2.0.0` (adopted from `docs/governance/CHANGELOG.md`)
- Goal: a web app that suggests the day's workout from what the lifter actually did, and records
  it. The lifter picks a filter; the engine generates six exercises from the saved history and the
  lifter's settings; the lifter saves each exercise's last set, or swaps an exercise.
- Primary users: one lifter, the owner, on a phone at the gym: one-handed, between sets, on an
  unreliable network, and often after a long idle gap. No coach and no second account.
- Terminology:
  - **workout**: the six exercises of one day (the owner, 2026-09-29: *"workout is the right
    wording"*). Records written before that date say *day*.
  - **filter**: Upper, Legs or All, which states how many of the six slots each group gets.
  - **group → muscle → exercise**: the three layers of the lifter's tree.
  - **last set**: the only set logged. It has one entry, or two when the lifter lowers the weight
    mid-set (a drop set).
  - **settings file**: the per-user JSON that holds every user configuration.
  - **history**: the saved sets, one file per training day.
  - **non repeated sessions (N)**: the setting that keeps exercises from the last N workouts out of
    a new one.
- Constraints:
  - **The app is a static build on GitHub Pages:** no server runtime, build-time configuration,
    and a world-readable bundle (REQ-OR-260001).
  - **The engine is Liftrack's own,** in a separate repository with its own governance. The app
    decides nothing about which exercises to do.
  - **Online-only:** no offline store and no write queue. An exercise is saved only when the engine
    confirms it.
  - **One account,** `demo`/`demo`, accepted by the owner for now.
  - **The repository is public.** Personal notes never enter it.

## 2. Architecture Instantiation

**Built (EPIC-260011, tasks 2–7; the first slice's pager and file source were removed on 2026-12-11):**
- `src/app-shell/` composes the page: sign-in first, Sign out, and the build id.
- `src/features/session-access/` is the sign-in form and the token kept on the phone.
- `src/features/today-workout/` is the filter, Generate, the six exercises, logging, Swap and the
  sets guide.
- `src/engine-client/` is the only seam onto the engine, and imports nothing outside itself.
- `src/pictures/` looks a picture up by the name the engine gives; it alone reads `content/`, which
  now holds only the pictures and their credits.
- `src/main.tsx` hands the app the engine client, the token store and the pictures.

`src/architecture.test.ts` fails the unit suite on any import that crosses these boundaries.
`ui-primitives` is not built yet: nothing is shared between the slices so far.

**Target (EPIC-260011):**

- **Major modules and responsibilities:**
  - `app-shell`: layout, the sign-in gate, the build id.
  - `session-access`: sign-in and the stored token.
  - `today-workout`: the filter, Generate, logging and swaps.
  - `engine-client`: the single seam onto the engine's GraphQL contract, which replaced
    `content-source`.
  - `ui-primitives`: shared presentation with no domain knowledge.
- **Allowed dependency directions:**
  - `app-shell` composes feature slices.
  - A feature slice may depend on `engine-client`, `ui-primitives` and shared leaf utilities.
  - A feature slice never imports another slice's internals.
  - `engine-client` imports no feature slice.
- **The app decides nothing the engine owns:** the six exercises, last time's set, the weight step,
  the swap tree and the weekday default all come from the engine.
- **The engine** (`liftrack_engine`, under its own governance) holds the algorithm, the storage
  interface over per-user files, and the GraphQL API. Behaviour is kept apart from user data.
- **Boundary contract catalog:**
  - the engine's GraphQL contract, recorded in the engine's governance (EPIC-260010);
  - the app's build-time configuration (engine endpoint and build identifier);
  - `ui-primitives` prop contracts.
- **Module ownership:** the repository owner owns every module on both sides.
- **Behavior-oriented slicing:** one vertical slice per thing the lifter does (sign in, generate,
  log, swap). Within a slice, behavior lives in hooks and services and components stay
  presentational, so a slice can be tested through its behavior without mounting its UI.

## 3. Interface Governance Instantiation

- **Approval authority:** the repository owner, for every contract on both sides.
- **Required approval SLA:** a decision within 48 hours.
- **Contract versioning:** the engine's GraphQL contract is versioned in the engine's governance,
  and the app follows it. A change the app needs is an ICR in the engine's ICR log.
- **ICR storage:** ICRs for app-owned contracts (the build-time configuration, module interfaces) go
  in `docs/governance/project/evolution/icr/`.
- **Retired records:** the Crystord contracts and the requests raised against Crystord (ICR-260001,
  ICR-260003) are withdrawn and kept for audit only.

All contract changes must use `docs/governance/generic/templates/interface-change-request.template.md`.

## 4. Verification Instantiation

**Today (EPIC-260011):** every critical flow and every acceptance criterion of the active requirements
is checked on every push (§5), end to end against a local engine where the criterion says so; the two
a test cannot show (no hover or gesture, no analytics) are checked by a search of the source. Each
requirement names its checks under "Verified by".

**Target:**

- **Critical end-to-end flows:**
  1. Sign in and reach today's workout.
  2. Pick a filter and generate six exercises.
  3. Log an exercise's last set, with an optional second entry, and see it shown as saved only when
     the engine confirms it.
  4. Reload mid-workout and get the same six exercises and the saved sets back.
  5. Swap an exercise through group → muscle → exercise.
- **Required boundary contracts to test:**
  - the engine's GraphQL contract, by running the app's end-to-end tests against a local engine;
  - the build-time configuration: a build fails without an `https://` engine endpoint.
- **Integration points with highest failure risk:**
  1. The first deploy: DNS for `engine.liftrack.eu`, TLS, and CORS for the Pages origin.
  2. A lost or expired token mid-workout must not destroy typed values.
  3. The engine's file writes: a crash must not corrupt a training day.
  4. Today's workout must stay stable across a reload.
- **Component/service checks for fault localization:**
  - the engine client's request builders and decoders;
  - each feature slice's behavior layer, driven without its UI;
  - on the engine, the algorithm on its own.
- **Optional unit-test focus areas:** pure formatting, such as "10 × 60 kg + 4 × 50 kg".

## 5. Delivery Instantiation

**Built (EPIC-260007; the engine address added by EPIC-260011):** `.github/workflows/deploy.yml` runs on every push to `main`, in three
jobs. Each runs only if the one before passed, so a failure before `deploy` publishes nothing.
1. `build` (read-only): lint, strict type check, unit and component tests and the pictures check
   at 100% coverage, the build with the engine address, and the end-to-end check on that build
   served under a sub-path, against a local engine checked out with a read-only deploy key.
2. `deploy`: the only job allowed to publish, to GitHub Pages.
3. `check-live-site` (read-only): fetches the live page and every file it references, and requires
   the deployed build id.

**Target:**

- **The engine deploys on its own,** like crystord_engine: a Docker image loaded on the owner's
  server, behind Traefik with a Let's Encrypt certificate, at `https://engine.liftrack.eu/api`. The
  user data lives in a volume that a deploy never touches; a deploy may only update the settings
  file.
- **Branching constraints:** direct-to-main with small, reversible commits; `main` stays
  deployable.
- **Rollback strategy:**
  - App: redeploy the last good commit. A Pages deploy replaces the whole site, so rollback is a
    rebuild.
  - Engine: load the previous image.
  - Neither touches the data.
- **Observability minimum:** GitHub Pages keeps no access logs, so the app's error surface names
  the engine host and the build id. The engine logs to files in its volume.

## 6. Quality Gate Instantiation

Requirement taxonomy and record naming follow `framework-reference.md` §2 and `artifact-model.md`.
Only the project-specific decisions are recorded here:

- **Requirement ID allocation:** the repository owner assigns `REQ-FR/QR/OR/CR` records, and
  automation is welcome. The record file and its row in `evolution/requirement-index.md` are
  created in the same change, index first.
- **Portability acceptance checks:**
  - runs in current mobile Safari and Chrome on a phone, at the widths REQ-QR-260001 states;
  - no server runtime in the app;
  - the engine endpoint comes from build-time configuration and appears in no component.
- **Maintainability acceptance checks:** the guardrails below, and every engine call goes through
  `engine-client`.
- **Observability acceptance checks:** each critical flow's failure state is visible on the phone,
  with the engine host and the build id. Console-only is not a pass, because the user is on a
  phone.
- **Contract-stability checks:** a change to the engine's contract needs its ICR before it is
  built.
- **Readability and documentation checks:** no dead code, no unused imports, meaningful naming.

Code cohesion defaults (required unless explicitly overridden with rationale):

- File size guardrail: `<= 200 lines`.
- Function size guardrail: `<= 30 lines where practical`.

## 7. Stack Addendum

- **App** (ADR-260007, decided):
  - TypeScript (strict), React and Vite, with a purely static build;
  - Vitest with Testing Library, Playwright and ESLint;
  - Node 22, pinned in `.nvmrc`, for build and test only.
- **Engine** (ADR-260009, decided): Python 3.12, Ariadne GraphQL on uvicorn, pytest; Docker.
- **Data:**
  - per-user files on the engine, behind a storage interface (a database later);
  - the app keeps only the sign-in token in the browser (`localStorage`).
- **Hosting:**
  - the app on GitHub Pages, built and published by GitHub Actions;
  - the engine on the owner's server behind Traefik, beside crystord_engine.

## 8. Evolution Tracking

Instantiate the artifact structure defined in `artifact-model.md`. Under
`docs/governance/project/evolution/`: `adr/` + `adr-index.md`, `requirements/` +
`requirement-index.md`, `icr/` + `icr-index.md`, `contracts/` + `contract-index.md`, `epics/` +
`epic-index.md`, and `roadmap.md`. Under `docs/governance/project/learnings/`: the learnings folder
+ `learning-index.md`. Naming, the index-first rule, and the archival lifecycle follow
`artifact-model.md`.

Counts and statuses live in the indexes, not here.

Project-specific instantiation:

- **Decision cadence:** one ADR per decision that constrains later work.
- **Review cadence for project instructions:** revisit this file when EPIC-260010 or EPIC-260011
  reaches Done, and per milestone after that.
- **Epic ownership:**
  - The repository owner writes and maintains epics and their task checklists. Only an epic that
    has passed the plan-review gate (`Ready` or `Done` in `evolution/epic-index.md`) has an
    authoritative task list.
  - The three epics of the split (EPIC-260009 to EPIC-260011) are all tracked here, including the
    engine's. Later engine epics live in the engine's governance.

## 9. Loading Matrix Instantiation

Tiers and budget guardrails follow `framework.md` §8, named per tier below.

**Always-on (mandatory):** the two files `CLAUDE.md` `@`-imports, and nothing else:
- `docs/governance/README.md`
- `docs/governance/generic/process/framework.md`

**Usually referenced:**
- `docs/governance/generic/process/framework-reference.md`
- `docs/governance/generic/process/artifact-model.md`
- `docs/governance/generic/process/epic-process.md`
- `docs/governance/project/project-instructions.md`: this file. It stays in tier 2 rather than
  always-on, per `framework.md` §8's loading defaults.
- `docs/governance/project/evolution/adr-index.md`
- `docs/governance/project/evolution/requirement-index.md`
- `docs/governance/project/evolution/epic-index.md`

**On-demand:**
- `docs/governance/project/evolution/adr/*`
- `docs/governance/project/evolution/requirements/*`
- `docs/governance/project/evolution/epics/*`
- `docs/governance/project/evolution/icr/*` + `icr-index.md`
- `docs/governance/project/evolution/contracts/*` + `contract-index.md`
- `docs/governance/project/evolution/roadmap.md`
- `docs/governance/project/learnings/*` + `learning-index.md`
- the engine's governance, under `liftrack_engine/docs/governance/`
- `*/superseded/*`: archived records, for audit only — including `contracts/superseded/crystord-evidence/`, the vendored
  Crystord material behind the withdrawn contract (formerly `docs/backend/`)
- `docs/governance/generic/templates/*`: only when creating or filling out the matching record
