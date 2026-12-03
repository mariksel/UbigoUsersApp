import { isWellFormedId } from '../../domain/system/ids/branded-id';
import { Illustration } from '../../domain/restaurants/illustration';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';

/** The schema version this release writes the cart at. */
export const CART_SCHEMA_VERSION = 1;

/** A chosen option of a cart line, as it is kept. */
export interface IPersistedCartOption {
    /** The option's ID. */
    readonly optionId: string;
    /** Its name, as the menu showed it. */
    readonly name: string;
    /** What it added to the price, in whole lek. */
    readonly extraPriceLek: number;
}

/** A cart line, as it is kept. */
export interface IPersistedCartLine {
    /** The menu item's ID. */
    readonly menuItemId: string;
    /** Its name, as the menu showed it. */
    readonly name: string;
    /** Its placeholder picture's key, or `null` for none. */
    readonly illustration: string | null;
    /** Its price before options, in whole lek. */
    readonly priceLek: number;
    /** The options chosen. */
    readonly options: readonly IPersistedCartOption[];
    /** How many, from 1. */
    readonly quantity: number;
}

/**
 * The cart as the device keeps it, in the `cart` store of `ubigo-device`
 * (docs/design/data/persistence.md#data-ownership): one record, with the prices the menu showed.
 */
export interface IPersistedCart extends IPersistedRecord {
    /** The restaurant's ID. */
    readonly restaurantId: string;
    /** The restaurant's name, as the cart shows it. */
    readonly restaurantName: string;
    /** The note for the restaurant; empty for none. */
    readonly note: string;
    /** The lines, in the order they were added. */
    readonly lines: readonly IPersistedCartLine[];
}

const ILLUSTRATIONS: readonly string[] = Object.values(Illustration);

const isId = (value: unknown): value is string =>
    typeof value === 'string' && isWellFormedId(value);

const isName = (value: unknown): value is string =>
    typeof value === 'string' && value.trim() !== '';

/** Whether a stored value is a list of which every item passes a check. */
function isListOf(value: unknown, isItem: (item: unknown) => boolean): boolean {
    if (!Array.isArray(value)) {
        return false;
    }
    const items: readonly unknown[] = value;
    return items.every(isItem);
}

function isPersistedOption(value: unknown): value is IPersistedCartOption {
    return (
        isStoredObject(value) &&
        isId(value['optionId']) &&
        isName(value['name']) &&
        isWholeFrom(value['extraPriceLek'], 0)
    );
}

function isIllustration(value: unknown): boolean {
    return value === null || (typeof value === 'string' && ILLUSTRATIONS.includes(value));
}

function isPersistedLine(value: unknown): value is IPersistedCartLine {
    return (
        isStoredObject(value) &&
        isId(value['menuItemId']) &&
        isName(value['name']) &&
        isIllustration(value['illustration']) &&
        isWholeFrom(value['priceLek'], 0) &&
        isListOf(value['options'], isPersistedOption) &&
        isWholeFrom(value['quantity'], 1)
    );
}

function hasCartFields(value: StoredObject): boolean {
    return (
        isId(value['restaurantId']) &&
        isName(value['restaurantName']) &&
        typeof value['note'] === 'string' &&
        isListOf(value['lines'], isPersistedLine)
    );
}

/** Whether a stored value is a cart of this release's schema version. */
export function isPersistedCart(value: unknown): value is IPersistedCart {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === CART_SCHEMA_VERSION &&
        hasCartFields(value)
    );
}
