import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { TEXT } from '../system/text/text';

/** The two steps of sign-in, as the mockups show them: the phone number, then the SMS code. */
export const SignInStep = { Phone: 'phone', Code: 'code' } as const;

/** One of the sign-in steps. */
export type SignInStep = (typeof SignInStep)[keyof typeof SignInStep];

/** How long the customer waits before asking for a new code (docs/design/modules/account.md). */
const RESEND_WAIT_SECONDS = 30;
const SECONDS_PER_MINUTE = 60;

/** What the sign-in page shows for its step and phone number. */
export interface ISignInView {
    /** Whether it shows the code step; otherwise the phone step. */
    readonly isCodeStep: boolean;
    /** Where the code went: `Sent to +355 6x xxx xxxx`. */
    readonly sentTo: string;
    /** When a new code can be asked for: `Resend code in 0:30`. */
    readonly resend: string;
}

/** The step a query parameter names; the phone step unless it names the code step. */
export const signInStep = (step: string | undefined): SignInStep =>
    step === SignInStep.Code ? SignInStep.Code : SignInStep.Phone;

/** A wait in seconds as a clock reads it: `0:30`. */
export function formatWait(seconds: number): string {
    const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
    const rest = seconds % SECONDS_PER_MINUTE;
    return `${minutes}:${String(rest).padStart(2, '0')}`;
}

/** Where the code went: the number typed, when it is a mobile number, or the customer's phone. */
function sentTo(digits: string): string {
    const parsed = PhoneNumber.parse(digits);
    if (!parsed.isOk) {
        return TEXT.account.signIn.sentToYourPhone;
    }
    const shown = parsed.value.format();
    return TEXT.account.signIn.sentTo(shown);
}

/** What the sign-in page shows: its step, from the address, and the number typed. */
export function signInView(step: string | undefined, digits: string): ISignInView {
    const wait = formatWait(RESEND_WAIT_SECONDS);
    return {
        isCodeStep: signInStep(step) === SignInStep.Code,
        sentTo: sentTo(digits),
        resend: TEXT.account.signIn.resendIn(wait),
    };
}
