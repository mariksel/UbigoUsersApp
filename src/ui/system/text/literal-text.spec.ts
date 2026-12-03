/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';

import { findLiteralText, inlineTemplates } from './literal-text.testing';

// Every template in the UI, read as text: the separate files and the components' inline ones.
const TEMPLATE_FILES = import.meta.glob<string>('../../**/*.html', {
    query: '?raw',
    import: 'default',
    eager: true,
});
const SOURCES = import.meta.glob<string>(['../../**/*.ts', '!../../**/*.spec.ts'], {
    query: '?raw',
    import: 'default',
    eager: true,
});
const INLINE = Object.entries(SOURCES).flatMap(([file, source]) =>
    inlineTemplates(source).map((template): [string, string] => [file, template]),
);
const TEMPLATES: [string, string][] = [...Object.entries(TEMPLATE_FILES), ...INLINE].map(
    ([file, template]): [string, string] => [file.replace('../../', 'src/ui/'), template],
);

describe('the check for text written into templates', () => {
    it('finds words between tags', () => {
        const found = findLiteralText('<p>Hello <b>there</b></p>');

        expect(found).toEqual(['text: Hello', 'text: there']);
    });

    it('finds words in the attributes people hear or see', () => {
        const found = findLiteralText(
            '<button aria-label="Close" title="Shut it"></button><input placeholder="Name" />',
        );

        expect(found).toEqual(['aria-label: Close', 'title: Shut it', 'placeholder: Name']);
    });

    it('accepts interpolations, bindings and attributes no one reads', () => {
        const found = findLiteralText(
            '<a class="link" [attr.aria-label]="text.label" routerLink="/orders">{{ text.go }}</a>',
        );

        expect(found).toEqual([]);
    });

    it('accepts the control flow and its expressions', () => {
        const template = `
            @let count = items().length;
            @if (view(); as shown) { <p>{{ shown.title }}</p> } @else if (x) { <i></i> }
            @else { <i></i> }
            @for (item of items(); track item.id) { <li>{{ item }}</li> } @empty { <li></li> }
            @switch (name()) { @case ('home') { <path d="M3 10" /> } @default { } }`;

        const found = findLiteralText(template);

        expect(found).toEqual([]);
    });

    it('accepts comments, entities and signs without letters', () => {
        const found = findLiteralText('<!-- A note --><span>&nbsp;·&times;+</span>');

        expect(found).toEqual([]);
    });

    it('reads inline templates from a component', () => {
        const source = "@Component({ template: '<h1>{{ title }}</h1>', styles: '' })";

        const templates = inlineTemplates(source);

        expect(templates).toEqual(['<h1>{{ title }}</h1>']);
    });

    it('finds templates to check', () => {
        expect(TEMPLATES.length).toBeGreaterThan(0);
    });

    it.each(TEMPLATES)('%s reads all its text from the catalogue', (_file, template) => {
        const found = findLiteralText(template);

        expect(found).toEqual([]);
    });
});
