import type { IQuoteRequest } from '../../application-core/orders/order-request';
import type { QuoteFailure } from '../../application-core/orders/orders-api';
import type { HandoverChoiceFailure } from '../../domain/orders/handover-failure';
import { OrderArrangements } from '../../domain/orders/order-arrangements';
import { PriceBreakdown } from '../../domain/orders/price-breakdown';
import { NO_MONEY } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { ageRestrictedLinesOf, checkHandoverChoices } from './handover-rules';
import type { IStoredOrderExtras } from './persisted-order-extras';
import { NO_EXTRAS } from './persisted-order-extras';
import { checkPickupRestaurants, pricingPlaceOf } from './pickup-rules';
import type { IPricedOrder } from './quote-rules';
import { priceOrder } from './quote-rules';
import { checkSlot } from './schedule-rules';
import { soonestDone } from './slot-reach';

/** The arrangements a request asks for; none given, a delivery as soon as possible. */
export const arrangementsOf = (request: IQuoteRequest): OrderArrangements =>
    request.arrangements ?? OrderArrangements.standard;

/** A priced order without its delivery fee, as for pickup (FND-74). */
function withoutDeliveryFee(priced: IPricedOrder): IPricedOrder {
    const linePrices = priced.lines.map((line) => line.linePrice());
    const prices = PriceBreakdown.of(linePrices, NO_MONEY);
    return Object.freeze({ ...priced, prices });
}

/**
 * Prices one restaurant's order for its arrangements (FND-73, FND-74, FND-100): a scheduled
 * order's slot must be later today, from 30 minutes ahead, within the opening hours, and one the
 * kitchen and the driver can reach (U208); the restaurant need only be open then, so one closed
 * now takes slots after it opens. A pickup order is priced at the restaurant, so no delivery
 * range applies, and has no delivery fee; Ubigo's store offers no pickup (U220).
 */
export function priceArranged(
    sample: ISampleRestaurant,
    request: IQuoteRequest,
    now: Instant,
): Result<IPricedOrder, QuoteFailure> {
    const arrangements = arrangementsOf(request);
    const collectable = checkPickupRestaurants(arrangements, [sample.restaurant]);
    if (!collectable.isOk) {
        return collectable;
    }
    const { slot } = arrangements;
    if (slot !== null) {
        const deliverTo = arrangements.isPickup() ? null : request.deliveryAddress.position;
        const doneBy = soonestDone([sample], deliverTo, now);
        const checked = checkSlot(slot, now, [sample.restaurant.openingHours], doneBy);
        if (!checked.isOk) {
            return checked;
        }
    }
    const place = pricingPlaceOf(arrangements, sample.restaurant, request.deliveryAddress);
    const at = slot?.start ?? now;
    const priced = priceOrder(sample, request.items, place, at);
    if (!priced.isOk || !arrangements.isPickup()) {
        return priced;
    }
    const pickup = withoutDeliveryFee(priced.value);
    return succeed(pickup);
}

/**
 * Checks a priced order's handover choices when it is placed (FND-87, FND-89), and gives what
 * the fake keeps with it: its arrangements, no sold-out prompts yet, and whether it holds 18+
 * items. The cash due is what the driver or the counter is to collect: nothing when paid by card.
 */
export function placingExtras(
    request: IQuoteRequest,
    priced: IPricedOrder,
    cashDue: Money,
): Result<IStoredOrderExtras, HandoverChoiceFailure> {
    const arrangements = arrangementsOf(request);
    const ageRestrictedLines = ageRestrictedLinesOf(priced.lines, priced.sample.menu);
    const hasAgeRestricted = ageRestrictedLines.length > 0;
    const checked = checkHandoverChoices(arrangements, cashDue, hasAgeRestricted);
    if (!checked.isOk) {
        return checked;
    }
    const extras: IStoredOrderExtras = {
        ...NO_EXTRAS,
        arrangements,
        handover: Object.freeze({ ageRestrictedLines, isIdCheckFailing: false }),
    };
    const frozen = Object.freeze(extras);
    return succeed(frozen);
}
