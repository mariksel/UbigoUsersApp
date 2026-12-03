import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { TEXT } from '../../text/text';
import { Icon } from '../icon/icon';
import { IconName, IconSize } from '../icon/icon-shapes';
import { stepperView } from './stepper-view';
import type { IStepperView } from './stepper-view';

/** The most of one item a stepper allows, unless told otherwise. */
const DEFAULT_MAX = 99;

/**
 * Minus, the quantity, and plus, in a pill. Minus is disabled at the least quantity in the options
 * sheet; in the cart, at 1 it removes the line. It reports the presses; the screen sets the value.
 */
@Component({
    selector: 'app-quantity-stepper',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon],
    templateUrl: './quantity-stepper.html',
    styleUrl: './quantity-stepper.css',
    host: { '[class.is-small]': 'isSmall()' },
})
export class QuantityStepper {
    protected readonly text = TEXT.stepper;
    protected readonly plus = IconName.Plus;
    protected readonly iconSize = IconSize.Small;
    protected readonly view = computed((): IStepperView =>
        stepperView({
            value: this.value(),
            min: this.min(),
            max: this.max(),
            canRemoveAtMin: this.canRemoveAtMin(),
        }),
    );
    readonly value = input.required<number>();
    readonly min = input(1);
    readonly max = input(DEFAULT_MAX);
    readonly canRemoveAtMin = input(false);
    /** Smaller, for cart lines; the buttons keep a 48 px hit area. */
    readonly isSmall = input(false);
    readonly decreased = output();
    readonly increased = output();
}
