import { describe, expect, it } from 'vitest';

import { addressLine } from './address-line';
import { HOME, SKANDERBEG } from './addresses.testing';

describe('an address on one line', () => {
    it('writes a saved address as its street, number and city', () => {
        const line = addressLine(HOME.address);

        expect(line).toEqual({
            position: HOME.address.position,
            city: 'Tirana',
            line: 'Rruga Myslym Shyri 24, Tirana',
        });
    });

    it('writes a place the map named the same way', () => {
        const line = addressLine(SKANDERBEG);

        expect(line.line).toBe('Sheshi Skënderbej 1, Tirana');
    });
});
