import type { Cuisine } from '../../../domain/restaurants/cuisine';
import type { DietaryTag } from '../../../domain/restaurants/dietary-tag';
import type { Illustration } from '../../../domain/restaurants/illustration';
import type { RestaurantKind } from '../../../domain/restaurants/restaurant-kind';
import type { RestrictedGoods } from '../../../domain/restaurants/restricted-goods';

/**
 * The sample restaurants as plain data in the code, which the fake builds its restaurants and
 * menus from (docs/design/integrations/fake-backend.md#sample-data). Prices are whole lek, times
 * of day are `HH:MM` in Europe/Tirane, and positions are degrees on the synthetic map of Tirana.
 */

/** One option of a sample item, and what it adds in whole lek. */
export interface ISampleOptionData {
    /** Its ID, unique within its item. */
    readonly id: string;
    /** What the customer sees. */
    readonly name: string;
    /** What it adds to the price, in whole lek; 0 adds nothing. */
    readonly extraLek: number;
}

/** One option group of a sample item. */
export interface ISampleOptionGroupData {
    /** Its ID, unique within its item. */
    readonly id: string;
    /** What the customer sees, such as "Size". */
    readonly name: string;
    /** The fewest options to choose: 0 when the group is optional. */
    readonly minChoices: number;
    /** The most options to choose: 1 for a single choice. */
    readonly maxChoices: number;
    /** Its options, in the order they are shown. */
    readonly options: readonly ISampleOptionData[];
}

/** One item of a sample menu. */
export interface ISampleItemData {
    /** Its ID, unique among every sample restaurant's items. */
    readonly id: string;
    /** What the customer sees. */
    readonly name: string;
    /** A short description. */
    readonly description: string;
    /** Its price before options, in whole lek. */
    readonly priceLek: number;
    /** Its placeholder picture, or `null` for none. */
    readonly illustration: Illustration | null;
    /** Its option groups; none for an item with no options. */
    readonly optionGroups: readonly ISampleOptionGroupData[];
    /** Whether it can be ordered; an unavailable item shows how the app treats one. */
    readonly isAvailable: boolean;
    /** Its dietary tags (FND-84); none when left out. */
    readonly dietaryTags?: readonly DietaryTag[];
    /** Alcohol or tobacco, marked 18+ (FND-87); neither when left out. */
    readonly restrictedGoods?: RestrictedGoods;
}

/** One category of a sample menu. */
export interface ISampleCategoryData {
    /** Its ID, unique within its menu. */
    readonly id: string;
    /** What the customer sees, such as "Pizzas". */
    readonly name: string;
    /** Its items, in the order they are shown. */
    readonly items: readonly ISampleItemData[];
}

/** One sample restaurant, with what the fake backend knows of it beyond what customers see. */
export interface ISampleRestaurantData {
    /** Its ID. */
    readonly id: string;
    /** Its fictional name. */
    readonly name: string;
    /** What kind of place it is (FND-86); a restaurant when left out. */
    readonly kind?: RestaurantKind;
    /** What it cooks, its food category first; none for a shop. */
    readonly cuisines: readonly Cuisine[];
    /** Its placeholder picture. */
    readonly illustration: Illustration;
    /** Where in Tirana it is, a real place used only as a label. */
    readonly neighbourhood: string;
    /** Its position's latitude, on the synthetic map. */
    readonly latitude: number;
    /** Its position's longitude, on the synthetic map. */
    readonly longitude: number;
    /** When it opens each day, `HH:MM` in Europe/Tirane. */
    readonly opensAt: string;
    /** When it closes, `HH:MM`; before the opening time when it closes after midnight. */
    readonly closesAt: string;
    /** How long it takes to prepare an order, in minutes. */
    readonly preparationMinutes: number;
    /** Its delivery fee up to 2 km, in whole lek. */
    readonly baseDeliveryFeeLek: number;
    /** Its price level from 1 to 3 (FND-83); null for a shop with none. */
    readonly priceLevel: number | null;
    /** Its seeded rating's average food score, to one decimal. */
    readonly seededAverage: number;
    /** How many ratings its seeded rating stands for. */
    readonly seededRatingCount: number;
    /** Whether it declines every order, as Zgara e Agimit does. */
    readonly isAlwaysDeclining: boolean;
    /** Its menu's categories, in order. */
    readonly menu: readonly ISampleCategoryData[];
}
