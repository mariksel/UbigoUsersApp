import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A card payment: one charge to a saved card. */
export type PaymentId = BrandedId<'PaymentId'>;
/** Marks text as a card payment's ID, which must be well formed. */
export const toPaymentId = (value: string): PaymentId => toBrandedId('PaymentId', value);
