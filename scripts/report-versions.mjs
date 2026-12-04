// Reports each dependency's version, publish date and `engines.node` range, so the pinning rules
// of FND-94 and FND-101 in docs/design/decisions/project-foundation.md can be checked again after
// any change: every `engines.node` range allows Node 22.21.0, every direct dependency is pinned to
// an exact version, and every version was published at least 21 days before it was pinned.
// It reads package.json and package-lock.json, and asks the configured npm registry, on the devbox
// the offline mirror, for publish dates with `npm view <name> time --json`; `--dates <file>` reads
// them from a JSON file instead. It needs the registry, so it is not part of `npm run check`.
// It exits with 1 when anything is flagged, and with 2 when it cannot run, as on a wrong argument.
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

/** The Node version the devbox runs (FND-94). */
export const NODE_VERSION = '22.21.0';
/** The date the current set was pinned: the lockfile was made with `--before=2026-11-13`. */
export const PINNED_ON = '2026-12-04';
/** How many days before its pinning a version must have been published (FND-94). */
export const MINIMUM_AGE_DAYS = 21;
const DAY_MS = 86_400_000;
const FETCH_LIMIT = 12;
const PROGRESS_EVERY = 100;
const MS_PER_SECOND = 1000;
const NPM_OUTPUT_LIMIT = 268_435_456;
/** A full version's numbers: major, minor and patch. */
const PARTS = 3;
const USAGE =
    'Usage: node scripts/report-versions.mjs [--all] [--csv] [--pinned-on YYYY-MM-DD] ' +
    '[--dates <file>] [--save-dates <file>]';

/** What can be wrong with a package. */
export const Flag = {
    Engines: 'engines-excludes-node',
    EnginesUnreadable: 'engines-unreadable',
    NotPinned: 'not-pinned',
    LockDiffers: 'lock-differs',
    NotInstalled: 'not-installed',
    TooNew: 'too-new',
    NoDate: 'no-publish-date',
};

/** Where a package comes from. */
export const Kind = {
    Production: 'dependencies',
    Development: 'devDependencies',
    Transitive: 'transitive',
};

/** The options a command line asks for. Throws on an argument it does not know. */
export function parseArguments(argv) {
    const options = { isAll: false, isCsv: false, pinnedOn: PINNED_ON };
    const valued = {
        '--pinned-on': 'pinnedOn',
        '--dates': 'datesFile',
        '--save-dates': 'saveFile',
    };
    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index];
        if (argument === '--all' || argument === '--csv') {
            options[argument === '--all' ? 'isAll' : 'isCsv'] = true;
        } else if (valued[argument] !== undefined && argv[index + 1] !== undefined) {
            options[valued[argument]] = argv[index + 1];
            index += 1;
        } else {
            throw new Error(`Unknown or incomplete argument: ${argument}\n${USAGE}`);
        }
    }
    if (!isDate(options.pinnedOn)) {
        throw new Error(`--pinned-on needs a date as YYYY-MM-DD, not ${options.pinnedOn}`);
    }
    return options;
}

/** Whether a text is a real calendar date written as YYYY-MM-DD. */
function isDate(text) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        return false;
    }
    const date = new Date(`${text}T00:00:00Z`);
    const time = date.getTime();
    return !Number.isNaN(time) && date.toISOString().startsWith(text);
}

/** The latest moment a version may have been published to be pinned on a date, in UTC. */
export const publishCutoff = (pinnedOn) =>
    new Date(Date.parse(`${pinnedOn}T00:00:00Z`) - MINIMUM_AGE_DAYS * DAY_MS);

/** Whether a version spec in package.json names one exact version, such as `1.2.3`. */
export const isExactVersion = (spec) => /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(spec);

/** A version number, or a wildcard in its place. */
const PART = String.raw`(\d+|[xX*])`;
const COMPARATOR = new RegExp(
    String.raw`^(<=|>=|<|>|=|~>|~|\^)?v?(?:${PART}(?:\.${PART})?(?:\.${PART})?` +
        String.raw`(?:-([\w.-]+))?(?:\+[\w.-]+)?)?$`,
);
const HYPHEN = /^(\S+)\s+-\s+(\S+)$/;
const OPERATOR_SPACE = /(<=|>=|<|>|=|~>|~|\^)\s+/g;
/** A bound nothing satisfies, since no version is below 0.0.0. */
const NEVER = [{ operator: '<', parts: [0, 0, 0], isPrerelease: false }];

