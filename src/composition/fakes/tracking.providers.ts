import type { Provider } from '@angular/core';

import { MapProvider } from '../../application-core/maps/map-provider';
import { Clock } from '../../application-core/system/time/clock';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { TrackingApi } from '../../application-core/tracking/tracking-api';
import { Duration } from '../../domain/system/time/duration';
import { FakeDeliveryPartsApi } from '../../infrastructure/orders/fake-delivery-parts-api';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { RidePlanner } from '../../infrastructure/orders/ride-planner';
import { RoutePlanner } from '../../infrastructure/orders/route-planner';
import { SimulatedClock } from '../../infrastructure/system/time/simulated-clock';
import { FakeTrackingApi } from '../../infrastructure/tracking/fake-tracking-api';
import { MapRidePlanner } from '../../infrastructure/tracking/map-ride-planner';
import { MapRoutePlanner } from '../../infrastructure/tracking/map-route-planner';

/** How often a watched order's driver moves on screen, in real time (fake-backend.md). */
const POSITION_INTERVAL = Duration.ofSeconds(2);

/** The position interval in simulated time: 2 real seconds at the clock's speed. */
function positionIntervalOf(clock: Clock): () => Duration {
    return (): Duration => {
        const speed = clock instanceof SimulatedClock ? clock.speed : 1;
        return POSITION_INTERVAL.times(speed);
    };
}

/**
 * Binds Tracking's port to its fake (docs/design/modules/tracking.md), and gives the Orders fake
 * its RidePlanner and RoutePlanner on the map, so an order's timeline and its driver's route
 * agree.
 * `FakeTrackingApi` is also provided as itself, for Demo's "move the driver on". Needs the Orders
 * and delivery parts providers, Maps' MapProvider, and System's Clock and Scheduler.
 */
export const TRACKING_PROVIDERS: readonly Provider[] = [
    {
        provide: RidePlanner,
        useFactory: (maps: MapProvider): RidePlanner => new MapRidePlanner(maps),
        deps: [MapProvider],
    },
    {
        provide: RoutePlanner,
        useFactory: (maps: MapProvider): RoutePlanner => new MapRoutePlanner(maps),
        deps: [MapProvider],
    },
    {
        provide: FakeTrackingApi,
        useFactory: (
            orders: FakeOrdersApi,
            deliveries: FakeDeliveryPartsApi,
            maps: MapProvider,
            clock: Clock,
            scheduler: Scheduler,
        ): FakeTrackingApi => {
            const interval = positionIntervalOf(clock);
            return new FakeTrackingApi(orders, deliveries, maps, clock, scheduler, interval);
        },
        deps: [FakeOrdersApi, FakeDeliveryPartsApi, MapProvider, Clock, Scheduler],
    },
    { provide: TrackingApi, useExisting: FakeTrackingApi },
];
