import { expect, it } from 'vitest';

import {
    checkPackage,
    directDependencies,
    fetchPublishDates,
    Flag,
    formatCsv,
    formatTable,
    isExactVersion,
    Kind,
    lockedPackages,
    mapWithLimit,
    nodeRangeOf,
    parseArguments,
    PINNED_ON,
    publishCutoff,
    satisfiesRange,
    selectPackages,
} from './report-versions.mjs';

it('reports the direct dependencies as a table, pinned on the recorded date, by default', () => {
    const options = parseArguments([]);

    expect(options).toEqual({ isAll: false, isCsv: false, pinnedOn: PINNED_ON });
});

it('reads every option', () => {
    const argv = ['--all', '--csv', '--pinned-on', '2026-01-31', '--dates', 'd.json'];

    const options = parseArguments([...argv, '--save-dates', 's.json']);

    expect(options).toEqual({
        isAll: true,
        isCsv: true,
        pinnedOn: '2026-01-31',
        datesFile: 'd.json',
        saveFile: 's.json',
    });
});

it.each([['--pinned-on', '2026-02-30'], ['--pinned-on', '4 Dec'], ['--pinned-on'], ['--fast']])(
    'refuses the arguments %j',
    (...argv) => {
        const parse = () => parseArguments(argv);

        expect(parse).toThrow();
    },
);

it('takes a version published 21 days before its pinning as old enough', () => {
    const cutoff = publishCutoff('2026-12-04');

    const expected = new Date('2026-11-13T00:00:00.000Z');
    expect(cutoff).toEqual(expected);
});

it.each([
    ['1.2.3', true],
    ['1.2.3-rc.1', true],
    ['^1.2.3', false],
    ['~1.2.3', false],
    ['1.2', false],
    ['>=1.2.3', false],
    ['latest', false],
])('says whether %s is an exact pin', (spec, isExact) => {
    const found = isExactVersion(spec);

    expect(found).toBe(isExact);
});

it.each([
    ['>=22.21.0', true],
    ['>=22.22.0', false],
    ['>=26', false],
    ['^22.21.0', true],
    ['^22.13||^24||>=26', true],
    ['^22.12.0 || >=24.0.0', true],
    ['^20.19.0 || >=24.0.0', false],
    ['^22.18.0 || >=24.11.0', true],
    ['^22.22.0 || >=24.11.0', false],
    ['20 || >=22', true],
    ['18 || 20', false],
    ['>=16 || 14 >=14.17', true],
    ['6.* || 8.* || >= 10.*', true],
    ['>=20.x', true],
    ['>=v20.0.0', true],
    ['>= 0.10', true],
    ['>=0.6.11 <=0.7.0 || >=0.7.3', true],
    ['20.0.0 - 22.21', true],
    ['20.0.0 - 22.20', false],
    ['~22.21.0', true],
    ['~22.20', false],
    ['22.x', true],
    ['22.21.x', true],
    ['=22.21.0', true],
    ['22.21.1', false],
    ['<22.21.0', false],
    ['<=22.21.0', true],
    ['<22.21.0-rc.1', false],
    ['>22.21.0-rc.1', true],
    ['>22.20', true],
    ['>22.21', false],
    ['*', true],
    ['', true],
    ['>*', false],
])('says whether Node 22.21.0 is in %j', (range, isIn) => {
    const found = satisfiesRange('22.21.0', range);

    expect(found).toBe(isIn);
});

it.each([['>=22.1.2.3'], ['node 22'], ['latest'], ['>=22.a']])(
    'cannot read the range %j',
    (range) => {
        const found = satisfiesRange('22.21.0', range);

        expect(found).toBeUndefined();
    },
);

it.each([
    [{ node: '>=20' }, '>=20'],
    [['node >= 0.2.0'], '>= 0.2.0'],
    [{ npm: '>=10' }, undefined],
    [undefined, undefined],
])('reads the node range of the engines %j', (engines, range) => {
    const found = nodeRangeOf(engines);

    expect(found).toBe(range);
});

