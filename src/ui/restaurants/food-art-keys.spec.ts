import { describe, expect, it } from 'vitest';

import { Cuisine } from '../../domain/restaurants/cuisine';
import { Illustration } from '../../domain/restaurants/illustration';
import { categoryArt, illustrationArt } from './food-art-keys';

describe('the food pictures', () => {
    const cuisines = Object.values(Cuisine);

    it.each(cuisines)('has a tile picture for %s', (cuisine) => {
        const art = categoryArt(cuisine);

        expect(art).not.toBe('');
    });

    it('draws an illustration from the file of its key', () => {
        const art = illustrationArt(Illustration.IceCream);

        expect(art).toBe('ice-cream');
    });
});
