# Liftrack

> **Direction changed on 2026-12-09.** Liftrack is being split into a thin app and its own backend, `liftrack_engine` ([ADR-260009](docs/governance/project/evolution/adr/ADR-260009.md)); it no longer targets the Crystord Engine. "Current state" below still describes the live page. Everything this file says about Crystord is out of date until [EPIC-260011](docs/governance/project/evolution/epics/EPIC-260011.md) rewrites it.

A web app for tracking weight-lifting workouts at the gym.

The problem, in the owner's terms: **when you go to the gym you want to know which exercises to
do that day, how many sequences and how many reps — all of it planned upfront — and you want to
save the sequences and reps you actually did, with the weight for each one.** "Sequence" is the
owner's word for what the gym calls a *set*; the terminology is settled once, for the owner to
correct, in `ADR-260001`.

Liftrack stores nothing itself. It is a browser client for an existing backend, the **Crystord
Engine** GraphQL API, which owns the data.

## Current state — the workouts page

The first slice, [`EPIC-260007`](docs/governance/project/evolution/epics/EPIC-260007.md), is a
static page published to GitHub Pages. It shows the planned workouts, one workout per page, in
the order they are written in the content files:

- the workout's name, then its exercises in order;
- for each exercise: its name, a one-line cue, two pictures of how to do it, and the sets and reps
  — for example "4 sets × 10 reps", "3 sets × 8–12 reps" or "4 sets × 10 reps per leg";
- "Previous workout" and "Next workout" buttons in a bar at the bottom of the screen, within thumb reach,
  with "Workout 2 of 3" between them;
- the workout being viewed in the address (`…/#workout-2`), so a reload or a phone restoring the tab stays
  on it; an address naming no workout shows the first workout;
- a footer with the build id — the commit and the time it was built.

The page only reads. There is no sign-in, no backend and no logging of what was done yet; the
content lives in files in this repository until the backend replaces them (`ADR-260008`). The
programme's rationale lives in the owner's private notes, which are deliberately kept out of this
repository; the workouts themselves are in `content/plan.json`.

**Little else is ratified yet.** The owner has accepted the workout domain model (`ADR-260001`),
the frontend stack (`ADR-260007`: TypeScript, React and Vite) and the first slice's file-based
content (`ADR-260008`). Every other record is a draft for the owner to accept, amend or reject,
and each index holds its records' status. Nothing has been measured against a running backend.

## The backend

Liftrack consumes the Crystord Engine GraphQL API — a single endpoint, bearer-token
authenticated, which stores data as *atoms* carrying labels, typed content, bonds and category
assignments. Liftrack is a consumer of that interface and changes nothing in it.

**The backend is a moving target, and that is a design input rather than an inconvenience.** Its
own project has work in flight that would change what Liftrack can ask for — notably a filed but
undecided request to give atoms a creation timestamp, date-range filtering and client-reachable
result paging. Liftrack is written to keep today's workarounds thin and removable, and to push
its own consumer-backed asks into that project's change process instead of silently absorbing
the gaps. Those asks live in `docs/governance/project/evolution/icr/`; the decision on every one
of them belongs to the Crystord Engine project owner, not to Liftrack.

[`docs/backend/`](docs/backend/) holds a **vendored copy** of the backend's published contract
material — the GraphQL schema and the user guide, taken at schema `9.3.0`. It is read-only
evidence, not authority: the authority is the running backend, confirmed with its `schemaInfo`
query. See [`docs/backend/README.md`](docs/backend/README.md).

## Governance

The single source of governance — for humans and any model alike — is
[`docs/governance/`](docs/governance/). It has two parts: `generic/` is the reusable baseline
policy (process, templates) and is not project-specific; `project/` is Liftrack's own
instantiation — its decisions, requirements, contracts, change requests, epics and learnings.

Two **thin pointers** exist only so tools discover the governance; neither holds policy of its
own:

- [`CLAUDE.md`](CLAUDE.md) — redirects to `docs/governance/`, and imports the always-on core.
- [`.github/copilot-instructions.md`](.github/copilot-instructions.md) — redirects to the same
  place for GitHub Copilot.

