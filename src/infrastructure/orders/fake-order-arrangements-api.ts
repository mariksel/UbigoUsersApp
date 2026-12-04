import { List } from 'immutable';

import type {
    IOrderArrangementsDetails,
    IPickupDetails,
} from '../../application-core/orders/order-arrangements-details';
import type {
    LeaveAtDoorDefaultFailure,
    OfferedSlotsFailure,
} from '../../application-core/orders/order-arrangements-api';
import { OrderArrangementsApi } from '../../application-core/orders/order-arrangements-api';
import type { ReadOrderFailure } from '../../application-core/orders/orders-api';
import { AccountFailure } from '../../application-core/account/account-failure';
import type { Clock } from '../../application-core/system/time/clock';
import type { Address } from '../../domain/addresses/address';
import type { HandoverFailure } from '../../domain/orders/handover-failure';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { PickupFailure } from '../../domain/orders/pickup-failure';
import type { TimeSlot } from '../../domain/orders/time-slot';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { sampleRestaurant } from '../restaurants/sample-restaurants';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { FakeOrdersApi, IOrderToStore } from './fake-orders-api';
import { failIdCheck, idCheckAt, withheldLinesAt } from './handover-rules';
import type { IPastHandover } from './leave-at-door-rules';
import { leaveAtDoorDefaultFor } from './leave-at-door-rules';
import { ORDER_EXTRAS_STORE } from './order-extras-store';
import type { IPersistedOrderExtras, IStoredOrderExtras } from './persisted-order-extras';
import { orderExtrasOf, persistedOrderExtras } from './persisted-order-extras';
import type { IStoredOrder } from './persisted-order';
import { storedOrderOf } from './persisted-order';
import { ORDERS_STORE } from './orders-store';
import { markCollected } from './pickup-rules';
import { lineNowAt } from './sold-out-rules';
import { offeredSlots } from './schedule-rules';
import { soonestDone } from './slot-reach';

/** Why the restaurant could not mark an order collected. */
export type MarkCollectedFailure =
    typeof OrderFailure.NotFound | typeof PickupFailure.NotPickup | typeof PickupFailure.NotReady;

/** Why Demo could not make an order's ID check fail. */
export type FailIdCheckFailure = typeof OrderFailure.NotFound | typeof HandoverFailure.NoIdCheck;

/** Where and when a pickup order is collected, or null for a delivery. */
function pickupDetailsOf(stored: IStoredOrder): IPickupDetails | null {
    const { pickup } = stored.timeline;
    if (pickup === null) {
        return null;
    }
    const found = sampleRestaurant(stored.order.restaurantId);
    const { restaurant } = required(found, "a pickup order's restaurant");
    return Object.freeze({
        restaurantName: stored.order.restaurantName,
        neighbourhood: restaurant.neighbourhood,
        city: restaurant.city,
        position: restaurant.position,
        readyAt: pickup.readyAt,
    });
}

/**
 * The Orders fake's side of how and when an order arrives (docs/design/modules/orders.md,
 * docs/design/integrations/fake-backend.md): the slots an order can be scheduled for, leaving
 * out those the kitchen and the driver cannot reach (U208); each order's arrangements, pickup
 * details and ID check, kept in the `order-extras` store beside the `orders` store; and the
 * default for leave at the door, each address's last choice (U176, U209). The choices are
 * checked and stored when `FakeOrdersApi` places the order.
 *
 * Besides the port, it offers what Demo needs: the restaurant marking a pickup order collected,
 * and making an order's ID check fail.
 */
