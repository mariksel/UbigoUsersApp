import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { ComponentGallery } from './component-gallery';

/** What the gallery needs: the router. */
const PROVIDERS = [provideRouter([])];

const CORE_COMPONENTS = [
    'button[appButton]',
    'button[appIconButton]',
    'app-text-field',
    'app-search-field',
    'app-phone-input',
    'app-code-input',
    'button[appChip]',
    'app-category-tile',
    'app-badge',
    'app-rating',
    'app-restaurant-card',
    'app-menu-item-row',
    'app-option-selector',
    'app-quantity-stepper',
    'app-cart-bar',
    'app-status-stepper',
    'app-chat-bubble',
    'app-notification-banner',
];

async function render(): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: PROVIDERS });
    const fixture = TestBed.createComponent(ComponentGallery);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe('the component gallery', () => {
    it.each(CORE_COMPONENTS)('shows %s', async (selector) => {
        const element = await render();

        const found = element.querySelector(selector);
        expect(found).not.toBeNull();
    });

    it('opens the sheet and closes it again', async () => {
        TestBed.configureTestingModule({ providers: PROVIDERS });
        const fixture = TestBed.createComponent(ComponentGallery);
        await fixture.whenStable();
        const element = fixture.nativeElement as HTMLElement;
        const open = [...element.querySelectorAll('button')].find((button) =>
            button.textContent.includes('Open the sheet'),
        )!;

        open.click();
        await fixture.whenStable();
        const sheet = element.querySelector('app-sheet');
        element.querySelector<HTMLButtonElement>('app-sheet [sheetFooter]')!.click();
        await fixture.whenStable();

        expect(sheet).not.toBeNull();
        const closed = element.querySelector('app-sheet');
        expect(closed).toBeNull();
    });

    it('keeps what is typed in its inputs', async () => {
        TestBed.configureTestingModule({ providers: PROVIDERS });
        const fixture = TestBed.createComponent(ComponentGallery);
        await fixture.whenStable();
        const element = fixture.nativeElement as HTMLElement;
        const search = element.querySelector<HTMLInputElement>('app-search-field input')!;
        const plus = element.querySelector<HTMLButtonElement>(
            'app-quantity-stepper button[aria-label="Increase quantity"]',
        )!;

        search.value = 'pizza';
        const typing = new Event('input');
        search.dispatchEvent(typing);
        plus.click();
        await fixture.whenStable();

        expect(search.value).toBe('pizza');
        const quantity = element.querySelector('app-quantity-stepper .value');
        expect(quantity?.textContent).toBe('2');
    });
});
