import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';

const MINUTES_PAST_ESTIMATE = 30;

/** How far past its latest estimate a delivery must come to be very late (FND-100). */
export const VERY_LATE_AFTER = Duration.ofMinutes(MINUTES_PAST_ESTIMATE);

/**
 * Whether a delivery was very late: delivered more than 30 minutes past the latest estimate the
 * customer was given (FND-100).
 */
export function isVeryLate(latestEstimate: Instant, deliveredAt: Instant): boolean {
    const lateFrom = latestEstimate.plus(VERY_LATE_AFTER);
    return deliveredAt.isAfter(lateFrom);
}
