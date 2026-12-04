import { expect, it } from 'vitest';

import { auditPackages, fontLicenceOf, isCopyleft, licenceOf } from './check-licences.mjs';

it.each([
    'GPL-3.0',
    'GPL-2.0-or-later',
    'GPL-2.0+',
    'LGPL-2.1-only',
    'AGPL-3.0',
    'EPL-2.0',
    'EUPL-1.2',
    'CDDL-1.0',
    'CC-BY-SA-4.0',
    'SSPL-1.0',
    'GPLv3',
    'MIT AND LGPL-3.0',
    '(MIT AND (Apache-2.0 OR GPL-3.0)) AND EPL-2.0',
    'GPL-2.0 WITH Classpath-exception-2.0',
    'GNU General Public License',
])('finds copyleft in %s', (expression) => {
    const isFound = isCopyleft(expression);

    expect(isFound).toBe(true);
});

it.each([
    'MIT',
    'Apache-2.0',
    'BSD-3-Clause',
    'ISC',
    '0BSD',
    'CC0-1.0',
    'CC-BY-4.0',
    'BlueOak-1.0.0',
    'Python-2.0',
    '(Apache-2.0 AND BSD-3-Clause)',
    'MIT OR GPL-3.0',
    '(MPL-2.0 OR Apache-2.0)',
    'MPL-2.0',
    'Mozilla Public License 2.0',
    'Apache-2.0 WITH LLVM-exception',
])('finds no copyleft in %s', (expression) => {
    const isFound = isCopyleft(expression);

    expect(isFound).toBe(false);
});

it.each([
    [{ license: 'MIT' }, 'MIT'],
    [{ license: { type: 'ISC' } }, 'ISC'],
    [{ licenses: [{ type: 'MIT' }, { type: 'Apache-2.0' }] }, 'MIT OR Apache-2.0'],
    [{}, undefined],
])('reads the licence of %j', (manifest, licence) => {
    const found = licenceOf(manifest);

    expect(found).toBe(licence);
});

const gpl = { name: 'gpl-tool', version: '1.0.0', licence: 'GPL-3.0' };
const mit = { name: 'mit-tool', version: '1.0.0', licence: 'MIT' };
const unnamed = { name: 'unnamed-tool', version: '1.0.0', licence: undefined };

it('reports copyleft packages, and packages that name no licence', () => {
    const audit = auditPackages([gpl, mit, unnamed], []);

    expect(audit).toEqual({ copyleft: [gpl], excepted: [], unknown: [unnamed] });
});

it('lets a reviewed exception through when its licence still matches', () => {
    const exceptions = [{ package: 'gpl-tool', licence: 'GPL-3.0', reason: 'Reviewed.' }];

    const audit = auditPackages([gpl], exceptions);

    expect(audit).toEqual({ copyleft: [], excepted: [gpl], unknown: [] });
});

it('reports an excepted package again when its licence changes', () => {
    const exceptions = [{ package: 'gpl-tool', licence: 'GPL-2.0', reason: 'Reviewed.' }];

    const audit = auditPackages([gpl], exceptions);

    expect(audit.copyleft).toEqual([gpl]);
});

it.each([
    ['SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007', 'OFL-1.1'],
    ['licensed under the SIL Open Font License, Version 1.1.', 'OFL-1.1'],
    ['Some other licence', 'unknown'],
])('reads a font licence from %s', (text, licence) => {
    const found = fontLicenceOf(text);

    expect(found).toBe(licence);
});
