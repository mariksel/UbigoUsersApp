import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { DummyMobile, dummyNational } from '../../../../domain/system/albania/dummy-phone-numbers';
import { PhoneInput } from './phone-input';

/** A dummy number's parts (FND-104). */
const { operator: OPERATOR, block: BLOCK, line: LINE } = DummyMobile.Other;

async function render(inputs: Record<string, unknown>): Promise<ComponentFixture<PhoneInput>> {
    const fixture = TestBed.createComponent(PhoneInput);
    fixture.componentRef.setInput('label', 'Phone number');
    Object.entries(inputs).forEach(([name, value]) => {
        fixture.componentRef.setInput(name, value);
    });
    await fixture.whenStable();
    return fixture;
}

const inputOf = (fixture: ComponentFixture<PhoneInput>): HTMLInputElement =>
    (fixture.nativeElement as HTMLElement).querySelector('input')!;

describe('the phone input', () => {
    it('shows the fixed +355 prefix', async () => {
        const fixture = await render({});

        const prefix = (fixture.nativeElement as HTMLElement).querySelector('.prefix');
        expect(prefix?.textContent).toBe('+355');
    });

    it('is a labelled phone field', async () => {
        const fixture = await render({});

        const input = inputOf(fixture);
        const label = (fixture.nativeElement as HTMLElement).querySelector('label')!;
        expect(input.type).toBe('tel');
        expect(label.htmlFor).toBe(input.id);
    });

    it('shows the digits in groups', async () => {
        const fixture = await render({ digits: dummyNational(DummyMobile.Other) });

        expect(inputOf(fixture).value).toBe(`${OPERATOR} ${BLOCK} ${LINE}`);
    });

    it('reports national digits only', async () => {
        const fixture = await render({});
        const reported: string[] = [];
        fixture.componentInstance.digitsChange.subscribe((digits) => reported.push(digits));
        const input = inputOf(fixture);

        input.value = '69 12a3';
        const typing = new Event('input');
        input.dispatchEvent(typing);

        expect(reported).toEqual(['69123']);
    });

    it('shows an error and marks the number invalid', async () => {
        const fixture = await render({ error: 'Enter a full Albanian mobile number.' });

        const element = fixture.nativeElement as HTMLElement;
        const ariaInvalid = inputOf(fixture).getAttribute('aria-invalid');
        expect(ariaInvalid).toBe('true');
        expect(element.querySelector('.phone')?.classList).toContain('is-invalid');
        expect(element.querySelector('.field-error')?.textContent).toBe(
            'Enter a full Albanian mobile number.',
        );
    });

    it('shows its help', async () => {
        const fixture = await render({ help: 'Albanian mobile numbers only.' });

        const element = fixture.nativeElement as HTMLElement;
        expect(element.querySelector('.field-help')?.textContent).toBe(
            'Albanian mobile numbers only.',
        );
    });
});
