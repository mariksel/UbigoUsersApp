import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { StatusStepper } from './status-stepper';
import { StepState } from './status-steps-view';
import type { IStatusStep } from './status-steps-view';

const STEPS: readonly IStatusStep[] = Object.freeze([
    { id: 'placed', label: 'Order placed', detail: '19:12', state: StepState.Done },
    { id: 'preparing', label: 'Preparing', detail: '', state: StepState.Current },
    { id: 'delivered', label: 'Delivered', detail: '', state: StepState.Upcoming },
]);

async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(StatusStepper);
    fixture.componentRef.setInput('steps', STEPS);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe('the order-status stepper', () => {
    it('draws one segment per step, labelled with the progress', async () => {
        const element = await render();

        const bar = element.querySelector('.segments')!;
        const ariaLabel = bar.getAttribute('aria-label');
        expect(ariaLabel).toBe('Step 2 of 3');
        const classNameList = [...bar.children].map((segment) => segment.className);
        expect(classNameList).toEqual(['done', 'current', 'upcoming']);
    });

    it('lists the steps with their states in words', async () => {
        const element = await render();

        const steps = [...element.querySelectorAll('li')].map((step) =>
            step.querySelector('.label')?.textContent.trim(),
        );
        expect(steps).toEqual([
            'Order placed, Done',
            'Preparing, Current step',
            'Delivered, Upcoming',
        ]);
    });

    it('marks the current step for screen readers', async () => {
        const element = await render();

        const current = element.querySelector('[aria-current="step"]');
        expect(current?.textContent).toContain('Preparing');
    });

    it('checks the done steps and shows their detail', async () => {
        const element = await render();

        const done = element.querySelector('li.done')!;
        const icon = done.querySelector('app-icon');
        expect(icon).not.toBeNull();
        expect(done.querySelector('.detail')?.textContent).toBe('19:12');
    });
});
