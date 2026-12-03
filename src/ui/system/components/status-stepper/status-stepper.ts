import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Icon } from '../icon/icon';
import { IconName, IconSize } from '../icon/icon-shapes';
import { StepState, statusStepsView } from './status-steps-view';
import type { IStatusStep, IStatusStepsView } from './status-steps-view';

/**
 * An order's progress: a segmented bar and a list of steps. Done steps are green with a check, the
 * current one orange with a halo, upcoming ones grey rings, and each says its state in words.
 */
@Component({
    selector: 'app-status-stepper',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon],
    templateUrl: './status-stepper.html',
    styleUrl: './status-stepper.css',
})
export class StatusStepper {
    protected readonly check = IconName.Check;
    protected readonly done = StepState.Done;
    protected readonly iconSize = IconSize.ExtraSmall;
    protected readonly view = computed((): IStatusStepsView => {
        const steps = this.steps();
        return statusStepsView(steps);
    });
    readonly steps = input.required<readonly IStatusStep[]>();
}
