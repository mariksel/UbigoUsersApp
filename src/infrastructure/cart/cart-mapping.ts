import { List } from 'immutable';

import { Cart } from '../../domain/cart/cart';
import { CartLine } from '../../domain/cart/cart-line';
import type { Illustration } from '../../domain/restaurants/illustration';
import { Illustration as Illustrations } from '../../domain/restaurants/illustration';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { MenuOption } from '../../domain/restaurants/menu-option';
import { toOptionId } from '../../domain/restaurants/option-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { IPersistedCart, IPersistedCartLine, IPersistedCartOption } from './persisted-cart';
import { CART_SCHEMA_VERSION } from './persisted-cart';

const ILLUSTRATIONS: readonly Illustration[] = Object.values(Illustrations);

/** A kept illustration's key as the domain's. An unknown key was refused before, so it throws. */
function illustrationOf(key: string | null): Illustration | null {
    if (key === null) {
        return null;
    }
    const illustration = ILLUSTRATIONS.find((known) => known === key);
    if (illustration === undefined) {
        throw new RangeError(`"${key}" is not a known illustration.`);
    }
    return illustration;
}

function optionOf(record: IPersistedCartOption): MenuOption {
    const id = toOptionId(record.optionId);
    const extraPrice = toMoney(record.extraPriceLek);
    return MenuOption.create({ id, name: record.name, extraPrice });
}

function lineOf(record: IPersistedCartLine): CartLine {
    const optionList = record.options.map(optionOf);
    const options = List(optionList);
    return CartLine.create({
        menuItemId: toMenuItemId(record.menuItemId),
        name: record.name,
        illustration: illustrationOf(record.illustration),
        price: toMoney(record.priceLek),
        options,
        quantity: toCount(record.quantity),
    });
}

/** A kept cart as the domain's. It throws when the record breaks the cart's rules. */
export function fromPersistedCart(record: IPersistedCart): Cart {
    const lineList = record.lines.map(lineOf);
    const lines = List(lineList);
    return Cart.create({
        restaurantId: toRestaurantId(record.restaurantId),
        restaurantName: record.restaurantName,
        lines,
        note: record.note,
    });
}

function toPersistedOption(option: MenuOption): IPersistedCartOption {
    return { optionId: option.id, name: option.name, extraPriceLek: option.extraPrice };
}

function toPersistedLine(line: CartLine): IPersistedCartLine {
    return {
        menuItemId: line.menuItemId,
        name: line.name,
        illustration: line.illustration,
        priceLek: line.price,
        options: line.options.map(toPersistedOption).toArray(),
        quantity: line.quantity,
    };
}

/** The cart as the device keeps it. */
export function toPersistedCart(cart: Cart): IPersistedCart {
    return {
        schemaVersion: CART_SCHEMA_VERSION,
        restaurantId: cart.restaurantId,
        restaurantName: cart.restaurantName,
        note: cart.note,
        lines: cart.lines.map(toPersistedLine).toArray(),
    };
}
