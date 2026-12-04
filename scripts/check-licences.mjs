// Fails when an installed package, for production or development, is under a copyleft licence:
// GPL, LGPL, AGPL, EPL, EUPL, CDDL, CC-BY-SA or SSPL. The file-level MPL is allowed. The
// repository is public under the MIT licence and holds no copyleft (FND-94 and FND-95 in
// docs/design/decisions/project-foundation.md).
// It reads each package's own package.json in node_modules. A reviewed exception is listed, with
// its reason, in scripts/licence-exceptions.json. The fonts bundled in public/fonts are not npm
// packages, and are reported apart.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';

const MODULES = 'node_modules';
const HIDDEN_LOCKFILE = 'node_modules/.package-lock.json';
const EXCEPTIONS_FILE = 'scripts/licence-exceptions.json';
const FONTS = 'public/fonts';
const FONT_LICENCE_FILE = /^(?:ofl|licen[cs]e)(?:\.\w+)?$/i;

const COPYLEFT =
    /(?:^|[^A-Z])(?:AGPL|LGPL|GPL|EPL|EUPL|CDDL|SSPL|CC-BY-SA)|GENERAL PUBLIC|ECLIPSE PUBLIC/i;

/** The words an SPDX expression is made of: `(`, `)`, licence IDs and operators. */
const tokensOf = (expression) => expression.match(/\(|\)|[^\s()]+/g) ?? [];

/**
 * Whether an SPDX licence expression binds its user to copyleft: every choice joined by `OR`
 * holds a copyleft licence. `MIT OR GPL-3.0` does not, since MIT may be chosen; `MIT AND
 * LGPL-2.1` does.
 */
export function isCopyleft(expression) {
    // A licence named in words, such as `GNU General Public License`, is one term.
    if (!/\s(?:OR|AND)\s/i.test(expression)) {
        return COPYLEFT.test(expression);
    }
    const tokens = tokensOf(expression);
    const position = { index: 0 };
    return isEveryChoiceCopyleft(tokens, position);
}

/** Reads choices joined by `OR`, from the position on; true when each is copyleft. */
function isEveryChoiceCopyleft(tokens, position) {
    let isEvery = isAnyTermCopyleft(tokens, position);
    while (tokens[position.index]?.toUpperCase() === 'OR') {
        position.index += 1;
        const isNext = isAnyTermCopyleft(tokens, position);
        isEvery = isEvery && isNext;
    }
    return isEvery;
}

/** Reads terms joined by `AND`, from the position on; true when any is copyleft. */
function isAnyTermCopyleft(tokens, position) {
    let isAny = isTermCopyleft(tokens, position);
    while (tokens[position.index]?.toUpperCase() === 'AND') {
        position.index += 1;
        const isNext = isTermCopyleft(tokens, position);
        isAny = isAny || isNext;
    }
    return isAny;
}

/** Reads one licence ID, with any `WITH` exception, or a bracketed expression. */
function isTermCopyleft(tokens, position) {
    const token = tokens[position.index] ?? '';
    position.index += 1;
    if (token === '(') {
        const isInner = isEveryChoiceCopyleft(tokens, position);
        position.index += 1;
        return isInner;
    }
    if (tokens[position.index]?.toUpperCase() === 'WITH') {
        position.index += 2;
    }
    return COPYLEFT.test(token);
}

/**
 * A package's licence expression from its package.json, or undefined when it names none. The old
 * `licenses` list, and a `{ type }` object, are read as a choice of the licences they name.
 */
export function licenceOf(manifest) {
    const declared = manifest.license ?? manifest.licenses;
    if (typeof declared === 'string') {
        return declared;
    }
    const list = Array.isArray(declared) ? declared : [declared];
    const types = list.map((entry) => entry?.type).filter((type) => typeof type === 'string');
    return types.length > 0 ? types.join(' OR ') : undefined;
}

/**
 * What a list of installed packages holds: the copyleft packages not excepted, those excepted,
 * and those that name no licence. An exception matches a package's name and licence, so a new
 * licence needs a new review.
 */
export function auditPackages(packages, exceptions) {
    const isExcepted = (found) =>
        exceptions.some(
            (exception) => exception.package === found.name && exception.licence === found.licence,
        );
    const copyleft = packages.filter(
        (found) => found.licence !== undefined && isCopyleft(found.licence),
    );
    return {
        copyleft: copyleft.filter((found) => !isExcepted(found)),
        excepted: copyleft.filter(isExcepted),
        unknown: packages.filter((found) => found.licence === undefined),
    };
}

