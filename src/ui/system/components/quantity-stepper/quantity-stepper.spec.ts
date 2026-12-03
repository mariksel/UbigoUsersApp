import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { QuantityStepper } from './quantity-stepper';

async function render(
    inputs: Record<string, unknown>,
): Promise<ComponentFixture<QuantityStepper>> {
    const fixture = TestBed.createComponent(QuantityStepper);
    Object.entries(inputs).forEach(([name, value]) => {
        fixture.componentRef.setInput(name, value);
    });
    await fixture.whenStable();
    return fixture;
}

const buttonsOf = (fixture: ComponentFixture<QuantityStepper>): HTMLButtonElement[] => [
    ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
];

describe('a quantity stepper', () => {
    it('is a labelled group showing the quantity', async () => {
        const fixture = await render({ value: 2 });

        const element = fixture.nativeElement as HTMLElement;
        expect(element.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe(
            'Quantity',
        );
        expect(element.querySelector('.value')?.textContent).toBe('2');
    });

    it('names its buttons', async () => {
        const fixture = await render({ value: 2 });

        const labels = buttonsOf(fixture).map((button) => button.getAttribute('aria-label'));
        expect(labels).toEqual(['Decrease quantity', 'Increase quantity']);
    });

    it('reports presses of minus and plus', async () => {
        const fixture = await render({ value: 2 });
        const presses: string[] = [];
        fixture.componentInstance.decreased.subscribe(() => presses.push('minus'));
        fixture.componentInstance.increased.subscribe(() => presses.push('plus'));
        const [minus, plus] = buttonsOf(fixture);

        minus!.click();
        plus!.click();

        expect(presses).toEqual(['minus', 'plus']);
    });

    it('disables minus at 1 in the options sheet', async () => {
        const fixture = await render({ value: 1 });

        expect(buttonsOf(fixture)[0]!.disabled).toBe(true);
    });

    it('offers to remove the line at 1 in the cart', async () => {
        const fixture = await render({ value: 1, canRemoveAtMin: true, isSmall: true });

        const minus = buttonsOf(fixture)[0]!;
        expect(minus.disabled).toBe(false);
        const ariaLabel = minus.getAttribute('aria-label');
        expect(ariaLabel).toBe('Remove from cart');
        expect((fixture.nativeElement as HTMLElement).classList).toContain('is-small');
    });

    it('disables plus at the most', async () => {
        const fixture = await render({ value: 3, max: 3 });

        expect(buttonsOf(fixture)[1]!.disabled).toBe(true);
    });
});
