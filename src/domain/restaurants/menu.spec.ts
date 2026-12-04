import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { deepFrozen } from '../system/classes/deep-freeze.testing';
import { toCount } from '../system/math/math';
import { toMoney } from '../system/money/numbers';
import type { FailureCode, Result } from '../system/results/result';
import { Cuisine } from './cuisine';
import { ItemChoice } from './item-choice';
import { ItemChoiceFailure } from './item-choice-failure';
import { Menu } from './menu';
import { MenuCategory } from './menu-category';
import { toMenuCategoryId } from './menu-category-id';
import { toMenuItemId } from './menu-item-id';
import { MenuOption } from './menu-option';
import {
    CAESAR_SALAD,
    EXTRAS,
    PEPPERONI,
    SIZE,
    TEST_MENU,
    testGroup,
    testItem,
    testOption,
    testRestaurant,
    testRestaurantFields,
} from './menu.testing';
import { OptionGroup } from './option-group';
import { RestaurantKind } from './restaurant-kind';
import { toOptionGroupId } from './option-group-id';
import { toOptionId } from './option-id';
import type { OptionId } from './option-id';
import { Restaurant } from './restaurant';

const ids = (...values: readonly string[]): readonly OptionId[] => values.map(toOptionId);

describe('a menu option', () => {
    it('refuses to have no name', () => {
        const id = toOptionId('blank');
        const extraPrice = toMoney(0);

        const making = (): MenuOption => MenuOption.create({ id, name: ' ', extraPrice });

        expect(making).toThrow(RangeError);
    });
});

describe('an option group', () => {
    it('says whether it is required and single choice', () => {
        const groups = [SIZE, EXTRAS];

        const answers = groups.map((group) => [group.isRequired(), group.isSingleChoice()]);

        expect(answers).toEqual([
            [true, true],
            [false, false],
        ]);
    });

    it.each<[string, string, number, number, readonly string[]]>([
        ['no name', ' ', 0, 1, ['a']],
        ['the same option twice', 'g', 0, 1, ['a', 'a']],
        ['no choice at all', 'g', 0, 0, ['a']],
        ['more to choose than it allows', 'g', 2, 1, ['a', 'b']],
        ['more to choose than it has', 'g', 0, 2, ['a']],
    ])('refuses %s', (_case, name, minChoices, maxChoices, optionIds) => {
        const optionList = optionIds.map((id) => testOption(id));
        const options = List(optionList);
        const id = toOptionGroupId('g');

        const making = (): OptionGroup =>
            OptionGroup.create({
                id,
                name,
                minChoices: toCount(minChoices),
                maxChoices: toCount(maxChoices),
                options,
            });

        expect(making).toThrow(RangeError);
    });
});

describe('a menu item', () => {
    it('finds its options, and says whether it has any', () => {
        const medium = toOptionId('size-medium');
        const unknown = toOptionId('anchovies');

        const found = PEPPERONI.option(medium);
        const notFound = PEPPERONI.option(unknown);

        const hasOptions = PEPPERONI.hasOptions();
        const hasSaladOptions = CAESAR_SALAD.hasOptions();
        expect(found?.extraPrice).toBe(200);
        expect(notFound).toBeUndefined();
        expect(hasOptions).toBe(true);
        expect(hasSaladOptions).toBe(false);
    });

    it.each<[string, () => unknown]>([
        ['no name', (): unknown => testItem(' ', 100)],
        ['two groups with one ID', (): unknown => testItem('two-sizes', 100, [SIZE, SIZE])],
        [
            'one option in two groups',
            (): unknown => {
                const small = testOption('size-small');
                const again = testGroup('again', 0, 1, [small]);
                return testItem('double', 100, [SIZE, again]);
            },
        ],
    ])('refuses %s', (_case, making) => {
        expect(making).toThrow(RangeError);
    });
});

describe('a menu', () => {
    it('lists its items category by category, and finds them by ID', () => {
        const pepperoniId = toMenuItemId('pepperoni-pizza');
        const unknownId = toMenuItemId('calzone');

        const items = TEST_MENU.allItems();
        const found = TEST_MENU.item(pepperoniId);
        const notFound = TEST_MENU.item(unknownId);

        const itemArray = items.toArray();
        expect(itemArray).toEqual([PEPPERONI, CAESAR_SALAD]);
        expect(found).toBe(PEPPERONI);
        expect(notFound).toBeUndefined();
    });

    it.each<[string, () => unknown]>([
        [
            'a category with no items',
            (): unknown => {
                const id = toMenuCategoryId('empty');
                return MenuCategory.create({ id, name: 'Empty', items: List() });
            },
        ],
        [
            'a category with no name',
            (): unknown => {
                const id = toMenuCategoryId('nameless');
                const items = List([PEPPERONI]);
                return MenuCategory.create({ id, name: '', items });
            },
        ],
        ['no categories', (): unknown => Menu.create({ categories: List() })],
        [
            'two categories with one ID',
            (): unknown => {
                const categories = TEST_MENU.categories.concat(TEST_MENU.categories);
                return Menu.create({ categories });
            },
        ],
        [
            'one item in two categories',
            (): unknown => {
                const id = toMenuCategoryId('again');
                const items = List([PEPPERONI]);
                const again = MenuCategory.create({ id, name: 'Again', items });
                const categories = TEST_MENU.categories.push(again);
                return Menu.create({ categories });
            },
        ],
    ])('refuses %s', (_case, making) => {
        expect(making).toThrow(RangeError);
    });
});

