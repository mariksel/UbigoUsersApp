import type { FailureCode, Result } from '../../domain/system/results/result';

/** What a demo control came to: done, or the typed failure of the module it acts on. */
export type DemoOutcome = Result<undefined, FailureCode>;

/** A control that is done. */
const DONE: DemoOutcome = Object.freeze({ isOk: true, value: undefined });

/** What a module's own result comes to as a demo control's outcome: done, or its failure. */
export function toDemoOutcome<TValue, TCode extends FailureCode>(
    result: Result<TValue, TCode>,
): DemoOutcome {
    return result.isOk ? DONE : result;
}
