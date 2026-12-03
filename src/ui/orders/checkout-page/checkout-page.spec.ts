import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { List } from 'immutable';
import type { Mock } from 'vitest';
import { describe, expect, it, vi } from 'vitest';

import { SessionStore } from '../../../application-core/account/session-store';
import type { IDeviceAddresses } from '../../../application-core/addresses/device-addresses';
import { CurrentAddressStore } from '../../../application-core/addresses/current-address-store';
import { CartStore } from '../../../application-core/cart/cart-store';
import type { IQuoteRequest } from '../../../application-core/orders/order-request';
import { OrdersApi } from '../../../application-core/orders/orders-api';
import { Address } from '../../../domain/addresses/address';
import { toAddressId } from '../../../domain/addresses/address-id';
import { SavedAddress } from '../../../domain/addresses/saved-address';
import type { Cart } from '../../../domain/cart/cart';
import type { OrderQuote } from '../../../domain/orders/order-quote';
import { City } from '../../../domain/system/albania/city';
import { GeoPoint } from '../../../domain/system/places/geo-point';
import type { ISuccess } from '../../../domain/system/results/result';
import { succeed } from '../../../domain/system/results/result';
import { sampleCart } from '../../cart/sample-cart.testing';
import { sampleQuote } from '../sample-quote.testing';
import { CheckoutPage } from './checkout-page';

const POSITION = GeoPoint.at(41.3262, 19.8152);
const HOME_ADDRESS = Address.create({
    position: POSITION,
    city: City.Tirana,
    street: 'Rruga Myslym Shyri',
    houseNumber: '24',
    floor: '2nd floor',
    apartment: '5',
    instructions: null,
    label: 'Home',
});
const HOME_ID = toAddressId('home');
const HOME = SavedAddress.create({ id: HOME_ID, address: HOME_ADDRESS });

/** What a test reads of the rendered page. */
interface IRendered {
    readonly text: string;
    readonly total: string | null;
    readonly actionBar: string | null;
    readonly quote: Mock<(request: IQuoteRequest) => Promise<ISuccess<OrderQuote>>>;
}

/** Checkout on a kept cart and current address, signed out, with the sample quote. */
async function render(cart: Cart | undefined, current: SavedAddress | null): Promise<IRendered> {
    const none = List<SavedAddress>();
    const kept: IDeviceAddresses = { current, addedBeforeSignIn: none };
    const sample = sampleQuote();
    const quoted = succeed(sample);
    const quote = vi.fn((_request: IQuoteRequest) => Promise.resolve(quoted));
    const addresses = {
        readDeviceAddresses: (): Promise<IDeviceAddresses> => Promise.resolve(kept),
    };
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            {
                provide: CartStore,
                useValue: { load: (): Promise<Cart | undefined> => Promise.resolve(cart) },
            },
            { provide: CurrentAddressStore, useValue: addresses },
            {
                provide: SessionStore,
                useValue: { readSession: (): Promise<null> => Promise.resolve(null) },
            },
            { provide: OrdersApi, useValue: { quote } },
        ],
    });
    const fixture = TestBed.createComponent(CheckoutPage);
    await fixture.whenStable();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return {
        text: element.textContent,
        total: element.querySelector('.total')?.textContent ?? null,
        actionBar: element.querySelector('.action-bar')?.textContent ?? null,
        quote,
    };
}

describe('the checkout page', () => {
    it('quotes the cart to the current address', async () => {
        const cart = sampleCart();

        const { quote } = await render(cart, HOME);

        expect(quote.mock.calls[0]).toMatchObject([
            { restaurantId: cart.restaurantId, deliveryAddress: HOME.address },
        ]);
    });

    it('shows the address, the delivery time and the total', async () => {
        const cart = sampleCart();

        const page = await render(cart, HOME);

        expect(page.text).toContain('Rruga Myslym Shyri 24');
        expect(page.text).toContain('Estimated 25–35 min after the restaurant accepts');
        expect(page.total).toContain('3,400 ALL');
    });

    it('shows cash on delivery and the amount to pay with', async () => {
        const cart = sampleCart();

        const page = await render(cart, HOME);

        expect(page.text).toContain('Cash on delivery');
        expect(page.text).toContain('Pay with (optional)');
    });

    it('asks a signed-out customer to sign in to place the order', async () => {
        const cart = sampleCart();

        const page = await render(cart, HOME);

        expect(page.text).toContain('Sign in to place your order');
        expect(page.actionBar).toContain('Sign in to place order');
    });

    it('asks for an address, and quotes nothing, before one is set', async () => {
        const cart = sampleCart();

        const page = await render(cart, null);

        expect(page.quote).not.toHaveBeenCalled();
        expect(page.text).toContain('Choose a delivery address');
    });

    it('shows its empty state when the cart is empty', async () => {
        const page = await render(undefined, HOME);

        expect(page.quote).not.toHaveBeenCalled();
        expect(page.text).toContain('Your cart is empty');
    });
});
