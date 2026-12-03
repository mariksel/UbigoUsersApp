import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vitest/config';

/**
 * Only the UI's files go through the Angular compiler. The core, Infrastructure and the
 * composition root have no Angular decorators, and Vite compiles them as it does in the core
 * project, so the two projects' coverage of the same file lines up when merged. Vite's module IDs
 * use forward slashes on every system.
 */
const UI_FILE = /\/src\/ui\//;
const isUiFile = (_code: string, id: string): boolean => UI_FILE.test(id);

export default defineConfig({
    test: {
        coverage: {
            provider: 'v8',
            include: ['src/**/*.ts'],
            exclude: [
                'src/**/*.spec.ts',
                'src/**/*.testing.ts',
                'src/ui/test-setup.ts',
                'src/composition/main.ts',
            ],
            reporter: ['text-summary', 'html'],
            thresholds: { lines: 95, branches: 90, functions: 90 },
        },
        projects: [
            {
                test: {
                    name: 'core',
                    environment: 'node',
                    include: [
                        'src/{domain,application-core,application,infrastructure}/**/*.spec.ts',
                    ],
                },
            },
            {
                plugins: [angular({ tsconfig: 'tsconfig.spec.json', transformFilter: isUiFile })],
                oxc: { exclude: [UI_FILE] },
                test: {
                    name: 'ui',
                    environment: 'jsdom',
                    include: ['src/{ui,composition}/**/*.spec.ts'],
                    setupFiles: ['src/ui/test-setup.ts'],
                },
            },
            {
                test: {
                    name: 'tools',
                    environment: 'node',
                    include: ['scripts/**/*.spec.mjs'],
                },
            },
        ],
    },
});