/**
 * A comparator, such as `>=1.2` or `^20.x`: its operator, the numbers it gives up to the first
 * wildcard, and whether it names a prerelease. Undefined when it is not a comparator.
 */
function parseComparator(text) {
    const match = COMPARATOR.exec(text);
    if (match === null) {
        return undefined;
    }
    const [, operator = '=', ...rest] = match;
    const numbers = rest.slice(0, PARTS);
    const wildcard = numbers.findIndex((part) => part === undefined || !/^\d+$/.test(part));
    const given = wildcard === -1 ? numbers : numbers.slice(0, wildcard);
    return { operator, parts: given.map(Number), isPrerelease: rest[PARTS] !== undefined };
}

/** The numbers given, with the missing ones as 0. */
const filled = (parts) => [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];

/** The version just past every version that starts with the numbers given up to an index. */
const nextAt = (parts, index) =>
    [0, 1, 2].map((position) => {
        if (position < index) {
            return parts[position];
        }
        return position === index ? parts[position] + 1 : 0;
    });

/** The `^` comparator's upper bound moves the first number given that is not 0. */
function caretIndex(parts) {
    const firstNonZero = parts.findIndex((part) => part !== 0);
    return firstNonZero === -1 ? parts.length - 1 : firstNonZero;
}

/** The plain bounds, of `<`, `<=`, `>`, `>=` and `=` on full versions, a comparator stands for. */
function boundsOf({ operator, parts, isPrerelease }) {
    const count = parts.length;
    if (count === 0) {
        return operator === '<' || operator === '>' ? NEVER : [];
    }
    const isFullPrerelease = isPrerelease && count === PARTS;
    const bound = (boundOperator, boundParts, isBoundPrerelease = false) => ({
        operator: boundOperator,
        parts: boundParts,
        isPrerelease: isBoundPrerelease,
    });
    const start = filled(parts);
    const lower = bound('>=', start, isFullPrerelease);
    const exact = count === PARTS ? [bound(operator, parts, isFullPrerelease)] : undefined;
    const pastGiven = nextAt(parts, count - 1);
    const pastMinor = nextAt(parts, count >= 2 ? 1 : 0);
    const caret = caretIndex(parts);
    const pastCaret = nextAt(parts, caret);
    const byOperator = {
        '=': () => exact ?? [lower, bound('<', pastGiven)],
        '>=': () => [lower],
        '>': () => exact ?? [bound('>=', pastGiven)],
        '<': () => [bound('<', start, isFullPrerelease)],
        '<=': () => exact ?? [bound('<', pastGiven)],
        '~': () => [lower, bound('<', pastMinor)],
        '~>': () => [lower, bound('<', pastMinor)],
        '^': () => [lower, bound('<', pastCaret)],
    };
    return byOperator[operator]();
}

/** Compares two versions; a prerelease comes before its release. */
function compareVersions(left, right) {
    const index = [0, 1, 2].find((position) => left.parts[position] !== right.parts[position]);
    if (index !== undefined) {
        return Math.sign(left.parts[index] - right.parts[index]);
    }
    return Number(right.isPrerelease) - Number(left.isPrerelease);
}

const OPERATOR_TESTS = {
    '<': (order) => order < 0,
    '<=': (order) => order <= 0,
    '>': (order) => order > 0,
    '>=': (order) => order >= 0,
    '=': (order) => order === 0,
};

/** The comparators of one set, the part of a range between `||`, as written. */
function comparatorTextsOf(written) {
    const set = written.trim();
    const hyphen = HYPHEN.exec(set);
    if (hyphen !== null) {
        return [`>=${hyphen[1]}`, `<=${hyphen[2]}`];
    }
    return set
        .replace(OPERATOR_SPACE, '$1')
        .split(/\s+/)
        .filter((text) => text !== '');
}

