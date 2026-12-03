import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Each layer's root holds a folder for each module that has code in that layer, and nothing else
// (docs/design/architecture/layers.md, docs/design/modules/README.md).
const LAYERS = ['domain', 'application-core', 'application', 'infrastructure', 'ui'];
/**
 * What else a layer's root holds. Git keeps a layer with no code yet by a .gitkeep file; UI's
 * root also holds the shell, the bundled assets, the theme's tokens and the test setup
 * (docs/design/ui/README.md, docs/design/architecture/overview.md).
 */
const ALSO_AT_ROOT = {
    domain: ['.gitkeep'],
    'application-core': ['.gitkeep'],
    application: ['.gitkeep'],
    infrastructure: ['.gitkeep'],
    ui: ['.gitkeep', 'shell', 'assets', 'styles.css', 'test-setup.ts'],
};

/** The modules on the module map, as the folder names they have in each layer. */
function moduleFolders() {
    const map = readFileSync('docs/design/modules/README.md', 'utf8').replace(/\r/g, '');
    const section = map.match(/## Modules\n([\s\S]*?)\n## /)?.[1] ?? '';
    return [...section.matchAll(/^- \[([^\]]+)\]\(/gm)].map(([, name]) =>
        name.toLowerCase().replace(/ /g, '-'),
    );
}

const hasCode = (folder) =>
    readdirSync(folder, { recursive: true }).some((entry) => String(entry).endsWith('.ts'));

/** What is wrong with one entry at a layer's root, or undefined when it belongs there. */
function problemWith(layer, entry, modules) {
    const path = join('src', layer, entry.name);
    if (ALSO_AT_ROOT[layer].includes(entry.name)) {
        return undefined;
    }
    if (!entry.isDirectory() || !modules.includes(entry.name)) {
        return `${path} is not a module on the module map`;
    }
    return hasCode(path) ? undefined : `${path} has no code`;
}

/** Every entry at the layers' roots that does not belong there. */
function misplaced(modules) {
    return LAYERS.flatMap((layer) => {
        const root = join('src', layer);
        return readdirSync(root, { withFileTypes: true })
            .map((entry) => problemWith(layer, entry, modules))
            .filter((problem) => problem !== undefined);
    });
}

describe('the layer folders', () => {
    const modules = moduleFolders();

    it('read the module map', () => {
        expect(modules).toContain('system');
        expect(modules.length).toBeGreaterThan(1);
    });

    it.each(LAYERS)('include src/%s', (layer) => {
        const folder = join('src', layer);

        const exists = existsSync(folder);

        expect(exists).toBe(true);
    });

    it('hold only folders of modules that have code there', () => {
        const problems = misplaced(modules);

        expect(problems).toEqual([]);
    });
});