/** The licence a bundled font's licence text names, or `unknown`. */
export const fontLicenceOf = (text) =>
    /SIL OPEN FONT LICENSE,? Version 1\.1/i.test(text) ? 'OFL-1.1' : 'unknown';

/** The folders in a folder, leaving out hidden ones such as `.bin` and `.cache`. */
function foldersIn(parent) {
    if (!existsSync(parent)) {
        return [];
    }
    return readdirSync(parent, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
        .map((entry) => join(parent, entry.name));
}

/** Each package folder in a node_modules folder, with the packages nested inside each. */
function packageFolders(modules) {
    const folders = foldersIn(modules).flatMap((folder) =>
        basename(folder).startsWith('@') ? foldersIn(folder) : [folder],
    );
    return folders.flatMap((folder) => {
        const nested = join(folder, MODULES);
        const nestedFolders = packageFolders(nested);
        return [folder, ...nestedFolders];
    });
}

/** Each installed package: its name, version, licence, and whether only development needs it. */
function installedPackages() {
    const lockfileText = existsSync(HIDDEN_LOCKFILE)
        ? readFileSync(HIDDEN_LOCKFILE, 'utf8')
        : '{}';
    const locked = JSON.parse(lockfileText).packages ?? {};
    const folders = packageFolders(MODULES).filter((folder) => {
        const manifestFile = join(folder, 'package.json');
        return existsSync(manifestFile);
    });
    return folders.map((folder) => {
        const manifestFile = join(folder, 'package.json');
        const manifestText = readFileSync(manifestFile, 'utf8');
        const manifest = JSON.parse(manifestText);
        const path = relative('.', folder).split(sep).join('/');
        return {
            name: manifest.name ?? path,
            version: manifest.version ?? '?',
            licence: licenceOf(manifest),
            isDevelopment: locked[path]?.dev === true,
            path,
        };
    });
}

/** Each font folder in public/fonts with the licence its licence file names. */
function bundledFonts() {
    if (!existsSync(FONTS)) {
        return [];
    }
    const folders = readdirSync(FONTS, { withFileTypes: true }).filter((entry) =>
        entry.isDirectory(),
    );
    return folders.map((entry) => {
        const folder = `${FONTS}/${entry.name}`;
        const licenceFile = readdirSync(folder).find((file) => FONT_LICENCE_FILE.test(file));
        const text =
            licenceFile === undefined ? '' : readFileSync(`${folder}/${licenceFile}`, 'utf8');
        return { folder, licenceFile, licence: fontLicenceOf(text) };
    });
}

const describePackage = (found) =>
    `${found.name}@${found.version} (${found.licence ?? 'no licence'}), ` +
    `${found.isDevelopment ? 'development' : 'production'}, at ${found.path}`;

function main() {
    const packages = installedPackages();
    const exceptionsText = readFileSync(EXCEPTIONS_FILE, 'utf8');
    const { exceptions } = JSON.parse(exceptionsText);
    const { copyleft, excepted, unknown } = auditPackages(packages, exceptions);
    const fonts = bundledFonts();
    const unlicensedFonts = fonts.filter((font) => font.licence === 'unknown');
    const development = packages.filter((found) => found.isDevelopment).length;

    for (const found of copyleft) {
        console.error(`Copyleft: ${describePackage(found)}`);
    }
    for (const found of excepted) {
        console.log(`Copyleft, excepted in ${EXCEPTIONS_FILE}: ${describePackage(found)}`);
    }
    for (const found of unknown) {
        console.log(`No licence named, review by hand: ${describePackage(found)}`);
    }
    for (const font of fonts) {
        const source = font.licenceFile === undefined ? 'no licence file' : font.licenceFile;
        console.log(
            `Bundled font, not an npm package: ${font.folder}, ${font.licence} (${source})`,
        );
    }
    console.log(
        `Licences: ${packages.length} packages (${packages.length - development} production, ` +
            `${development} development), ${copyleft.length} copyleft, ` +
            `${excepted.length} excepted, ${unknown.length} naming no licence.`,
    );
    process.exitCode = copyleft.length > 0 || unlicensedFonts.length > 0 ? 1 : 0;
}

if (import.meta.main) {
    main();
}
