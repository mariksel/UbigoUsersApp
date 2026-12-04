import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, expect, it } from 'vitest';

import { findEnvFiles, findPrivateText, isAgentFile, isEnvFile } from './check-public-safety.mjs';

// Built from parts, so this file does not trip the check it tests.
const samples = [
    ['email address', ['someone', 'example.com'].join('@')],
    ['Windows drive path', ['D:', 'work', 'project'].join('\\')],
    ['Windows drive path', ['D:', 'work', 'project'].join('/')],
    ['home folder path', ['', 'Users', 'someone'].join('/')],
    ['home folder path', ['', 'home', 'someone'].join('/')],
    ['file URL', ['file:', '', 'server'].join('/')],
    ['private key', ['-----BEGIN RSA PRIVATE', 'KEY-----'].join(' ')],
    ['access token', ['AKIA', 'ABCDEFGHIJKLMNOP'].join('')],
    ['access token', ['ghp', 'a'.repeat(36)].join('_')],
    ['access token', ['sk', 'abcdefghij0123456789xyz'].join('-')],
    ['secret', ['password', '"hunter2hunter2"'].join(' = ')],
    ['secret', ['apiKey', "'0123456789abcdef'"].join(': ')],
];

it.each(samples)('finds a %s', (kind, text) => {
    const privateText = findPrivateText(`first line\n${text}\n`);
    expect(privateText).toEqual([{ line: 2, kind }]);
});

it.each([
    'https://example.com/path',
    '@angular/core',
    'import x from "node:fs";',
    '**Major:** a change to the flow',
    'src/ui/shell/app.ts',
    'The SMS code is the secret the customer types.',
    "const password = '';",
    'a password field with a 48 px touch target',
])('ignores %s', (text) => {
    const privateText = findPrivateText(text);
    expect(privateText).toEqual([]);
});

it.each(['.env', '.env.local', '.env.production', '.env.example', '.ENV'])(
    'takes %s for a .env file',
    (name) => {
        const isFound = isEnvFile(name);

        expect(isFound).toBe(true);
    },
);

it.each(['env', '.envrc', 'env.ts', '.environment', 'dotenv.md', 'my.env'])(
    'does not take %s for a .env file',
    (name) => {
        const isFound = isEnvFile(name);

        expect(isFound).toBe(false);
    },
);

it.each([
    'AGENTS.md',
    'docs/AGENTS.md',
    'GEMINI.md',
    '.cursorrules',
    'SKILL.md',
    'tools/review/SKILL.md',
    'skills/review/skill.md',
    'CLAUDE.md',
    'docs/CLAUDE.md',
    '.claude/settings.json',
    '.claude/skills/review/notes.md',
    'src/.claude/commands.md',
    '.cursor/rules/style.mdc',
    '.github/workflows/check.yml',
])('takes %s for an agent, skill or workflow file', (path) => {
    const isFound = isAgentFile(path);

    expect(isFound).toBe(true);
});

it.each([
    'README.md',
    'docs/design/README.md',
    'src/ui/agents.ts',
    'docs/skills.md',
    '.github/CODEOWNERS',
    'claude/notes.md',
    'my.cursorrules.md',
])('lets %s through', (path) => {
    const isFound = isAgentFile(path);

    expect(isFound).toBe(false);
});

let root = '';

/** Writes an empty file in the test folder, making its folders. */
function touch(path) {
    const file = join(root, path);
    const folder = join(file, '..');
    mkdirSync(folder, { recursive: true });
    writeFileSync(file, '');
}

beforeEach(() => {
    const temporary = tmpdir();
    const prefix = join(temporary, 'public-safety-');
    root = mkdtempSync(prefix);
});

afterEach(() => {
    rmSync(root, { recursive: true, force: true });
});

it('finds .env files at any depth, outside node_modules and .git', () => {
    touch('.env');
    touch('src/config/.env.local');
    touch('reports/.env');
    touch('README.md');
    touch('node_modules/some-package/.env');
    touch('src/node_modules/.vite/.env');
    touch('.git/.env');

    const found = findEnvFiles(root);

    const sorted = found.toSorted();
    expect(sorted).toEqual(['.env', 'reports/.env', 'src/config/.env.local']);
});

it('finds no .env file in a folder without one', () => {
    touch('src/app.ts');

    const found = findEnvFiles(root);

    expect(found).toEqual([]);
});
