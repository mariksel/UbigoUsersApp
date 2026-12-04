import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { SAMPLE_RESTAURANTS_AND_SHOPS, UBIGO_STORE } from '../restaurants/sample-restaurants';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject } from '../system/fake-backend/stored-object';

const ORDERABLE = [...SAMPLE_RESTAURANTS_AND_SHOPS, UBIGO_STORE];

/**
 * Whether a menu item of the sample data is marked 18+ (FND-87): the samples' menus are in the
 * code, so a line stored before lines kept the mark reads it from there. An item no sample sells
 * is not 18+.
 */
export function isAgeRestrictedItem(menuItemId: unknown): boolean {
    if (typeof menuItemId !== 'string') {
        return false;
    }
    const id = toMenuItemId(menuItemId);
    return ORDERABLE.some((sample) => sample.menu.item(id)?.isAgeRestricted() === true);
}

/** A stored line with its 18+ mark, as the sample menus have it; anything else as it is. */
function lineWithAgeMark(line: unknown): unknown {
    if (!isStoredObject(line)) {
        return line;
    }
    const isAgeRestricted = isAgeRestrictedItem(line['menuItemId']);
    return { ...line, isAgeRestricted };
}

/** A stored sold-out prompt with its substitute's 18+ mark (U228); anything else as it is. */
function promptWithAgeMark(prompt: unknown): unknown {
    if (!isStoredObject(prompt)) {
        return prompt;
    }
    const isSubstituteAgeRestricted = isAgeRestrictedItem(prompt['substituteItemId']);
    return { ...prompt, isSubstituteAgeRestricted };
}

/**
 * A stored order's extras, each sold-out prompt given its substitute's 18+ mark (FND-87, U228);
 * a record without a list of prompts stays as it is, for its store's check to refuse.
 */
export function withAgeMarkedSubstitutes(record: StoredObject): StoredObject {
    const prompts = record['soldOutPrompts'];
    return Array.isArray(prompts)
        ? { ...record, soldOutPrompts: prompts.map(promptWithAgeMark) }
        : record;
}

/**
 * A stored record's lines, each given its 18+ mark (FND-87); a record without lines stays as it
 * is, for its store's check to refuse.
 */
export function withAgeMarkedLines(record: StoredObject): StoredObject {
    const lines = record['lines'];
    return Array.isArray(lines) ? { ...record, lines: lines.map(lineWithAgeMark) } : record;
}
