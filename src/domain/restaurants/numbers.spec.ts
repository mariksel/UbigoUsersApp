import { describe, expect, it } from 'vitest';

import { toMenuCategoryId } from './menu-category-id';
import { toMenuItemId } from './menu-item-id';
import { toAverageScore, toMinuteOfDay, toStars } from './numbers';
import { toOptionGroupId } from './option-group-id';
import { toOptionId } from './option-id';

describe("restaurants' numbers", () => {
    it.each<[string, (value: number) => number, number]>([
        ['a food score', toStars, 1],
        ['a food score', toStars, 5],
        ['an average score', toAverageScore, 4.7],
        ['an average score', toAverageScore, 1],
        ['a time of day', toMinuteOfDay, 0],
        ['a time of day', toMinuteOfDay, 1439],
    ])('make %s from %s', (_name, create, value) => {
        const made = create(value);

        expect(made).toBe(value);
    });

    it.each<[string, (value: number) => number, number]>([
        ['a food score', toStars, 0],
        ['a food score', toStars, 6],
        ['a food score', toStars, 4.5],
        ['an average score', toAverageScore, 0.9],
        ['an average score', toAverageScore, 5.1],
        ['an average score', toAverageScore, Number.NaN],
        ['a time of day', toMinuteOfDay, -1],
        ['a time of day', toMinuteOfDay, 1440],
        ['a time of day', toMinuteOfDay, 1.5],
    ])('refuse %s of %s', (_name, create, value) => {
        const making = (): number => create(value);

        expect(making).toThrow(RangeError);
    });
});

describe("restaurants' IDs", () => {
    it.each<[string, (value: string) => string]>([
        ['MenuItemId', toMenuItemId],
        ['OptionGroupId', toOptionGroupId],
        ['OptionId', toOptionId],
        ['MenuCategoryId', toMenuCategoryId],
    ])('make a %s from well-formed text, and refuse other text', (kind, create) => {
        const made = create('vesa-pepperoni-pizza');
        const making = (): string => create('not an id');

        const naming = new RegExp(`^${kind}`);
        expect(made).toBe('vesa-pepperoni-pizza');
        expect(making).toThrow(naming);
    });
});
