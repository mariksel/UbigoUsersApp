import { describe, expect, it } from 'vitest';

import { StepState, statusStepsView } from './status-steps-view';
import type { IStatusStep } from './status-steps-view';

const STEPS: readonly IStatusStep[] = Object.freeze([
    { id: 'placed', label: 'Order placed', detail: '19:12', state: StepState.Done },
    { id: 'accepted', label: 'Accepted', detail: '', state: StepState.Done },
    { id: 'preparing', label: 'Preparing', detail: '', state: StepState.Current },
    { id: 'on-the-way', label: 'On the way', detail: '', state: StepState.Upcoming },
    { id: 'delivered', label: 'Delivered', detail: '', state: StepState.Upcoming },
]);

describe('statusStepsView', () => {
    it('says how far the order has got', () => {
        const view = statusStepsView(STEPS);

        expect(view.progressLabel).toBe('Step 3 of 5');
    });

    it('puts each state into words', () => {
        const view = statusStepsView(STEPS);

        const stateLabelList = view.steps.map((step) => step.stateLabel);
        expect(stateLabelList).toEqual(['Done', 'Done', 'Current step', 'Upcoming', 'Upcoming']);
    });

    it('marks the current step', () => {
        const view = statusStepsView(STEPS);

        const currentList = view.steps.map((step) => step.isCurrent);
        expect(currentList).toEqual([false, false, true, false, false]);
    });
});
