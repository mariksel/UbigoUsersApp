/**
 * A failure's dotted code: what failed, then how, such as `phoneNumber.invalid`, in the style of
 * the backend's error codes, so its adapters can map the backend's codes onto the same results
 * (docs/design/architecture/layers.md).
 */
export type FailureCode = `${string}.${string}`;

/** An operation that succeeded, with its value. */
export interface ISuccess<TValue> {
    /** Always true: the operation succeeded. */
    readonly isOk: true;
    /** What the operation made or found. */
    readonly value: TValue;
}

/** An expected failure, such as a wrong SMS code, named by its dotted code. */
export interface IFailure<TCode extends FailureCode> {
    /** Always false: the operation failed as expected. */
    readonly isOk: false;
    /** Which failure it is. The UI shows it in words from the text catalogue. */
    readonly code: TCode;
}

/**
 * What an operation that can fail as expected came to. Expected failures are returned, never
 * thrown; exceptions are bugs.
 */
export type Result<TValue, TCode extends FailureCode> = ISuccess<TValue> | IFailure<TCode>;

/** A success with its value. */
export function succeed<TValue>(value: TValue): ISuccess<TValue> {
    const success: ISuccess<TValue> = { isOk: true, value };
    return Object.freeze(success);
}

/** An expected failure with its dotted code. */
export function fail<TCode extends FailureCode>(code: TCode): IFailure<TCode> {
    const failure: IFailure<TCode> = { isOk: false, code };
    return Object.freeze(failure);
}