/**
 * Whether a full version, such as `22.21.0`, is in an npm range, such as `^20.19.0 || >=22.12`.
 * It covers npm's range grammar: `||`, hyphen ranges, `x` and `*`, `~` and `^`. Undefined when
 * the range cannot be read.
 */
export function satisfiesRange(version, range) {
    const target = parseComparator(version);
    if (target === undefined || target.parts.length !== PARTS || typeof range !== 'string') {
        return undefined;
    }
    const sets = range.split('||').map(comparatorTextsOf);
    const comparators = sets.map((texts) => texts.map(parseComparator));
    if (comparators.some((set) => set.includes(undefined))) {
        return undefined;
    }
    return comparators.some((set) =>
        set.flatMap(boundsOf).every((bound) => {
            const order = compareVersions(target, bound);
            return OPERATOR_TESTS[bound.operator](order);
        }),
    );
}

/**
 * The `node` range of a package's `engines`, or undefined when it names none. The old list form,
 * such as `["node >= 0.2.0"]`, is read too.
 */
export function nodeRangeOf(engines) {
    if (Array.isArray(engines)) {
        const entry = engines.find((text) => /^node\b/.test(text));
        return entry?.replace(/^node\s*/, '');
    }
    return typeof engines?.node === 'string' ? engines.node : undefined;
}

/** A lockfile path's package name: what follows its last `node_modules/`. */
const nameAtPath = (path) =>
    path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length);

/**
 * Each distinct installed version in a lockfile v3, as name, version and `engines.node` range,
 * sorted by name and version. A package installed in more than one place is listed once.
 */
export function lockedPackages(lockfile) {
    const entries = Object.entries(lockfile.packages ?? {}).filter(([path]) => path !== '');
    const found = new Map();
    for (const [path, entry] of entries) {
        const name = entry.name ?? nameAtPath(path);
        const key = `${name}@${entry.version}`;
        if (!found.has(key)) {
            const nodeRange = nodeRangeOf(entry.engines);
            found.set(key, { name, version: entry.version, nodeRange });
        }
    }
    const packages = [...found.values()];
    return packages.sort(
        (left, right) =>
            left.name.localeCompare(right.name) || left.version.localeCompare(right.version),
    );
}

/** The direct dependencies package.json names, with their version specs and groups. */
export function directDependencies(manifest) {
    const groups = [
        [Kind.Production, manifest.dependencies],
        [Kind.Development, manifest.devDependencies],
    ];
    return groups.flatMap(([kind, specs]) =>
        Object.entries(specs ?? {}).map(([name, spec]) => ({ name, spec, kind })),
    );
}

/** A direct dependency's row: the version installed, and whether it is pinned as it should be. */
function directRow({ name, spec, kind }, lockfile) {
    const locked = lockfile.packages?.[`node_modules/${name}`];
    const isExact = isExactVersion(spec);
    const flags = [];
    if (!isExact) {
        flags.push(Flag.NotPinned);
    }
    if (locked === undefined) {
        flags.push(Flag.NotInstalled);
    } else if (isExact && locked.version !== spec) {
        flags.push(Flag.LockDiffers);
    }
    const version = locked?.version ?? spec;
    const nodeRange = nodeRangeOf(locked?.engines);
    return { name, version, kind, nodeRange, flags };
}

/**
 * The packages to report: the direct dependencies, then, with `isAll`, every other installed
 * version. Each carries the flags package.json and the lockfile show.
 */
export function selectPackages(manifest, lockfile, isAll) {
    const direct = directDependencies(manifest).map((dependency) =>
        directRow(dependency, lockfile),
    );
    if (!isAll) {
        return direct;
    }
    const keys = direct.map((row) => `${row.name}@${row.version}`);
    const directKeys = new Set(keys);
    const transitive = lockedPackages(lockfile)
        .filter((found) => !directKeys.has(`${found.name}@${found.version}`))
        .map((found) => ({ ...found, kind: Kind.Transitive, flags: [] }));
    return [...direct, ...transitive];
}

