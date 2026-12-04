import { GroupOrderStatus } from '../../domain/group-orders/group-order-status';
import { Illustration } from '../../domain/restaurants/illustration';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { toIsoTime } from '../system/time/iso-time';
import type { IPersistedGroupOrder } from './persisted-group-order';
import { GROUP_ORDER_SCHEMA_VERSION } from './persisted-group-order';

/** The sample group order's invite code, in U207's form: its link is `/group/7K2M-QX9P`. */
export const SAMPLE_JOIN_CODE = '7K2M-QX9P';

/** The sample group order's ID. */
export const SAMPLE_GROUP_ORDER_ID = 'sample-group-order';

/** How long before the store is seeded the host started it, and the friend joined. */
const MINUTES_BEFORE = { started: 10, joined: 6 } as const;
const STARTED_BEFORE = Duration.ofMinutes(MINUTES_BEFORE.started);
const JOINED_BEFORE = Duration.ofMinutes(MINUTES_BEFORE.joined);

/** The demo customer and the sample friend Ana, as Account's sample data has them. */
const HOST_ID = 'demo-customer';
const FRIEND_ID = 'sample-friend-ana';
const VESA_ID = 'pizzeria-vesa';

/**
 * The group-orders store's sample data (FND-75, FND-100, U207, U212), as of when it is seeded:
 * one open group order from Pizzeria Vesa that the demo customer hosts, with invite code
 * `7K2M-QX9P`. The sample friend Ana has joined; the host has added a small Margherita and Ana a
 * Caesar salad. Names, prices and the position are Pizzeria Vesa's sample data. Raise the store's
 * seed version when it changes.
 */
export function sampleGroupOrders(seededAt: Instant): readonly IPersistedGroupOrder[] {
    const startedAt = seededAt.minus(STARTED_BEFORE);
    const joinedAt = seededAt.minus(JOINED_BEFORE);
    return [
        {
            schemaVersion: GROUP_ORDER_SCHEMA_VERSION,
            groupOrderId: SAMPLE_GROUP_ORDER_ID,
            joinToken: SAMPLE_JOIN_CODE,
            hostId: HOST_ID,
            startKey: 'sample-group-order-start',
            startedAt: toIsoTime(startedAt),
            members: [
                {
                    customerId: HOST_ID,
                    firstName: 'Demo',
                    lastName: 'Customer',
                    joinedAt: toIsoTime(startedAt),
                },
                {
                    customerId: FRIEND_ID,
                    firstName: 'Ana',
                    lastName: 'Demo',
                    joinedAt: toIsoTime(joinedAt),
                },
            ],
            restaurants: [
                {
                    restaurantId: VESA_ID,
                    name: 'Pizzeria Vesa',
                    latitude: 41.3265,
                    longitude: 19.8065,
                },
            ],
            lines: [
                {
                    memberId: HOST_ID,
                    restaurantId: VESA_ID,
                    menuItemId: 'vesa-margherita',
                    name: 'Margherita',
                    illustration: Illustration.Pizza,
                    priceLek: 750,
                    options: [{ optionId: 'size-small', name: 'Small · 26 cm', extraPriceLek: 0 }],
                    quantity: 1,
                },
                {
                    memberId: FRIEND_ID,
                    restaurantId: VESA_ID,
                    menuItemId: 'vesa-caesar-salad',
                    name: 'Caesar salad',
                    illustration: Illustration.Salad,
                    priceLek: 650,
                    options: [],
                    quantity: 1,
                },
            ],
            appliedKeys: [],
            status: GroupOrderStatus.Open,
            orderId: null,
        },
    ];
}
