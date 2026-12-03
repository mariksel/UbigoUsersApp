import type { SignInCode } from '../../domain/account/sign-in-code';
import type { PhoneNumber } from '../../domain/system/albania/phone-number';
import type { Instant } from '../../domain/system/time/instant';

/** A sign-in code that reached the phone by SMS. */
export interface ISmsMessage {
    /** The number it was sent to. */
    readonly phoneNumber: PhoneNumber;
    /** The code it carries. */
    readonly code: SignInCode;
    /** When it arrived. */
    readonly receivedAt: Instant;
    /**
     * Whether it is the fake's, shown on screen because no SMS was sent: the banner then says
     * "Demo SMS · simulated" (FND-27).
     */
    readonly isSimulated: boolean;
}
