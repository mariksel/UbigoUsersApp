/** An Albanian mobile number has nine national digits after +355: `6x xxx xxxx` (FND-11). */
export const NATIONAL_NUMBER_LENGTH = 9;

/** Where the shown number breaks into groups: `6x xxx xxxx`. */
const AREA_CODE_END = 2;
const EXCHANGE_END = 5;
const GROUP_ENDS = [AREA_CODE_END, EXCHANGE_END];

/** The national digits in what was typed or pasted, at most nine. */
export const nationalDigits = (typed: string): string =>
    typed.replace(/\D/g, '').slice(0, NATIONAL_NUMBER_LENGTH);

/** National digits as the app writes them: `6x xxx xxxx`. */
export function formatNationalNumber(digits: string): string {
    const starts = [0, ...GROUP_ENDS];
    return starts
        .map((start, index) => digits.slice(start, GROUP_ENDS[index]))
        .filter((group) => group !== '')
        .join(' ');
}
