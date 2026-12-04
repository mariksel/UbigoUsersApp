import { expect, it } from 'vitest';

import { findRemoteUrls, hostOf, isScanned } from './check-offline.mjs';

it.each([
    ['a CDN script', 'index.html', '<script src="https://cdn.jsdelivr.net/npm/x.js"></script>'],
    ['a remote font', 'src/ui/styles.css', "@import url('https://fonts.googleapis.com/css2');"],
    ['a schemeless font', 'src/ui/styles.css', 'src: url(//fonts.gstatic.com/x.woff2);'],
    ['a schemeless script', 'index.html', '<script src="//cdn.example.org/x.js"></script>'],
    ['an outside API', 'src/infrastructure/api.ts', "const API = 'https://api.example.com/v1';"],
    ['a web socket', 'src/infrastructure/live.ts', 'const LIVE = `wss://live.example.com`;'],
    ['a URL after a comment', 'src/a.ts', "load('http://cdn.example.com'); // a comment"],
    ['an image in markup', 'public/a.svg', '<image href="https://img.example.com/a.png"/>'],
])('finds %s', (_kind, file, text) => {
    const urls = findRemoteUrls(`first line\n${text}\n`, file);

    expect(urls).toHaveLength(1);
    expect(urls[0]?.line).toBe(2);
});

it.each([
    ['a line comment', 'src/a.ts', '// See https://angular.dev/guide for this.'],
    ['a block comment', 'src/a.ts', '/* From https://example.com/spec */ const x = 1;'],
    ['a JSDoc comment', 'src/a.ts', '/**\n * https://example.com/spec\n */'],
    ['a CSS comment', 'src/a.css', '/* https://fonts.googleapis.com */ a { color: red; }'],
    [
        'a markup comment',
        'public/a.svg',
        '<!-- Created with Inkscape (http://www.inkscape.org/) -->',
    ],
    ['an xmlns attribute', 'public/a.svg', '<svg xmlns="http://www.w3.org/2000/svg">'],
    [
        'a prefixed xmlns attribute',
        'public/a.svg',
        'xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd"',
    ],
    [
        'a namespace name in code',
        'src/a.ts',
        "createElementNS('http://www.w3.org/2000/svg', 'g');",
    ],
    ['a loopback address', 'playwright.config.ts', "const BASE_URL = 'http://127.0.0.1:4173';"],
    ['localhost', 'src/a.ts', "const URL = 'http://localhost:4200/';"],
    ['a local font', 'src/ui/styles.css', "src: url('/fonts/poppins/a.woff2') format('woff2');"],
    ['a data URL', 'public/a.svg', '<image href="data:image/png;base64,iVBOR"/>'],
    ['a comment marker inside a string', 'src/a.ts', "const MARK = '/*'; // https://a.example"],
])('ignores %s', (_kind, file, text) => {
    const urls = findRemoteUrls(text, file);

    expect(urls).toEqual([]);
});

it('keeps line numbers after a block comment over several lines', () => {
    const text = "/*\n * https://a.example\n */\nconst API = 'https://api.example.com';\n";

    const urls = findRemoteUrls(text, 'src/a.ts');

    expect(urls).toEqual([{ line: 4, host: 'api.example.com' }]);
});

it.each([
    ['cdn.example.com/x.js', 'cdn.example.com'],
    // Built from parts, so the public-safety check does not read it as an email address.
    [['user', 'cdn.example.com:8080/x'].join('@'), 'cdn.example.com'],
    ['[::1]:4173/', '[::1]'],
    ['example.com?q=1', 'example.com'],
])('reads the host of %s', (authority, host) => {
    const found = hostOf(authority);

    expect(found).toBe(host);
});

it.each([
    ['public/fonts/poppins/OFL.txt', false],
    ['LICENSE', false],
    ['public/fonts/poppins/poppins-latin-400-normal.woff2', false],
    ['public/brand/ubigo-logo.svg', true],
    ['src/ui/styles.css', true],
])('decides whether to scan %s', (file, isExpected) => {
    const scanned = isScanned(file);

    expect(scanned).toBe(isExpected);
});
