import { describe, expect, it } from 'vitest';

import { BadgeTone } from '../badge/badge';
import { OptionChoice, optionGroupView } from './option-group-view';
import type { IOptionGroup } from './option-group-view';

const SIZE: IOptionGroup = Object.freeze({
    id: 'size',
    title: 'Size',
    choice: OptionChoice.One,
    maxChoices: 1,
    isRequired: true,
    options: [
        { id: 'small', label: 'Small · 26 cm', extraPriceLek: 0, isSelected: false },
        { id: 'medium', label: 'Medium · 30 cm', extraPriceLek: 200, isSelected: true },
    ],
});

const EXTRAS: IOptionGroup = Object.freeze({
    id: 'extras',
    title: 'Extras',
    choice: OptionChoice.UpTo,
    maxChoices: 2,
    isRequired: false,
    options: [
        { id: 'mozzarella', label: 'Extra mozzarella', extraPriceLek: 150, isSelected: true },
        { id: 'olives', label: 'Olives', extraPriceLek: 100, isSelected: false },
        { id: 'basil', label: 'Basil', extraPriceLek: 1000, isSelected: false },
    ],
});

describe('optionGroupView', () => {
    it('asks for one of a single-choice group, marked required', () => {
        const view = optionGroupView(SIZE);

        expect(view.isSingle).toBe(true);
        expect(view.hint).toBe('Choose 1');
        expect(view.badge).toBe('Required');
        expect(view.badgeTone).toBe(BadgeTone.Warning);
    });

    it('asks for up to a number of a multiple-choice group, marked optional', () => {
        const view = optionGroupView(EXTRAS);

        expect(view.isSingle).toBe(false);
        expect(view.hint).toBe('Choose up to 2');
        expect(view.badge).toBe('Optional');
        expect(view.badgeTone).toBe(BadgeTone.Neutral);
    });

    it('shows the extra price, and nothing for an option that adds none', () => {
        const view = optionGroupView(SIZE);

        const extraPriceList = view.options.map((option) => option.extraPrice);
        expect(extraPriceList).toEqual(['', '+200 ALL']);
    });

    it('writes large extra prices with a thousands separator', () => {
        const view = optionGroupView(EXTRAS);

        expect(view.options[2]!.extraPrice).toBe('+1,000 ALL');
    });

    it('leaves every option open while a group has room', () => {
        const view = optionGroupView(EXTRAS);

        const isAnyDisabled = view.options.some((option) => option.isDisabled);
        expect(isAnyDisabled).toBe(false);
    });

    it('closes the unchosen options once a group has its most', () => {
        const full = {
            ...EXTRAS,
            options: EXTRAS.options.map((option) => ({
                ...option,
                isSelected: option.id !== 'basil',
            })),
        };

        const view = optionGroupView(full);

        const disabledList = view.options.map((option) => option.isDisabled);
        expect(disabledList).toEqual([false, false, true]);
    });
});
