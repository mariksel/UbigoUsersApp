import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A credit grant: one amount of credits a customer earned at once (FND-66). */
export type CreditGrantId = BrandedId<'CreditGrantId'>;
/** Marks text as a credit grant's ID, which must be well formed. */
export const toCreditGrantId = (value: string): CreditGrantId =>
    toBrandedId('CreditGrantId', value);
