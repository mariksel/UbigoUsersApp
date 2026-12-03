import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

// The pure core takes time and randomness only through System's Clock, Scheduler and RandomSource
// ports, and knows nothing of the browser or Angular (docs/design/architecture/layers.md). The
// core's type check has no browser types, and the architecture check refuses Angular imports;
// this spec also catches what both miss: the time and randomness built into JavaScript itself.
const CORE = ['src/domain', 'src/application-core', 'src/application'];

/** Names that read the time, wait on a timer, or make randomness outside the ports. */
const TIME_AND_RANDOMNESS = new Set([
    'Date',
    'crypto',
    'performance',
    'setTimeout',
    'setInterval',
    'setImmediate',
    'requestAnimationFrame',
    'requestIdleCallback',
    'queueMicrotask',
]);

/** Browser globals, which the core reaches only through ports that Infrastructure implements. */
const BROWSER = new Set([
    'window',
    'document',
    'navigator',
    'globalThis',
    'localStorage',
    'sessionStorage',
    'indexedDB',
    'fetch',
    'XMLHttpRequest',
    'WebSocket',
    'FileReader',
]);

/** Packages of a framework or the device, which the core never imports. */
const FRAMEWORKS = /^@(angular|capacitor|capacitor-community)\//;

/** Whether an identifier is a name being declared or a member's name, not a use of a global. */
function isNameOnly(node) {
    const parent = node.parent;
    if (ts.isPropertyAccessExpression(parent) || ts.isQualifiedName(parent)) {
        return parent.name === node || parent.right === node;
    }
    return parent.name === node && !ts.isShorthandPropertyAssignment(parent);
}

const isMathRandom = (node) =>
    ts.isPropertyAccessExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === 'Math' &&
    node.name.text === 'random';

/** The module a node imports, for an import, an export from, or a dynamic import. */
function importedModule(node) {
    if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier !== undefined &&
        ts.isStringLiteral(node.moduleSpecifier)
    ) {
        return node.moduleSpecifier.text;
    }
    const isDynamicImport =
        ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword;
    const [first] = isDynamicImport ? node.arguments : [];
    return first !== undefined && ts.isStringLiteral(first) ? first.text : undefined;
}

/** What is wrong with one node, or undefined when it is pure. */
function impurityOf(node) {
    if (isMathRandom(node)) {
        return 'Math.random';
    }
    const imported = importedModule(node);
    if (imported !== undefined && FRAMEWORKS.test(imported)) {
        return `import of ${imported}`;
    }
    const isGlobalUse = ts.isIdentifier(node) && !isNameOnly(node);
    const isForbidden =
        isGlobalUse && (TIME_AND_RANDOMNESS.has(node.text) || BROWSER.has(node.text));
    return isForbidden ? node.text : undefined;
}

/** Every use of time, randomness, the browser or a framework in TypeScript source. */
function findImpurities(text) {
    const source = ts.createSourceFile('core.ts', text, ts.ScriptTarget.ES2024, true);
    const found = [];
    const visit = (node) => {
        const impurity = impurityOf(node);
        if (impurity !== undefined) {
            found.push(impurity);
        }
        ts.forEachChild(node, visit);
    };
    visit(source);
    return found;
}

function sources(folder) {
    return readdirSync(folder, { withFileTypes: true, recursive: true })
        .filter(
            (entry) =>
                entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts'),
        )
        .map((entry) => join(entry.parentPath, entry.name));
}

describe('the core takes time and randomness only through ports, and is framework-free', () => {
    const files = CORE.flatMap(sources);

    it('finds the core', () => {
        expect(files.length).toBeGreaterThan(0);
    });

    it.each(files)('%s', (file) => {
        const text = readFileSync(file, 'utf8');

        const impurities = findImpurities(text);

        expect(impurities).toEqual([]);
    });

    it.each([
        ['Math.random()', 'Math.random'],
        ['const pick = Math . random;', 'Math.random'],
        ['const now = Date.now();', 'Date'],
        ['const now = new Date();', 'Date'],
        ['function at(moment: Date): void {}', 'Date'],
        ['crypto.getRandomValues(bytes);', 'crypto'],
        ['const id = crypto.randomUUID();', 'crypto'],
        ['const started = performance.now();', 'performance'],
        ['setTimeout(wake, 1000);', 'setTimeout'],
        ['setInterval(tick, 1000);', 'setInterval'],
        ['queueMicrotask(wake);', 'queueMicrotask'],
        ['const width = window.innerWidth;', 'window'],
        ['document.title = "Ubigo";', 'document'],
        ['const language = navigator.language;', 'navigator'],
        ['localStorage.setItem("key", "value");', 'localStorage'],
        ['const request = indexedDB.open("fake-backend");', 'indexedDB'],
        ['const response = await fetch(url);', 'fetch'],
        ['const scope = globalThis;', 'globalThis'],
        ["import { signal } from '@angular/core';", 'import of @angular/core'],
        ["import type { Signal } from '@angular/core';", 'import of @angular/core'],
        ["export { inject } from '@angular/core';", 'import of @angular/core'],
        [
            "const plugin = await import('@capacitor/geolocation');",
            'import of @capacitor/geolocation',
        ],
    ])('catches %s', (text, expected) => {
        const impurities = findImpurities(text);

        expect(impurities).toEqual([expected]);
    });

    it.each([
        '// Date, Math.random and window, in a comment',
        'const text = "Date.now() in a string";',
        'const message = `A ${kind} must be whole, not ${value}.`;',
        'const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Tirane" });',
        'const position = address.location;',
        'const order = { document: receipt, fetch: true };',
        'interface IReceipt { readonly document: string; }',
        'const draw = random.nextFraction();',
        'const scale = Math.floor(fraction * limit);',
        "import { List } from 'immutable';",
        "import type { Instant } from '../time/instant';",
    ])('allows %s', (text) => {
        const impurities = findImpurities(text);

        expect(impurities).toEqual([]);
    });
});
