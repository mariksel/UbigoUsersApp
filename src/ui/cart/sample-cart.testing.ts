import { Cart } from '../../domain/cart/cart';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import { CAESAR_SALAD, PEPPERONI, testRestaurant } from '../../domain/restaurants/menu.testing';
import { toOptionId } from '../../domain/restaurants/option-id';
import { deepFrozen } from '../../domain/system/classes/deep-freeze.testing';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { FailureCode, Result } from '../../domain/system/results/result';

/** The mockups' restaurant. */
export const VESA = testRestaurant();

const FEE_LEK = 150;

/** The mockups' delivery fee, in lek. */
export const SAMPLE_FEE = toMoney(FEE_LEK);

function succeeded<T>(result: Result<T, FailureCode>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

function chosen(item: MenuItem, ...optionIds: readonly string[]): ItemChoice {
    const ids = optionIds.map(toOptionId);
    const choice = ItemChoice.choose(item, ids);
    return succeeded(choice);
}

/** The sample cart's pizza: medium, with extra mozzarella. */
export const PIZZA = chosen(PEPPERONI, 'size-medium', 'extra-mozzarella');
/** The sample cart's Caesar salad. */
export const SALAD = chosen(CAESAR_SALAD);

/**
 * The mockups' sample cart: 2 medium pepperoni pizzas with extra mozzarella and 1 Caesar salad
 * from Pizzeria Vesa, 3,250 ALL, with a note when one is given.
 */
export function sampleCart(note = ''): Cart {
    const empty = Cart.createNew(VESA);
    const two = toCount(2);
    const one = toCount(1);
    const addedPizza = empty.add(VESA.id, PIZZA, two);
    const withPizza = succeeded(addedPizza);
    const addedSalad = withPizza.add(VESA.id, SALAD, one);
    const cart = succeeded(addedSalad);
    const noted = cart.withNote(note);
    return deepFrozen(noted);
}
