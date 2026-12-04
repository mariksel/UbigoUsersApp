import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toMenuItemId } from '../../restaurants/menu-item-id';
import { toRestaurantId } from '../../system/ids/restaurant-id';
import { toCount } from '../../system/math/math';
import { toMoney } from '../../system/money/numbers';
import { GeoPoint } from '../../system/places/geo-point';
import { Duration } from '../../system/time/duration';
import { Instant } from '../../system/time/instant';
import { CancelledBy } from '../cancelled-by';
import { DeclineReason } from '../decline-reason';
import { OrderLine } from '../order-line';
import type { IStopPlace } from './delivery-limits';
import { checkDeliveryStops, MAX_RESTAURANTS_PER_DELIVERY } from './delivery-limits';
import { DeliveryPart } from './delivery-part';
import { PartFailure } from './part-failure';
import { hasPartDropped, PartStatus } from './part-status';
import { PartVersion } from './part-version';
import { StopKind } from './stop-kind';

const FIRST = GeoPoint.at(41.325, 19.8131);
/** About 1.9 km north of the first. */
const NEAR = GeoPoint.at(41.342, 19.8131);
/** About 2.1 km north of the first. */
const FAR = GeoPoint.at(41.344, 19.8131);
const NOW = Instant.ofEpochMilliseconds(1_796_299_200_000);
const RESTAURANT = toRestaurantId('kodra-burger-co');

function stop(id: string, position: GeoPoint, kind: StopKind = StopKind.Restaurant): IStopPlace {
    return { restaurantId: toRestaurantId(id), kind, position };
}

const LINE = OrderLine.create({
    menuItemId: toMenuItemId('kodra-fries'),
    name: 'Fries',
    price: toMoney(250),
    options: List(),
    quantity: toCount(2),
    isAgeRestricted: false,
});

describe("a delivery's limits", () => {
    it.each<[string, readonly IStopPlace[]]>([
        ['one restaurant', [stop('a', FIRST)]],
        [
            'three restaurants within 2 km of the first',
            [stop('a', FIRST), stop('b', NEAR), stop('c', NEAR)],
        ],
        [
            'a warehouse farther than 2 km, as a fourth stop',
            [
                stop('a', FIRST),
                stop('b', NEAR),
                stop('c', NEAR),
                stop('w', FAR, StopKind.Warehouse),
            ],
        ],
    ])('allow %s', (_name, stops) => {
        const checked = checkDeliveryStops(FIRST, stops);

        expect(checked.isOk).toBe(true);
    });

    it.each<[string, readonly IStopPlace[], PartFailure]>([
        [
            'a fourth restaurant',
            [stop('a', FIRST), stop('b', NEAR), stop('c', NEAR), stop('d', NEAR)],
            PartFailure.TooManyRestaurants,
        ],
        [
            'a restaurant farther than 2 km',
            [stop('a', FIRST), stop('b', FAR)],
            PartFailure.RestaurantTooFar,
        ],
        [
            'a restaurant twice',
            [stop('a', FIRST), stop('a', FIRST)],
            PartFailure.RestaurantRepeated,
        ],
    ])('refuse %s', (_name, stops, code) => {
        const checked = checkDeliveryStops(FIRST, stops);

        expect(checked).toEqual({ isOk: false, code });
    });

    it('measure from the first restaurant given, not the first stop', () => {
        const checked = checkDeliveryStops(FAR, [stop('a', FIRST)]);

        expect(checked).toEqual({ isOk: false, code: PartFailure.RestaurantTooFar });
    });

    it('combine at most three restaurants', () => {
        expect(MAX_RESTAURANTS_PER_DELIVERY).toBe(3);
    });
});

