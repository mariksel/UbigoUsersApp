import { Injector } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SessionStore } from '../../application-core/account/session-store';
import { FavouritesApi } from '../../application-core/favourites/favourites-api';
import { toFavouriteDishId } from '../../domain/favourites/favourite-dish-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { required } from '../../domain/system/validation/required';
import { IndexedDbSessionStore } from '../../infrastructure/account/indexed-db-session-store';
import { DEMO_CUSTOMER_ID } from '../../infrastructure/account/persisted-account';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeFavouritesApi } from '../../infrastructure/favourites/fake-favourites-api';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';
import { FAVOURITES_PROVIDERS, SampleFavouritesCatalogue } from './favourites.providers';

const TEST = testFakeBackend();

afterEach(async () => {
    await TEST.backend.close();
});

/** The Favourites bindings, with the signed-in customer they answer for. */
function bound(): Injector {
    const sessions = new IndexedDbSessionStore(TEST.backend);
    const customers = new FakeSignedInCustomer(TEST.backend, sessions);
    return Injector.create({
        providers: [
            { provide: IndexedDbFakeBackendData, useValue: TEST.backend },
            { provide: SessionStore, useValue: sessions },
            { provide: FakeSignedInCustomer, useValue: customers },
            ...FAVOURITES_PROVIDERS,
        ],
    });
}

describe('the Favourites providers', () => {
    it('bind FavouritesApi to the one Favourites fake', () => {
        const injector = bound();

        const api = injector.get(FavouritesApi);
        const fake = injector.get(FakeFavouritesApi);

        expect(api).toBe(fake);
    });

    it("add a deletion hook that erases a customer's favourites, never stopping it", async () => {
        const injector = bound();
        const fake = injector.get(FakeFavouritesApi);
        const erase = vi.spyOn(fake, 'eraseCustomer');
        const hooks = injector.get(ACCOUNT_DELETION_HOOKS);
        const hook = required(hooks[0], 'the hook');

        const isStopped = await hook.hasActiveOrder(DEMO_CUSTOMER_ID);
        await hook.eraseCustomer(DEMO_CUSTOMER_ID);

        expect(hooks).toHaveLength(1);
        expect(isStopped).toBe(false);
        expect(erase).toHaveBeenCalledWith(DEMO_CUSTOMER_ID);
    });
});

describe("the favourites' catalogue", () => {
    const catalogue = new SampleFavouritesCatalogue();

    it.each<[string, boolean]>([
        ['pizzeria-vesa', true],
        ['market-fiku', true],
        ['ubigo', true],
        ['closed-for-good', false],
    ])('says whether %s exists: %s', (id, isExpected) => {
        const restaurantId = toRestaurantId(id);

        const isKnown = catalogue.hasRestaurant(restaurantId);

        expect(isKnown).toBe(isExpected);
    });

    it.each<[string, string, boolean]>([
        ['kodra-burger-co', 'kodra-classic-burger', true],
        ['ubigo', 'ubigo-crisps', true],
        ['kodra-burger-co', 'no-longer-cooked', false],
        ['closed-for-good', 'kodra-classic-burger', false],
    ])('says whether %s has the dish %s: %s', (restaurant, dish, isExpected) => {
        const restaurantId = toRestaurantId(restaurant);
        const dishId = toFavouriteDishId(dish);

        const isKnown = catalogue.hasDish({ restaurantId, dishId });

        expect(isKnown).toBe(isExpected);
    });
});
