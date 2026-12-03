import { Cart } from '../../domain/cart/cart';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toOptionId } from '../../domain/restaurants/option-id';
import { toCount } from '../../domain/system/math/math';
import { required } from '../../domain/system/validation/required';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { sampleRestaurant, SampleRestaurantId } from '../restaurants/sample-restaurants';

/** The mockups' pizzas: two medium Pepperoni pizzas with extra mozzarella. */
const PIZZA_COUNT = 2;

/** A cart with one more item of the sample restaurant's menu. */
function withItem(
    cart: Cart,
    sample: ISampleRestaurant,
    itemId: string,
    optionIds: readonly string[],
    quantity: number,
): Cart {
    const menuItemId = toMenuItemId(itemId);
    const found = sample.menu.item(menuItemId);
    const item = required(found, `the sample cart's ${itemId}`);
    const options = optionIds.map(toOptionId);
    const choice = ItemChoice.choose(item, options);
    if (!choice.isOk) {
        throw new Error(`The sample cart's ${itemId} is not a valid choice: ${choice.code}.`);
    }
    const count = toCount(quantity);
    const added = cart.add(sample.restaurant.id, choice.value, count);
    if (!added.isOk) {
        throw new Error(`The sample cart's ${itemId} could not be added: ${added.code}.`);
    }
    return added.value;
}

/**
 * The mockups' sample cart, which Demo's "Fill the sample cart" control keeps on the device
 * (docs/design/modules/demo.md, docs/design/ui/mockups/cart.html): from Pizzeria Vesa, 2
 * Pepperoni pizzas, medium, with extra mozzarella, and a Caesar salad, with no note.
 */
export function sampleCart(): Cart {
    const found = sampleRestaurant(SampleRestaurantId.PizzeriaVesa);
    const sample = required(found, 'Pizzeria Vesa in the sample data');
    const empty = Cart.createNew(sample.restaurant);
    const pizzas = withItem(
        empty,
        sample,
        'vesa-pepperoni-pizza',
        ['size-medium', 'extra-mozzarella'],
        PIZZA_COUNT,
    );
    return withItem(pizzas, sample, 'vesa-caesar-salad', [], 1);
}
