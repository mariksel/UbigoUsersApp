import { describe, expect, it } from 'vitest';

import { OrderStatus } from '../../domain/orders/order-status';
import { StepState } from '../system/components/status-stepper/status-steps-view';
import { minutesAfterPlacing, testSnapshot } from '../orders/order-snapshot.testing';
import { DRIVER_POSITION, RESTAURANT_POSITION, testTracked } from './tracked-order.testing';
import { trackingView } from './tracking-view';

const WAITING = testSnapshot();
const PREPARING = testSnapshot({ statuses: [OrderStatus.Preparing] });
const ON_THE_WAY = testSnapshot({ statuses: [OrderStatus.Preparing, OrderStatus.OnTheWay] });
const ARRIVAL = minutesAfterPlacing(40);

describe('the tracking screen while the order waits for the restaurant', () => {
    it('says so, with the restaurant, and offers to cancel', () => {
        const view = trackingView(WAITING, undefined);

        expect(view.caption).toBe('Order UB-4821 · Pizzeria Vesa');
        expect(view.title).toBe('Waiting for the restaurant');
        expect(view.subtitle).toBe(
            'We will let you know as soon as Pizzeria Vesa accepts your order.',
        );
        expect(view.isCancelShown).toBe(true);
        expect(view.isNoticeShown).toBe(false);
    });

    it('shows the five steps, the second current, with the expected arrival last', () => {
        const view = trackingView(WAITING, undefined);

        const steps = view.steps.map((step) => [step.label, step.detail, step.state]);
        expect(steps).toEqual([
            ['Order placed', '19:12', StepState.Done],
            ['Waiting for Pizzeria Vesa to accept', 'Sent 19:12', StepState.Current],
            ['Preparing', '', StepState.Upcoming],
            ['On the way', '', StepState.Upcoming],
            ['Delivered', 'Expected around 19:52', StepState.Upcoming],
        ]);
    });

    it('shows no map until the tracking is read', () => {
        const view = trackingView(WAITING, undefined);

        expect(view.map).toBeNull();
        expect(view.mapLabel).toBe('Map of the restaurant and the delivery address');
    });

    it('shows the restaurant and the address, but no driver, before one is assigned', () => {
        const tracked = testTracked({
            orderId: WAITING.order.id,
            status: OrderStatus.AwaitingAcceptance,
            asOf: minutesAfterPlacing(1),
            estimatedArrivalAt: ARRIVAL,
            hasDriver: false,
        });

        const view = trackingView(WAITING, tracked);

        expect(view.map).toMatchObject({ restaurant: RESTAURANT_POSITION, driver: null });
        expect(view.map?.route).toBeNull();
    });
});

describe('the tracking screen once the restaurant has accepted', () => {
    it('gives the arrival time of day and how long until then', () => {
        const tracked = testTracked({
            orderId: PREPARING.order.id,
            status: OrderStatus.Preparing,
            asOf: minutesAfterPlacing(28),
            estimatedArrivalAt: ARRIVAL,
            hasDriver: true,
        });

        const view = trackingView(PREPARING, tracked);

        expect(view.title).toBe('Arriving at 19:52');
        expect(view.subtitle).toBe('In about 12 min · Pizzeria Vesa is preparing your order');
        expect(view.isCancelShown).toBe(false);
        expect(view.isNoticeShown).toBe(true);
    });

    it('says the restaurant accepted, with the preparation time', () => {
        const view = trackingView(PREPARING, undefined);

        const restaurantStep = view.steps[1];
        expect(restaurantStep).toMatchObject({
            label: 'Accepted by Pizzeria Vesa',
            detail: '19:14 · ready in about 20 min',
            state: StepState.Done,
        });
        expect(view.subtitle).toBe('Pizzeria Vesa is preparing your order');
    });

    it('shows the driver and the way ahead on the map, and names the driver', () => {
        const tracked = testTracked({
            orderId: ON_THE_WAY.order.id,
            status: OrderStatus.OnTheWay,
            asOf: minutesAfterPlacing(30),
            estimatedArrivalAt: ARRIVAL,
            hasDriver: true,
        });

        const view = trackingView(ON_THE_WAY, tracked);

        expect(view.map?.driver).toBe(DRIVER_POSITION);
        expect(view.map?.route?.points.size).toBe(2);
        expect(view.mapLabel).toBe('Map of the delivery: Arben is riding with your order');
        expect(view.subtitle).toBe('In about 10 min · your driver is on the way');
    });

    it('says the pick-up time while on the way, the fourth step current', () => {
        const view = trackingView(ON_THE_WAY, undefined);

        const states = view.steps.map((step) => step.state);
        expect(view.steps[3]?.detail).toBe('Picked up 19:38');
        expect(states).toEqual([
            StepState.Done,
            StepState.Done,
            StepState.Done,
            StepState.Current,
            StepState.Upcoming,
        ]);
    });

    it('says any minute now once the arrival time has come', () => {
        const tracked = testTracked({
            orderId: ON_THE_WAY.order.id,
            status: OrderStatus.OnTheWay,
            asOf: minutesAfterPlacing(45),
            estimatedArrivalAt: ARRIVAL,
            hasDriver: true,
        });

        const view = trackingView(ON_THE_WAY, tracked);

        expect(view.subtitle).toBe('Any minute now · your driver is on the way');
    });
});

describe('the tracking steps of an order that has ended', () => {
    it('are all done once delivered, with the delivery time', () => {
        const delivered = testSnapshot({
            statuses: [OrderStatus.Preparing, OrderStatus.OnTheWay, OrderStatus.Delivered],
        });

        const view = trackingView(delivered, undefined);

        const stateList = view.steps.map((step) => step.state);
        const states = new Set(stateList);
        expect([...states]).toEqual([StepState.Done]);
        expect(view.steps[4]?.detail).toBe('19:52');
        expect(view.title).toBe('Delivered');
    });
});
