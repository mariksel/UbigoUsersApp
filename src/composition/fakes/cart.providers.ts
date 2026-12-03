import type { Provider } from '@angular/core';

import { CartStore } from '../../application-core/cart/cart-store';
import { IndexedDbCartStore } from '../../infrastructure/cart/indexed-db-cart-store';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Cart's port to the device store (docs/design/modules/cart.md). The cart is device data,
 * kept in the device database of System's storage engine, so it needs the fake backend bound.
 */
export const CART_PROVIDERS: readonly Provider[] = [
    {
        provide: CartStore,
        useFactory: (backend: IndexedDbFakeBackendData): CartStore =>
            new IndexedDbCartStore(backend),
        deps: [IndexedDbFakeBackendData],
    },
];
