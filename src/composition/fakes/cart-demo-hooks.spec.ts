import { describe, expect, it } from 'vitest';

import { IndexedDbCartStore } from '../../infrastructure/cart/indexed-db-cart-store';
import { sampleCart } from '../../infrastructure/cart/sample-cart';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { CartDemoHooks } from './cart-demo-hooks';

/** The cart's demo hooks over a cart store on fresh storage. */
function testHooks(): { hooks: CartDemoHooks; store: IndexedDbCartStore } {
    const { backend } = testFakeBackend();
    const store = new IndexedDbCartStore(backend);
    const hooks = new CartDemoHooks(store);
    return { hooks, store };
}

describe('the cart demo hooks', () => {
    it('keep the sample cart on the device', async () => {
        const { hooks, store } = testHooks();

        const outcome = await hooks.fillSampleCart();

        const kept = await store.load();
        const expected = sampleCart();
        expect(outcome.isOk).toBe(true);
        expect(kept).toEqual(expected);
    });

    it('empty the cart kept on the device', async () => {
        const { hooks, store } = testHooks();
        await hooks.fillSampleCart();

        const outcome = await hooks.emptyCart();

        const kept = await store.load();
        expect(outcome.isOk).toBe(true);
        expect(kept).toBeUndefined();
    });
});
