// Runs Stryker's mutation testing in the background, since a full run may take longer than the
// 20 minutes one command may take in the devbox (FND-94 in
// docs/design/decisions/project-foundation.md). `start` launches a detached runner and returns at
// once; `status` says whether the run is going, passed or failed, and shows the log's last lines.
// The runner keeps its PID, log and exit code under reports/mutation-background/. It starts Node
// itself, never a shell, so it works the same on Linux and Windows.
// Stryker runs in incremental mode (stryker.config.json): it keeps the result of each mutant in
// its incremental file, also when a run is stopped by a signal such as SIGTERM, and the next run
// tests only the mutants with no result kept, so a stopped run resumes where it stopped (FND-100,
// answering U231). `--force` tests every mutant again.
import { spawn } from 'node:child_process';
import {
    appendFileSync,
    closeSync,
    existsSync,
    mkdirSync,
    openSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';

const FOLDER = 'reports/mutation-background';
/** The file holding the background runner's process ID. */
export const PID_FILE = `${FOLDER}/stryker.pid`;
/** The file Stryker's output goes to. */
export const LOG_FILE = `${FOLDER}/stryker.log`;
const EXIT_FILE = `${FOLDER}/stryker.exit`;
const REPORT_FILE = 'reports/mutation/index.html';
/** Stryker's incremental file, as `incrementalFile` in stryker.config.json names it. */
export const INCREMENTAL_FILE = 'reports/stryker-incremental.json';
const STRYKER_PACKAGE = 'node_modules/@stryker-mutator/core';
const LOG_LINES_SHOWN = 20;

/** Where a background run stands. */
export const RunState = {
    NotStarted: 'not started',
    Running: 'running',
    Passed: 'passed',
    Failed: 'failed',
    Stopped: 'stopped before it finished',
};

/**
 * Where a run stands, from its PID, whether that process is alive, and the exit code the runner
 * wrote when Stryker finished, if it did.
 */
export function runStateOf({ pid, isAlive, exitCode }) {
    if (pid === undefined) {
        return RunState.NotStarted;
    }
    if (exitCode !== undefined) {
        return exitCode === 0 ? RunState.Passed : RunState.Failed;
    }
    return isAlive ? RunState.Running : RunState.Stopped;
}

/**
 * What to do after a run that stopped before it finished, or undefined for any other state. The
 * run resumes from the incremental file when Stryker saved one; a hard stop, such as `kill -9` or
 * `taskkill /F`, saves nothing new, and the next run starts from the last file saved, if any.
 */
export function resumeNoteOf(state, hasIncrementalFile) {
    if (state !== RunState.Stopped) {
        return undefined;
    }
    return hasIncrementalFile
        ? `Start it again to resume where it stopped, from the results kept in ${INCREMENTAL_FILE}.`
        : `No results were kept in ${INCREMENTAL_FILE}, so starting it again tests every mutant.`;
}

/** The last `count` lines of a text, without the empty line after its final line break. */
export const lastLines = (text, count) => text.trimEnd().split('\n').slice(-count).join('\n');

/** Whether a process is alive. Signal 0 only tests for it, on Windows too. */
function isProcessAlive(pid) {
    try {
        process.kill(pid, 0);
        return true;
    } catch (error) {
        // EPERM: it is alive but belongs to someone else.
        return error.code === 'EPERM';
    }
}

/** A number read from a file, or undefined when the file does not exist or holds none. */
function readNumber(file) {
    if (!existsSync(file)) {
        return undefined;
    }
    const text = readFileSync(file, 'utf8');
    const number = Number.parseInt(text, 10);
    return Number.isNaN(number) ? undefined : number;
}

/** The current run's PID, liveness, and exit code, from the files in the folder. */
function currentRun() {
    const pid = readNumber(PID_FILE);
    const exitCode = readNumber(EXIT_FILE);
    const isAlive = pid !== undefined && isProcessAlive(pid);
    return { pid, isAlive, exitCode };
}

/** Starts the runner, detached, so it outlives this command and the terminal. */
function start(strykerArguments) {
    const run = currentRun();
    if (runStateOf(run) === RunState.Running) {
        console.error(`A mutation run is already going, as process ${run.pid}.`);
        process.exitCode = 1;
        return;
    }
    mkdirSync(FOLDER, { recursive: true });
    for (const file of [PID_FILE, LOG_FILE, EXIT_FILE]) {
        rmSync(file, { force: true });
    }
    const script = fileURLToPath(import.meta.url);
    const runner = spawn(process.execPath, [script, 'run', ...strykerArguments], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
    });
    writeFileSync(PID_FILE, `${runner.pid}\n`);
    runner.unref();
    console.log(`Mutation testing started in the background, as process ${runner.pid}.`);
    console.log(`Log: ${LOG_FILE}. Check it with: npm run test:mutation:status`);
}

/** Runs Stryker with its output in the log, then writes its exit code. The detached runner. */
function run(strykerArguments) {
    const manifestText = readFileSync(`${STRYKER_PACKAGE}/package.json`, 'utf8');
    const strykerBin = `${STRYKER_PACKAGE}/${JSON.parse(manifestText).bin.stryker}`;
    const log = openSync(LOG_FILE, 'a');
    const startedAt = new Date().toISOString();
    appendFileSync(log, `Started ${startedAt}: stryker run ${strykerArguments.join(' ')}\n`);
    const stryker = spawn(process.execPath, [strykerBin, 'run', ...strykerArguments], {
        stdio: ['ignore', log, log],
        windowsHide: true,
        env: { ...process.env, FORCE_COLOR: '0' },
    });
    const finish = (exitCode) => {
        const finishedAt = new Date().toISOString();
        appendFileSync(log, `\nFinished ${finishedAt} with exit code ${exitCode}.\n`);
        closeSync(log);
        writeFileSync(EXIT_FILE, `${exitCode}\n`);
    };
    stryker.on('error', (error) => {
        appendFileSync(log, `${error.message}\n`);
        finish(1);
    });
    stryker.on('close', (code) => finish(code ?? 1));
}

/** Says where the run stands, with the log's last lines. Fails when the run failed or stopped. */
function status() {
    const run = currentRun();
    const state = runStateOf(run);
    console.log(
        `Mutation testing: ${state}${run.pid === undefined ? '' : `, process ${run.pid}`}.`,
    );
    if (existsSync(LOG_FILE)) {
        const logText = readFileSync(LOG_FILE, 'utf8');
        console.log(`\nLast lines of ${LOG_FILE}:\n${lastLines(logText, LOG_LINES_SHOWN)}`);
    }
    if (state === RunState.Passed && existsSync(REPORT_FILE)) {
        console.log(`\nReport: ${REPORT_FILE}`);
    }
    const hasIncrementalFile = existsSync(INCREMENTAL_FILE);
    const resumeNote = resumeNoteOf(state, hasIncrementalFile);
    if (resumeNote !== undefined) {
        console.log(`\n${resumeNote}`);
    }
    const isBad = state === RunState.Failed || state === RunState.Stopped;
    process.exitCode = isBad ? 1 : 0;
}

function main() {
    const [command, ...strykerArguments] = process.argv.slice(2);
    switch (command) {
        case 'start':
            start(strykerArguments);
            break;
        case 'run':
            run(strykerArguments);
            break;
        case 'status':
            status();
            break;
        default:
            console.error(
                'Usage: node scripts/mutation-background.mjs start|status [stryker options]',
            );
            process.exitCode = 1;
    }
}

if (import.meta.main) {
    main();
}
