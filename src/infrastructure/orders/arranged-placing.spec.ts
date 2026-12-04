import { describe, expect, it } from 'vitest';

import type { IOrderItemRequest } from '../../application-core/orders/order-item-request';
import type { IQuoteRequest } from '../../application-core/orders/order-request';
import { HandoverFailure } from '../../domain/orders/handover-failure';
import { OrderArrangements } from '../../domain/orders/order-arrangements';
import { OrderFailure } from '../../domain/orders/order-failure';
import { PickupFailure } from '../../domain/orders/pickup-failure';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import { ScheduleFailure } from '../../domain/orders/schedule-failure';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toCount } from '../../domain/system/math/math';
import { NO_MONEY } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import {
    SAMPLE_SHOPS,
    sampleRestaurant,
    SampleRestaurantId,
    SampleShopId,
    UBIGO_STORE,
} from '../restaurants/sample-restaurants';
import { arrangementsOf, placingExtras, priceArranged } from './arranged-placing';
import { arrangements, PICKUP, slotAt, tirane, valueOf } from './arrangements.testing';
import { BYREK, DURRES_ADDRESS } from './orders.testing';
import type { IPricedOrder } from './quote-rules';
import { DEMO_HOME_ADDRESS } from './sample-orders';

const LULJA_SAMPLE = sampleRestaurant(SampleRestaurantId.ByrektoreLulja);
const LULJA = required(LULJA_SAMPLE, 'Byrektore Lulja');
const FIKU_SAMPLE = SAMPLE_SHOPS.find(
    (sample) => sample.restaurant.id === SampleShopId.MarketFiku,
);
const FIKU = required(FIKU_SAMPLE, 'Market Fiku');
const ONE_PM = tirane(13);
const FIVE_AM = tirane(5);

function itemOf(itemId: string): IOrderItemRequest {
    const menuItemId = toMenuItemId(itemId);
    const quantity = toCount(1);
    return { menuItemId, optionIds: [], quantity };
}

const BEER = [itemOf('fiku-beer-0-5l')];
const TOO_SOON = arrangements({ slot: slotAt(13, 15) });
const AT_SEVEN_PM = arrangements({ slot: slotAt(19) });
const AT_SEVEN_AM = arrangements({ slot: slotAt(7) });
const APPLES = [itemOf('fiku-apples-1kg')];

/** A request to one of the samples, to the demo customer's home unless told otherwise. */
function request(
    sample: ISampleRestaurant,
    chosen?: OrderArrangements,
    items: readonly IOrderItemRequest[] = [BYREK],
): IQuoteRequest {
    const base = {
        restaurantId: sample.restaurant.id,
        items,
        deliveryAddress: DEMO_HOME_ADDRESS,
    };
    return chosen === undefined ? base : { ...base, arrangements: chosen };
}

function pricedAt(sample: ISampleRestaurant, quote: IQuoteRequest): IPricedOrder {
    const priced = priceArranged(sample, quote, ONE_PM);
    return valueOf(priced);
}

describe("an order's arrangements in a request", () => {
    it('are a delivery as soon as possible when not given', () => {
        const quote = request(LULJA);

        const chosen = arrangementsOf(quote);

        expect(chosen).toBe(OrderArrangements.standard);
    });
});

