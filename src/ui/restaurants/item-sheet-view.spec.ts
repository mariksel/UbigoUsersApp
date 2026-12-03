import { describe, expect, it } from 'vitest';

import { CAESAR_SALAD, PEPPERONI } from '../../domain/restaurants/menu.testing';
import { toOptionId } from '../../domain/restaurants/option-id';
import { choicePrice, itemSheetView, toggleOption } from './item-sheet-view';

const SMALL = toOptionId('size-small');
const MEDIUM = toOptionId('size-medium');
const MOZZARELLA = toOptionId('extra-mozzarella');
const OLIVES = toOptionId('extra-olives');
const MUSHROOMS = toOptionId('extra-mushrooms');
const CHILLI = toOptionId('extra-chilli-oil');

describe("the item sheet's choice", () => {
    it('replaces the size when another is chosen', () => {
        const chosen = toggleOption(PEPPERONI, [SMALL, MOZZARELLA], MEDIUM);

        expect(chosen).toEqual([MOZZARELLA, MEDIUM]);
    });

    it('adds an extra, and takes it away when tapped again', () => {
        const added = toggleOption(PEPPERONI, [], OLIVES);
        const removed = toggleOption(PEPPERONI, added, OLIVES);

        expect(added).toEqual([OLIVES]);
        expect(removed).toEqual([]);
    });

    it('adds no extra once the group has its most', () => {
        const full = [MOZZARELLA, OLIVES, MUSHROOMS];

        const chosen = toggleOption(PEPPERONI, full, CHILLI);

        expect(chosen).toEqual(full);
    });

    it('ignores an option the item does not have', () => {
        const unknown = toOptionId('unknown');

        const chosen = toggleOption(PEPPERONI, [SMALL], unknown);

        expect(chosen).toEqual([SMALL]);
    });

    it('prices one item with its options', () => {
        const price = choicePrice(PEPPERONI, [MEDIUM, MOZZARELLA]);

        expect(price).toBe(1300);
    });
});

describe("the item sheet's view", () => {
    it('shows the price from the base, the groups, and the price with the options', () => {
        const view = itemSheetView(PEPPERONI, [MEDIUM, MOZZARELLA]);

        const size = view.groups[0]!;
        const extras = view.groups[1]!;
        expect(view.basePrice).toBe('From 950 ALL');
        expect(view.price).toBe('1,300 ALL');
        expect(view.isComplete).toBe(true);
        expect(size.isRequired).toBe(true);
        expect(size.choice).toBe('one');
        expect(extras.choice).toBe('up-to');
        expect(extras.maxChoices).toBe(3);
        expect(extras.options[0]).toEqual({
            id: 'extra-mozzarella',
            label: 'extra-mozzarella',
            extraPriceLek: 150,
            isSelected: true,
        });
    });

    it('is not complete until every required option is chosen', () => {
        const view = itemSheetView(PEPPERONI, []);

        expect(view.isComplete).toBe(false);
    });

    it('shows the price alone for an item without extra charges', () => {
        const view = itemSheetView(CAESAR_SALAD, []);

        expect(view.basePrice).toBe('650 ALL');
        expect(view.groups).toEqual([]);
        expect(view.isAvailable).toBe(true);
    });
});
