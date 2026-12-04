import { List } from 'immutable';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { FavouritesFailure } from '../../application-core/favourites/favourites-api';
import { FavouritesApi } from '../../application-core/favourites/favourites-api';
import type { CustomerId } from '../../domain/account/customer-id';
import type { IFavouriteDish } from '../../domain/favourites/favourite-dish';
import { toFavouriteDishId } from '../../domain/favourites/favourite-dish-id';
import { Favourites } from '../../domain/favourites/favourites';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import type { FavouritesCatalogue } from './favourites-catalogue';
import type { IPersistedFavouriteDish, IPersistedFavourites } from './persisted-favourites';
import { FAVOURITES_SCHEMA_VERSION, isPersistedFavourites } from './persisted-favourites';
import { SAMPLE_FAVOURITES } from './sample-favourites';

/**
 * The `favourites` store of the fake backend: one record for each customer with favourites,
 * seeded with the demo customer's.
 */
export const FAVOURITES_STORE: IStoreDefinition<IPersistedFavourites> = {
    database: StorageDatabase.FakeBackend,
    name: 'favourites',
    schemaVersion: FAVOURITES_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.customerId,
    seed: () => SAMPLE_FAVOURITES,
    migrations: [],
    isRecord: isPersistedFavourites,
};

/** A stored dish as the domain's. */
function dishOf(record: IPersistedFavouriteDish): IFavouriteDish {
    const restaurantId = toRestaurantId(record.restaurantId);
    const dishId = toFavouriteDishId(record.dishId);
    return Object.freeze({ restaurantId, dishId });
}

/**
 * Stored favourites as the domain's, leaving out those whose restaurant or dish no longer exists
 * (U209): none when the customer has no record.
 */
function fromPersisted(
    record: IPersistedFavourites | undefined,
    catalogue: FavouritesCatalogue,
): Favourites {
    if (record === undefined) {
        return Favourites.none;
    }
    const restaurantIds = record.restaurants
        .map(toRestaurantId)
        .filter((restaurantId) => catalogue.hasRestaurant(restaurantId));
    const restaurants = List(restaurantIds);
    const dishList = record.dishes.map(dishOf).filter((dish) => catalogue.hasDish(dish));
    const dishes = List(dishList);
    return Favourites.create({ restaurants, dishes });
}

/** A customer's favourites as they are stored. */
function toPersisted(customerId: CustomerId, favourites: Favourites): IPersistedFavourites {
    const restaurants = favourites.restaurants.toArray();
    const dishes = favourites.dishes
        .map(({ restaurantId, dishId }) => ({ restaurantId, dishId }))
        .toArray();
    return {
        schemaVersion: FAVOURITES_SCHEMA_VERSION,
        customerId,
        restaurants,
        dishes,
    };
}

/**
 * The backend's favourites while the fakes are bound (docs/design/modules/favourites.md), in the
 * fake backend's `favourites` store (FND-30), so they survive a restart and a reset restores the
 * sample. It answers for the signed-in customer, as the backend knows them from their session,
 * and refuses with `session.ended` when no one is signed in. Every call first asks the fake
 * backend whether it should fail. It keeps IDs only; a favourite whose restaurant or dish no
 * longer exists leaves the list (U209), as the catalogue seam tells it, since Favourites does
 * not use Restaurants. A change writes the list without them.
 */
export class FakeFavouritesApi extends FavouritesApi {
    private readonly store: FakeStore<IPersistedFavourites>;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly customer: Pick<FakeSignedInCustomer, 'customerId'>,
        private readonly catalogue: FavouritesCatalogue,
    ) {
        super();
        this.store = backend.store(FAVOURITES_STORE);
    }

    async favourites(): Promise<Result<Favourites, FavouritesFailure>> {
        const caller = await this.answeringFor();
        if (!caller.isOk) {
            return caller;
        }
        const record = await this.store.get(caller.value);
        const favourites = fromPersisted(record, this.catalogue);
        return succeed(favourites);
    }

    markRestaurant(restaurantId: RestaurantId): Promise<Result<Favourites, FavouritesFailure>> {
        return this.change((favourites) => favourites.withRestaurant(restaurantId));
    }

    unmarkRestaurant(restaurantId: RestaurantId): Promise<Result<Favourites, FavouritesFailure>> {
        return this.change((favourites) => favourites.withoutRestaurant(restaurantId));
    }

    markDish(dish: IFavouriteDish): Promise<Result<Favourites, FavouritesFailure>> {
        return this.change((favourites) => favourites.withDish(dish));
    }

    unmarkDish(dish: IFavouriteDish): Promise<Result<Favourites, FavouritesFailure>> {
        return this.change((favourites) => favourites.withoutDish(dish));
    }

    /**
     * Removes a deleted customer's favourites. The composition root adds it to Account's
     * deletion hooks.
     */
    async eraseCustomer(customerId: CustomerId): Promise<void> {
        await this.store.delete(customerId);
    }

    /** The signed-in customer, after asking whether this call should fail. */
    private async answeringFor(): Promise<Result<CustomerId, FavouritesFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.customer.customerId();
        return customerId === undefined ? fail(AccountFailure.SessionEnded) : succeed(customerId);
    }

    /** Changes the signed-in customer's favourites in one transaction, and gives them after. */
    private async change(
        changing: (favourites: Favourites) => Favourites,
    ): Promise<Result<Favourites, FavouritesFailure>> {
        const caller = await this.answeringFor();
        if (!caller.isOk) {
            return caller;
        }
        const customerId = caller.value;
        const written = await this.store.update(customerId, (current) => {
            const before = fromPersisted(current, this.catalogue);
            const after = changing(before);
            return toPersisted(customerId, after);
        });
        const favourites = fromPersisted(written, this.catalogue);
        return succeed(favourites);
    }
}
