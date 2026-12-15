# Liftrack

A web app for tracking weight-lifting workouts at the gym.

The problem, in the owner's terms: **when you go to the gym you want to know which exercises to
do that day, how many sequences and how many reps — all of it planned upfront — and you want to
save the sequences and reps you actually did, with the weight for each one.** "Sequence" is the
owner's word for what the gym calls a *set*.

Liftrack is two parts ([ADR-260009](docs/governance/project/evolution/adr/ADR-260009.md)):

- **this app**, a static page published to GitHub Pages, which shows the workout and sends what was
  done;
- **the engine**, `liftrack_engine`, a separate and private repository: a GraphQL API that
  generates each workout from what the lifter saved, and stores what the lifter logs. It runs at
  `https://engine.liftrack.eu/api`.

The app stores nothing but the sign-in token. The exercises, their cues and the names of their
pictures, the filters, the sets guide and the history all live in the engine.

## Current state — today's workout

[`EPIC-260011`](docs/governance/project/evolution/epics/EPIC-260011.md) is replacing the first
slice's paged 12-week plan with a client of the engine. On a phone the page:

- asks for a sign-in first, and keeps the token on the phone until **Sign out**;
- offers the filters (such as Upper 1 or Legs) with today's suggested, and **Generate** fills six
  exercises; a reload shows the same workout;
- shows each exercise's name, a one-line cue, two pictures, the sets and reps ("4 sets × 10 reps"),
  last time's set, and a "Light weight only" badge where the engine marks one;
- logs the last set of each exercise: reps start at the default and weight at last time's, the −
  and + buttons move by the engine's step, a second entry records a drop set, and **Save** sends it;
- **Swap** replaces an exercise not yet saved, chosen by group, muscle and exercise;
- shows the "How to do the sets" guide, closed until tapped, and a footer with the build id.

A sign-in lost mid-workout asks for it again above the page and keeps whatever was typed.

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
content/                       what the app keeps of the content
  pictures/                    two pictures per exercise; the engine names them
  picture-credits.json         who made each picture taken from elsewhere, and its license
src/
  main.tsx                     entry point: gives the app the engine client, the token store and the pictures
  engine-client/               the engine's address check, its contract's types and the client
  pictures/                    looks a picture up by the name the engine gives, with its credit
  features/session-access/     the sign-in form and the token kept on the phone
  features/today-workout/      the filter, Generate, the exercises, logging, Swap and the sets guide
  app-shell/                   the app's composition, Sign out and the build-id footer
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
  backend/                     evidence about the Crystord Engine, the backend Liftrack no longer
                               targets; kept until the records it supports are archived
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

`liftrack_engine` is Liftrack's own engine, with its own governance; its GraphQL contract is the
interface this app is written against. `projecter` is the upstream source of the generic
governance; changing it is a change to shared policy and needs explicit consent in that repository.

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

The dev server talks to an engine at `http://localhost:5675/api`. Start one from `liftrack_engine`
with `./serve`, allowing the dev server's address: `LIFTRACK_ALLOWED_ORIGIN=http://localhost:5173`.
To use another engine, set `LIFTRACK_ENGINE_URL` before `npm run dev`.

### Checks

CI runs these in this order, and publishes only if all of them pass.

| Command | What it checks |
| --- | --- |
| `npm run lint` | ESLint over the whole repository |
| `npm run typecheck` | TypeScript, strict mode |
| `npm test` | unit and component tests, the check over `content/pictures/` and its credits, the module boundaries |
| `npm run test:coverage` | the same tests, failing if any line or branch of `src/`, or of the two `scripts/` modules the live-site check is built from, goes untested |
| `npm run build` | builds the site into `dist/`; needs `LIFTRACK_ENGINE_URL`, the engine's `https://` address (or `http://localhost:5675/api` for a local engine); the page's Content-Security-Policy lets it send requests to that origin only |
| `npm run test:e2e` | end-to-end checks on the built site (Playwright) |

`npm run test:e2e` does **not** build: it serves the `dist/` that already exists, so run
`npm run build` first, and again after every change. It serves the site under `/liftrack/`, the
way GitHub Pages serves a project site, on a 360 × 640 touch screen, and starts a local engine on
port 5685 with a fresh data folder. Whatever address the build was made with, the page's requests to
it go to that local engine, and any other request that would leave the machine fails the test, so a
run never touches the live engine. Each test starts with no saved workouts; the engine serves the
demo user's settings with one exercise with a side given a range of reps and the light label, so one
card shows all three (the demo has ranges and light exercises, but none with a side). Some tests hold, cut off or answer a request to the engine themselves (`e2e/engine-stub.ts`).
Each active requirement names the checks that verify it, under "Verified by". By file:

- `sign-in.spec.ts`: the empty form, sign-in that lasts a reload, a wrong password, a sign-in lost
  at Save that loses nothing typed, and Sign out on the phone and on the engine;
- `today.spec.ts`: the weekday's filter, the engine's six in its order with everything each shows,
  pictures loaded, another filter before any save, the same six after a reload, the sets guide, and
  the phone's own date on a phone ahead of UTC;
- `logging.spec.ts`: one tap to save, where logging starts, the engine's step, six taps with no
  keyboard, saving again, what cannot be saved, and last time's set on a later day;
- `saving.spec.ts`: "Saving…" until the engine answers, an engine out of reach, an unexpected
  refusal, no answer after 10 seconds, and every save found again in a new tab;
