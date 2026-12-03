import { describe, expect, it } from 'vitest';

import { codeBoxes, codeDigits } from './code-boxes';

describe('codeDigits', () => {
    it.each([
        ['4821', '4821'],
        ['48 21 96', '482196'],
        ['4821967', '482196'],
        ['ab', ''],
    ])('reads %s as %s', (typed, expected) => {
        const digits = codeDigits(typed, 6);

        expect(digits).toBe(expected);
    });
});

describe('codeBoxes', () => {
    it('puts one digit in each box', () => {
        const boxes = codeBoxes('482', 6, false);

        const digitList = boxes.map((box) => box.digit);
        expect(digitList).toEqual(['4', '8', '2', '', '', '']);
    });

    it('marks the next empty box while the field has focus', () => {
        const boxes = codeBoxes('482', 6, true);

        const currentList = boxes.map((box) => box.isCurrent);
        expect(currentList).toEqual([false, false, false, true, false, false]);
    });

    it('marks the last box once the code is full', () => {
        const boxes = codeBoxes('482196', 6, true);

        expect(boxes[5]!.isCurrent).toBe(true);
    });

    it('marks no box without focus', () => {
        const boxes = codeBoxes('', 6, false);

        const isAnyCurrent = boxes.some((box) => box.isCurrent);
        expect(isAnyCurrent).toBe(false);
    });
});
