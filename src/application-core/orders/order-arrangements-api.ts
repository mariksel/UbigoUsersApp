import type { List } from 'immutable';

import type { OrderFailure } from '../../domain/orders/order-failure';
import type { TimeSlot } from '../../domain/orders/time-slot';
import type { Address } from '../../domain/addresses/address';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { IOrderArrangementsDetails } from './order-arrangements-details';
import type { AccountFailure } from '../account/account-failure';
import type { ReadOrderFailure } from './orders-api';

/** Why the slots could not be listed. */
export type OfferedSlotsFailure =
    typeof OrderFailure.NoItems | typeof OrderFailure.RestaurantNotFound | NetworkFailure;

/** Why the default for leave at the door could not be read. */
export type LeaveAtDoorDefaultFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/**
 * The backend's side of how and when an order arrives (docs/design/modules/orders.md): the slots
 * an order can be scheduled for (FND-73, FND-100), and, for a placed order, what the customer
 * chose, where and when a pickup order is collected (FND-74), and its ID check (FND-87). The
 * choices themselves are sent with the order, in `IQuoteRequest.arrangements`. The fake is
 * `FakeOrderArrangementsApi`; an HTTP adapter replaces it in I04.
 */
export abstract class OrderArrangementsApi {
    /**
     * The 15-minute slots an order from these restaurants can be scheduled for now, earliest
     * first: later today, from 30 minutes ahead, within every restaurant's opening hours. A
     * restaurant closed now offers the slots after it opens. A slot the kitchen and the driver
     * cannot reach by its start is not offered (U208): the order is delivered to the position
     * given, or collected when it is null.
     */
    abstract offeredSlots(
        restaurantIds: List<RestaurantId>,
        deliverTo: GeoPoint | null,
    ): Promise<Result<List<TimeSlot>, OfferedSlotsFailure>>;

    /**
     * Whether "leave at the door" starts on at checkout for an address: the signed-in customer's
     * last choice for it, in their latest delivery to the same place; off when they have none
     * (FND-100, U176, U209). The customer can change it for each order.
     */
    abstract leaveAtDoorDefault(
        address: Address,
    ): Promise<Result<boolean, LeaveAtDoorDefaultFailure>>;

    /** How and when one of the signed-in customer's orders arrives, as it is now. */
    abstract getArrangements(
        orderId: OrderId,
    ): Promise<Result<IOrderArrangementsDetails, ReadOrderFailure>>;
}
