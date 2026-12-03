import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { TextField } from './text-field';

async function render(inputs: Record<string, unknown>): Promise<ComponentFixture<TextField>> {
    const fixture = TestBed.createComponent(TextField);
    fixture.componentRef.setInput('label', 'Apartment, floor');
    Object.entries(inputs).forEach(([name, value]) => {
        fixture.componentRef.setInput(name, value);
    });
    await fixture.whenStable();
    return fixture;
}

const elementOf = (fixture: ComponentFixture<TextField>): HTMLElement =>
    fixture.nativeElement as HTMLElement;

describe('a text field', () => {
    it('is labelled', async () => {
        const fixture = await render({});

        const input = elementOf(fixture).querySelector('input')!;
        const label = elementOf(fixture).querySelector('label')!;
        expect(label.htmlFor).toBe(input.id);
        expect(label.textContent).toBe('Apartment, floor');
    });

    it('shows its value and placeholder', async () => {
        const fixture = await render({ value: 'Apartment 5', placeholder: 'e.g. Apartment 5' });

        const input = elementOf(fixture).querySelector('input')!;
        expect(input.value).toBe('Apartment 5');
        expect(input.placeholder).toBe('e.g. Apartment 5');
    });

    it('describes the field with its help', async () => {
        const fixture = await render({ help: 'Optional.' });

        const input = elementOf(fixture).querySelector('input')!;
        const note = elementOf(fixture).querySelector(
            `#${input.getAttribute('aria-describedby')!}`,
        );
        expect(note?.textContent).toBe('Optional.');
        const ariaInvalid = input.getAttribute('aria-invalid');
        expect(ariaInvalid).toBe('false');
    });

    it('shows an error instead of the help, and marks the field invalid', async () => {
        const fixture = await render({ help: 'Optional.', error: 'Too long.' });

        const input = elementOf(fixture).querySelector('input')!;
        const ariaInvalid = input.getAttribute('aria-invalid');
        expect(ariaInvalid).toBe('true');
        expect(elementOf(fixture).querySelector('.field-error')?.textContent).toBe('Too long.');
        const fieldHelp = elementOf(fixture).querySelector('.field-help');
        expect(fieldHelp).toBeNull();
    });

    it('is not described when it has no note', async () => {
        const fixture = await render({});

        const input = elementOf(fixture).querySelector('input')!;
        const isDescribed = input.hasAttribute('aria-describedby');
        expect(isDescribed).toBe(false);
    });

    it('reports what is typed', async () => {
        const fixture = await render({});
        const typed: string[] = [];
        fixture.componentInstance.valueChange.subscribe((value) => typed.push(value));
        const input = elementOf(fixture).querySelector('input')!;

        input.value = 'Floor 2';
        const typing = new Event('input');
        input.dispatchEvent(typing);

        expect(typed).toEqual(['Floor 2']);
    });

    it('can take several lines', async () => {
        const fixture = await render({ isMultiline: true });
        const typed: string[] = [];
        fixture.componentInstance.valueChange.subscribe((value) => typed.push(value));
        const textarea = elementOf(fixture).querySelector('textarea')!;

        textarea.value = 'Ring twice';
        const typing = new Event('input');
        textarea.dispatchEvent(typing);

        expect(typed).toEqual(['Ring twice']);
    });
});
