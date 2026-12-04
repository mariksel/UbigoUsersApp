import { List } from 'immutable';

import type { ISubscription } from '../../application-core/system/subscription';
import type { TrackOrderFailure } from '../../application-core/tracking/tracking-api';
import { TrackingApi } from '../../application-core/tracking/tracking-api';
import type { OrderStatus } from '../../domain/orders/order-status';
import type { OrderId } from '../../domain/system/ids/order-id';
import { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { Driver } from '../../domain/tracking/driver';
import { DriverPhase } from '../../domain/tracking/driver-phase';
import { TrackedOrder } from '../../domain/tracking/tracked-order';
import { Vehicle } from '../../domain/tracking/vehicle';
import { HOME_POSITION } from '../orders/order-snapshot.testing';

const RESTAURANT = { latitude: 41.3275, longitude: 19.8105 };
const DRIVER = { latitude: 41.3268, longitude: 19.813 };

/** Where the test restaurant is. */
export const RESTAURANT_POSITION = GeoPoint.at(RESTAURANT.latitude, RESTAURANT.longitude);

/** Where the test driver is, on the way. */
export const DRIVER_POSITION = GeoPoint.at(DRIVER.latitude, DRIVER.longitude);

/** How a test order is tracked. */
export interface ITestTrackedFields {
    readonly orderId: OrderId;
    readonly status: OrderStatus;
    readonly asOf: Instant;
    readonly estimatedArrivalAt: Instant | null;
    /** Whether a driver rides it, Arben on a scooter. */
    readonly hasDriver: boolean;
}

/** A test order's tracking, with or without its driver. */
export function testTracked(fields: ITestTrackedFields): TrackedOrder {
    const { hasDriver } = fields;
    return TrackedOrder.create({
        orderId: fields.orderId,
        status: fields.status,
        driver: hasDriver ? Driver.create({ firstName: 'Arben', vehicle: Vehicle.Scooter }) : null,
        driverPhase: hasDriver ? DriverPhase.ToCustomer : DriverPhase.NotAssigned,
        driverPosition: hasDriver ? DRIVER_POSITION : null,
        restaurantPosition: RESTAURANT_POSITION,
        deliveryPosition: HOME_POSITION,
        routeAhead: hasDriver ? List([DRIVER_POSITION, HOME_POSITION]) : List(),
        stops: List(),
        estimatedArrivalAt: fields.estimatedArrivalAt,
        asOf: fields.asOf,
    });
}

/** The Tracking backend for UI tests: it calls each watcher back with what it is told. */
export class StubTrackingApi extends TrackingApi {
    private listeners: readonly ((tracked: TrackedOrder) => void)[] = [];
    /** The orders watched, in order. */
    watched: readonly OrderId[] = [];

    /** How many watchers are listening. */
    get watcherCount(): number {
        return this.listeners.length;
    }

    trackOrder(): Promise<Result<TrackedOrder, TrackOrderFailure>> {
        const notUsed = new Error('Not used by these screens.');
        return Promise.reject(notUsed);
    }

    watchOrder(orderId: OrderId, listener: (tracked: TrackedOrder) => void): ISubscription {
        this.watched = [...this.watched, orderId];
        this.listeners = [...this.listeners, listener];
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((known) => known !== listener);
            },
        };
    }

    /** Tells the watchers where the order is now. */
    emit(tracked: TrackedOrder): void {
        this.listeners.forEach((listener) => {
            listener(tracked);
        });
    }
}
