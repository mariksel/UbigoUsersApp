import { List } from 'immutable';

import { City } from '../../domain/system/albania/city';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { Duration } from '../../domain/system/time/duration';
import { Menu } from '../../domain/restaurants/menu';
import { MenuCategory } from '../../domain/restaurants/menu-category';
import { toMenuCategoryId } from '../../domain/restaurants/menu-category-id';
import { MenuItem } from '../../domain/restaurants/menu-item';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { MenuOption } from '../../domain/restaurants/menu-option';
import { OpeningHours } from '../../domain/restaurants/opening-hours';
import { OptionGroup } from '../../domain/restaurants/option-group';
import { toOptionGroupId } from '../../domain/restaurants/option-group-id';
import { toOptionId } from '../../domain/restaurants/option-id';
import { RatingTally } from '../../domain/restaurants/rating-tally';
import { Restaurant } from '../../domain/restaurants/restaurant';
import { BOWL_AND_LEAF } from './sample-data/bowl-and-leaf';
import { BYREKTORE_LULJA } from './sample-data/byrektore-lulja';
import { HANA_SUSHI_BAR } from './sample-data/hana-sushi-bar';
import { KAFE_DRITA } from './sample-data/kafe-drita';
import { KODRA_BURGER_CO } from './sample-data/kodra-burger-co';
import { MIRA_SWEETS } from './sample-data/mira-sweets';
import { PIZZERIA_VESA } from './sample-data/pizzeria-vesa';
import type {
    ISampleCategoryData,
    ISampleItemData,
    ISampleOptionData,
    ISampleOptionGroupData,
    ISampleRestaurantData,
} from './sample-data/sample-restaurant-data';
import { ZGARA_E_AGIMIT } from './sample-data/zgara-e-agimit';

/**
 * A sample restaurant as the fake backend holds it: what customers see, its menu, and what the
 * backend uses to answer for it, which the app is never sent as such: its preparation time, its
 * base delivery fee, its seeded rating, and whether it declines every order. The Orders fake reads
 * it too, which the module graph allows (Orders uses Restaurants).
 */
export interface ISampleRestaurant {
    /** The restaurant, as customers see it. */
    readonly restaurant: Restaurant;
    /** Its menu, at the current prices. */
    readonly menu: Menu;
    /** How long it takes to prepare an order once accepted. */
    readonly preparationTime: Duration;
    /** Its delivery fee up to 2 km. */
    readonly baseDeliveryFee: Money;
    /** The ratings it starts with, before any customer rates it (FND-37). */
    readonly seededRating: RatingTally;
    /** Whether it declines every order, as Zgara e Agimit does. */
    readonly isAlwaysDeclining: boolean;
}

/** `HH:MM` on a 24-hour clock. */
const TIME_OF_DAY = /^(\d{2}):(\d{2})$/;

/** A time of day from `HH:MM`, as hours and minutes. */
function hoursAndMinutes(text: string): readonly [hour: number, minute: number] {
    const parts = TIME_OF_DAY.exec(text);
    if (parts === null) {
        throw new RangeError(`"${text}" is not a time of day as HH:MM.`);
    }
    const [, hour, minute] = parts;
    return [Number(hour), Number(minute)];
}

function optionOf(data: ISampleOptionData): MenuOption {
    const id = toOptionId(data.id);
    const extraPrice = toMoney(data.extraLek);
    return MenuOption.create({ id, name: data.name, extraPrice });
}

function optionGroupOf(data: ISampleOptionGroupData): OptionGroup {
    const id = toOptionGroupId(data.id);
    const minChoices = toCount(data.minChoices);
    const maxChoices = toCount(data.maxChoices);
    const optionList = data.options.map(optionOf);
    const options = List(optionList);
    return OptionGroup.create({ id, name: data.name, minChoices, maxChoices, options });
}

