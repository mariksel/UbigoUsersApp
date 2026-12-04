import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import { ProblemReportFailure } from './problem-report-failure';

const WINDOW_HOURS = 24;
const MINUTES_PER_HOUR = 60;

/** How long after delivery a problem can be reported: 24 hours (FND-82). */
export const REPORT_WINDOW = Duration.ofMinutes(WINDOW_HOURS * MINUTES_PER_HOUR);

/** Why a problem cannot be reported now. */
export type ReportWindowFailure =
    typeof ProblemReportFailure.NotDelivered | typeof ProblemReportFailure.WindowClosed;

/**
 * Why a problem with an order cannot be reported at a moment, or undefined when it can: from
 * when the order was delivered up to 24 hours after (FND-82). An order not delivered has
 * nothing to report yet.
 */
export function reportWindowFailure(
    deliveredAt: Instant | undefined,
    now: Instant,
): ReportWindowFailure | undefined {
    if (deliveredAt === undefined) {
        return ProblemReportFailure.NotDelivered;
    }
    const closesAt = deliveredAt.plus(REPORT_WINDOW);
    return now.isAfter(closesAt) ? ProblemReportFailure.WindowClosed : undefined;
}
