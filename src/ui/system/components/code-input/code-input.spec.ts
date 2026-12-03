import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { CodeInput } from './code-input';

async function render(inputs: Record<string, unknown>): Promise<ComponentFixture<CodeInput>> {
    const fixture = TestBed.createComponent(CodeInput);
    fixture.componentRef.setInput('label', 'SMS code');
    Object.entries(inputs).forEach(([name, value]) => {
        fixture.componentRef.setInput(name, value);
    });
    await fixture.whenStable();
    return fixture;
}

const elementOf = (fixture: ComponentFixture<CodeInput>): HTMLElement =>
    fixture.nativeElement as HTMLElement;

describe('the SMS-code input', () => {
    it('shows six boxes with the digits typed', async () => {
        const fixture = await render({ code: '482' });

        const boxes = [...elementOf(fixture).querySelectorAll('.box')].map((box) =>
            box.textContent.trim(),
        );
        expect(boxes).toEqual(['4', '8', '2', '', '', '']);
    });

    it('is one labelled field for the code the SMS fills in', async () => {
        const fixture = await render({});

        const input = elementOf(fixture).querySelector('input')!;
        const label = elementOf(fixture).querySelector('label')!;
        expect(label.htmlFor).toBe(input.id);
        expect(input.autocomplete).toBe('one-time-code');
        expect(input.maxLength).toBe(6);
    });

    it('hides the boxes from screen readers, which hear the field', async () => {
        const fixture = await render({});

        const boxes = elementOf(fixture).querySelector('.boxes');
        expect(boxes?.getAttribute('aria-hidden')).toBe('true');
    });

    it('marks the next box while the field has focus', async () => {
        const fixture = await render({ code: '48' });
        const input = elementOf(fixture).querySelector('input')!;

        const focus = new Event('focus');

        input.dispatchEvent(focus);
        await fixture.whenStable();

        const current = elementOf(fixture).querySelectorAll('.box')[2];
        expect(current?.classList).toContain('is-current');
    });

    it('stops marking a box when the field loses focus', async () => {
        const fixture = await render({ code: '48' });
        const input = elementOf(fixture).querySelector('input')!;
        const focus = new Event('focus');
        input.dispatchEvent(focus);
        await fixture.whenStable();

        const blur = new Event('blur');

        input.dispatchEvent(blur);
        await fixture.whenStable();

        const current = elementOf(fixture).querySelector('.is-current');
        expect(current).toBeNull();
    });

    it('reports the digits typed', async () => {
        const fixture = await render({});
        const reported: string[] = [];
        fixture.componentInstance.codeChange.subscribe((code) => reported.push(code));
        const input = elementOf(fixture).querySelector('input')!;

        input.value = '48 2';
        const typing = new Event('input');
        input.dispatchEvent(typing);

        expect(reported).toEqual(['482']);
    });

    it('shows an error and marks the code invalid', async () => {
        const fixture = await render({ error: 'That code is not right.' });

        const input = elementOf(fixture).querySelector('input')!;
        const ariaInvalid = input.getAttribute('aria-invalid');
        expect(ariaInvalid).toBe('true');
        expect(elementOf(fixture).querySelector('.field-error')?.textContent).toBe(
            'That code is not right.',
        );
    });
});
