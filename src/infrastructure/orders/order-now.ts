import { List } from 'immutable';

import type { OrderLine } from '../../domain/orders/order-line';
import type { Money } from '../../domain/system/money/numbers';
import type { Instant } from '../../domain/system/time/instant';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { sampleRestaurant } from '../restaurants/sample-restaurants';
import { partsAheadAt } from './delivery-rules';
import { idCheckAt } from './handover-rules';
import { IdCheck } from '../../domain/orders/id-check';
import type { IStoredOrder } from './persisted-order';
import type { IStoredOrderExtras } from './persisted-order-extras';
import { lineNowAt } from './sold-out-rules';
import type { IStoredDelivery } from './stored-delivery';

/** One part of an order as it stands at a moment: its restaurant, its items, its normal fee. */
export interface IPartNow {
    /** The restaurant or shop. */
    readonly sample: ISampleRestaurant;
    /** Its items now. */
    readonly lines: List<OrderLine>;
    /** Its normal delivery fee to the address, for when it is the first part going ahead. */
    readonly normalDeliveryFee: Money;
}

/** The order's line indexes not handed over at a moment, as its ID check failed (FND-87). */
function withheldAt(
    stored: IStoredOrder,
    extras: IStoredOrderExtras,
    now: Instant,
): ReadonlySet<number> {
    const check = idCheckAt(extras.handover, stored.timeline, now);
    return check === IdCheck.Failed ? new Set(extras.handover.ageRestrictedLines) : new Set();
}

/**
 * An order's parts as they stand at a moment, which it is priced again by as it changes (FND-59,
 * FND-61, FND-77, FND-87, FND-100): the parts going ahead, a declined or cancelled one left out;
 * each line placed with the order as it stands, its approved substitute in its place, and left
 * out once removed as sold out or not handed over for want of ID; and the items added since.
 * Lines placed with the order are counted across its placed parts in order, as its own lines
 * are. A part whose restaurant the backend no longer knows is left out.
 */
export function orderPartsAt(
    stored: IStoredOrder,
    delivery: IStoredDelivery,
    extras: IStoredOrderExtras,
    now: Instant,
): readonly IPartNow[] {
    const withheld = withheldAt(stored, extras, now);
    const partsAhead = partsAheadAt(delivery, stored.timeline, now);
    const ahead = new Set(partsAhead);
    const placedSizes = delivery.parts.map((part) =>
        part.part.wasAddedOn() ? 0 : part.part.lines.size,
    );
    return delivery.parts.flatMap((part, partIndex) => {
        const sample = sampleRestaurant(part.part.restaurantId);
        if (!ahead.has(part) || sample === undefined) {
            return [];
        }
        const offset = placedSizes.slice(0, partIndex).reduce((sum, size) => sum + size, 0);
        const isPlaced = !part.part.wasAddedOn();
        const lines = part.part.lines.flatMap((line, lineIndex) => {
            const index = offset + lineIndex;
            if (isPlaced && withheld.has(index)) {
                return [];
            }
            const current = isPlaced ? lineNowAt(extras, line, index, now) : line;
            return current === undefined ? [] : [current];
        });
        return [{ sample, lines: List(lines), normalDeliveryFee: part.deliveryFee }];
    });
}
