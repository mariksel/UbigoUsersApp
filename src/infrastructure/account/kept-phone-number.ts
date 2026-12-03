/** A phone number as the fakes keep it: +355, then an Albanian mobile number's 9 digits. */
const KEPT = /^\+3556\d{8}$/;

/** Whether a stored value is a phone number as the fakes keep it. */
export const isKeptPhoneNumber = (value: unknown): value is string =>
    typeof value === 'string' && KEPT.test(value);
