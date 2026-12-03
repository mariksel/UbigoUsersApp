import type { ReadOrderFailure } from '../../application-core/orders/orders-api';
import { AccountFailure } from '../../application-core/account/account-failure';
import { OrderFailure } from '../../domain/orders/order-failure';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { unreachable } from '../../domain/system/validation/unreachable';

/** Where reading an order, or the list, has got. */
export const LoadState = {
    Loading: 'loading',
    /** No one is signed in, or the session ended: the screen asks to sign in. */
    SignedOut: 'signedOut',
    /** The order is not the customer's, or does not exist. */
    NotFound: 'notFound',
    /** The backend could not be reached: the screen offers to try again. */
    Failed: 'failed',
    Ready: 'ready',
} as const;

/** One of the values of {@link LoadState}. */
export type LoadState = (typeof LoadState)[keyof typeof LoadState];

/** What a screen shows for a failure to read an order or the list. */
export function loadStateOf(failure: ReadOrderFailure): LoadState {
    switch (failure) {
        case AccountFailure.SessionEnded:
            return LoadState.SignedOut;
        case OrderFailure.NotFound:
            return LoadState.NotFound;
        case NetworkFailure.Unavailable:
            return LoadState.Failed;
        default:
            return unreachable(failure);
    }
}
