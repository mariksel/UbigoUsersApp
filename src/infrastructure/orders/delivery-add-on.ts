import type { IAddOnQuote } from '../../application-core/orders/delivery-parts';
import type { IAddOnRequest } from '../../application-core/orders/delivery-request';
import type { QuoteFailure } from '../../application-core/orders/orders-api';
import type { Address } from '../../domain/addresses/address';
import type { IStopPlace } from '../../domain/orders/parts/delivery-limits';
import { StopKind } from '../../domain/orders/parts/stop-kind';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { isUbigoStore } from '../restaurants/ubigo-store';
import { storedPartOf } from './delivery-placing';
import { isWarehousePart } from './delivery-rules';
import { ANSWER_DELAY } from './order-timeline';
import { priceOrder } from './quote-rules';
import type { IStoredDelivery, IStoredPart } from './stored-delivery';

const ADD_ON_GRACE_MINUTES = 5;

/** An addition worked out: what the customer is quoted, and the delivery with it. */
export interface IAddedPart {
    /** What the customer is quoted. */
    readonly quote: IAddOnQuote;
    /** The delivery with the part added and its route planned again. */
    readonly added: IStoredDelivery;
}

/** A part to add: as it will be answered, and as the customer is quoted it, before its answer. */
export interface IAddOn {
    /** The part as stored, with the answer its restaurant will give. */
    readonly part: IStoredPart;
    /** The part as quoted to the customer: going ahead, since its restaurant has not answered. */
    readonly asQuoted: IStoredPart;
}

/**
 * How much later an addition may make a delivery without asking the customer: up to it, it is
 * added and the new time shown; beyond it, the customer confirms first (FND-100, answering U160).
 */
export const LATER_WITHOUT_ASKING = Duration.ofMinutes(ADD_ON_GRACE_MINUTES);

/** Whether an addition moving the arrival from one time to another needs the customer's yes. */
export function needsConfirming(current: Instant, quoted: Instant): boolean {
    const latestWithoutAsking = current.plus(LATER_WITHOUT_ASKING);
    return quoted.isAfter(latestWithoutAsking);
}

/**
 * A part of a delivery as a stop, for the limits of FND-57: Ubigo's products are a warehouse
 * stop, outside them (FND-97).
 */
export function partStopOf(stored: IStoredPart): IStopPlace {
    const { restaurantId, position } = stored.part;
    const kind = isWarehousePart(stored) ? StopKind.Warehouse : StopKind.Restaurant;
    return { restaurantId, kind, position };
}

/**
 * Another restaurant's part added now: priced as a single order is, at the menu's current prices
 * and with the restaurant's own checks, and answered by its restaurant as a placed part is, 45
 * seconds after it is added (docs/design/integrations/fake-backend.md#decline-and-cancel).
 * Ubigo's products are confirmed at once, as their warehouse neither accepts nor declines (U161).
 */
export function addOnOf(
    sample: ISampleRestaurant,
    request: IAddOnRequest,
    address: Address,
    now: Instant,
): Result<IAddOn, QuoteFailure> {
    const { position, city } = address;
    const priced = priceOrder(sample, request.items, { position, city }, now);
    if (!priced.isOk) {
        return priced;
    }
    const answerAt = isUbigoStore(sample) ? now : now.plus(ANSWER_DELAY);
    const part = storedPartOf(priced.value, answerAt, now);
    const asQuoted: IStoredPart =
        part.declineReason === null ? part : { ...part, declineReason: null };
    return succeed({ part, asQuoted });
}
