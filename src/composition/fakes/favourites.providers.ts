import type { Provider } from '@angular/core';

import { FavouritesApi } from '../../application-core/favourites/favourites-api';
import type { CustomerId } from '../../domain/account/customer-id';
import type { IFavouriteDish } from '../../domain/favourites/favourite-dish';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeFavouritesApi } from '../../infrastructure/favourites/fake-favourites-api';
import { FavouritesCatalogue } from '../../infrastructure/favourites/favourites-catalogue';
import { sampleRestaurant } from '../../infrastructure/restaurants/sample-restaurants';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';

/** Deleting an account removes the customer's favourites; favourites never stop it. */
class FavouritesDeletionHook implements IAccountDeletionHook {
    constructor(private readonly favourites: FakeFavouritesApi) {}

    hasActiveOrder(): Promise<boolean> {
        return Promise.resolve(false);
    }

    async eraseCustomer(customerId: CustomerId): Promise<void> {
        await this.favourites.eraseCustomer(customerId);
    }
}

/**
 * Whether a favourite still names something, from the Restaurants fake's catalogue: its
 * restaurants, shops and Ubigo's store, and their menus (U209). Favourites may not use
 * Restaurants, so the composition root joins them here.
 */
export class SampleFavouritesCatalogue extends FavouritesCatalogue {
    hasRestaurant(restaurantId: RestaurantId): boolean {
        return sampleRestaurant(restaurantId) !== undefined;
    }

    hasDish(dish: IFavouriteDish): boolean {
        const sample = sampleRestaurant(dish.restaurantId);
        const itemId = toMenuItemId(dish.dishId);
        return sample?.menu.item(itemId) !== undefined;
    }
}

/**
 * Binds Favourites' port to its fake (docs/design/modules/favourites.md), with the catalogue
 * seam that drops favourites of what no longer exists (U209), and adds Favourites' account
 * deletion hook, so deleting an account removes its favourites. Needs System's fake backend and
 * the Account providers.
 */
export const FAVOURITES_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeFavouritesApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            customer: FakeSignedInCustomer,
            catalogue: FavouritesCatalogue,
        ): FakeFavouritesApi => new FakeFavouritesApi(backend, customer, catalogue),
        deps: [IndexedDbFakeBackendData, FakeSignedInCustomer, FavouritesCatalogue],
    },
    {
        provide: FavouritesCatalogue,
        useClass: SampleFavouritesCatalogue,
    },
    { provide: FavouritesApi, useExisting: FakeFavouritesApi },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (favourites: FakeFavouritesApi): IAccountDeletionHook =>
            new FavouritesDeletionHook(favourites),
        deps: [FakeFavouritesApi],
        multi: true,
    },
];