describe('a restaurant', () => {
    it('is made from its fields, its food category its first cuisine, and cannot change', () => {
        const restaurant = testRestaurant();

        const category = restaurant.foodCategory();

        const isFrozen = Object.isFrozen(restaurant);
        expect(category).toBe(Cuisine.Pizza);
        expect(isFrozen).toBe(true);
    });

    it.each<[string, () => unknown]>([
        ['no name', (): unknown => testRestaurant('nameless', ' ')],
        [
            'no cuisine',
            (): unknown => {
                const fields = testRestaurantFields();
                return Restaurant.create({ ...fields, cuisines: List() });
            },
        ],
        [
            'no price level',
            (): unknown => {
                const fields = testRestaurantFields();
                return Restaurant.create({ ...fields, priceLevel: null });
            },
        ],
        [
            'a shop with a price level (U219)',
            (): unknown => {
                const fields = testRestaurantFields();
                return Restaurant.create({ ...fields, kind: RestaurantKind.Grocery });
            },
        ],
    ])('refuses %s', (_case, making) => {
        expect(making).toThrow(RangeError);
    });
});

describe('a choice of an item and its options', () => {
    it.each<[string, readonly string[], number]>([
        [
            'the mockups’ medium pepperoni with extra mozzarella',
            ['size-medium', 'extra-mozzarella'],
            1300,
        ],
        ['a small pepperoni', ['size-small'], 950],
        [
            'a large pepperoni with three extras',
            ['size-large', 'extra-olives', 'extra-mushrooms', 'extra-chilli-oil'],
            1620,
        ],
    ])('prices %s', (_case, optionIds, expected) => {
        const chosen = ids(...optionIds);

        const choice = ItemChoice.choose(PEPPERONI, chosen);

        const price = succeeded(choice).unitPrice();
        expect(price).toBe(expected);
    });

    it('keeps the options in the menu’s order', () => {
        const chosen = ids('extra-olives', 'size-medium', 'extra-mozzarella');

        const choice = ItemChoice.choose(PEPPERONI, chosen);

        const optionIds = succeeded(choice).options.map((option) => option.id);
        const idArray = optionIds.toArray();
        expect(idArray).toEqual(['size-medium', 'extra-mozzarella', 'extra-olives']);
    });

    it('takes an item with no options as it is', () => {
        const choice = ItemChoice.choose(CAESAR_SALAD, []);

        expect(choice).toMatchObject({ isOk: true, value: { item: CAESAR_SALAD } });
    });

    it.each<[string, readonly string[], ItemChoiceFailure]>([
        ['no size', ['extra-olives'], ItemChoiceFailure.TooFewOptions],
        ['two sizes', ['size-small', 'size-large'], ItemChoiceFailure.TooManyOptions],
        [
            'four extras',
            [
                'size-small',
                'extra-mozzarella',
                'extra-olives',
                'extra-mushrooms',
                'extra-chilli-oil',
            ],
            ItemChoiceFailure.TooManyOptions,
        ],
        [
            'an option it does not have',
            ['size-small', 'anchovies'],
            ItemChoiceFailure.UnknownOption,
        ],
        ['an option twice', ['size-small', 'size-small'], ItemChoiceFailure.RepeatedOption],
    ])('refuses %s', (_case, optionIds, expected) => {
        const chosen = ids(...optionIds);

        const choice = ItemChoice.choose(PEPPERONI, chosen);

        expect(choice).toEqual({ isOk: false, code: expected });
    });

    it('refuses an item the restaurant marked unavailable', () => {
        const soldOut = testItem('sold-out', 150, [], false);

        const choice = ItemChoice.choose(soldOut, []);

        expect(choice).toEqual({ isOk: false, code: ItemChoiceFailure.Unavailable });
    });

    it('is made from its fields when they are a valid choice, and cannot change', () => {
        const medium = SIZE.options.get(1)!;
        const mediumOnly = List([medium]);
        const options = deepFrozen(mediumOnly);

        const choice = ItemChoice.create({ item: PEPPERONI, options });

        const isFrozen = Object.isFrozen(choice);
        const price = choice.unitPrice();
        expect(price).toBe(1150);
        expect(isFrozen).toBe(true);
    });

    it('refuses to be made from fields that are not a valid choice', () => {
        const making = (): ItemChoice => ItemChoice.create({ item: PEPPERONI, options: List() });

        expect(making).toThrow(/options\.tooFew/);
    });
});

/** The value of a result that must have succeeded. */
function succeeded<T>(result: Result<T, FailureCode>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}