const lockfile = {
    lockfileVersion: 3,
    packages: {
        '': { name: 'app', engines: { node: '>=22.21.0' } },
        'node_modules/pinned': { version: '1.0.0', engines: { node: '>=18' } },
        'node_modules/loose': { version: '2.1.0' },
        'node_modules/drifted': { version: '3.0.1' },
        'node_modules/shared': { version: '4.0.0', engines: { node: '>=26' } },
        'node_modules/pinned/node_modules/shared': { version: '4.0.0' },
        'node_modules/loose/node_modules/pinned': { version: '0.9.0' },
        'node_modules/alias': { name: 'real-name', version: '5.0.0' },
    },
};

const manifest = {
    dependencies: { pinned: '1.0.0', loose: '^2.0.0' },
    devDependencies: { drifted: '3.0.0', missing: '6.0.0' },
};

it('lists each installed version once, by its real name, leaving out the root', () => {
    const packages = lockedPackages(lockfile);

    expect(packages).toEqual([
        { name: 'drifted', version: '3.0.1', nodeRange: undefined },
        { name: 'loose', version: '2.1.0', nodeRange: undefined },
        { name: 'pinned', version: '0.9.0', nodeRange: undefined },
        { name: 'pinned', version: '1.0.0', nodeRange: '>=18' },
        { name: 'real-name', version: '5.0.0', nodeRange: undefined },
        { name: 'shared', version: '4.0.0', nodeRange: '>=26' },
    ]);
});

it('lists the direct dependencies with their specs and groups', () => {
    const dependencies = directDependencies(manifest);

    expect(dependencies).toEqual([
        { name: 'pinned', spec: '1.0.0', kind: Kind.Production },
        { name: 'loose', spec: '^2.0.0', kind: Kind.Production },
        { name: 'drifted', spec: '3.0.0', kind: Kind.Development },
        { name: 'missing', spec: '6.0.0', kind: Kind.Development },
    ]);
});

it('flags a direct dependency that is not pinned, differs from the lockfile or is missing', () => {
    const rows = selectPackages(manifest, lockfile, false);

    expect(rows).toEqual([
        { name: 'pinned', version: '1.0.0', kind: Kind.Production, nodeRange: '>=18', flags: [] },
        {
            name: 'loose',
            version: '2.1.0',
            kind: Kind.Production,
            nodeRange: undefined,
            flags: [Flag.NotPinned],
        },
        {
            name: 'drifted',
            version: '3.0.1',
            kind: Kind.Development,
            nodeRange: undefined,
            flags: [Flag.LockDiffers],
        },
        {
            name: 'missing',
            version: '6.0.0',
            kind: Kind.Development,
            nodeRange: undefined,
            flags: [Flag.NotInstalled],
        },
    ]);
});

it('adds the other installed versions after the direct dependencies with --all', () => {
    const rows = selectPackages(manifest, lockfile, true);

    const transitive = rows.slice(4).map((row) => `${row.name}@${row.version} ${row.kind}`);
    expect(transitive).toEqual([
        'pinned@0.9.0 transitive',
        'real-name@5.0.0 transitive',
        'shared@4.0.0 transitive',
    ]);
});

const context = {
    dates: { tool: { '1.0.0': '2026-11-12T23:59:59.000Z', '2.0.0': '2026-11-13T00:00:01.000Z' } },
    pinnedOn: '2026-12-04',
    nodeVersion: '22.21.0',
};
const row = { name: 'tool', version: '1.0.0', kind: Kind.Transitive, flags: [] };

it('passes an old enough version whose engines allow Node 22.21, with its days before pin', () => {
    const checked = checkPackage({ ...row, nodeRange: '>=20' }, context);

    expect(checked).toEqual({
        ...row,
        nodeRange: '>=20',
        published: '2026-11-12T23:59:59.000Z',
        daysBeforePin: 21,
        flags: [],
    });
});

