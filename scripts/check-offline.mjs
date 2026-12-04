// Fails when a file the app or its tests load names a remote URL: a CDN, a remote font, or an
// outside API. The app and every test run offline (FND-94 in
// docs/design/decisions/project-foundation.md). Allowed: loopback addresses, XML namespace names,
// licence texts, and URLs inside comments. It finds patterns only, so it is not enough on its own.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

/** What the check reads: the app's source and static files, its end-to-end tests and configs. */
export const SCANNED = [
    'src',
    'public',
    'e2e',
    'index.html',
    'vite.config.ts',
    'vitest.config.ts',
    'vitest.stryker.config.ts',
    'playwright.config.ts',
];

const BINARY = new Set(['.woff', '.woff2', '.ttf', '.otf', '.png', '.jpg', '.jpeg', '.gif']);
const LICENCE_FILE = /^(?:licen[cs]e|copying|notice|ofl)(?:[.-][\w.-]*)?$/i;
const SCRIPT_FILE = new Set(['.ts', '.mts', '.cts', '.js', '.mjs', '.cjs']);
const STYLE_FILE = new Set(['.css', '.scss']);
const MARKUP_FILE = new Set(['.html', '.svg', '.xml']);

const ABSOLUTE_URL = /\b(?:https?|wss?|ftps?):\/\/([^\s'"`<>()\\]*)/gi;
// A URL with no scheme, which the browser loads over the network: url(//host), src="//host".
const SCHEMELESS_URL =
    /(?:url\(\s*['"]?|\b(?:src|href|srcset|action)\s*=\s*['"]|@import\s+['"])\/\/([^\s'"`<>()\\]*)/gi;
const XMLNS_VALUE = /\bxmlns(?::[\w.-]+)?\s*=\s*["']$/;

/** XML namespace names, which code passes to the DOM, as in `createElementNS`; never fetched. */
export const NAMESPACES = new Set([
    'http://www.w3.org/2000/svg',
    'http://www.w3.org/1999/xlink',
    'http://www.w3.org/1999/xhtml',
    'http://www.w3.org/1998/Math/MathML',
    'http://www.w3.org/XML/1998/namespace',
    'http://www.w3.org/2000/xmlns/',
]);

const LOOPBACK = /^(?:localhost|[\w-]+\.localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[::1\])$/i;

/** The host of a URL's authority, without user, port or path: `cdn.example.com`. */
export function hostOf(authority) {
    const hostAndPort = authority.split(/[/?#]/)[0].split('@').pop();
    return hostAndPort.startsWith('[')
        ? hostAndPort.slice(0, hostAndPort.indexOf(']') + 1)
        : hostAndPort.split(':')[0];
}

/** Replaces each character of a comment with a space, keeping line breaks, so lines count. */
const blank = (text) => text.replace(/[^\n]/g, ' ');

/** A script's text with its comments blanked. Strings and template literals are kept. */
export function blankScriptComments(text) {
    let result = '';
    let index = 0;
    while (index < text.length) {
        const end = endOfToken(text, index);
        const token = text.slice(index, end);
        result += token.startsWith('//') || token.startsWith('/*') ? blank(token) : token;
        index = end;
    }
    return result;
}

/** Where the token starting at `start` ends: a comment, a string, or one other character. */
function endOfToken(text, start) {
    const char = text[start];
    const next = text[start + 1];
    // `https://` in code that is not a string is not a comment's start.
    if (char === '/' && next === '/' && text[start - 1] !== ':') {
        const lineEnd = text.indexOf('\n', start);
        return lineEnd === -1 ? text.length : lineEnd;
    }
    if (char === '/' && next === '*') {
        return endOfComment(text, start + 2);
    }
    if (char === "'" || char === '"' || char === '`') {
        return endOfString(text, start);
    }
    return start + 1;
}

/** The index just past a block comment's end, searching from `from`, or the text's end. */
function endOfComment(text, from) {
    const index = text.indexOf('*/', from);
    return index === -1 ? text.length : index + 2;
}

/**
 * The index just past the string that starts at `start`, skipping escaped characters, or the
 * text's end. A quoted string also ends at a line break; a template literal does not.
 */
function endOfString(text, start) {
    const quote = text[start];
    let index = start + 1;
    while (index < text.length) {
        const char = text[index];
        if (char === '\\') {
            index += 2;
        } else if (char === quote || (quote !== '`' && char === '\n')) {
            return index + 1;
        } else {
            index += 1;
        }
    }
    return text.length;
}

/** A file's text with its comments blanked, by the file's kind. */
export function withoutComments(text, file) {
    const extension = extname(file).toLowerCase();
    if (SCRIPT_FILE.has(extension)) {
        return blankScriptComments(text);
    }
    if (STYLE_FILE.has(extension)) {
        return text.replace(/\/\*[\s\S]*?\*\//g, blank);
    }
    if (MARKUP_FILE.has(extension)) {
        return text.replace(/<!--[\s\S]*?-->/g, blank);
    }
    return text;
}

/** Whether a URL found at `index` of `line` is allowed: a loopback address or a namespace name. */
function isAllowed(line, index, url, host) {
    const before = line.slice(0, index);
    return LOOPBACK.test(host) || NAMESPACES.has(url) || XMLNS_VALUE.test(before);
}

/** Each remote URL a file's text names, outside comments, with its line and host. */
export function findRemoteUrls(text, file) {
    const code = withoutComments(text, file);
    return code.split('\n').flatMap((line, index) =>
        [...line.matchAll(ABSOLUTE_URL), ...line.matchAll(SCHEMELESS_URL)]
            .map((match) => ({ match, host: hostOf(match[1]) }))
            .filter(({ match, host }) => !isAllowed(line, match.index, match[0], host))
            .map(({ host }) => ({ line: index + 1, host })),
    );
}

/** Whether the check reads a file: not a binary file or a licence text. */
export function isScanned(file) {
    const extension = extname(file).toLowerCase();
    const name = basename(file);
    return !BINARY.has(extension) && !LICENCE_FILE.test(name);
}

/** Every file under a path, or the path itself when it is a file. */
function filesUnder(path) {
    if (!statSync(path).isDirectory()) {
        return [path];
    }
    return readdirSync(path, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name));
}

function main() {
    const present = SCANNED.filter((path) => existsSync(path));
    const files = present.flatMap(filesUnder).filter(isScanned);
    const findings = files.flatMap((file) => {
        const text = readFileSync(file, 'utf8');
        return text.includes('\0')
            ? []
            : findRemoteUrls(text, file).map((found) => ({ file, ...found }));
    });

    for (const { file, line, host } of findings) {
        console.error(`${file}:${line}: remote URL to ${host}`);
    }
    console.log(`Offline: ${files.length} files, ${findings.length} remote URLs. Patterns only.`);
    process.exitCode = findings.length > 0 ? 1 : 0;
}

if (import.meta.main) {
    main();
}
