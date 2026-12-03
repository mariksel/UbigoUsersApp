import type { PhoneNumber } from '../../domain/system/albania/phone-number';
import type { Instant } from '../../domain/system/time/instant';

/**
 * A sign-in code the backend has sent by SMS, and its timing, so the screen can count down to
 * resending (docs/design/modules/account.md).
 */
export interface ICodeRequest {
    /** The number it was sent to. */
    readonly phoneNumber: PhoneNumber;
    /** When it was sent. */
    readonly sentAt: Instant;
    /** When it stops being accepted. */
    readonly expiresAt: Instant;
    /** From when a new code can be asked for. */
    readonly canResendAt: Instant;
}
