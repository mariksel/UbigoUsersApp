import { expect, it } from 'vitest';

import {
    auditAssets,
    auditPackages,
    coveredCount,
    fontLicenceOf,
    isAssetFile,
    isCopyleft,
    licenceOf,
} from './check-licences.mjs';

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

it('lets a reviewed package that names no licence through', () => {
    const exceptions = [{ package: 'unnamed-tool', reason: 'Reviewed: MIT in its readme.' }];

    const audit = auditPackages([unnamed, mit], exceptions);

    expect(audit).toEqual({ copyleft: [], excepted: [unnamed], unknown: [] });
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

it.each([
    'public/fonts/poppins/poppins-latin-400-normal.woff2',
    'public/brand/ubigo-logo.svg',
    'public/favicon.svg',
    'src/ui/assets/photo.PNG',
    'docs/design/ui/mockups/screenshots/home-phone.png',
    'public/fonts/other/other.ttf',
])('takes %s for an asset file', (file) => {
    const isFound = isAssetFile(file);

    expect(isFound).toBe(true);
});

it.each(['public/fonts/poppins/OFL.txt', 'src/ui/styles.css', 'src/ui/svg-map.ts', 'README.md'])(
    'does not take %s for an asset file',
    (file) => {
        const isFound = isAssetFile(file);

        expect(isFound).toBe(false);
    },
);

const fonts = { path: 'public/fonts/poppins/', licence: 'OFL-1.1' };
const icons = { path: 'src/ui/icons.ts', licence: 'MIT' };
const shipped = [
    'public/fonts/poppins/a.woff2',
    'public/fonts/poppins/OFL.txt',
    'src/ui/icons.ts',
    'src/ui/app.ts',
];

it('passes when every asset file is listed, under a licence that is not copyleft', () => {
    const audit = auditAssets(shipped, [fonts, icons]);

    expect(audit).toEqual({ unlisted: [], copyleft: [], unused: [] });
});

it('reports an asset file no entry covers', () => {
    const files = [...shipped, 'public/brand/logo.svg', 'public/fonts/other/x.ttf'];

    const audit = auditAssets(files, [fonts, icons]);

    expect(audit.unlisted).toEqual(['public/brand/logo.svg', 'public/fonts/other/x.ttf']);
});

it('reports an asset under a copyleft licence', () => {
    const copyleftFont = { path: 'public/fonts/poppins/', licence: 'GPL-3.0' };

    const audit = auditAssets(shipped, [copyleftFont, icons]);

    expect(audit.copyleft).toEqual([copyleftFont]);
});

it('reports an entry that covers no file', () => {
    const gone = { path: 'public/brand/', licence: 'MIT' };

    const audit = auditAssets(shipped, [fonts, icons, gone]);

    expect(audit.unused).toEqual([gone]);
});

it('does not let a folder entry cover a file named like the folder', () => {
    const audit = auditAssets(['public/fonts/poppins-extra.woff2'], [fonts]);

    expect(audit.unlisted).toEqual(['public/fonts/poppins-extra.woff2']);
});

it('counts the files an entry covers', () => {
    const count = coveredCount(fonts, shipped);

    expect(count).toBe(2);
});
