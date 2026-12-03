import { List } from 'immutable';

import { City } from '../../domain/system/albania/city';
import { Address } from '../../domain/addresses/address';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderNumber } from '../../domain/orders/numbers';
import { Order } from '../../domain/orders/order';
import { OrderLine } from '../../domain/orders/order-line';
import { PriceBreakdown } from '../../domain/orders/price-breakdown';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { OptionId } from '../../domain/restaurants/option-id';
import { toOptionId } from '../../domain/restaurants/option-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import { deliveryQuote } from '../restaurants/delivery-rules';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { sampleRestaurant, SampleRestaurantId } from '../restaurants/sample-restaurants';
import type { ISeedContext } from '../system/fake-backend/store-definition';
import { planTimeline } from './order-timeline';
import type { IPersistedOrder } from './persisted-order';
import { persistedOrder } from './persisted-order';

/** How long before the sample data is seeded the demo customer's past order was placed. */
const DEMO_ORDER_AGE_HOURS = 26;
const MINUTES_PER_HOUR = 60;
/** The demo order's status changes, all told: placed, preparing, on the way, delivered. */
const DEMO_ORDER_STATUS_COUNT = 4;
/** The demo order's rides, as the map gave them when it was placed. */
const DEMO_RIDE_TO_RESTAURANT_MINUTES = 4;
const DEMO_RIDE_TO_CUSTOMER_MINUTES = 3;

/**
 * Where the demo customer's home is on the synthetic map of Tirana: the Addresses fake's seeded
 * Home (infrastructure/addresses/persisted-address.ts), so the past order went to it.
 */
const DEMO_HOME_LATITUDE = 41.32209;
const DEMO_HOME_LONGITUDE = 19.81264;

/**
 * The demo customer's "Home" address, the mockups' address: Rruga Myslym Shyri 24, Tirana,
 * apartment 5, 2nd floor (docs/design/integrations/fake-backend.md#sample-data).
 */
export const DEMO_HOME_ADDRESS = Address.create({
    position: GeoPoint.at(DEMO_HOME_LATITUDE, DEMO_HOME_LONGITUDE),
    city: City.Tirana,
    street: 'Rruga Myslym Shyri',
    houseNumber: '24',
    floor: '2nd floor',
    apartment: '5',
    instructions: null,
    label: 'Home',
});

/** The demo customer's delivered order from Kodra Burger Co., which seeds the order history. */
export const DEMO_ORDER_ID = toOrderId('demo-order-1');

function lineOf(
    sample: ISampleRestaurant,
    itemId: string,
    optionIds: readonly string[],
    quantity: number,
): OrderLine {
    const menuItemId = toMenuItemId(itemId);
    const found = sample.menu.item(menuItemId);
    const item = required(found, `the sample item ${itemId}`);
    const options: readonly OptionId[] = optionIds.map(toOptionId);
    const choice = ItemChoice.choose(item, options);
    if (!choice.isOk) {
        throw new Error(`The sample order's ${itemId} is not a valid choice: ${choice.code}.`);
    }
    const count = toCount(quantity);
    return OrderLine.ofChoice(choice.value, count);
}

/** The demo customer's past order: a classic burger with cheese, and fries, delivered. */
function demoOrder(now: Instant): IPersistedOrder {
    const kodra = sampleRestaurant(SampleRestaurantId.KodraBurgerCo);
    const sample = required(kodra, 'Kodra Burger Co. in the sample data');
    const burger = lineOf(
        sample,
        'kodra-classic-burger',
        ['cooking-medium', 'side-fries', 'add-on-cheese'],
        1,
    );
    const fries = lineOf(sample, 'kodra-fries', [], 1);
    const lines = List.of(burger, fries);
    const place = { position: DEMO_HOME_ADDRESS.position, city: DEMO_HOME_ADDRESS.city };
    const quote = deliveryQuote(sample, place);
    const delivery = required(quote, 'delivery from Kodra Burger Co.');
    const linePrices = lines.map((line) => line.linePrice());
    const prices = PriceBreakdown.of(linePrices, delivery.fee);
    const age = Duration.ofMinutes(DEMO_ORDER_AGE_HOURS * MINUTES_PER_HOUR);
    const placedAt = now.minus(age);
    const timeline = planTimeline({
        placedAt,
        preparationTime: sample.preparationTime,
        rideToRestaurant: Duration.ofMinutes(DEMO_RIDE_TO_RESTAURANT_MINUTES),
        rideToCustomer: Duration.ofMinutes(DEMO_RIDE_TO_CUSTOMER_MINUTES),
        declineReason: null,
    });
    const order = Order.create({
        id: DEMO_ORDER_ID,
        number: toOrderNumber(1),
        customerId: DEMO_CUSTOMER_ID,
        restaurantId: sample.restaurant.id,
        restaurantName: sample.restaurant.name,
        lines,
        prices,
        payWith: null,
        noteForRestaurant: '',
        deliveryAddress: DEMO_HOME_ADDRESS,
        placedAt,
    });
    return persistedOrder({
        order,
        timeline,
        idempotencyKey: toIdempotencyKey('demo-order-1-key'),
        restaurantPosition: sample.restaurant.position,
        toldCount: DEMO_ORDER_STATUS_COUNT,
    });
}

/** The `orders` store's sample data: the demo customer's one delivered order. */
export function sampleOrders(context: ISeedContext): readonly IPersistedOrder[] {
    const order = demoOrder(context.now);
    return [order];
}
