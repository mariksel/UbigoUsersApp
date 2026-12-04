# Ubigo Users App

The customer app of the Ubigo food-delivery platform in Albania. A customer chooses a delivery
address, finds a restaurant, orders food, pays by card, in cash or with credits, and follows the
order until it arrives. It is an Angular web app that runs in Chrome. Every outside service, the
backend included, is an in-app fake, so the app and all its tests run fully offline.

The documentation, with the design, the decisions and the backlog, starts at
[docs/README.md](docs/README.md).

## Licence

MIT. Copyright (c) 2026 Mariksel Azemaj. See [LICENSE](LICENSE).

The bundled Poppins font in `public/fonts/poppins` is under the SIL Open Font License 1.1; its
licence text is beside it, in `OFL.txt`.

## Setting up the devbox

The project is developed, built and tested in the devbox: Linux, 4 CPU cores, no internet. Every
command below works offline once the dependencies are installed.

1. Use Node 22.21 with npm. The `.nvmrc` file names the Node version.
2. Install the dependencies from the devbox's offline npm mirror. The mirror's registry is set by
   the devbox's own npm configuration, not by this repository:

   ```sh
   npm ci
   ```

3. Make sure Google Chrome is installed. The end-to-end tests run in the machine's installed
   Chrome (Playwright's `chrome` channel), so no browser is downloaded.
4. Check that the mirror served the pinned versions, each allowing Node 22.21, as in
   [Checking the pinned versions](#checking-the-pinned-versions):

   ```sh
   npm run report:versions
   ```

5. Run every check, the end-to-end tests included, to confirm the setup:

   ```sh
   npm run check
   ```

## Running the app

```sh
npm run dev
```

Vite serves the app at `http://localhost:5173`. Open it in Chrome; the layout follows the
window's size, from phone to desktop. To run the production build instead:

```sh
npm run build
npm run preview
```

The build goes to `dist/`, and the preview serves it at `http://localhost:4173`.

### The demo page

The app keeps its fake backend's data in the browser. The demo page, at `/demo`, holds the
developer controls of that fake backend. The first ones sign in as the demo customer, whose phone
number is the dummy `+355 69 000 0001`, show the last SMS code or end the session; place the
sample order, fill or empty the cart; advance an order, decline the next one or cancel one as
support; move the driver on and send the support reply now; set the simulated clock's speed; make
the next call fail; and reset the demo data. Those of the extended features place a sample
combined, scheduled or pickup order and answer its parts; make a delivery late, find an item sold
out, mark a pickup collected or fail the ID check; write as the driver; refuse the next card
charge or make a card refund arrive; start, end or renew a membership; expire credits or grant
goodwill; add a promo code or a stamp; list the sample shops and set a warehouse's stock; reply to
or hide a review; act as a friend in a group order; and approve a problem refund. What each does
is in the
[developer controls](docs/design/integrations/fake-backend.md#developer-controls) table.
`/demo/components` shows the design system's components on sample data.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Serves the app with Vite, reloading on changes |
| `npm run build` | Builds the app into `dist/` |
| `npm run preview` | Serves the built app |
| `npm run check` | Runs every check below, in order, stopping at the first that fails |
| `npm run check:public-safety` | Fails on text that looks private in any file git would publish, on a `.env` file anywhere outside `node_modules`, and on an agent, skill or workflow file git tracks |
| `npm run check:offline` | Fails when the app, its tests or its configs name a remote URL |
| `npm run check:format` | Prettier's format check; `npm run format` fixes the format |
| `npm run check:styles` | Stylelint on the app's CSS |
| `npm run lint` | ESLint |
| `npm run check:architecture` | The dependency rules, and the framework-free core's type check |
| `npm run check:types` | The Angular compiler's type check |
| `npm run test` | The unit tests, with Vitest |
| `npm run test:coverage` | The unit tests, failing below the coverage thresholds |
| `npm run test:e2e` | The end-to-end tests, with Playwright, in Chromium, on a production build |
| `npm run check:licences` | Fails when an installed package or a shipped font, image or icon is under a copyleft licence, or names none |
| `npm run report:versions` | Lists each dependency's version, publish date and Node range |
| `npm run test:mutation` | Mutation testing with Stryker, in the foreground |
| `npm run test:mutation:background` | Starts mutation testing in the background |
| `npm run test:mutation:status` | Says whether the background mutation run is going, passed or failed |

What each check enforces is on the
[code style](docs/design/governance/code-style.md#what-npm-run-check-runs) page.

`npm run check:licences`, part of `npm run check`, reads every package in `node_modules`, for
production and development, and fails on a GPL, LGPL, AGPL, EPL, EUPL, CDDL, CC-BY-SA or SSPL
licence, or on a package that names no licence. Such a package that has been reviewed and
accepted is listed, with its reason, in `scripts/licence-exceptions.json`. The fonts, images and icons the repository ships are not npm
packages: `scripts/asset-licences.json` lists each, by folder or file, with its licence and
source, and the audit fails on one it does not list. The Poppins font's SIL Open Font License is
accepted.

`npm run check:public-safety`, also part of `npm run check`, fails on a `.env` file anywhere in
the working folder outside `node_modules`, even one git ignores, and git ignores `.env*`. It also
fails when git tracks `AGENTS.md`, `GEMINI.md`, `.cursorrules`, any `SKILL.md`, or a file in
`.claude/`, `.cursor/` or `.github/workflows/`; `CLAUDE.md` stays.

## Checking the pinned versions

Every package must allow Node 22.21, every direct dependency is pinned to an exact version, and
every version was published at least three weeks before it was pinned (FND-94 and FND-101 in the
[project foundation decisions](docs/design/decisions/project-foundation.md)). After any change to
`package.json` or `package-lock.json`, check them again:

```sh
npm run report:versions
npm run report:versions -- --all
```

The report reads `package.json` and `package-lock.json`, and asks the configured npm registry,
on the devbox the offline mirror, for each version's publish date with `npm view`. It is not part
of `npm run check`, since it needs the registry. It lists the direct dependencies first; `--all`
adds every other installed version, which takes a few minutes. Each line shows the publish date,
the days between publishing and pinning, the `engines.node` range and any flag. It exits with an
error when a range leaves out Node 22.21.0, a direct dependency is not pinned exactly or differs
from the lockfile, or a version was published less than 21 days before it was pinned, or has no
publish date.

Options after `--`:

- `--pinned-on YYYY-MM-DD`: the date the versions were pinned, 2026-12-04 by default, when the
  lockfile was made from versions published before 2026-11-13. Give the new date after a re-pin.
- `--csv`: prints CSV instead of a table.
- `--save-dates <file>`: saves the publish dates read from the registry to a JSON file.
- `--dates <file>`: reads the publish dates from such a file instead of the registry, to run
  offline.

## Long jobs

No single command in the devbox may run for more than 20 minutes. `npm run check` stays well
under that. Mutation testing can take longer, so it can run in the background:

```sh
npm run test:mutation:background
npm run test:mutation:status
```

The first command starts Stryker detached from the terminal and returns at once. The run keeps
its files in `reports/mutation-background/`: `stryker.log` holds Stryker's output,
`stryker.pid` the background process's ID, and `stryker.exit` its exit code once it finishes.
The status command says whether the run is going, passed, failed or stopped before it finished,
and shows the log's last lines; it exits with an error when the run failed or stopped. Starting
a second run while one is going is refused. The HTML report is written to
`reports/mutation/index.html`.

Options after `--` go to Stryker. For example, to mutate one file only:

```sh
npm run test:mutation:background -- --mutate src/domain/orders/order.ts
```

A `--mutate` option replaces the configured list in `stryker.config.json`, including the patterns
that leave out the tests, so name source files only.

Stryker runs in incremental mode: it keeps each mutant's result in
`reports/stryker-incremental.json`, and the next run tests only the mutants whose code or tests
changed or that have no result kept. A run that stops before it finishes therefore resumes where
it stopped when it is started again; the status command says so. To test every mutant again,
start it with `npm run test:mutation:background -- --force`.

To stop a run, end the process named in `stryker.pid` and the processes it started: on Linux,
`kill -- -<pid>` ends its whole process group, and Stryker saves the results so far before it
exits. On Windows, `taskkill /PID <pid> /T /F` stops it at once, without saving them, so the next
run starts from the results of the last run that saved any. A hard stop on Linux, `kill -9`, is
the same.
