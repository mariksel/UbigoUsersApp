import { ProblemKind } from '../../domain/problem-reports/problem-kind';
import { RefundMethod } from '../../domain/problem-reports/refund-method';
import { Duration } from '../../domain/system/time/duration';
import { required } from '../../domain/system/validation/required';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import type { IPersistedOrder } from '../orders/persisted-order';
import { lineOf } from '../orders/persisted-order';
import { DEMO_ORDER_ID, sampleOrders } from '../orders/sample-orders';
import type { ISeedContext } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedProblemReport } from './persisted-problem-report';
import { PROBLEM_REPORT_SCHEMA_VERSION } from './persisted-problem-report';

/** How long after its delivery the demo customer reported the damaged burger. */
const REPORTED_AFTER_DELIVERY_MINUTES = 30;

/** The sample report's ID, for Demo's "Approve the refund" and for tests. */
export const SAMPLE_REPORT_ID = 'sample-report-1';

/**
 * The `problem-reports` store's sample data (I02-E08-026): one report waiting for Ubigo's review,
 * so Demo's "Approve the refund" has a report to act on (I02-E08-025). The demo customer reported
 * the classic burger of their delivered Kodra Burger Co. order as damaged, half an hour after it
 * arrived, with no photo, and chose credits, since the order was paid in cash (FND-82). The
 * burger's price, with its options, is the order's own, so the full refund offered is what it
 * was paid.
 */
export function sampleProblemReports(context: ISeedContext): readonly IPersistedProblemReport[] {
    const orders: readonly IPersistedOrder[] = sampleOrders(context);
    const found = orders.find((order) => order.id === DEMO_ORDER_ID);
    const order = required(found, 'the demo customer’s delivered order');
    const stored = required(order.lines[0], 'the demo order’s first line');
    const burger = lineOf(stored);
    const paid = burger.unitPrice();
    const deliveredAt = fromIsoTime(order.timeline.deliveredAt);
    const after = Duration.ofMinutes(REPORTED_AFTER_DELIVERY_MINUTES);
    const reportedAt = deliveredAt.plus(after);
    return [
        {
            schemaVersion: PROBLEM_REPORT_SCHEMA_VERSION,
            reportId: SAMPLE_REPORT_ID,
            idempotencyKey: `${SAMPLE_REPORT_ID}-key`,
            orderId: order.id,
            customerId: DEMO_CUSTOMER_ID,
            kind: ProblemKind.DamagedItem,
            items: [{ lineIndex: 0, name: burger.name, quantity: 1, priceLek: paid }],
            photos: [],
            reportedAt: toIsoTime(reportedAt),
            cardPaymentId: null,
            refundMethod: RefundMethod.Credits,
            refundAmount: null,
            refundedAt: null,
        },
    ];
}
