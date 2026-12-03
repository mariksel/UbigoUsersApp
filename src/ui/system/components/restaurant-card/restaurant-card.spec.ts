import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { RestaurantCard } from './restaurant-card';
import type { IRestaurantCard } from './restaurant-card-view';

const PIZZERIA: IRestaurantCard = Object.freeze({
    name: 'Pizzeria Vesa',
    cuisine: 'Pizza · Italian',
    rating: 4.7,
    deliveryFeeLek: 150,
    deliveryMinutesFrom: 25,
    deliveryMinutesTo: 35,
    isClosed: false,
    nextOpening: '',
    link: '/restaurants/vesa',
});

async function render(restaurant: IRestaurantCard, isCompact = false): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(RestaurantCard);
    fixture.componentRef.setInput('restaurant', restaurant);
    fixture.componentRef.setInput('isCompact', isCompact);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe('a restaurant card', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
    });

    it('leads to the restaurant', async () => {
        const element = await render(PIZZERIA);

        expect(element.querySelector('a')?.getAttribute('href')).toBe('/restaurants/vesa');
    });

    it('shows the name, cuisine, rating, delivery time and fee', async () => {
        const element = await render(PIZZERIA);

        const text = element.textContent;
        expect(text).toContain('Pizzeria Vesa');
        expect(text).toContain('Pizza · Italian');
        expect(text).toContain('4.7');
        expect(text).toContain('25–35 min');
        expect(text).toContain('Delivery 150 ALL');
    });

    it('says when it is closed and when it opens next', async () => {
        const element = await render({
            ...PIZZERIA,
            isClosed: true,
            nextOpening: 'Opens tomorrow at 08:00',
        });

        expect(element.querySelector('a')?.classList).toContain('is-closed');
        expect(element.querySelector('.closed')?.textContent.trim()).toBe('Closed');
        expect(element.querySelector('.next-opening')?.textContent).toBe(
            'Opens tomorrow at 08:00',
        );
        expect(element.textContent).not.toContain('Delivery 150 ALL');
    });

    it('can be compact, for a row that scrolls sideways', async () => {
        const element = await render(PIZZERIA, true);

        expect(element.classList).toContain('is-compact');
    });
});
