import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Mock } from 'vitest';
import { describe, expect, it, vi } from 'vitest';

import { CartStore } from '../../../application-core/cart/cart-store';
import type { IDeliveryPlace } from '../../../application-core/restaurants/delivery-place';
import type { IRestaurantPage } from '../../../application-core/restaurants/restaurant-page';
import { RestaurantsApi } from '../../../application-core/restaurants/restaurants-api';
import type { Cart } from '../../../domain/cart/cart';
import { City } from '../../../domain/system/albania/city';
import { GeoPoint } from '../../../domain/system/places/geo-point';
import type { ISuccess } from '../../../domain/system/results/result';
import { succeed } from '../../../domain/system/results/result';
import type { ICurrentDeliveryPlace } from '../../restaurants/delivery-place';
import { SAMPLE_FEE, sampleCart } from '../sample-cart.testing';
import { CartPage } from './cart-page';

const PLACE: IDeliveryPlace = { position: GeoPoint.at(41.3262, 19.8152), city: City.Tirana };
const CURRENT: ICurrentDeliveryPlace = { place: PLACE, line: 'Rruga Myslym Shyri 24, Tirana' };

/** What a test reads of the rendered page. */
interface IRendered {
    readonly text: string;
    readonly lineCount: number;
    readonly stepperCount: number;
    readonly total: string | null;
    readonly restaurant: Mock<() => Promise<ISuccess<IRestaurantPage>>>;
}

/** The cart page on a kept cart, with the restaurant's page for the fee. */
async function render(
    cart: Cart | undefined,
    place: ICurrentDeliveryPlace | null,
): Promise<IRendered> {
    const page = succeed({ delivery: { fee: SAMPLE_FEE } } as unknown as IRestaurantPage);
    const restaurant = vi.fn(() => Promise.resolve(page));
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            {
                provide: CartStore,
                useValue: { load: (): Promise<Cart | undefined> => Promise.resolve(cart) },
            },
            { provide: RestaurantsApi, useValue: { restaurant } },
        ],
    });
    const fixture = TestBed.createComponent(CartPage);
    fixture.componentRef.setInput('place', place);
    await fixture.whenStable();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return {
        text: element.textContent,
        lineCount: element.querySelectorAll('.cart-line').length,
        stepperCount: element.querySelectorAll('app-quantity-stepper').length,
        total: element.querySelector('.total')?.textContent ?? null,
        restaurant,
    };
}

describe('the cart page', () => {
    it('reads the fee from the restaurant to the place', async () => {
        const cart = sampleCart();

        const { restaurant } = await render(cart, CURRENT);

        expect(restaurant).toHaveBeenCalledWith(cart.restaurantId, PLACE);
    });

    it('shows the restaurant, a line with a stepper for each item, and the totals', async () => {
        const cart = sampleCart();

        const page = await render(cart, CURRENT);

        expect(page).toMatchObject({ lineCount: 2, stepperCount: 2 });
        expect(page.text).toContain('Pizzeria Vesa');
        expect(page.text).toContain('Delivery fee150 ALL');
        expect(page.total).toContain('3,400 ALL');
    });

    it('leaves the fee to checkout without a place', async () => {
        const cart = sampleCart();

        const page = await render(cart, null);

        expect(page.restaurant).not.toHaveBeenCalled();
        expect(page.text).toContain('Shown at checkout');
        expect(page.total).toBeNull();
    });

    it('shows its empty state when no cart is kept', async () => {
        const page = await render(undefined, CURRENT);

        expect(page.text).toContain('Your cart is empty');
        expect(page.lineCount).toBe(0);
    });
});
