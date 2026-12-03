import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { RestaurantsApi } from '../../../application-core/restaurants/restaurants-api';
import { Clock } from '../../../application-core/system/time/clock';
import { CURRENT_PLACE, FAILURES, StoppedClock, StubRestaurantsApi } from '../restaurants.testing';
import { SearchPage } from './search-page';

let api: StubRestaurantsApi;

async function render(place = CURRENT_PLACE): Promise<ComponentFixture<SearchPage>> {
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            { provide: RestaurantsApi, useValue: api },
            { provide: Clock, useClass: StoppedClock },
        ],
    });
    const fixture = TestBed.createComponent(SearchPage);
    fixture.componentRef.setInput('place', place);
    await fixture.whenStable();
    return fixture;
}

async function type(fixture: ComponentFixture<SearchPage>, text: string): Promise<string> {
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('app-search-field input')!;
    input.value = text;
    const typing = new Event('input');
    input.dispatchEvent(typing);
    await fixture.whenStable();
    await fixture.whenStable();
    return element.textContent;
}

describe('Search', () => {
    beforeEach(() => {
        api = new StubRestaurantsApi();
    });

    it('asks what to look for at first', async () => {
        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;

        expect(element.textContent).toContain('Find restaurants and dishes');
    });

    it('lists the restaurants and dishes found', async () => {
        const fixture = await render();

        const shown = await type(fixture, 'pizza');

        expect(shown).toContain('Restaurants');
        expect(shown).toContain('Dishes');
        expect(shown).toContain('At pizzeria-vesa');
    });

    it('says when nothing matches', async () => {
        api.results = { isOk: true, value: { restaurants: [], dishes: [] } };
        const fixture = await render();

        const shown = await type(fixture, 'tacos');

        expect(shown).toContain('Nothing that delivers to you matches “tacos”.');
    });

    it('says when the search failed', async () => {
        api.results = FAILURES.network;
        const fixture = await render();

        const shown = await type(fixture, 'pizza');

        expect(shown).toContain('The search could not be done.');
    });

    it('clears the results when the text is blank', async () => {
        const fixture = await render();
        await type(fixture, 'pizza');

        const shown = await type(fixture, ' ');

        expect(shown).toContain('Find restaurants and dishes');
    });
});
