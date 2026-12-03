import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import { OrderFailure } from '../../domain/orders/order-failure';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { LoadState, loadStateOf } from './load-state';

describe('what a screen shows when an order cannot be read', () => {
    it.each([
        [AccountFailure.SessionEnded, LoadState.SignedOut],
        [OrderFailure.NotFound, LoadState.NotFound],
        [NetworkFailure.Unavailable, LoadState.Failed],
    ])('is, for %s, %s', (failure, state) => {
        const shown = loadStateOf(failure);

        expect(shown).toBe(state);
    });
});
