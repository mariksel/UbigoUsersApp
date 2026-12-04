import { List } from 'immutable';

import type { IDeliveryParts, IPartSnapshot } from '../../application-core/orders/delivery-parts';
import { TrackedStop } from '../../domain/tracking/tracked-stop';

/** A part as a stop: Ubigo's warehouse stop has no status of its own (U161, U217). */
function stopOf({ part, version }: IPartSnapshot): TrackedStop {
    return TrackedStop.create({
        restaurantId: part.restaurantId,
        restaurantName: part.restaurantName,
        position: part.position,
        status: version?.status ?? null,
        readyAt: version?.readyAt ?? null,
    });
}

/**
 * A delivery's stops as tracking shows them (FND-62): the parts still on the route in the order
 * the driver visits them, then those dropped, in the order they were placed.
 */
export function trackedStopsOf(parts: IDeliveryParts): List<TrackedStop> {
    const onRoute = parts.stopOrder.flatMap((restaurantId) =>
        parts.parts.filter((snapshot) => snapshot.part.restaurantId === restaurantId),
    );
    const others = parts.parts.filter((snapshot) => !onRoute.includes(snapshot));
    const stops = [...onRoute, ...others].map(stopOf);
    return List(stops);
}