describe('a part of a delivery', () => {
    it("costs its lines' prices, and says whether it was added after placing", () => {
        const part = DeliveryPart.create({
            restaurantId: RESTAURANT,
            restaurantName: 'Kodra Burger Co.',
            position: FIRST,
            lines: List([LINE]),
            addedAt: NOW,
        });

        const subtotal = part.itemsSubtotal();
        const wasAddedOn = part.wasAddedOn();

        expect(subtotal).toBe(500);
        expect(wasAddedOn).toBe(true);
        const isFrozen = Object.isFrozen(part);
        expect(isFrozen).toBe(true);
    });

    it.each<[string, string, readonly OrderLine[]]>([
        ['a name', ' ', [LINE]],
        ['lines', 'Kodra Burger Co.', []],
    ])('needs %s', (_name, restaurantName, lines) => {
        const making = (): DeliveryPart =>
            DeliveryPart.create({
                restaurantId: RESTAURANT,
                restaurantName,
                position: FIRST,
                lines: List(lines),
                addedAt: null,
            });

        expect(making).toThrow(RangeError);
    });
});

const FIFTEEN_MINUTES = Duration.ofMinutes(15);

function version(
    status: PartStatus,
    details: Partial<
        Pick<PartVersion, 'preparationTime' | 'declineReason' | 'cancelledBy' | 'readyAt'>
    > = {},
): PartVersion {
    return PartVersion.create({
        restaurantId: RESTAURANT,
        status,
        preparationTime: details.preparationTime ?? null,
        declineReason: details.declineReason ?? null,
        cancelledBy: details.cancelledBy ?? null,
        readyAt: details.readyAt ?? null,
    });
}

/** A version with the details its status needs. */
function fittingVersion(status: PartStatus): PartVersion {
    const isAccepted = status === PartStatus.Preparing || status === PartStatus.PickedUp;
    return version(status, {
        preparationTime: isAccepted ? FIFTEEN_MINUTES : null,
        declineReason: status === PartStatus.Declined ? DeclineReason.KitchenBusy : null,
        cancelledBy: status === PartStatus.Cancelled ? CancelledBy.Customer : null,
    });
}

describe("a part's version", () => {
    it.each<[PartStatus, boolean, boolean]>([
        [PartStatus.Waiting, false, true],
        [PartStatus.Preparing, false, false],
        [PartStatus.PickedUp, false, false],
        [PartStatus.Declined, true, false],
        [PartStatus.Cancelled, true, false],
    ])(
        'when %s, has dropped: %s, and can be cancelled: %s',
        (status, isDropped, isCancellable) => {
            const made = fittingVersion(status);

            const hasDropped = made.hasDropped();
            const canCancel = made.canBeCancelled();
            const hasStatusDropped = hasPartDropped(status);
            expect(hasDropped).toBe(isDropped);
            expect(canCancel).toBe(isCancellable);
            expect(hasStatusDropped).toBe(isDropped);
        },
    );

    it.each<[string, () => PartVersion]>([
        [
            'a decline reason while waiting',
            (): PartVersion =>
                version(PartStatus.Waiting, { declineReason: DeclineReason.KitchenBusy }),
        ],
        ['no reason when declined', (): PartVersion => version(PartStatus.Declined)],
        ['no canceller when cancelled', (): PartVersion => version(PartStatus.Cancelled)],
        ['no preparation time once accepted', (): PartVersion => version(PartStatus.Preparing)],
        [
            'a preparation time while waiting',
            (): PartVersion => version(PartStatus.Waiting, { preparationTime: FIFTEEN_MINUTES }),
        ],
        [
            'a ready time once declined',
            (): PartVersion =>
                version(PartStatus.Declined, {
                    declineReason: DeclineReason.KitchenBusy,
                    readyAt: NOW,
                }),
        ],
    ])('refuses %s', (_name, making) => {
        expect(making).toThrow(RangeError);
    });

    it('keeps its ready time while it goes ahead', () => {
        const made = version(PartStatus.Preparing, {
            preparationTime: FIFTEEN_MINUTES,
            readyAt: NOW,
        });

        expect(made.readyAt).toBe(NOW);
    });
});