- `swap.spec.ts`: where Swap opens, parked and taken exercises, a swap across muscles kept after a
  reload, and the swapped-in exercise's own prescription;
- `failures.spec.ts`: a lost sign-in, an engine out of reach and a refused date, on opening;
- `security.spec.ts`: a whole session asks only the site and the engine, the token is in no address
  or console message, and the page's Content-Security-Policy is enforced;
- `timing.spec.ts`: Generate, Save and a cold open within `REQ-QR-260002`'s budgets on Slow 4G;
- `layout.spec.ts`: text sizes, contrast, controls at least 48 × 48 px and 8 px apart, the page
  within the screen's width at 100%, 150% and 200% text, pictures shown whole, and the build id;
- `catalogue-pictures.spec.ts`: every picture the engine's catalogue names is in `content/pictures/`;
- `payload.spec.ts`: the JS and CSS within 250 KB compressed, no credential in any built file, and
  the built page's policy;
- every test: no request fails, none leaves for another origin, and no error is logged.

It needs a checkout of `liftrack_engine` with its Python environment: beside this repository or
inside it as `liftrack_engine/` (git-ignored), or wherever `LIFTRACK_ENGINE_DIR` points; the Python is
`.venv/bin/python` there, or `LIFTRACK_ENGINE_PYTHON`. Build with the same `LIFTRACK_ENGINE_URL` you
run the tests with: unset, both mean `http://localhost:5675/api`.

Before the first end-to-end run on a new machine, install the browser: `npx playwright install
chromium`. When a check fails, `npx playwright show-report` opens the report.

After publishing, CI checks the live site with `scripts/check-live-site.ts` (see
[Deploying](#deploying)). To run that check by hand against the live site:

```sh
PAGE_URL=<site>/ GITHUB_SHA=<commit> CHECK_DEADLINE_SECONDS=0 CHECK_INTERVAL_SECONDS=0 node scripts/check-live-site.ts
```

Both settings are required. A deadline of 0 leaves no room for a second attempt, so that is the
one-shot form; CI gives the check a retry window instead, described below.

### Changing the workouts

The workouts are no longer written here. The engine generates each one from the lifter's settings
and what was saved; the exercises, their cues and the names of their pictures are in the engine's
catalogue, and the filters and the sets guide in the lifter's settings. Change them in
`liftrack_engine`, whose deploy checks the settings against the catalogue.

### Adding pictures

The engine names each exercise's two pictures; the files themselves stay in `content/pictures/`, so
the page loads them from GitHub Pages. Each picture must be:

- at most **100 KB** — a phone photo is several megabytes and must be resized first. A workout shows
  six exercises, so at most 12 pictures, 1.2 MB together;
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

`npm test` and CI check these rules against the real files, so a picture that breaks one fails the
build and is never published. The limit is `PICTURE_BYTES_MAX` in
`src/pictures/real-pictures.node.test.ts`; it was 40 KB until 2026-09-29, and was raised so real
photos can go in without resizing first.

A picture the engine names but that is not in `content/pictures/` shows as "Photo 1 missing" or
"Photo 2 missing", and the rest of the workout shows as usual. To add one, put the file in
`content/pictures/` under the name the engine's catalogue gives it.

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
which is what attribution licenses such as CC BY-SA ask for. Every entry needs exactly those four
fields, none empty; both links must be `https://`; and a credit for a file not in
`content/pictures/` fails `npm test` and CI. Your own photos need no entry. Only use pictures whose
license allows publishing them on a public site. No picture needs a credit at the moment, so the
file is `{}`: every picture is a drawing made for this app (see "How the pictures are made").

### Deploying

1. Create the GitHub repository and push this one to it.
2. In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
   The build checks out the private engine with a read-only deploy key: generate a key pair, add the
   public key to `liftrack_engine` under **Settings → Deploy keys** (read access only), and the
   private key to this repository under **Settings → Secrets and variables → Actions** as
   `LIFTRACK_ENGINE_DEPLOY_KEY`.
3. Push to `main`. The workflow in `.github/workflows/deploy.yml` runs three jobs, each only if
   the one before passed. You can also start it by hand from the **Actions** tab.
   - **build** lints, type-checks, runs the tests and the pictures check, builds, checks out the
     engine, and runs the end-to-end checks on that build against it. It has read-only rights, so
     neither the installed packages nor the tests can change the site. If it fails, nothing is published and the site keeps the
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

The engine is deployed from its own repository. It answers only the one browser origin it is
configured for, so the Pages address and the engine's `LIFTRACK_ALLOWED_ORIGIN` must match.

**Everything published is public**: the page, its code and the pictures can be seen by anyone who
has the address. Nothing private belongs in `content/` or `src/`.

**The repository is public too.** On GitHub Free, Pages publishes only from a public repository,
so every committed file and its full history can be read by anyone. Deleting a file in a later
commit does not remove it from that history. Private notes belong in a git-ignored file, never in a
commit.

### Changing the project

Changes follow the governance in [`docs/governance/`](docs/governance/README.md): start with its
README, then [`epic-index.md`](docs/governance/project/evolution/epic-index.md) for what is
planned and in which state, and the record indexes beside it — `adr-index.md`,
`requirement-index.md`, `contract-index.md`, `icr-index.md` — before any individual record.
