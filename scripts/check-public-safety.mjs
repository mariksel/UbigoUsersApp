// Fails when the repository holds what a public repository must not (FND-94 in
// docs/design/decisions/project-foundation.md, and docs/design/governance/document-governance.md):
// - text that looks private, in a file git would publish: an email address, a local path, a file
//   URL, or a secret. It finds patterns only, so it is not enough on its own;
// - a `.env` file anywhere in the working folder, ignored by git or not, outside node_modules;
// - an agent, skill or workflow file that git tracks: AGENTS.md, GEMINI.md, .cursorrules, any
//   SKILL.md, or a file in .claude/, .cursor/ or .github/workflows/. CLAUDE.md stays (answering
//   U124 and U231). Files git does not track, such as a local tool folder it ignores, do not
//   count.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PATTERNS = [
    ['email address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/],
    ['Windows drive path', /\b[A-Za-z]:[\\/][A-Za-z0-9._-]/],
    ['home folder path', /\/(?:Users|home)\/[A-Za-z0-9._-]+/],
    ['file URL', /file:\/\//i],
    ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
    ['access token', /\b(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36,}|sk-[A-Za-z0-9_-]{20,})\b/],
    [
        'secret',
        /\b(?:password|passwd|secret|api[_-]?key|access[_-]?token)\b["']?\s*[:=]\s*["'][^"'\s]{8,}["']/i,
    ],
];

/** A `.env` file's name: `.env`, or `.env.` and more, such as `.env.local`. */
const ENV_FILE = /^\.env(?:\..*)?$/i;
/** Folders the `.env` search does not enter: installed packages, and git's own store. */
const SKIPPED_FOLDERS = new Set(['node_modules', '.git']);
/** Agent instruction and skill files, by name, in any folder. */
const AGENT_FILE = /(?:^|\/)(?:AGENTS\.md|GEMINI\.md|\.cursorrules|SKILL\.md)$/i;
/** Agent and workflow folders, at any depth. */
const AGENT_FOLDER = /(?:^|\/)(?:\.claude|\.cursor|\.github\/workflows)\//i;

/** Each line that looks private. The matched text is left out, so a report never repeats it. */
export function findPrivateText(text) {
    return text.split('\n').flatMap((line, index) =>
        PATTERNS.filter(([, pattern]) => pattern.test(line)).map(([kind]) => ({
            line: index + 1,
            kind,
        })),
    );
}

/** Whether a file's name makes it a `.env` file. */
export const isEnvFile = (name) => ENV_FILE.test(name);

/** Whether a path, relative to the repository and with `/` separators, is an agent file. */
export const isAgentFile = (path) => AGENT_FILE.test(path) || AGENT_FOLDER.test(path);

/**
 * Each `.env` file under a folder, as a path relative to it with `/` separators. It does not enter
 * node_modules or `.git`, nor follow links, so a linked node_modules is not entered either.
 */
export function findEnvFiles(root, folder = '') {
    const here = join(root, folder);
    const entries = readdirSync(here, { withFileTypes: true });
    return entries.flatMap((entry) => {
        const path = folder === '' ? entry.name : `${folder}/${entry.name}`;
        if (entry.isDirectory()) {
            return SKIPPED_FOLDERS.has(entry.name) ? [] : findEnvFiles(root, path);
        }
        return isEnvFile(entry.name) ? [path] : [];
    });
}

/** The files git lists with these options, leaving out those moved or deleted on disk. */
function gitFiles(options) {
    const listed = execFileSync('git', ['ls-files', ...options, '-z'], { encoding: 'utf8' });
    // Git still lists a tracked file that has been moved or deleted but not committed.
    return listed.split('\0').filter((file) => file && existsSync(file));
}

function main() {
    const files = gitFiles(['--cached', '--others', '--exclude-standard']);
    const findings = files.flatMap((file) => {
        const text = readFileSync(file, 'utf8');
        return text.includes('\0')
            ? []
            : findPrivateText(text).map((found) => ({ file, ...found }));
    });
    const envFiles = findEnvFiles('.');
    const trackedFiles = gitFiles(['--cached']);
    const agentFiles = trackedFiles.filter(isAgentFile);

    for (const { file, line, kind } of findings) {
        console.error(`${file}:${line}: ${kind}`);
    }
    for (const file of envFiles) {
        console.error(`${file}: a .env file; the repository holds none, ignored or not`);
    }
    for (const file of agentFiles) {
        console.error(`${file}: an agent, skill or workflow file, tracked by git`);
    }
    console.log(
        `Public safety: ${files.length} files, ${findings.length} findings (patterns only); ` +
            `${envFiles.length} .env files; ${trackedFiles.length} tracked files, ` +
            `${agentFiles.length} agent, skill or workflow files.`,
    );
    const failures = findings.length + envFiles.length + agentFiles.length;
    process.exitCode = failures > 0 ? 1 : 0;
}

if (import.meta.main) {
    main();
}
