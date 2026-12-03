import { describe, expect, it } from 'vitest';

import { toCount } from '../math/math';
import { addMoney, formatMoney, multiplyMoney, NO_MONEY, sumMoney } from './money';
import type { Money } from './numbers';
import { toMoney } from './numbers';

describe('money', () => {
    it.each([0, 150, 3400])('is made from %s whole lek', (lek) => {
        const amount = toMoney(lek);

        expect(amount).toBe(lek);
    });

    it.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY])('refuses %s lek', (lek) => {
        const making = (): number => toMoney(lek);

        expect(making).toThrow(RangeError);
    });

    it('cannot be mixed with plain numbers without a conversion', () => {
        const price = toMoney(150);

        // @ts-expect-error A plain number is not money.
        const fromNumber: Money = 150;
        const toNumber: number = price;

        expect(fromNumber).toBe(toNumber);
    });
});

describe('sums of money', () => {
    it('adds two amounts', () => {
        const first = toMoney(650);
        const second = toMoney(150);

        const total = addMoney(first, second);

        expect(total).toBe(800);
    });

    it.each<[readonly number[], number]>([
        [[], 0],
        [[650], 650],
        [[650, 150, 2600], 3400],
    ])('sums %j to %s', (lek, expected) => {
        const amounts = lek.map(toMoney);

        const total = sumMoney(amounts);

        expect(total).toBe(expected);
    });

    it('multiplies a price by a quantity', () => {
        const price = toMoney(650);
        const quantity = toCount(3);

        const total = multiplyMoney(price, quantity);

        expect(total).toBe(1950);
    });

    it('is no money for nothing', () => {
        expect(NO_MONEY).toBe(0);
    });
});

describe('formatMoney', () => {
    it.each<[number, string]>([
        [0, '0 ALL'],
        [150, '150 ALL'],
        [999, '999 ALL'],
        [1300, '1,300 ALL'],
        [3400, '3,400 ALL'],
        [1_250_000, '1,250,000 ALL'],
    ])('shows %s lek as %s', (lek, expected) => {
        const amount = toMoney(lek);

        const shown = formatMoney(amount);

        expect(shown).toBe(expected);
    });
});
