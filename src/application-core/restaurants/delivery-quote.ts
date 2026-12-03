import type { Money } from '../../domain/system/money/numbers';
import type { Metres } from '../../domain/system/places/numbers';
import type { Duration } from '../../domain/system/time/duration';

/**
 * What delivery from a restaurant to a place costs and takes, as the backend works it out and the
 * app shows it (REQ-DISC-2, REQ-CART-5): the fee in ALL, and the time as a 10-minute range, such
 * as 25–35 min.
 */
export interface IDeliveryQuote {
    /** The delivery fee. */
    readonly fee: Money;
    /** The soonest the order arrives, counted from when the restaurant accepts it. */
    readonly earliest: Duration;
    /** The latest it should arrive, 10 minutes after the soonest. */
    readonly latest: Duration;
    /** The straight-line distance from the restaurant to the place. */
    readonly distance: Metres;
}
