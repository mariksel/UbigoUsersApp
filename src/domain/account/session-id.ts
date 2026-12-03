import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A signed-in session, which the backend gives at sign-in and ends at sign-out. */
export type SessionId = BrandedId<'SessionId'>;
/** Marks text as a session's ID, which must be well formed. */
export const toSessionId = (value: string): SessionId => toBrandedId('SessionId', value);
