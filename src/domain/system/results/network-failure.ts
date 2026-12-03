/**
 * Why a call to the backend failed before it was answered. Every backend port can return it: the
 * fakes when Demo's "fail the next call" switch is set, and the HTTP adapters of I04 when there is
 * no network (docs/design/integrations/fake-backend.md#developer-controls).
 */
export const NetworkFailure = {
    /** The backend could not be reached. */
    Unavailable: 'network.unavailable',
} as const;

/** One of the values of {@link NetworkFailure}. */
export type NetworkFailure = (typeof NetworkFailure)[keyof typeof NetworkFailure];
