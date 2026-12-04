import type { Address } from '../../domain/addresses/address';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import type { Instant } from '../../domain/system/time/instant';

/** A customer's past order as the leave-at-the-door default reads it. */
export interface IPastHandover {
    /** When it was placed. */
    readonly placedAt: Instant;
    /** Where it was delivered, or would have been. */
    readonly deliveryAddress: Address;
    /** How it was to arrive and be handed over. */
    readonly arrangements: OrderArrangements;
}

/**
 * Whether "leave at the door" starts on for an address (FND-100, U176, U209): the choice made in
 * the latest delivery to the same place, whatever became of it; off when there is none. Pickup
 * orders have no door, so they do not count.
 */
export function leaveAtDoorDefaultFor(
    address: Address,
    orders: readonly IPastHandover[],
): boolean {
    const latest = orders
        .filter((order) => !order.arrangements.isPickup())
        .filter((order) => order.deliveryAddress.isSamePlaceAs(address))
        .reduce<IPastHandover | undefined>(
            (found, order) =>
                found === undefined || order.placedAt.isAfter(found.placedAt) ? order : found,
            undefined,
        );
    return latest?.arrangements.isLeftAtDoor ?? false;
}
