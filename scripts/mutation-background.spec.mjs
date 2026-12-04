import { readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import {
    INCREMENTAL_FILE,
    lastLines,
    resumeNoteOf,
    RunState,
    runStateOf,
} from './mutation-background.mjs';

it.each([
    [{ pid: undefined, isAlive: false, exitCode: undefined }, RunState.NotStarted],
    [{ pid: 42, isAlive: true, exitCode: undefined }, RunState.Running],
    [{ pid: 42, isAlive: false, exitCode: 0 }, RunState.Passed],
    [{ pid: 42, isAlive: false, exitCode: 1 }, RunState.Failed],
    [{ pid: 42, isAlive: false, exitCode: undefined }, RunState.Stopped],
    // The PID may already belong to another process once the run has finished.
    [{ pid: 42, isAlive: true, exitCode: 0 }, RunState.Passed],
])('reads %j as %s', (run, state) => {
    const found = runStateOf(run);

    expect(found).toBe(state);
});

it('keeps the last lines of a log, without its final line break', () => {
    const text = 'one\ntwo\nthree\nfour\n';

    const lines = lastLines(text, 2);

    expect(lines).toBe('three\nfour');
});

it('keeps a short log whole', () => {
    const lines = lastLines('only line\n', 20);

    expect(lines).toBe('only line');
});

it('runs Stryker in incremental mode, keeping its results where a stopped run resumes from', () => {
    const configText = readFileSync('stryker.config.json', 'utf8');

    const config = JSON.parse(configText);

    expect(config.incremental).toBe(true);
    expect(config.incrementalFile).toBe(INCREMENTAL_FILE);
    const isInReports = INCREMENTAL_FILE.startsWith('reports/');
    expect(isInReports).toBe(true);
});

it('says a stopped run resumes from the results kept', () => {
    const note = resumeNoteOf(RunState.Stopped, true);

    expect(note).toContain('resume where it stopped');
    expect(note).toContain(INCREMENTAL_FILE);
});

it('says a stopped run with no results kept starts over', () => {
    const note = resumeNoteOf(RunState.Stopped, false);

    expect(note).toContain('tests every mutant');
});

it.each([RunState.NotStarted, RunState.Running, RunState.Passed, RunState.Failed])(
    'says nothing of resuming when the run is %s',
    (state) => {
        const note = resumeNoteOf(state, true);

        expect(note).toBeUndefined();
    },
);
