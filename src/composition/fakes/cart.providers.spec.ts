import { Injector } from '@angular/core';
import { afterEach, expect, it } from 'vitest';

import { CartStore } from '../../application-core/cart/cart-store';
import { IndexedDbCartStore } from '../../infrastructure/cart/indexed-db-cart-store';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { CART_PROVIDERS } from './cart.providers';

const TEST = testFakeBackend();

afterEach(async () => {
    await TEST.backend.close();
});

it('binds CartStore to the device store', () => {
    const injector = Injector.create({
        providers: [
            ...CART_PROVIDERS,
            { provide: IndexedDbFakeBackendData, useValue: TEST.backend },
        ],
    });

    const store = injector.get(CartStore);

    expect(store).toBeInstanceOf(IndexedDbCartStore);
});
