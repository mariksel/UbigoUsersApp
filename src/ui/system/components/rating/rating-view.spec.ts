import { describe, expect, it } from 'vitest';

import { ratingView } from './rating-view';

describe('ratingView', () => {
    it('shows the score with one decimal', () => {
        const view = ratingView(4.7);

        expect(view).toEqual({ shown: '4.7', label: 'Rated 4.7 out of 5' });
    });

    it('shows "New" before any rating', () => {
        const view = ratingView(null);

        expect(view).toEqual({ shown: 'New', label: 'Not rated yet' });
    });
});