/**
 * A row with its publish date and every check: its `engines.node` range against the Node version,
 * and its publish date against the date it was pinned. `dates` maps a name to its versions' dates.
 */
export function checkPackage(row, { dates, pinnedOn, nodeVersion }) {
    const published = dates[row.name]?.[row.version];
    const publishedMs = published === undefined ? Number.NaN : Date.parse(published);
    const cutoff = publishCutoff(pinnedOn);
    const isAllowed =
        row.nodeRange === undefined ? true : satisfiesRange(nodeVersion, row.nodeRange);
    const flags = [...row.flags];
    if (isAllowed === false) {
        flags.push(Flag.Engines);
    }
    if (isAllowed === undefined) {
        flags.push(Flag.EnginesUnreadable);
    }
    if (Number.isNaN(publishedMs)) {
        flags.push(Flag.NoDate);
    } else if (publishedMs > cutoff.getTime()) {
        flags.push(Flag.TooNew);
    }
    const pinnedMs = Date.parse(`${pinnedOn}T00:00:00Z`);
    const daysBeforePin = Number.isNaN(publishedMs)
        ? undefined
        : Math.floor((pinnedMs - publishedMs) / DAY_MS);
    return { ...row, published, daysBeforePin, flags };
}

/** Runs a task on each item, at most `limit` at a time, keeping the items' order. */
export async function mapWithLimit(items, limit, task) {
    const results = Array.from({ length: items.length });
    const next = { index: 0 };
    const worker = async () => {
        while (next.index < items.length) {
            const index = next.index;
            next.index += 1;
            results[index] = await task(items[index], index);
        }
    };
    const workerCount = Math.min(limit, items.length);
    const workers = Array.from({ length: workerCount }, worker);
    await Promise.all(workers);
    return results;
}

/**
 * The publish dates of the named packages' versions, asking `fetchTimes` once per name, at most
 * `limit` at a time. Returns the dates by name and version, and the names that could not be read.
 */
export async function fetchPublishDates(
    wanted,
    fetchTimes,
    { limit = FETCH_LIMIT, onProgress } = {},
) {
    const versionsByName = new Map();
    for (const { name, version } of wanted) {
        const versions = versionsByName.get(name) ?? [];
        versionsByName.set(name, [...versions, version]);
    }
    const names = [...versionsByName.keys()];
    const failures = [];
    const counter = { done: 0 };
    const entries = await mapWithLimit(names, limit, async (name) => {
        const times = await fetchTimes(name).catch((error) => {
            failures.push({ name, message: error.message.split('\n')[0] });
            return {};
        });
        counter.done += 1;
        onProgress?.(counter.done, names.length);
        const versions = versionsByName.get(name);
        const known = versions.filter((version) => typeof times[version] === 'string');
        const pairs = known.map((version) => [version, times[version]]);
        return [name, Object.fromEntries(pairs)];
    });
    return { dates: Object.fromEntries(entries), failures };
}

/** How to start npm without a shell: the CLI script npm runs from, next to Node if not given. */
function npmCli() {
    const fromNpm = process.env.npm_execpath;
    if (fromNpm !== undefined && /npm-cli\.js$/.test(fromNpm)) {
        return fromNpm;
    }
    const nodeFolder = dirname(process.execPath);
    const candidates = [
        join(nodeFolder, 'node_modules/npm/bin/npm-cli.js'),
        join(nodeFolder, '../lib/node_modules/npm/bin/npm-cli.js'),
    ];
    const found = candidates.find((candidate) => existsSync(candidate));
    if (found === undefined) {
        throw new Error('npm not found next to Node: run it as npm run report:versions');
    }
    return found;
}

/** A package's publish times from the configured registry, as `npm view <name> time` gives. */
async function npmViewTimes(name) {
    const run = promisify(execFile);
    const cli = npmCli();
    const { stdout } = await run(process.execPath, [cli, 'view', name, 'time', '--json'], {
        maxBuffer: NPM_OUTPUT_LIMIT,
    });
    return JSON.parse(stdout);
}

