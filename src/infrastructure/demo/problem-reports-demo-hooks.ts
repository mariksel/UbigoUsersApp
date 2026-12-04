import { AccountFailure } from '../../application-core/account/account-failure';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { toDemoOutcome } from '../../application-core/demo/demo-outcome';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { ProblemReport } from '../../domain/problem-reports/problem-report';
import type { ProblemReportId } from '../../domain/problem-reports/problem-report-id';
import { RefundStatus } from '../../domain/problem-reports/refund-status';
import type { Money } from '../../domain/system/money/numbers';
import { fail } from '../../domain/system/results/result';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { FakeProblemReportsApi } from '../problem-reports/fake-problem-reports-api';
import {
    fromPersistedProblemReport,
    PROBLEM_REPORTS_STORE,
} from '../problem-reports/problem-reports-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';

/** The newest report first. */
const byNewest = (first: ProblemReport, second: ProblemReport): number =>
    second.reportedAt.epochMilliseconds - first.reportedAt.epochMilliseconds;

/**
 * The demo controls' hooks on the Problem Reports fake (I02-E08-025), standing for Ubigo: it
 * reviews a report and approves a full or partial refund, and grants goodwill credits (FND-66,
 * FND-82, FND-100). Neither asks the "fail the next call" switch.
 */
export class ProblemReportsDemoHooks {
    constructor(
        private readonly problemReports: FakeProblemReportsApi,
        private readonly backend: IndexedDbFakeBackendData,
        private readonly signedIn: FakeSignedInCustomer,
        private readonly random: RandomSource,
    ) {}

    /** The signed-in customer's reports that wait for Ubigo's review, the newest first. */
    async reportsToReview(): Promise<readonly ProblemReport[]> {
        const customerId = await this.signedIn.customerId();
        if (customerId === undefined) {
            return [];
        }
        const records = await this.backend.store(PROBLEM_REPORTS_STORE).getAll();
        return records
            .map((record) => fromPersistedProblemReport(record).report)
            .filter(
                (report) =>
                    report.customerId === customerId &&
                    report.refundStatus() === RefundStatus.AwaitingReview,
            )
            .toSorted(byNewest);
    }

    /** Ubigo approves a refund for a report, a full or partial amount, and gives it at once. */
    async approveRefund(reportId: ProblemReportId, amount: Money): Promise<DemoOutcome> {
        const reviewed = await this.problemReports.reviewReport(reportId, amount);
        return toDemoOutcome(reviewed);
    }

    /** Ubigo grants the signed-in customer goodwill credits. */
    async grantGoodwill(amount: Money): Promise<DemoOutcome> {
        const customerId = await this.signedIn.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const idempotencyKey = this.random.newId('IdempotencyKey');
        const granted = await this.problemReports.grantGoodwill(
            customerId,
            amount,
            idempotencyKey,
        );
        return toDemoOutcome(granted);
    }
}
