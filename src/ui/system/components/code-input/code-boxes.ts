/** The SMS code has six digits (design system, "SMS-code input"). */
export const SMS_CODE_LENGTH = 6;

/** One box of the code input, as shown. */
export interface ICodeBox {
    readonly position: number;
    readonly digit: string;
    /** Whether the next digit typed goes here, while the field has focus. */
    readonly isCurrent: boolean;
}

/** The digits in what was typed or pasted, at most as many as the code has. */
export const codeDigits = (typed: string, length: number): string =>
    typed.replace(/\D/g, '').slice(0, length);

/**
 * The boxes for a code typed so far: one digit each, the next empty one marked current while the
 * field has focus, or the last one once the code is full.
 */
export function codeBoxes(code: string, length: number, isFocused: boolean): ICodeBox[] {
    const current = Math.min(code.length, length - 1);
    return Array.from({ length }, (_, position) => ({
        position,
        digit: code.charAt(position),
        isCurrent: isFocused && position === current,
    }));
}