describe('pricing an arranged order', () => {
    it('prices a delivery as soon as possible with its delivery fee', () => {
        const quote = request(LULJA);

        const priced = pricedAt(LULJA, quote);

        expect(priced.prices.deliveryFee).toBeGreaterThan(0);
    });

    it("refuses a pickup from Ubigo's store, whose products are delivered only (U220)", () => {
        const water = [itemOf('ubigo-water-0-5l')];
        const quote = request(UBIGO_STORE, PICKUP, water);

        const priced = priceArranged(UBIGO_STORE, quote, ONE_PM);

        expect(priced).toEqual({ isOk: false, code: PickupFailure.NotOffered });
    });

    it('marks the 18+ lines, as the menu marks their items (FND-87)', () => {
        const quote = request(FIKU, undefined, [...BEER, ...APPLES]);

        const priced = pricedAt(FIKU, quote);

        const marks = priced.lines.map((line) => line.isAgeRestricted).toArray();
        expect(marks).toEqual([true, false]);
    });

    it('prices a pickup at the restaurant, with no delivery fee and no range', () => {
        const quote: IQuoteRequest = {
            ...request(LULJA, PICKUP),
            deliveryAddress: DURRES_ADDRESS,
        };

        const priced = pricedAt(LULJA, quote);

        expect(priced.prices.deliveryFee).toBe(NO_MONEY);
        expect(priced.prices.total).toBe(priced.prices.itemsSubtotal);
    });

    it.each<[string, IQuoteRequest, Instant, string]>([
        [
            'a delivery out of range',
            { ...request(LULJA), deliveryAddress: DURRES_ADDRESS },
            ONE_PM,
            OrderFailure.OutOfRange,
        ],
        [
            'an order as soon as possible while the restaurant is closed',
            request(LULJA),
            FIVE_AM,
            OrderFailure.RestaurantClosed,
        ],
        ['a slot too soon', request(LULJA, TOO_SOON), ONE_PM, ScheduleFailure.TooSoon],
        ['a pickup with no items', request(LULJA, PICKUP, []), ONE_PM, OrderFailure.NoItems],
    ])('refuses %s', (_name, quote, now, code) => {
        const priced = priceArranged(LULJA, quote, now);

        expect(priced).toEqual({ isOk: false, code });
    });

    it.each<[string, IQuoteRequest, Instant]>([
        ['a scheduled order for its slot', request(LULJA, AT_SEVEN_PM), ONE_PM],
        ['a slot after a restaurant closed now opens', request(LULJA, AT_SEVEN_AM), FIVE_AM],
    ])('prices %s', (_name, quote, now) => {
        const priced = priceArranged(LULJA, quote, now);

        expect(priced.isOk).toBe(true);
    });
});

describe("placing an order's extras", () => {
    it('keeps the arrangements and which lines are 18+ items', () => {
        const confirmed = arrangements({ isAgeConfirmed: true });
        const quote = request(FIKU, confirmed, BEER);
        const priced = pricedAt(FIKU, quote);

        const result = placingExtras(quote, priced, priced.prices.total);

        const extras = valueOf(result);
        expect(extras.arrangements).toBe(confirmed);
        expect(extras.soldOutPrompts.size).toBe(0);
        expect(extras.handover).toEqual({ ageRestrictedLines: [0], isIdCheckFailing: false });
    });

    it('refuses 18+ items with no confirmation of age', () => {
        const chosen = arrangements();
        const quote = request(FIKU, chosen, BEER);
        const priced = pricedAt(FIKU, quote);

        const result = placingExtras(quote, priced, NO_MONEY);

        expect(result).toEqual({ isOk: false, code: HandoverFailure.AgeNotConfirmed });
    });

    it.each<[string, Money, boolean]>([
        ['cash to collect', toMoney(330), false],
        ['nothing to collect', NO_MONEY, true],
    ])('leaves an order at the door with %s: %s', (_name, cashDue, isTaken) => {
        const atDoor = arrangements({ isLeftAtDoor: true });
        const quote = request(FIKU, atDoor, APPLES);
        const priced = pricedAt(FIKU, quote);

        const result = placingExtras(quote, priced, cashDue);

        expect(result.isOk).toBe(isTaken);
    });

    it('keeps a pickup order with no 18+ items', () => {
        const quote = request(FIKU, PICKUP, APPLES);
        const priced = pricedAt(FIKU, quote);

        const result = placingExtras(quote, priced, priced.prices.total);

        const extras = valueOf(result);
        expect(extras.arrangements.fulfilment).toBe(Fulfilment.Pickup);
        expect(extras.handover.ageRestrictedLines).toEqual([]);
    });
});
