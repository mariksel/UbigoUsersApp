import { TEXT } from '../../text/text';

/** Where a step is: done, the current one, or still to come (FND-15). */
export const StepState = { Done: 'done', Current: 'current', Upcoming: 'upcoming' } as const;

/** One of the step states. */
export type StepState = (typeof StepState)[keyof typeof StepState];

/** One step of an order's progress, as plain data from the order. */
export interface IStatusStep {
    readonly id: string;
    readonly label: string;
    /** A line under the label, such as the time or "Ready in about 20 min"; may be empty. */
    readonly detail: string;
    readonly state: StepState;
}

/** A step as shown, with its state in words so it is not told by colour alone. */
export interface IStatusStepView extends IStatusStep {
    readonly stateLabel: string;
    readonly isCurrent: boolean;
}

/** The stepper as shown: the steps, and where the order is in words. */
export interface IStatusStepsView {
    readonly progressLabel: string;
    readonly steps: readonly IStatusStepView[];
}

const STATE_LABELS: Readonly<Record<StepState, string>> = {
    [StepState.Done]: TEXT.orderStatus.done,
    [StepState.Current]: TEXT.orderStatus.current,
    [StepState.Upcoming]: TEXT.orderStatus.upcoming,
};

/** The steps with their states in words, and "Step 3 of 5" for the progress bar. */
export function statusStepsView(steps: readonly IStatusStep[]): IStatusStepsView {
    const reached = steps.filter((step) => step.state !== StepState.Upcoming).length;
    return {
        progressLabel: TEXT.orderStatus.progressLabel(reached, steps.length),
        steps: steps.map((step) => ({
            ...step,
            stateLabel: STATE_LABELS[step.state],
            isCurrent: step.state === StepState.Current,
        })),
    };
}
