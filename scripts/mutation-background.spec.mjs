import { expect, it } from 'vitest';

import { lastLines, RunState, runStateOf } from './mutation-background.mjs';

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