## Repository layout

```
README.md                      this file
CLAUDE.md                      thin pointer to docs/governance/
content/                       what the page shows — edit these
  plan.json                    the planned workouts, in paging order
  exercises.json               the exercise catalogue: names, cues, pictures
  pictures/                    two pictures per exercise
  picture-credits.json         who made each picture taken from elsewhere, and its license
  guide.json                   the "How to do the sets" panel shown on every workout (optional)
src/
  main.tsx                     entry point: gives the app the file-backed content source
  workout/                     domain types and the WorkoutSource interface (imports nothing)
  content-source/              reads content/, checks it, and answers WorkoutSource
  features/today-workout/      the workout pager and the workout view, with their styles
  app-shell/                   the app's composition and the build-id footer
  styles/                      tokens.css (every colour) and the base page styles
  architecture.test.ts         fails the tests if an import crosses a module boundary
e2e/                           end-to-end checks on the built site (Playwright)
scripts/                       the live-site check CI runs after each deploy, and its tests
  check-live-site.ts           fetches the published page and every file it references
  page-assets.ts               what a page references, and how each must be served
  retry-window.ts              how long the check keeps retrying
public/                        copied into the build as-is (favicon)
index.html                     the page shell Vite builds from
package.json, .nvmrc           scripts, dependencies, Node version
vite.config.ts, tsconfig*.json, eslint.config.js, playwright.config.ts
                               build, type-check, lint and end-to-end settings
.github/
  workflows/deploy.yml         checks and builds, publishes to Pages, then checks the live site
  copilot-instructions.md      thin pointer to docs/governance/
docs/
  backend/                     vendored backend evidence (read-only)
    README.md                  provenance and refresh rules
    schema.graphql             Crystord Engine GraphQL schema, 9.3.0
    backend-user-guide.md      Crystord Engine user guide, 9.3.0
  governance/
    README.md                  governance entry point and loading rules
    CHANGELOG.md               shared governance model's release notes
    generic/                   reusable baseline — do not change without explicit consent
    project/                   Liftrack's own governance: project instructions, learnings, and
      evolution/               ADRs, requirements, contracts, ICRs, epics, each with its index,
                               and roadmap.md
```

Each governance index sits **beside** the folder it registers, and is the single source of truth
for that record type's status.

### Sibling repositories

Two sibling repositories are read for reference and never edited from here. `crystord_engine` is
the backend Liftrack consumes — a separate project with its own owner and its own governance.
`projecter` is the upstream source of the generic governance; changing it is a change to shared
policy and needs explicit consent in that repository. Neither is a build- or review-time
dependency of Liftrack: that is why `docs/backend/` vendors the backend evidence Liftrack
actually relies on.

## Getting started

### Run it locally

You need Node 22.18 or later on the 22 line (`package.json` asks for `>=22.18`; `.nvmrc` says
`22`, so `nvm use` and CI take the newest 22.x) and npm. 22.18 is the first version that runs a
`.ts` file with `node` unflagged, which the live-site check needs.

```sh
nvm use        # switch to the Node version in .nvmrc
npm ci         # install exactly what package-lock.json lists
npm run dev    # serve the page at the address Vite prints, usually http://localhost:5173/
```

The dev server reloads the page when you save a file in `content/` or `src/`.

### Checks

CI runs these in this order, and publishes only if all of them pass.

| Command | What it checks |
| --- | --- |
| `npm run lint` | ESLint over the whole repository |
| `npm run typecheck` | TypeScript, strict mode |
| `npm test` | unit and component tests, the content check (both picture budgets included), the module boundaries |
| `npm run test:coverage` | the same tests, failing if any line or branch of `src/`, or of the two `scripts/` modules the live-site check is built from, goes untested |
| `npm run build` | builds the site into `dist/` |
| `npm run test:e2e` | end-to-end checks on the built site (Playwright) |