it.each([
    [{ version: '2.0.0' }, [Flag.TooNew]],
    [{ version: '3.0.0' }, [Flag.NoDate]],
    [{ nodeRange: '>=22.22.0' }, [Flag.Engines]],
    [{ nodeRange: '^26' }, [Flag.Engines]],
    [{ nodeRange: 'any' }, [Flag.EnginesUnreadable]],
    [{ flags: [Flag.NotPinned] }, [Flag.NotPinned]],
])('flags the package %j', (change, flags) => {
    const checked = checkPackage({ ...row, ...change }, context);

    expect(checked.flags).toEqual(flags);
});

it('runs no more tasks at once than the limit, and keeps the order', async () => {
    const running = { now: 0, most: 0 };
    const task = async (item) => {
        running.now += 1;
        running.most = Math.max(running.most, running.now);
        await new Promise((resolve) => setTimeout(resolve, 5 - item));
        running.now -= 1;
        return item * 10;
    };

    const results = await mapWithLimit([1, 2, 3, 4, 5], 2, task);

    expect(results).toEqual([10, 20, 30, 40, 50]);
    expect(running.most).toBe(2);
});

it('asks once per name, keeping only the versions wanted', async () => {
    const asked = [];
    const fetchTimes = async (name) => {
        asked.push(name);
        return { created: '2020-01-01', '1.0.0': '2021-01-01', '2.0.0': '2022-01-01' };
    };
    const wanted = [
        { name: 'a', version: '1.0.0' },
        { name: 'a', version: '2.0.0' },
        { name: 'b', version: '9.0.0' },
    ];

    const result = await fetchPublishDates(wanted, fetchTimes);

    expect(asked).toEqual(['a', 'b']);
    expect(result).toEqual({
        dates: { a: { '1.0.0': '2021-01-01', '2.0.0': '2022-01-01' }, b: {} },
        failures: [],
    });
});

/** Publish times for the package `a` only, failing as npm does for any other name. */
async function fetchOnlyA(name) {
    if (name !== 'a') {
        throw new Error('E404\nmore');
    }
    return { '1.0.0': '2021-01-01' };
}

it('reports a name the registry cannot give, and goes on with the others', async () => {
    const wanted = [
        { name: 'a', version: '1.0.0' },
        { name: 'gone', version: '1.0.0' },
    ];

    const result = await fetchPublishDates(wanted, fetchOnlyA);

    expect(result).toEqual({
        dates: { a: { '1.0.0': '2021-01-01' }, gone: {} },
        failures: [{ name: 'gone', message: 'E404' }],
    });
});

const reported = [
    {
        name: 'tool',
        version: '1.0.0',
        kind: Kind.Production,
        published: '2026-11-12T23:59:59.000Z',
        daysBeforePin: 21,
        nodeRange: '^20.19.0 || >=22.12.0',
        flags: [],
    },
    {
        name: 'new',
        version: '2.0.0',
        kind: Kind.Transitive,
        published: undefined,
        daysBeforePin: undefined,
        nodeRange: undefined,
        flags: [Flag.NoDate],
    },
];

it('prints the rows as a table with aligned columns', () => {
    const table = formatTable(reported);

    const lines = table.split('\n');
    expect(lines).toEqual([
        'package  version  kind          published   days  engines.node           flags',
        'tool     1.0.0    dependencies  2026-11-12  21    ^20.19.0 || >=22.12.0',
        'new      2.0.0    transitive                                             no-publish-date',
    ]);
});

it('prints the rows as CSV, quoting a cell that holds a comma', () => {
    const csv = formatCsv([{ ...reported[1], nodeRange: '>=1, <2' }]);

    const lines = csv.split('\n');
    expect(lines).toEqual([
        'package,version,kind,published,days,engines.node,flags',
        'new,2.0.0,transitive,,,">=1, <2",no-publish-date',
    ]);
});
