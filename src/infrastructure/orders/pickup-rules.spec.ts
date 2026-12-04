import { describe, expect, it } from 'vitest';

import { OrderStatus } from '../../domain/orders/order-status';
import { PickupFailure } from '../../domain/orders/pickup-failure';
import { testRestaurant } from '../../domain/restaurants/menu.testing';
import { Duration } from '../../domain/system/time/duration';
import { arrangements, PICKUP, tirane, valueOf } from './arrangements.testing';
import type { IOrderTimeline } from './order-timeline';
import { planTimeline, statusAt, statusChangesAt } from './order-timeline';
import {
    checkPickupRestaurants,
    markCollected,
    planPickupTimeline,
    pricingPlaceOf,
} from './pickup-rules';
import { DEMO_HOME_ADDRESS } from './sample-orders';
import { UBIGO_STORE } from '../restaurants/sample-restaurants';

const PLAN = Object.freeze({
    placedAt: tirane(13),
    preparationTime: Duration.ofMinutes(10),
    declineReason: null,
});
const ANSWER = Duration.ofSeconds(45);
const TEN_PAST = tirane(13, 10);
const READY_AT = TEN_PAST.plus(ANSWER);
const RESTAURANT = testRestaurant();

describe('a pickup order', () => {
    it('from one restaurant is taken', () => {
        const checked = checkPickupRestaurants(PICKUP, [RESTAURANT]);

        expect(checked).toEqual({ isOk: true, value: PICKUP });
    });

    it('from two restaurants is refused', () => {
        const checked = checkPickupRestaurants(PICKUP, [RESTAURANT, RESTAURANT]);

        expect(checked).toEqual({ isOk: false, code: PickupFailure.OneRestaurantOnly });
    });

    it("from Ubigo's store is refused, its products being delivered only (U220)", () => {
        const checked = checkPickupRestaurants(PICKUP, [UBIGO_STORE.restaurant]);

        expect(checked).toEqual({ isOk: false, code: PickupFailure.NotOffered });
    });

    it('is priced at the restaurant, so no delivery range applies', () => {
        const place = pricingPlaceOf(PICKUP, RESTAURANT, DEMO_HOME_ADDRESS);

        expect(place).toEqual({ position: RESTAURANT.position, city: RESTAURANT.city });
    });

    it('is ready for pickup when its preparation ends, with no driver', () => {
        const timeline = planPickupTimeline(PLAN);

        const status = statusAt(timeline, READY_AT);

        expect(timeline.pickup).toEqual({ readyAt: READY_AT, collectedAt: null });
        expect(timeline.deliveredAt).toEqual(READY_AT);
        expect(timeline.driverAssignedAt).toEqual(READY_AT);
        expect(status).toBe(OrderStatus.ReadyForPickup);
    });

    it('waits at the counter until the restaurant marks it collected', () => {
        const timeline = planPickupTimeline(PLAN);
        const late = tirane(23);

        const status = statusAt(timeline, late);

        expect(status).toBe(OrderStatus.ReadyForPickup);
    });

    it('ends when the restaurant marks it collected', () => {
        const timeline = planPickupTimeline(PLAN);
        const now = tirane(13, 20);

        const result = markCollected(timeline, now);

        const collected: IOrderTimeline = valueOf(result);
        const changes = statusChangesAt(collected, now);
        const statuses = changes.map((change) => change.status);
        expect(statuses).toEqual([
            OrderStatus.AwaitingAcceptance,
            OrderStatus.Preparing,
            OrderStatus.ReadyForPickup,
            OrderStatus.Collected,
        ]);
        expect(collected.pickup?.collectedAt).toEqual(now);
    });

    it('cannot be marked collected before it is ready', () => {
        const timeline = planPickupTimeline(PLAN);
        const early = tirane(13, 5);

        const collected = markCollected(timeline, early);

        expect(collected).toEqual({ isOk: false, code: PickupFailure.NotReady });
    });
});

describe('a delivery', () => {
    const delivery = arrangements();

    it('is priced at its address', () => {
        const place = pricingPlaceOf(delivery, RESTAURANT, DEMO_HOME_ADDRESS);

        expect(place).toEqual({
            position: DEMO_HOME_ADDRESS.position,
            city: DEMO_HOME_ADDRESS.city,
        });
    });

    it('may come from more than one restaurant', () => {
        const checked = checkPickupRestaurants(delivery, [RESTAURANT, RESTAURANT]);

        expect(checked.isOk).toBe(true);
    });

    it("may hold Ubigo's products (U220)", () => {
        const checked = checkPickupRestaurants(delivery, [UBIGO_STORE.restaurant]);

        expect(checked.isOk).toBe(true);
    });

    it('cannot be marked collected', () => {
        const timeline = planTimeline({
            ...PLAN,
            rideToRestaurant: Duration.ofMinutes(4),
            rideToCustomer: Duration.ofMinutes(5),
        });
        const later = tirane(14);

        const collected = markCollected(timeline, later);

        expect(collected).toEqual({ isOk: false, code: PickupFailure.NotPickup });
    });
});