`npm run test:e2e` does **not** build: it serves the `dist/` that already exists, so run
`npm run build` first, and again after every change. It serves the site under `/liftrack/`, the
way GitHub Pages serves a project site, on a 360 × 640 touch screen, and checks that:

- every workout in `content/plan.json`, opened at its own address, shows the right exercises, cues,
  sets, reps and both pictures loaded, and tapping "Next workout" reaches every workout in order;
- every picture is shown whole in a square frame that keeps its size, so an upright photo is
  neither cropped nor able to move the page;
- a reload keeps the workout, and an unknown `#…` shows the first workout;
- the text sizes, contrast and button sizes meet `REQ-QR-260001`, and with the browser's text
  size at 150% and 200% the paging buttons still show their labels in full;
- the footer names the commit being deployed (a local build says `local`);
- no request fails and no error is logged;
- the JS and CSS stay within 250 KB compressed.

Before the first end-to-end run on a new machine, install the browser: `npx playwright install
chromium`. When a check fails, `npx playwright show-report` opens the report.

After publishing, CI checks the live site with `scripts/check-live-site.ts` (see
[Deploying](#deploying)). To run that check by hand against the live site:

```sh
PAGE_URL=<site>/ GITHUB_SHA=<commit> CHECK_DEADLINE_SECONDS=0 CHECK_INTERVAL_SECONDS=0 node scripts/check-live-site.ts
```

Both settings are required. A deadline of 0 leaves no room for a second attempt, so that is the
one-shot form; CI gives the check a retry window instead, described below.

### Editing the workouts

The workouts are in `content/plan.json`, in the order the page shows them. To add a workout, add an
entry to `workouts`; its position in the list is its page:

```json
{ "workouts": [
    { "id": "workout-4", "name": "Workout 4 — type B", "exercises": [
        { "exercise": "bulgarian-split-squat", "sets": 4, "reps": 10, "per": "leg" },
        { "exercise": "dumbbell-romanian-deadlift", "sets": 3, "reps": { "min": 8, "max": 12 } } ] } ] }
```

- `id` — a slug (lowercase letters and digits joined by hyphens, like `workout-4`), different from
  every other workout's. It appears in the address as `#workout-4`.
- `name` — the workout's heading.
- `exercises` — the exercises in the order they are done. Each has:
  - `exercise` — the exercise's key in `content/exercises.json`;
  - `sets` — a whole number, 1 or more;
  - `reps` — a whole number, or a range `{ "min": 8, "max": 12 }` shown as "8–12 reps";
  - `per` — optional: `"leg"`, `"arm"` or `"side"` when the reps count each side separately,
    shown as "10 reps per leg".

The exercises are in `content/exercises.json`, keyed by a slug that `plan.json` refers to. To add
an exercise, add an entry under a key that is not in the file yet:

```json
"hack-squat": {
  "name": "Hack squat",
  "cue": "Back and hips against the pad",
  "pictures": ["hack-squat-1.webp", "hack-squat-2.webp"]
}
```

- the key — a slug, like `hack-squat`, and a new one: a repeated key would silently replace the
  earlier entry, so the content check rejects any key repeated inside one object.
- `name` — shown above the exercise's pictures.
- `cue` — optional, one line. Leave the field out rather than leaving it empty.
- `load` — optional, only `"light"`: the page shows a "Light weight only" badge by the name, for an exercise
  that is worth doing only with a very light weight (ICR-260006). Leave the field out for no badge.
- `pictures` — optional: up to two different file names from `content/pictures/`, in the order
  they are shown. Leave the field out until a photo exists; the page shows "Photo 1 missing" in
  that slot and the rest of the workout shows as usual.

**Invalid content fails CI and is never published.** The content check rejects a plan with no
workouts; a workout id that is not a slug or is used twice; a workout with no name or no exercises; an
exercise key that `exercises.json` does not have; sets or reps that are not whole numbers of 1 or
more; a range whose `min` is above its `max`; a `per` other than leg, arm or side; a key in
`exercises.json` that is not a slug; an exercise with a `load` other than `light`; an exercise without a name, with more than two pictures or
naming the same picture file twice; an empty cue; a picture file that is missing, too large,
of the wrong type or not plainly named; a workout whose pictures weigh too much together; any field
not listed above, so a misspelt key is caught; and any key repeated inside one object, in either
file. Run `npm test` to see the same result before you push.

### Adding pictures

Each exercise has two pictures in `content/pictures/`:

- at most **100 KB each** — a phone photo is several megabytes and must be resized first;
- and at most **1500 KB for one workout's pictures together**, a file counting once where two of the
  workout's exercises share it; a seven-exercise workout has 14 pictures, so 100 KB each is the
  ceiling, and at that size the per-picture limit is the one that binds — the workout total
  catches a workout that grows, with an eighth exercise or with exercises that stop sharing pictures;
- `.webp`, `.jpg`, `.jpeg`, `.png`, `.avif` or `.svg`;
- named with letters, digits, `.`, `_` and `-` only, starting with a letter or digit, and placed
  directly in `content/pictures/`, not in a folder — for every file there, used or not, as the
  build reads them all;
- about 600 px on its longest side is plenty — the page shows each picture in a frame about
  143 CSS px wide, so 600 px is more than even a 3× phone screen displays. WebP or JPEG at medium
  quality at that size usually lands under 40 KB, well inside the limit and faster to open (for example
  `cwebp -q 70 -resize 600 0 photo.jpg -o goblet-squat-1.webp`,
  `magick photo.jpg -resize 600x600 -strip -quality 70 goblet-squat-1.webp`, or squoosh.app);
  check the result with `ls -l content/pictures/` and re-encode at a lower quality if it is over.
  `-strip` matters for `magick`: without it the phone's own metadata and its embedded thumbnail
  are copied into the picture;
- **any shape** — upright, sideways or square. The page gives every picture the same square frame
  and shows all of it inside, so nothing is cropped and no photo needs trimming first.

`npm test` and CI check both limits against the real files, so a picture over 100 KB, or a workout
whose pictures pass 1500 KB together, fails the build and is never published.

The limits were 40 KB and 600 KB until 2026-09-29, which held a workout's cold open on a slow mobile
connection (1.6 Mbps) to about 4 s. They were raised so real photos can go in without resizing first;
on that connection a workout of 100 KB pictures shows its text in about 1 s but takes about 7 s to
finish loading. To lower them again, change `PICTURE_BYTES_MAX` in
`src/content-source/validate-catalogue.ts` and `WORKOUT_PICTURE_BYTES_MAX` in
`src/content-source/validate-workout-pictures.ts`.

An exercise with no picture yet shows "Photo 1 missing" and "Photo 2 missing". To add one, put the
file in `content/pictures/` and add its name to that exercise's `pictures`.

### How the pictures are made

Every picture is a black-and-white line drawing in one style, generated on 2026-10-14 with Google's
Gemini 3.1 Flash Image model (through the `make_video` project's `scripts/gen.py`, which holds the API
key) and saved as greyscale WebP. Each drawing was checked against its exercise's cue before it went
in. To draw a new exercise in the same style, give the model
`content/pictures/elevated-push-up-1.webp` as the style reference and ask for ONE 16:9 image with two
side-by-side panels — the start position on the left, the end position on the right, an empty white gap
between them, the same man, equipment, camera angle and scale in both — then split it down the middle
into picture 1 and picture 2. One image keeps the pair consistent, which two separate requests do not.
Begin every prompt with:

> Instructional fitness illustration. Clean black line art with even, bold outlines on a pure white
> background, like the drawing on a gym machine's instruction placard. One athletic man with short dark
> hair, plain t-shirt, shorts and sneakers. No shading, no colour, no gradients, no text, no letters, no
> numbers, no labels, no arrows, no logos, no watermark, no highlighted muscles. The whole body and the
> equipment fully in frame and centred, nothing else in the scene.

Check every drawing against the cue — the model often gets depth, grip width, which arm works and
where the elbows stop wrong. Small movements are its weak spot: neither calf raise could be drawn with
the heel dropped below the edge, so their cues carry that part.

### Picture credits

A picture taken from somewhere else — not your own photo — needs an entry in
`content/picture-credits.json`, keyed by its file name:

```json
"back-squat-1.png": { "author": "Everkinetic", "license": "CC BY-SA 4.0",
                      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
                      "source": "https://github.com/everkinetic/data" }
```

The page shows it under the picture as "author · license", linking to the source and the license,
which is what attribution licenses such as CC BY-SA ask for. Both links must be `https://`, and a
credit for a file not in `content/pictures/` fails `npm test` and CI. Your own photos need no entry.
Only use pictures whose license allows publishing them on a public site. No picture needs a credit
at the moment, so the file is `{}`: every picture is a drawing made for this app (see "How the
pictures are made").

A picture whose name is given but whose file is not there shows on the page as "Photo N missing",
like an empty slot, so the workouts always load. `npm test` and CI still fail it, so a typo is never
published — run `npm test` before you push, as the page alone will not show the mistake.

### The sets guide

`content/guide.json` is the "How to do the sets" panel: closed at the top of every workout, one tap to
open. Delete the file and the panel disappears. It holds a `title` and `sections`; each section has a
`heading` and either a `table` or `items`:

```json
{ "title": "How to do the sets",
  "sections": [
    { "heading": "The four sets",
      "table": { "columns": ["Set", "Weight"], "rows": [["1", "60%"], ["4", "100%"]] } },
    { "heading": "Good to know", "items": ["Round to the nearest weight."] } ] }
```

Every row needs one cell per column, and no cell or line may be empty. `npm test` and CI fail any
mistake; the page itself leaves a broken guide out rather than hide the workouts. The site is public:
keep training rules here and health details in your private notes.

### Deploying

1. Create the GitHub repository and push this one to it.
2. In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main`. The workflow in `.github/workflows/deploy.yml` runs three jobs, each only if
   the one before passed. You can also start it by hand from the **Actions** tab.
   - **build** lints, type-checks, runs the tests and the content check, builds, and runs the
     end-to-end checks on that build. It has read-only rights, so neither the installed packages
     nor the tests can change the site. If it fails, nothing is published and the site keeps the
     previous build; a failed end-to-end run attaches its report to the workflow run.
   - **deploy** publishes the build that passed to GitHub Pages. It is the only job with the
     rights to publish.
   - **check-live-site** then checks the published site, with read-only rights: the page and
     every file its HTML references (the scripts, the stylesheet and the icon) must load with the
     right content type, and the JavaScript must carry this commit's build id — the one the footer
     shows. The pictures are not fetched here; the end-to-end checks cover them, on the same build,
     before it is published. GitHub Pages can keep serving the previous build for up to 10 minutes
     after a deploy, so the check retries every 20 s while another attempt would still finish
     inside a 12-minute window, and stops at the first pass; each request times out after 10 s, so
     one stalled request cannot eat the window. When the window runs out it reports what it found
     and fails on its own, rather than being cut off by the job's timeout. If it fails, the new
     build **is** published but is wrong or not yet served; its log names what it expected and what
     it found.
4. The site is at `https://<owner>.github.io/<repository>/`. The footer's build id (`Build
   <commit> · <time>`) tells you which commit is live. The live-site check already compares it with
   the commit that was pushed, so checking it by eye is optional.

**Everything published is public**: the plan, the cues and the pictures can be seen by anyone who
has the address. Nothing private belongs in `content/`.

**The repository is public too.** On GitHub Free, Pages publishes only from a public repository,
so every committed file and its full history can be read by anyone. Deleting a file in a later
commit does not remove it from that history. Private notes belong in a git-ignored file, never in a
commit.

### Changing the project

Changes follow the governance in [`docs/governance/`](docs/governance/README.md): start with its
README, then [`epic-index.md`](docs/governance/project/evolution/epic-index.md) for what is
planned and in which state, and the record indexes beside it — `adr-index.md`,
`requirement-index.md`, `contract-index.md`, `icr-index.md` — before any individual record.
