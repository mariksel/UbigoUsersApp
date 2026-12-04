import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { OrderLine } from '../../domain/orders/order-line';
import { Menu } from '../../domain/restaurants/menu';
import { MenuCategory } from '../../domain/restaurants/menu-category';
import { toMenuCategoryId } from '../../domain/restaurants/menu-category-id';
import { MenuItem } from '../../domain/restaurants/menu-item';
import { testItem, testItemFields } from '../../domain/restaurants/menu.testing';
import { RestrictedGoods } from '../../domain/restaurants/restricted-goods';
import { toCount } from '../../domain/system/math/math';
import { arrangements } from './arrangements.testing';
import { NO_ID_CHECK, withLineMark } from './handover-plan';
import { suggestedSubstitute } from './sold-out-rules';

const WINE_FIELDS = testItemFields('wine', 900);
const WINE = MenuItem.create({ ...WINE_FIELDS, restrictedGoods: RestrictedGoods.Alcohol });
const TEA = testItem('tea', 100);
const JUICE = testItem('juice', 200, [], false);
const COLA = testItem('cola', 150);
const CONFIRMED = arrangements({ isAgeConfirmed: true });
const UNCONFIRMED = arrangements();
const FIRST = toCount(0);
const SECOND = toCount(1);
const THIRD = toCount(2);

/** A menu of one category holding the items given, in order. */
function menuOf(items: readonly MenuItem[]): Menu {
    const category = MenuCategory.create({
        id: toMenuCategoryId('drinks'),
        name: 'Drinks',
        items: List(items),
    });
    return Menu.create({ categories: List([category]) });
}

/** The order line of one tea, the item found sold out. */
const TEA_LINE = OrderLine.create({
    menuItemId: TEA.id,
    name: TEA.name,
    price: TEA.price,
    options: List(),
    quantity: toCount(1),
    isAgeRestricted: false,
});

describe("Demo's suggested substitute for a sold-out line (FND-77, U230)", () => {
    it.each([
        ['an 18+ item first, for a customer who confirmed their age', CONFIRMED, WINE.id],
        ['the next suitable item, skipping 18+ ones, for one who has not', UNCONFIRMED, COLA.id],
    ])('is %s', (_name, chosen, expected) => {
        const menu = menuOf([TEA, WINE, JUICE, COLA]);

        const suggested = suggestedSubstitute(menu, TEA_LINE, chosen);

        expect(suggested?.id).toBe(expected);
    });

    it('is none when only 18+ or unavailable items are left for the customer', () => {
        const menu = menuOf([TEA, WINE, JUICE]);

        const suggested = suggestedSubstitute(menu, TEA_LINE, UNCONFIRMED);

        expect(suggested).toBeUndefined();
    });
});

describe("a line's 18+ mark in the handover plan (FND-87, U230)", () => {
    it('adds a line in its place among the others, once', () => {
        const plan = { ...NO_ID_CHECK, ageRestrictedLines: [FIRST, THIRD] };

        const marked = withLineMark(plan, SECOND, true);
        const again = withLineMark(marked, SECOND, true);

        expect(again.ageRestrictedLines).toEqual([FIRST, SECOND, THIRD]);
    });

    it('takes a line out when it is no longer 18+', () => {
        const plan = { ...NO_ID_CHECK, ageRestrictedLines: [FIRST, SECOND] };

        const unmarked = withLineMark(plan, FIRST, false);

        expect(unmarked.ageRestrictedLines).toEqual([SECOND]);
    });
});
