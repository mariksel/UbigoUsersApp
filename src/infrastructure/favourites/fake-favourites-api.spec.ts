import { afterEach, describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { CustomerId } from '../../domain/account/customer-id';
import { toCustomerId } from '../../domain/account/customer-id';
import type { IFavouriteDish } from '../../domain/favourites/favourite-dish';
import { toFavouriteDishId } from '../../domain/favourites/favourite-dish-id';
import type { Favourites } from '../../domain/favourites/favourites';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { FakeFavouritesApi } from './fake-favourites-api';
import { FavouritesCatalogue } from './favourites-catalogue';
import { isPersistedFavourites } from './persisted-favourites';

const VESA = toRestaurantId('pizzeria-vesa');
const LULJA = toRestaurantId('byrektore-lulja');
const BURGER: IFavouriteDish = {
    restaurantId: toRestaurantId('kodra-burger-co'),
    dishId: toFavouriteDishId('kodra-classic-burger'),
};
const SIMIT: IFavouriteDish = { restaurantId: LULJA, dishId: toFavouriteDishId('lulja-simit') };
const NEW_CUSTOMER = toCustomerId('customer-2');

/** What a call to the fake answers. */
type Answer = Promise<Result<Favourites, FailureCode>>;
/** A call to the fake. */
type Calling = (fake: FakeFavouritesApi) => Answer;

/** The caller the fake answers for, in tests: whoever the test says is signed in. */
class StubSignedIn implements Pick<FakeSignedInCustomer, 'customerId'> {
    /** The signed-in customer, or undefined for no one. */
    current: CustomerId | undefined = DEMO_CUSTOMER_ID;

    customerId(): Promise<CustomerId | undefined> {
        return Promise.resolve(this.current);
    }
}

/** What exists in the backend's catalogue, as a test says: everything but what it removes. */
class StubCatalogue extends FavouritesCatalogue {
    /** The restaurants that no longer exist. */
    removedRestaurants: readonly RestaurantId[] = [];
    /** The dishes no longer on their menus, by dish ID. */
    removedDishes: readonly string[] = [];

    hasRestaurant(restaurantId: RestaurantId): boolean {
        return !this.removedRestaurants.includes(restaurantId);
    }

    hasDish(dish: IFavouriteDish): boolean {
        return !this.removedDishes.includes(dish.dishId);
    }
}

/** The fake, who is signed in, the catalogue and the fake backend, for one test. */
interface IFixture {
    readonly favourites: FakeFavouritesApi;
    readonly signedIn: StubSignedIn;
    readonly catalogue: StubCatalogue;
    readonly test: ITestFakeBackend;
}

let opened: ITestFakeBackend[] = [];

/** The fake over fresh storage, or the storage given, with the demo customer signed in. */
function fixture(factory?: IDBFactory): IFixture {
    const test = testFakeBackend(factory);
    opened = [...opened, test];
    const signedIn = new StubSignedIn();
    const catalogue = new StubCatalogue();
    const favourites = new FakeFavouritesApi(test.backend, signedIn, catalogue);
    return { favourites, signedIn, catalogue, test };
}

/** The favourites a call gave, which must have succeeded. */
function given(result: Result<Favourites, FailureCode>): Favourites {
    if (!result.isOk) {
        throw new Error(`The call failed with ${result.code}.`);
    }
    return result.value;
}

afterEach(async () => {
    const closing = opened.map(({ backend }) => backend.close());
    opened = [];
    await Promise.all(closing);
});

describe('the Favourites fake', () => {
    it("starts with the demo customer's sample favourites", async () => {
        const { favourites } = fixture();

        const result = await favourites.favourites();

        const found = given(result);
        const restaurants = found.restaurants.toArray();
        const dishes = found.dishes.toArray();
        expect(restaurants).toEqual([VESA]);
        expect(dishes).toEqual([BURGER]);
    });

    it('gives a customer with no favourites none', async () => {
        const { favourites, signedIn } = fixture();
        signedIn.current = NEW_CUSTOMER;

        const result = await favourites.favourites();

        const found = given(result);
        expect(found.restaurants.size).toBe(0);
        expect(found.dishes.size).toBe(0);
    });

    it('marks and unmarks restaurants and dishes, giving the favourites after', async () => {
        const { favourites } = fixture();

        await favourites.markRestaurant(LULJA);
        await favourites.markDish(SIMIT);
        await favourites.unmarkRestaurant(VESA);
        const result = await favourites.unmarkDish(BURGER);

        const found = given(result);
        const read = await favourites.favourites();
        const restaurants = found.restaurants.toArray();
        const dishes = found.dishes.toArray();
        expect(restaurants).toEqual([LULJA]);
        expect(dishes).toEqual([SIMIT]);
        expect(read).toEqual(result);
    });

    it("keeps each customer's favourites apart", async () => {
        const { favourites, signedIn } = fixture();
        signedIn.current = NEW_CUSTOMER;
        await favourites.markRestaurant(LULJA);

        signedIn.current = DEMO_CUSTOMER_ID;
        const result = await favourites.favourites();

        const found = given(result);
        const restaurants = found.restaurants.toArray();
        expect(restaurants).toEqual([VESA]);
    });

    it.each<[string, Calling]>([
        ['reading', (fake): Answer => fake.favourites()],
        ['marking a restaurant', (fake): Answer => fake.markRestaurant(LULJA)],
        ['unmarking a restaurant', (fake): Answer => fake.unmarkRestaurant(VESA)],
        ['marking a dish', (fake): Answer => fake.markDish(SIMIT)],
        ['unmarking a dish', (fake): Answer => fake.unmarkDish(BURGER)],
    ])('refuses %s with no one signed in', async (_case, calling) => {
        const { favourites, signedIn } = fixture();
        signedIn.current = undefined;

        const result = await calling(favourites);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails the next call when Demo says so, changing nothing, then answers again', async () => {
        const { favourites, test } = fixture();
        test.backend.failNextCall();

        const failed = await favourites.markRestaurant(LULJA);
        const read = await favourites.favourites();

        const found = given(read);
        const isLulja = found.hasRestaurant(LULJA);
        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(isLulja).toBe(false);
    });

    it('keeps favourites across a restart, and restores the sample at a reset', async () => {
        const first = fixture();
        await first.favourites.markRestaurant(LULJA);
        await first.test.backend.close();
        const second = fixture(first.test.factory);

        const kept = await second.favourites.favourites();
        await second.test.backend.reset();
        const restored = await second.favourites.favourites();

        const keptRestaurants = given(kept).restaurants.toArray();
        const restoredRestaurants = given(restored).restaurants.toArray();
        expect(keptRestaurants).toEqual([VESA, LULJA]);
        expect(restoredRestaurants).toEqual([VESA]);
    });

    it("removes a deleted customer's favourites, and only theirs", async () => {
        const { favourites, signedIn } = fixture();
        signedIn.current = NEW_CUSTOMER;
        await favourites.markRestaurant(LULJA);

        await favourites.eraseCustomer(DEMO_CUSTOMER_ID);

        const other = await favourites.favourites();
        signedIn.current = DEMO_CUSTOMER_ID;
        const erased = await favourites.favourites();
        const otherSize = given(other).restaurants.size;
        const erasedSize = given(erased).restaurants.size;
        expect(otherSize).toBe(1);
        expect(erasedSize).toBe(0);
    });
});

describe('favourites of what no longer exists', () => {
    it('leave the list when their restaurant no longer exists', async () => {
        const { favourites, catalogue } = fixture();
        catalogue.removedRestaurants = [VESA];

        const result = await favourites.favourites();

        const restaurants = given(result).restaurants.toArray();
        expect(restaurants).toEqual([]);
    });

    it('leave the list when their dish is no longer on the menu', async () => {
        const { favourites, catalogue } = fixture();
        catalogue.removedDishes = [BURGER.dishId];

        const result = await favourites.favourites();

        const dishes = given(result).dishes.toArray();
        expect(dishes).toEqual([]);
    });

    it('stay out once a change is written, even if they come back', async () => {
        const { favourites, catalogue } = fixture();
        catalogue.removedRestaurants = [VESA];
        await favourites.markRestaurant(LULJA);
        catalogue.removedRestaurants = [];

        const result = await favourites.favourites();

        const restaurants = given(result).restaurants.toArray();
        expect(restaurants).toEqual([LULJA]);
    });
});

describe('stored favourites', () => {
    const stored = (changes: Readonly<Record<string, unknown>>): unknown => ({
        schemaVersion: 1,
        customerId: 'demo-customer',
        restaurants: ['pizzeria-vesa'],
        dishes: [{ restaurantId: 'kodra-burger-co', dishId: 'kodra-classic-burger' }],
        ...changes,
    });

    it.each<[string, unknown, boolean]>([
        ['favourites', stored({}), true],
        ['none', stored({ restaurants: [], dishes: [] }), true],
        ['a restaurant that is not text', stored({ restaurants: [1] }), false],
        ['a dish with no restaurant', stored({ dishes: [{ dishId: 'x' }] }), false],
        ['dishes that are not a list', stored({ dishes: 'none' }), false],
        ['no customer', stored({ customerId: 3 }), false],
        ['no object', 'favourites', false],
    ])('reads %s: %s', (_case, value, isExpected) => {
        const isFavourites = isPersistedFavourites(value);

        expect(isFavourites).toBe(isExpected);
    });
});
