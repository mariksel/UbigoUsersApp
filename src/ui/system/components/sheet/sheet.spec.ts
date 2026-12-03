import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Sheet } from './sheet';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Sheet],
    template: `
        <app-sheet [heading]="'Pepperoni pizza'" (closed)="closes = closes + 1">
            <p class="content">{{ 'Choose a size.' }}</p>
            <button sheetFooter type="button">{{ 'Add to cart' }}</button>
        </app-sheet>
    `,
})
class Host {
    closes = 0;
}

async function render(): Promise<ComponentFixture<Host>> {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return fixture;
}

const elementOf = (fixture: ComponentFixture<Host>): HTMLElement =>
    fixture.nativeElement as HTMLElement;

describe('a sheet', () => {
    it('is a modal dialog named by its heading', async () => {
        const fixture = await render();

        const dialog = elementOf(fixture).querySelector('[role="dialog"]')!;
        const ariaModal = dialog.getAttribute('aria-modal');
        expect(ariaModal).toBe('true');
        const ariaLabel = dialog.getAttribute('aria-label');
        expect(ariaLabel).toBe('Pepperoni pizza');
        expect(dialog.querySelector('h2')?.textContent).toBe('Pepperoni pizza');
    });

    it('shows its content in the body and its footer apart', async () => {
        const fixture = await render();

        const content = elementOf(fixture).querySelector('.body .content');
        expect(content).not.toBeNull();
        expect(elementOf(fixture).querySelector('.footer button')?.textContent).toBe(
            'Add to cart',
        );
    });

    it('closes with its close button', async () => {
        const fixture = await render();
        const close = elementOf(fixture).querySelector<HTMLButtonElement>('.close')!;

        close.click();

        const ariaLabel = close.getAttribute('aria-label');
        expect(ariaLabel).toBe('Close');
        expect(fixture.componentInstance.closes).toBe(1);
    });

    it('closes on Escape', async () => {
        const fixture = await render();
        const sheet = elementOf(fixture).querySelector('app-sheet')!;

        const escape = new KeyboardEvent('keydown', { key: 'Escape' });

        sheet.dispatchEvent(escape);

        expect(fixture.componentInstance.closes).toBe(1);
    });

    it('closes when the scrim is tapped', async () => {
        const fixture = await render();
        const sheet = elementOf(fixture).querySelector<HTMLElement>('app-sheet')!;

        sheet.click();

        expect(fixture.componentInstance.closes).toBe(1);
    });

    it('stays open when the sheet itself is tapped', async () => {
        const fixture = await render();
        const body = elementOf(fixture).querySelector<HTMLElement>('.body')!;

        body.click();

        expect(fixture.componentInstance.closes).toBe(0);
    });
});
