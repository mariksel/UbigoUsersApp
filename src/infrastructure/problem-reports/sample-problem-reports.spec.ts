import { describe, expect, it } from 'vitest';

import { ProblemKind } from '../../domain/problem-reports/problem-kind';
import { RefundMethod } from '../../domain/problem-reports/refund-method';
import { RefundStatus } from '../../domain/problem-reports/refund-status';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { fromIsoTime } from '../system/time/iso-time';
import { DEMO_ORDER } from './problem-reports.testing';
import { isPersistedProblemReport } from './persisted-problem-report';
import { fromPersistedProblemReport } from './problem-reports-store';
import { SAMPLE_REPORT_ID, sampleProblemReports } from './sample-problem-reports';

describe('the sample problem report', () => {
    const [record] = sampleProblemReports({ now: MANUAL_CLOCK_START });

    it('is a valid record of the demo order, waiting for review', () => {
        const isValid = isPersistedProblemReport(record);
        const { report } = fromPersistedProblemReport(record!);

        expect(isValid).toBe(true);
        expect(report.id).toBe(SAMPLE_REPORT_ID);
        expect(report.orderId).toBe(DEMO_ORDER.id);
        expect(report.customerId).toBe(DEMO_ORDER.customerId);
        const status = report.refundStatus();
        expect(status).toBe(RefundStatus.AwaitingReview);
    });

    it('names the damaged burger at what it was paid, to be refunded as credits', () => {
        const { report } = fromPersistedProblemReport(record!);
        const burger = DEMO_ORDER.lines.first()!;

        const items = report.items.toArray();

        expect(report.kind).toBe(ProblemKind.DamagedItem);
        expect(report.refundMethod).toBe(RefundMethod.Credits);
        expect(report.cardPaymentId).toBeNull();
        expect(items).toEqual([
            { lineIndex: 0, name: burger.name, quantity: 1, price: burger.unitPrice() },
        ]);
    });

    it('was reported before the seeding moment, after the order was placed', () => {
        const reportedAt = fromIsoTime(record!.reportedAt);

        expect(reportedAt.epochMilliseconds).toBeLessThan(MANUAL_CLOCK_START.epochMilliseconds);
        expect(reportedAt.epochMilliseconds).toBeGreaterThan(
            DEMO_ORDER.placedAt.epochMilliseconds,
        );
    });
});
