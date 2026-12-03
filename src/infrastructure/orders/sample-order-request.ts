import type { IOrderItemRequest } from '../../application-core/orders/order-item-request';
import type { IPlaceOrderRequest } from '../../application-core/orders/order-request';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toOptionId } from '../../domain/restaurants/option-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toCount } from '../../domain/system/math/math';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { DEMO_HOME_ADDRESS } from './sample-orders';

/** The mockups' pizzas: two medium Pepperoni pizzas with extra mozzarella. */
const PIZZA_COUNT = 2;

/** One item of the sample order. */
function itemOf(
    itemId: string,
    optionIds: readonly string[],
    quantity: number,
): IOrderItemRequest {
    const menuItemId = toMenuItemId(itemId);
    const options = optionIds.map(toOptionId);
    const count = toCount(quantity);
    return { menuItemId, optionIds: options, quantity: count };
}

/**
 * The mockups' sample order, which Demo's "Place a sample order" control places
 * (docs/design/modules/demo.md): from Pizzeria Vesa, 2 Pepperoni pizzas, medium, with extra
 * mozzarella, and a Caesar salad, to the demo customer's Home address, paid in cash with no
 * amount given.
 */
export function sampleOrderRequest(idempotencyKey: IdempotencyKey): IPlaceOrderRequest {
    const pizzas = itemOf(
        'vesa-pepperoni-pizza',
        ['size-medium', 'extra-mozzarella'],
        PIZZA_COUNT,
    );
    const salad = itemOf('vesa-caesar-salad', [], 1);
    return {
        restaurantId: SampleRestaurantId.PizzeriaVesa,
        items: [pizzas, salad],
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        payWith: null,
        idempotencyKey,
    };
}
