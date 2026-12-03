import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { RestaurantsApi } from '../../../application-core/restaurants/restaurants-api';
import { Clock } from '../../../application-core/system/time/clock';
import {
    CLOSED,
    CURRENT_PLACE,
    FAILURES,
    PAGE,
    StoppedClock,
    StubRestaurantsApi,
} from '../restaurants.testing';
import { RestaurantPage } from './restaurant-page';

let api: StubRestaurantsApi;

async function render(restaurantId = 'pizzeria-vesa'): Promise<ComponentFixture<RestaurantPage>> {
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            { provide: RestaurantsApi, useValue: api },
            { provide: Clock, useClass: StoppedClock },
        ],
    });
    const fixture = TestBed.createComponent(RestaurantPage);
    fixture.componentRef.setInput('restaurantId', restaurantId);
    fixture.componentRef.setInput('place', CURRENT_PLACE);
    await fixture.whenStable();
    await fixture.whenStable();
    return fixture;
}

describe('the restaurant page', () => {
    beforeEach(() => {
        api = new StubRestaurantsApi();
    });

    it('shows the restaurant, its facts and its menu by category', async () => {
        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;

        const rows = element.querySelectorAll('app-menu-item-row');

        expect(element.textContent).toContain('Pizzeria Vesa');
        expect(element.textContent).toContain('Open until 23:00');
        expect(element.textContent).toContain('320 ratings');
        const found = element.querySelector('#menu-popular');
        expect(found).not.toBeNull();
        expect(rows).toHaveLength(2);
    });

    it('opens an item in the sheet with the add button inactive, and closes it', async () => {
        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;

        element.querySelector<HTMLButtonElement>('.dish .open')!.click();
        await fixture.whenStable();
        const add = element.querySelector<HTMLButtonElement>('app-sheet button.add')!;
        const isDisabled = add.disabled;
        element.querySelector<HTMLButtonElement>('app-sheet .close')!.click();
        await fixture.whenStable();

        expect(isDisabled).toBe(true);
        const found = element.querySelector('app-sheet');
        expect(found).toBeNull();
    });

    it('jumps to a category from its tab', async () => {
        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;
        const tab = element.querySelector<HTMLButtonElement>('.tab')!;

        tab.click();

        const isActive = tab.classList.contains('is-active');
        expect(isActive).toBe(true);
    });

    it('says when a closed restaurant can only be read', async () => {
        api.page = { isOk: true, value: { ...PAGE, openness: CLOSED, delivery: null } };

        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;

        expect(element.textContent).toContain('You can read the menu, but not order yet.');
        expect(element.textContent).toContain('Does not deliver to your address');
    });

    it('says when there is no such restaurant', async () => {
        api.page = FAILURES.notFound;

        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;

        expect(element.textContent).toContain('This restaurant does not exist.');
    });

    it('says a malformed ID is no restaurant, without asking', async () => {
        const fixture = await render('not an id!');
        const element = fixture.nativeElement as HTMLElement;

        expect(element.textContent).toContain('This restaurant does not exist.');
    });

    it('says when the restaurant could not be loaded', async () => {
        api.page = FAILURES.network;

        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;

        expect(element.textContent).toContain('The restaurant could not be loaded.');
    });
});
