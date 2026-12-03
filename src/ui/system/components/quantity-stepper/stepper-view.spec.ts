import { describe, expect, it } from 'vitest';

import { IconName } from '../icon/icon-shapes';
import { stepperView } from './stepper-view';

const IN_SHEET = Object.freeze({ value: 2, min: 1, max: 20, canRemoveAtMin: false });

describe('stepperView', () => {
    it('lets the quantity go down and up between the limits', () => {
        const view = stepperView(IN_SHEET);

        expect(view.canDecrease).toBe(true);
        expect(view.canIncrease).toBe(true);
        expect(view.decreaseLabel).toBe('Decrease quantity');
        expect(view.decreaseIcon).toBe(IconName.Minus);
    });

    it('disables minus at the least quantity in the options sheet', () => {
        const view = stepperView({ ...IN_SHEET, value: 1 });

        expect(view.canDecrease).toBe(false);
    });

    it('turns minus into remove at the least quantity in the cart', () => {
        const view = stepperView({ ...IN_SHEET, value: 1, canRemoveAtMin: true });

        expect(view.canDecrease).toBe(true);
        expect(view.decreaseLabel).toBe('Remove from cart');
        expect(view.decreaseIcon).toBe(IconName.Trash);
    });

    it('disables plus at the most', () => {
        const view = stepperView({ ...IN_SHEET, value: 20 });

        expect(view.canIncrease).toBe(false);
    });
});
