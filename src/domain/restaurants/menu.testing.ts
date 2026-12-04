import { List } from 'immutable';

import { City } from '../system/albania/city';
import type { FieldsOf } from '../system/classes/fields-of';
import { toRestaurantId } from '../system/ids/restaurant-id';
import { toCount } from '../system/math/math';
import { toMoney } from '../system/money/numbers';
import { GeoPoint } from '../system/places/geo-point';
import { Cuisine } from './cuisine';
import { Illustration } from './illustration';
import { Menu } from './menu';
import { MenuCategory } from './menu-category';
import { toMenuCategoryId } from './menu-category-id';
import { MenuItem } from './menu-item';
import { toMenuItemId } from './menu-item-id';
import { MenuOption } from './menu-option';
import { OpeningHours } from './opening-hours';
import { OptionGroup } from './option-group';
import { toOptionGroupId } from './option-group-id';
import { toOptionId } from './option-id';
import { toPriceLevel } from './numbers';
import { Restaurant } from './restaurant';
import { RestaurantKind } from './restaurant-kind';

/** The mockups' prices and limits, in whole lek. */
const MOCKUP = {
    medium: 200,
    large: 400,
    mostExtras: 3,
    mozzarella: 150,
    olives: 100,
    mushrooms: 120,
    chilliOil: 50,
    pepperoni: 950,
    caesarSalad: 650,
    latitude: 41.3265,
    longitude: 19.8065,
    opensHour: 11,
    closesHour: 23,
};

/** An option for tests, adding some lek. */
export function testOption(id: string, extraLek = 0): MenuOption {
    const optionId = toOptionId(id);
    const extraPrice = toMoney(extraLek);
    return MenuOption.create({ id: optionId, name: id, extraPrice });
}

/** An option group for tests, choosing from the fewest to the most of its options. */
export function testGroup(
    id: string,
    minChoices: number,
    maxChoices: number,
    options: readonly MenuOption[],
): OptionGroup {
    return OptionGroup.create({
        id: toOptionGroupId(id),
        name: id,
        minChoices: toCount(minChoices),
        maxChoices: toCount(maxChoices),
        options: List(options),
    });
}

/** Pizzeria Vesa's sizes, as in the mockups: one required. */
export const SIZE = testGroup('size', 1, 1, [
    testOption('size-small'),
    testOption('size-medium', MOCKUP.medium),
    testOption('size-large', MOCKUP.large),
]);

/** Pizzeria Vesa's extras, as in the mockups: up to three. */
export const EXTRAS = testGroup('extras', 0, MOCKUP.mostExtras, [
    testOption('extra-mozzarella', MOCKUP.mozzarella),
    testOption('extra-olives', MOCKUP.olives),
    testOption('extra-mushrooms', MOCKUP.mushrooms),
    testOption('extra-chilli-oil', MOCKUP.chilliOil),
]);

/** An item for tests, with option groups or none. */
export function testItem(
    id: string,
    priceLek: number,
    groups: readonly OptionGroup[] = [],
    isAvailable = true,
): MenuItem {
    const fields = testItemFields(id, priceLek, groups, isAvailable);
    return MenuItem.create(fields);
}

/** The fields of a test item, to change one before making it. */
export function testItemFields(
    id: string,
    priceLek: number,
    groups: readonly OptionGroup[] = [],
    isAvailable = true,
): FieldsOf<MenuItem> {
    return {
        id: toMenuItemId(id),
        name: id,
        description: `${id}, for tests.`,
        price: toMoney(priceLek),
        illustration: Illustration.Pizza,
        optionGroups: List(groups),
        isAvailable,
        dietaryTags: List(),
        restrictedGoods: null,
    };
}

/** The mockups' pepperoni pizza, at 950 ALL with sizes and extras. */
export const PEPPERONI = testItem('pepperoni-pizza', MOCKUP.pepperoni, [SIZE, EXTRAS]);
/** The mockups' Caesar salad, at 650 ALL with no options. */
export const CAESAR_SALAD = testItem('caesar-salad', MOCKUP.caesarSalad);

/** A menu for tests, of one category holding the pizza and the salad. */
export const TEST_MENU = Menu.create({
    categories: List([
        MenuCategory.create({
            id: toMenuCategoryId('popular'),
            name: 'Popular',
            items: List([PEPPERONI, CAESAR_SALAD]),
        }),
    ]),
});

/** A restaurant for tests, open from 11:00 to 23:00 in Tirana. */
export function testRestaurant(id = 'pizzeria-vesa', name = 'Pizzeria Vesa'): Restaurant {
    const fields = testRestaurantFields(id, name);
    return Restaurant.create(fields);
}

/** The fields of a test restaurant, to change one before making it. */
export function testRestaurantFields(
    id = 'pizzeria-vesa',
    name = 'Pizzeria Vesa',
): FieldsOf<Restaurant> {
    return {
        id: toRestaurantId(id),
        name,
        kind: RestaurantKind.Restaurant,
        cuisines: List([Cuisine.Pizza, Cuisine.Italian]),
        priceLevel: toPriceLevel(2),
        illustration: Illustration.Pizza,
        neighbourhood: 'Rruga e Kavajës',
        city: City.Tirana,
        position: GeoPoint.at(MOCKUP.latitude, MOCKUP.longitude),
        openingHours: OpeningHours.between([MOCKUP.opensHour, 0], [MOCKUP.closesHour, 0]),
    };
}
