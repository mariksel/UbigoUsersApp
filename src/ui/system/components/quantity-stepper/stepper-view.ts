import { TEXT } from '../../text/text';
import { IconName } from '../icon/icon-shapes';

/** The quantity a stepper shows, and its limits. */
export interface IStepperState {
    readonly value: number;
    readonly min: number;
    readonly max: number;
    /** In the cart, minus at the least quantity removes the line, and says so. */
    readonly canRemoveAtMin: boolean;
}

/** The stepper's buttons as shown. */
export interface IStepperView {
    readonly canDecrease: boolean;
    readonly decreaseLabel: string;
    readonly decreaseIcon: IconName;
    readonly canIncrease: boolean;
}

/**
 * The stepper's buttons: minus is disabled at the least quantity, or becomes "Remove" where that
 * removes the line; plus is disabled at the most.
 */
export function stepperView(state: IStepperState): IStepperView {
    const isAtMin = state.value <= state.min;
    const isRemoval = isAtMin && state.canRemoveAtMin;
    return {
        canDecrease: !isAtMin || isRemoval,
        decreaseLabel: isRemoval ? TEXT.stepper.remove : TEXT.stepper.decrease,
        decreaseIcon: isRemoval ? IconName.Trash : IconName.Minus,
        canIncrease: state.value < state.max,
    };
}
