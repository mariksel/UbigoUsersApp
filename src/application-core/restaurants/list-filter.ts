import type { DietaryTag } from '../../domain/restaurants/dietary-tag';
import type { PriceLevel } from '../../domain/restaurants/numbers';
import type { QuickFilter } from './quick-filter';

/** The kinds of filter a list of restaurants takes (FND-83). */
export const ListFilterKind = {
    /** One of the quick filters. */
    Quick: 'quick',
    /** One or more price levels, each from one to three (U218). */
    PriceLevel: 'priceLevel',
    /** One dietary option. */
    Dietary: 'dietary',
} as const;

/** One of the values of {@link ListFilterKind}. */
export type ListFilterKind = (typeof ListFilterKind)[keyof typeof ListFilterKind];

/** A quick filter, such as "open now". */
export interface IQuickListFilter {
    /** Always a quick filter. */
    readonly kind: typeof ListFilterKind.Quick;
    /** Which quick filter. */
    readonly quick: QuickFilter;
}

/**
 * The restaurants whose price level is any of those picked (U218). Shops have no price level, so
 * with this filter on only restaurants show (U219).
 */
export interface IPriceLevelListFilter {
    /** Always a price level filter. */
    readonly kind: typeof ListFilterKind.PriceLevel;
    /** The price levels picked, one at least: a restaurant must have one of them. */
    readonly priceLevels: readonly [PriceLevel, ...PriceLevel[]];
}

/** The dietary options a list can be filtered by (FND-83): every dietary tag but spicy. */
export type DietaryOption = Exclude<DietaryTag, typeof DietaryTag.Spicy>;

/**
 * The places with at least 3 dishes or products carrying a dietary option (FND-100); their page
 * highlights those items.
 */
export interface IDietaryListFilter {
    /** Always a dietary filter. */
    readonly kind: typeof ListFilterKind.Dietary;
    /** The dietary option the items must carry. */
    readonly option: DietaryOption;
}

/**
 * One filter of a list of restaurants (FND-83). With several turned on, a place must match all of
 * them (FND-100).
 */
export type ListFilter = IQuickListFilter | IPriceLevelListFilter | IDietaryListFilter;