function itemOf(data: ISampleItemData): MenuItem {
    const id = toMenuItemId(data.id);
    const price = toMoney(data.priceLek);
    const groupList = data.optionGroups.map(optionGroupOf);
    const optionGroups = List(groupList);
    return MenuItem.create({
        id,
        name: data.name,
        description: data.description,
        price,
        illustration: data.illustration,
        optionGroups,
        isAvailable: data.isAvailable,
    });
}

function categoryOf(data: ISampleCategoryData): MenuCategory {
    const id = toMenuCategoryId(data.id);
    const itemList = data.items.map(itemOf);
    const items = List(itemList);
    return MenuCategory.create({ id, name: data.name, items });
}

function restaurantOf(data: ISampleRestaurantData): Restaurant {
    const id = toRestaurantId(data.id);
    const cuisines = List(data.cuisines);
    const position = GeoPoint.at(data.latitude, data.longitude);
    const opens = hoursAndMinutes(data.opensAt);
    const closes = hoursAndMinutes(data.closesAt);
    const openingHours = OpeningHours.between(opens, closes);
    return Restaurant.create({
        id,
        name: data.name,
        cuisines,
        illustration: data.illustration,
        neighbourhood: data.neighbourhood,
        city: City.Tirana,
        position,
        openingHours,
    });
}

/** A sample restaurant built from its plain data. */
export function sampleRestaurantOf(data: ISampleRestaurantData): ISampleRestaurant {
    const restaurant = restaurantOf(data);
    const categoryList = data.menu.map(categoryOf);
    const categories = List(categoryList);
    const menu = Menu.create({ categories });
    const ratingCount = toCount(data.seededRatingCount);
    const sample: ISampleRestaurant = {
        restaurant,
        menu,
        preparationTime: Duration.ofMinutes(data.preparationMinutes),
        baseDeliveryFee: toMoney(data.baseDeliveryFeeLek),
        seededRating: RatingTally.seeded(data.seededAverage, ratingCount),
        isAlwaysDeclining: data.isAlwaysDeclining,
    };
    return Object.freeze(sample);
}

/** The sample restaurants' data, in the mockups' order. */
const SAMPLE_DATA: readonly ISampleRestaurantData[] = [
    PIZZERIA_VESA,
    BYREKTORE_LULJA,
    ZGARA_E_AGIMIT,
    KODRA_BURGER_CO,
    HANA_SUSHI_BAR,
    BOWL_AND_LEAF,
    KAFE_DRITA,
    MIRA_SWEETS,
];

const BUILT = SAMPLE_DATA.map(sampleRestaurantOf);

/**
 * The mockups' eight fictional restaurants in Tirana, in the mockups' order, with their menus
 * (docs/design/integrations/fake-backend.md#sample-data). They are in the code, not stored, so a
 * reset cannot lose them.
 */
export const SAMPLE_RESTAURANTS: readonly ISampleRestaurant[] = Object.freeze(BUILT);

/** The sample restaurant with an ID, or `undefined` when there is none. */
export const sampleRestaurant = (restaurantId: RestaurantId): ISampleRestaurant | undefined =>
    SAMPLE_RESTAURANTS.find((sample) => sample.restaurant.id === restaurantId);

/** The sample restaurants' IDs, by name, for the other fakes' sample data and for tests. */
export const SampleRestaurantId = {
    PizzeriaVesa: toRestaurantId(PIZZERIA_VESA.id),
    ByrektoreLulja: toRestaurantId(BYREKTORE_LULJA.id),
    ZgaraEAgimit: toRestaurantId(ZGARA_E_AGIMIT.id),
    KodraBurgerCo: toRestaurantId(KODRA_BURGER_CO.id),
    HanaSushiBar: toRestaurantId(HANA_SUSHI_BAR.id),
    BowlAndLeaf: toRestaurantId(BOWL_AND_LEAF.id),
    KafeDrita: toRestaurantId(KAFE_DRITA.id),
    MiraSweets: toRestaurantId(MIRA_SWEETS.id),
} as const;