const COLUMNS = ['package', 'version', 'kind', 'published', 'days', 'engines.node', 'flags'];

/** A row's cells, in the order of the columns. */
const cellsOf = (row) => [
    row.name,
    row.version,
    row.kind,
    row.published?.slice(0, 'YYYY-MM-DD'.length) ?? '',
    row.daysBeforePin === undefined ? '' : String(row.daysBeforePin),
    row.nodeRange ?? '',
    row.flags.join(' '),
];

/** The rows as a table with aligned columns; `days` is the days between publishing and pinning. */
export function formatTable(rows) {
    const lines = [COLUMNS, ...rows.map(cellsOf)];
    const widths = COLUMNS.map((_column, index) =>
        Math.max(...lines.map((cells) => cells[index].length)),
    );
    return lines
        .map((cells) =>
            cells
                .map((cell, index) => cell.padEnd(widths[index]))
                .join('  ')
                .trimEnd(),
        )
        .join('\n');
}

/** A CSV cell, quoted when it holds a comma, a quote or a line break. */
const csvCell = (cell) => (/[",\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell);

/** The rows as CSV, with a header line. */
export function formatCsv(rows) {
    const lines = [COLUMNS, ...rows.map(cellsOf)];
    return lines.map((cells) => cells.map(csvCell).join(',')).join('\n');
}

/** A JSON file's contents. */
function readJson(file) {
    const text = readFileSync(file, 'utf8');
    return JSON.parse(text);
}

/** Reports progress on stderr now and then, so a long run shows it is going. */
function reportProgress(done, total) {
    if (done % PROGRESS_EVERY === 0 || done === total) {
        console.error(`Publish dates: ${done} of ${total} packages read.`);
    }
}

/** The publish dates, from the file named or from the registry, saved if asked. */
async function publishDatesFor(packages, options) {
    if (options.datesFile !== undefined) {
        return { dates: readJson(options.datesFile), failures: [] };
    }
    const result = await fetchPublishDates(packages, npmViewTimes, {
        onProgress: reportProgress,
    });
    if (options.saveFile !== undefined) {
        const text = JSON.stringify(result.dates, undefined, 2);
        writeFileSync(options.saveFile, `${text}\n`);
    }
    return result;
}

async function main() {
    const argv = process.argv.slice(2);
    const options = parseArguments(argv);
    const manifest = readJson('package.json');
    const lockfile = readJson('package-lock.json');
    const packages = selectPackages(manifest, lockfile, options.isAll);
    const started = Date.now();
    const { dates, failures } = await publishDatesFor(packages, options);
    const context = { dates, pinnedOn: options.pinnedOn, nodeVersion: NODE_VERSION };
    const rows = packages.map((row) => checkPackage(row, context));
    const flagged = rows.filter((row) => row.flags.length > 0);
    const rootRange = nodeRangeOf(manifest.engines);
    const isRootAllowed = satisfiesRange(NODE_VERSION, rootRange ?? '') === true;
    const output = options.isCsv ? formatCsv(rows) : formatTable(rows);

    console.log(output);
    for (const failure of failures) {
        console.error(`No publish dates for ${failure.name}: ${failure.message}`);
    }
    const cutoff = publishCutoff(options.pinnedOn).toISOString();
    const seconds = Math.round((Date.now() - started) / MS_PER_SECOND);
    console.error(
        `Versions: ${rows.length} packages, ${flagged.length} flagged. Pinned on ` +
            `${options.pinnedOn}, so published by ${cutoff}; engines checked against Node ` +
            `${NODE_VERSION}; dates read in ${seconds} s.`,
    );
    console.error(
        `package.json engines.node ${rootRange ?? '(none)'} ` +
            `${isRootAllowed ? 'allows' : 'does not allow'} Node ${NODE_VERSION}.`,
    );
    if (!options.isAll) {
        console.error('Transitive packages left out; pass --all to report them too.');
    }
    process.exitCode = flagged.length > 0 || !isRootAllowed ? 1 : 0;
}

if (import.meta.main) {
    try {
        await main();
    } catch (error) {
        console.error(error.message);
        process.exitCode = 2;
    }
}