export class FakeOrderArrangementsApi extends OrderArrangementsApi {
    private readonly extras: FakeStore<IPersistedOrderExtras>;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly clock: Clock,
        private readonly orders: FakeOrdersApi,
        private readonly customers: FakeSignedInCustomer,
    ) {
        super();
        this.extras = backend.store(ORDER_EXTRAS_STORE);
    }

    offeredSlots(
        restaurantIds: List<RestaurantId>,
        deliverTo: GeoPoint | null,
    ): Promise<Result<List<TimeSlot>, OfferedSlotsFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return Promise.resolve(failure);
        }
        if (restaurantIds.isEmpty()) {
            const empty = fail(OrderFailure.NoItems);
            return Promise.resolve(empty);
        }
        const samples = restaurantIds.map(sampleRestaurant);
        if (samples.includes(undefined)) {
            const unknown = fail(OrderFailure.RestaurantNotFound);
            return Promise.resolve(unknown);
        }
        const found = samples
            .filter((sample): sample is ISampleRestaurant => sample !== undefined)
            .toArray();
        const hours = found.map((sample) => sample.restaurant.openingHours);
        const now = this.clock.now();
        const doneBy = soonestDone(found, deliverTo, now);
        const slots = offeredSlots(now, hours, doneBy);
        const list = List(slots);
        const offered = succeed(list);
        return Promise.resolve(offered);
    }

    async leaveAtDoorDefault(
        address: Address,
    ): Promise<Result<boolean, LeaveAtDoorDefaultFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const customerId = await this.customers.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const records = await this.backend.store(ORDERS_STORE).getAll();
        const theirs = records
            .filter((record) => record.customerId === customerId)
            .map(storedOrderOf);
        const reading = theirs.map((stored) => this.pastHandoverOf(stored));
        const past = await Promise.all(reading);
        const isLeftAtDoor = leaveAtDoorDefaultFor(address, past);
        return succeed(isLeftAtDoor);
    }

    async getArrangements(
        orderId: OrderId,
    ): Promise<Result<IOrderArrangementsDetails, ReadOrderFailure>> {
        const found = await this.orders.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        const stored = found.value;
        const extras = await this.extrasOf(orderId);
        const now = this.clock.now();
        const linesNow = stored.order.lines.map((line, index) =>
            lineNowAt(extras, line, index, now),
        );
        const details: IOrderArrangementsDetails = {
            arrangements: extras.arrangements,
            pickup: pickupDetailsOf(stored),
            idCheck: idCheckAt(extras.handover, stored.timeline, now),
            withheldLines: withheldLinesAt(extras.handover, linesNow, stored.timeline, now),
        };
        const frozen = Object.freeze(details);
        return succeed(frozen);
    }

    /**
     * The restaurant marks a pickup order collected on handover, which ends it (FND-100): Demo's
     * stand-in for the restaurant, since the fake cannot know when the customer arrives.
     */
    markCollected(orderId: OrderId): Promise<Result<IStoredOrder, MarkCollectedFailure>> {
        return this.orders.reviseOrder(orderId, (stored: IStoredOrder, now: Instant) => {
            const collected = markCollected(stored.timeline, now);
            if (!collected.isOk) {
                return Promise.resolve(collected);
            }
            const revised: IOrderToStore = {
                stored: { ...stored, timeline: collected.value },
                alongside: [],
            };
            const success = succeed(revised);
            return Promise.resolve(success);
        });
    }

    /**
     * Demo's "make the ID check fail": at handover the customer shows no ID, so the order's 18+
     * items are not handed over (FND-87).
     */
    failIdCheck(orderId: OrderId): Promise<Result<IStoredOrder, FailIdCheckFailure>> {
        return this.orders.reviseOrder(orderId, async (stored: IStoredOrder, now: Instant) => {
            const extras = await this.extrasOf(orderId);
            const failing = failIdCheck(extras.handover, stored.timeline, now);
            if (!failing.isOk) {
                return failing;
            }
            const changed: IStoredOrderExtras = { ...extras, handover: failing.value };
            const record = persistedOrderExtras(orderId, changed);
            const put = this.extras.putting(record);
            const revised: IOrderToStore = { stored, alongside: [put] };
            return succeed(revised);
        });
    }

    /** A past order as the leave-at-the-door default reads it, with its arrangements. */
    private async pastHandoverOf(stored: IStoredOrder): Promise<IPastHandover> {
        const { order } = stored;
        const extras = await this.extrasOf(order.id);
        return {
            placedAt: order.placedAt,
            deliveryAddress: order.deliveryAddress,
            arrangements: extras.arrangements,
        };
    }

    private async extrasOf(orderId: OrderId): Promise<IStoredOrderExtras> {
        const persisted = await this.extras.get(orderId);
        return orderExtrasOf(persisted);
    }
}
