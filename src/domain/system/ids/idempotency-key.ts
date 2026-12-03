import type { BrandedId } from './branded-id';
import { toBrandedId } from './branded-id';

/**
 * The GUID a command that creates something carries, such as placing an order, saving an address
 * or sending a chat message, so a retry cannot do it twice (O-3, REQ-CHK-9,
 * docs/design/integrations/fake-backend.md#alignment-with-the-backend).
 */
export type IdempotencyKey = BrandedId<'IdempotencyKey'>;
/** Marks text as an idempotency key, which must be well formed. */
export const toIdempotencyKey = (value: string): IdempotencyKey =>
    toBrandedId('IdempotencyKey', value);
