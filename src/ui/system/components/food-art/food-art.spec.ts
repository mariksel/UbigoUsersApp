import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { FoodArt, foodArtSource } from './food-art';

describe('food art', () => {
    it('is drawn from the illustration file of its key', () => {
        const source = foodArtSource('pizza');

        expect(source).toBe('/illustrations/pizza.svg');
    });

    it('shows its illustration, hidden from screen readers', async () => {
        const fixture = TestBed.createComponent(FoodArt);
        fixture.componentRef.setInput('art', 'sushi');
        fixture.componentRef.setInput('isCropped', true);
        await fixture.whenStable();
        const element = fixture.nativeElement as HTMLElement;

        const image = element.querySelector('img')!;

        const source = image.getAttribute('src');
        const hidden = element.getAttribute('aria-hidden');
        const isCropped = element.classList.contains('is-cropped');
        expect(source).toBe('/illustrations/sushi.svg');
        expect(hidden).toBe('true');
        expect(isCropped).toBe(true);
    });
});
