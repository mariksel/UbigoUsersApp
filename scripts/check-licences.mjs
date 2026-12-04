// Fails when an installed package, for production or development, is under a copyleft licence:
// GPL, LGPL, AGPL, EPL, EUPL, CDDL, CC-BY-SA or SSPL, or names no licence. The file-level MPL is
// allowed. The repository is public under the MIT licence and holds no copyleft (FND-94 and
// FND-95 in docs/design/decisions/project-foundation.md).
// It reads each package's own package.json in node_modules. A reviewed exception is listed, with
// its reason, in scripts/licence-exceptions.json. The fonts, images and icons the repository ships
// are not npm packages: scripts/asset-licences.json lists each with its licence, and the audit
// fails on one it does not list. The Poppins font's SIL Open Font License is acceptable, as it
// binds only changes to the font itself (FND-100, answering U231).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';

const MODULES = 'node_modules';
const HIDDEN_LOCKFILE = 'node_modules/.package-lock.json';
const EXCEPTIONS_FILE = 'scripts/licence-exceptions.json';
const ASSETS_FILE = 'scripts/asset-licences.json';
/** A font, image, icon, sound or video file, by its extension. */
const ASSET_FILE =
    /\.(?:svg|png|jpe?g|gif|webp|avif|ico|bmp|woff2?|ttf|otf|eot|mp3|wav|ogg|mp4|webm)$/i;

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
 * What a list of installed packages holds: the copyleft packages not excepted, those that name no
 * licence and are not excepted, and those excepted. An exception matches a package's name and
 * licence, so a new licence needs a new review; one that names no licence matches a package that
 * names none.
 */
export function auditPackages(packages, exceptions) {
    const isExcepted = (found) =>
        exceptions.some(
            (exception) => exception.package === found.name && exception.licence === found.licence,
        );
    const copyleft = packages.filter(
        (found) => found.licence !== undefined && isCopyleft(found.licence),
    );
    const unknown = packages.filter((found) => found.licence === undefined);
    return {
        copyleft: copyleft.filter((found) => !isExcepted(found)),
        excepted: [...copyleft, ...unknown].filter(isExcepted),
        unknown: unknown.filter((found) => !isExcepted(found)),
    };
}

/** The licence a bundled font's licence text names, or `unknown`. */
export const fontLicenceOf = (text) =>
    /SIL OPEN FONT LICENSE,? Version 1\.1/i.test(text) ? 'OFL-1.1' : 'unknown';

/** Whether a file is a font, image, icon, sound or video. */
export const isAssetFile = (file) => ASSET_FILE.test(file);

/** Whether an asset entry covers a file: a folder entry, ending in `/`, covers what is inside. */
const covers = (asset, file) =>
    asset.path.endsWith('/') ? file.startsWith(asset.path) : file === asset.path;

/**
 * What the asset list says of the repository's files: the asset files no entry covers, the entries
 * under a copyleft licence, and the entries that cover no file at all, so the list stays true.
 */
export function auditAssets(files, assets) {
    return {
        unlisted: files.filter(
            (file) => isAssetFile(file) && !assets.some((asset) => covers(asset, file)),
        ),
        copyleft: assets.filter((asset) => isCopyleft(asset.licence)),
        unused: assets.filter((asset) => !files.some((file) => covers(asset, file))),
    };
}

/** How many of the files an asset entry covers. */
export const coveredCount = (asset, files) => files.filter((file) => covers(asset, file)).length;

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

/** Each file git would publish, leaving out those moved or deleted on disk. */
function publishedFiles() {
    const listed = execFileSync(
        'git',
        ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
        { encoding: 'utf8' },
    );
    return listed.split('\0').filter((file) => file && existsSync(file));
}

/** The entries whose licence file is missing or does not hold the licence the entry names. */
function wrongLicenceFiles(assets) {
    return assets.filter((asset) => {
        if (asset.licenceFile === undefined) {
            return false;
        }
        if (!existsSync(asset.licenceFile)) {
            return true;
        }
        const text = readFileSync(asset.licenceFile, 'utf8');
        return fontLicenceOf(text) !== asset.licence;
    });
}

/** Reports the shipped assets, and returns how many problems their list has. */
function reportAssets() {
    const files = publishedFiles();
    const assetsText = readFileSync(ASSETS_FILE, 'utf8');
    const { assets } = JSON.parse(assetsText);
    const { unlisted, copyleft, unused } = auditAssets(files, assets);
    const wrongFiles = wrongLicenceFiles(assets);

    for (const asset of assets) {
        const licenceFile =
            asset.licenceFile === undefined ? '' : `, text in ${asset.licenceFile}`;
        const count = coveredCount(asset, files);
        console.log(
            `Asset, not an npm package: ${asset.path} (${count} files), ` +
                `${asset.licence}${licenceFile}: ${asset.source}`,
        );
    }
    for (const file of unlisted) {
        console.error(`Asset not in ${ASSETS_FILE}: ${file}`);
    }
    for (const asset of copyleft) {
        console.error(`Copyleft asset: ${asset.path} (${asset.licence})`);
    }
    for (const asset of unused) {
        console.error(`Entry in ${ASSETS_FILE} that covers no file: ${asset.path}`);
    }
    for (const asset of wrongFiles) {
        console.error(`Licence file missing or not ${asset.licence}: ${asset.licenceFile}`);
    }
    const assetFiles = files.filter(isAssetFile).length;
    console.log(`Assets: ${assets.length} entries covering ${assetFiles} asset files.`);
    return unlisted.length + copyleft.length + unused.length + wrongFiles.length;
}

const describePackage = (found) =>
    `${found.name}@${found.version} (${found.licence ?? 'no licence'}), ` +
    `${found.isDevelopment ? 'development' : 'production'}, at ${found.path}`;

function main() {
    const packages = installedPackages();
    const exceptionsText = readFileSync(EXCEPTIONS_FILE, 'utf8');
    const { exceptions } = JSON.parse(exceptionsText);
    const { copyleft, excepted, unknown } = auditPackages(packages, exceptions);
    const development = packages.filter((found) => found.isDevelopment).length;

    for (const found of copyleft) {
        console.error(`Copyleft: ${describePackage(found)}`);
    }
    for (const found of excepted) {
        console.log(`Excepted in ${EXCEPTIONS_FILE}: ${describePackage(found)}`);
    }
    for (const found of unknown) {
        console.error(`No licence named: ${describePackage(found)}`);
    }
    console.log(
        `Licences: ${packages.length} packages (${packages.length - development} production, ` +
            `${development} development), ${copyleft.length} copyleft, ` +
            `${excepted.length} excepted, ${unknown.length} naming no licence.`,
    );
    const assetProblems = reportAssets();
    const problems = copyleft.length + unknown.length + assetProblems;
    process.exitCode = problems > 0 ? 1 : 0;
}

if (import.meta.main) {
    main();
}
