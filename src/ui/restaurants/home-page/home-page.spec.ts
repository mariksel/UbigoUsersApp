import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { RestaurantsApi } from '../../../application-core/restaurants/restaurants-api';
import { Clock } from '../../../application-core/system/time/clock';
import { CURRENT_PLACE, FAILURES, StoppedClock, StubRestaurantsApi } from '../restaurants.testing';
import { HomePage } from './home-page';

let api: StubRestaurantsApi;

async function render(place = CURRENT_PLACE): Promise<ComponentFixture<HomePage>> {
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            { provide: RestaurantsApi, useValue: api },
            { provide: Clock, useClass: StoppedClock },
        ],
    });
    const fixture = TestBed.createComponent(HomePage);
    fixture.componentRef.setInput('place', place);
    await fixture.whenStable();
    return fixture;
}

const textOf = (fixture: ComponentFixture<HomePage>): string =>
    (fixture.nativeElement as HTMLElement).textContent;

describe('Home', () => {
    beforeEach(() => {
        api = new StubRestaurantsApi();
    });

    it('shows the current address and the restaurants that deliver there', async () => {
        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;

        const cards = element.querySelectorAll('app-restaurant-card');

        const shown = textOf(fixture);
        expect(shown).toContain('Rruga Myslym Shyri 24, Tirana');
        expect(shown).toContain('3 deliver to you');
        expect(cards).toHaveLength(5);
    });

    it('filters by the category tapped', async () => {
        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;
        const pizza = element.querySelectorAll<HTMLButtonElement>('app-category-tile button')[1]!;

        pizza.click();
        await fixture.whenStable();

        expect(api.categories).toEqual([null, 'Pizza']);
    });

    it('asks for an address before one is set', async () => {
        const fixture = await render(null as never);

        const shown = textOf(fixture);
        expect(shown).toContain('Set your delivery address');
        expect(api.categories).toEqual([]);
    });

    it('says when no restaurant delivers', async () => {
        api.discovery = { isOk: true, value: { restaurants: [], categories: [], shopKinds: [] } };

        const fixture = await render();

        const shown = textOf(fixture);
        expect(shown).toContain('No restaurant delivers to this address yet.');
    });

    it('offers to try again when the restaurants could not be loaded', async () => {
        api.discovery = FAILURES.network;
        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;
        api = Object.assign(api, {
            discovery: { isOk: true, value: { restaurants: [], categories: [], shopKinds: [] } },
        });

        element.querySelector<HTMLButtonElement>('.notice button')!.click();
        await fixture.whenStable();

        expect(api.categories).toEqual([null, null]);
        const shown = textOf(fixture);
        expect(shown).toContain('No restaurant delivers');
    });
});
