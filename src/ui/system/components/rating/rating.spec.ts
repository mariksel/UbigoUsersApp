import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Rating } from './rating';

describe('a rating', () => {
    it('shows the score and is read out whole', async () => {
        const fixture = TestBed.createComponent(Rating);
        fixture.componentRef.setInput('score', 4.7);

        await fixture.whenStable();

        const rating = (fixture.nativeElement as HTMLElement).querySelector('.rating')!;
        const text = rating.textContent.trim();
        expect(text).toBe('4.7');
        const ariaLabel = rating.getAttribute('aria-label');
        expect(ariaLabel).toBe('Rated 4.7 out of 5');
    });
});
