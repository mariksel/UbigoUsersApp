import { List } from 'immutable';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { CheckoutApi } from '../../application-core/orders/checkout-api';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import type { RefundFailure } from '../../application-core/payments/card-payments-api';
import type {
    IReportProblemRequest,
    ReadReportFailure,
    ReportProblemFailure,
} from '../../application-core/problem-reports/problem-reports-api';
import { ProblemReportsApi } from '../../application-core/problem-reports/problem-reports-api';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import type { CreditGrant } from '../../domain/credits/credit-grant';
import { CreditSource } from '../../domain/credits/credit-source';
import { OrderStatus } from '../../domain/orders/order-status';
import { ProblemKind } from '../../domain/problem-reports/problem-kind';
import type { SetRefundFailure } from '../../domain/problem-reports/problem-report';
import { ProblemReport } from '../../domain/problem-reports/problem-report';
import { ProblemReportFailure } from '../../domain/problem-reports/problem-report-failure';
import type { ProblemReportId } from '../../domain/problem-reports/problem-report-id';
import { RefundMethod } from '../../domain/problem-reports/refund-method';
import { reportedItems } from '../../domain/problem-reports/reported-items';
import { reportWindowFailure } from '../../domain/problem-reports/report-window';
import { isVeryLate } from '../../domain/problem-reports/very-late';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import { NO_MONEY } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { IAccountDeletionHook } from '../account/account-deletion-hook';
import type { IPaidOrders } from '../orders/order-paid';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type {
    GrantCreditsFailure,
    ICreditGrants,
    IOrderCreditReturns,
} from '../credits/credit-grants';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { ICardRefunds } from './card-refunds';
import type { ILatestEstimates } from './latest-estimates';
import type { IPersistedProblemReport } from './persisted-problem-report';
import { photosFailure } from './photo-checks';
import type { IStoredProblemReport } from './problem-reports-store';
import {
    PROBLEM_REPORTS_STORE,
    fromPersistedProblemReport,
    toPersistedProblemReport,
} from './problem-reports-store';

/** Why Ubigo's review, set through the hook for Demo, could not be made. */
export type ReviewReportFailure =
    | typeof ProblemReportFailure.NotFound
    | SetRefundFailure
    | typeof ProblemReportFailure.OverOrderTotal
    | RefundFailure;

/** Why the order cannot be reported as very late. */
type VeryLateFailure =
    typeof ProblemReportFailure.NotVeryLate | typeof ProblemReportFailure.VeryLateNotForPickup;

/**
 * The orders as the fake reads them from Orders' checkout: an order's receipt for the signed-in
 * customer, and, on the backend's side, what was paid for it (U201).
 */
export type IReportedOrders = Pick<CheckoutApi, 'receipt'> & IPaidOrders;

/**
 * Problem reports while the fakes are bound (FND-82, FND-100,
 * docs/design/modules/problem-reports.md). It keeps each report in the fake backend's
 * `problem-reports` store, one per order. A customer reports a problem with a delivered order, or
 * a collected pickup order, up to 24 hours after it was handed over, naming its items and how
 * many of each line's units, reading the order, how it was paid and what each line was paid from
 * Orders' checkout; a very late delivery must have come more than 30 minutes past its latest
 * estimate, and a pickup order is never very late (U209). Missing items are refunded at once at
 * what their units were paid (U201). Ubigo's review of any other problem is the hook for Demo,
 * `reviewReport`, which approves an amount, at most the order's food total plus its delivery fee,
 * and refunds it. A refund comes as credits through Credits, or back to the card through
 * Payments: the card first, up to what is left of its payment, then the credits spent on the
 * order, and the rest as credits (FND-100). Ubigo's goodwill credits (FND-66) are the hook
 * `grantGoodwill`.
 */
export class FakeProblemReportsApi extends ProblemReportsApi implements IAccountDeletionHook {
    private readonly store: FakeStore<IPersistedProblemReport>;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly customers: Pick<FakeSignedInCustomer, 'customerId'>,
        private readonly checkout: IReportedOrders,
        private readonly estimates: ILatestEstimates,
        private readonly credits: ICreditGrants & IOrderCreditReturns,
        private readonly cards: ICardRefunds,
        private readonly clock: Clock,
        private readonly random: RandomSource,
    ) {
        super();
        this.store = backend.store(PROBLEM_REPORTS_STORE);
    }

    async reportProblem(
        request: IReportProblemRequest,
    ): Promise<Result<ProblemReport, ReportProblemFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.customers.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const all = await this.allReports();
        const mine = all.filter((stored) => stored.report.customerId === customerId);
        const earlier = mine.find((stored) => stored.idempotencyKey === request.idempotencyKey);
        if (earlier !== undefined) {
            return succeed(earlier.report);
        }
        const isReported = mine.some((stored) => stored.report.orderId === request.orderId);
        if (isReported) {
            return fail(ProblemReportFailure.AlreadyReported);
        }
        const photoFailure = photosFailure(request.photos);
        if (photoFailure !== null) {
            return fail(photoFailure);
        }
        return this.newReport(customerId, request);
    }

    async reportOf(orderId: OrderId): Promise<Result<ProblemReport | null, ReadReportFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.customers.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const all = await this.allReports();
        const found = all.find(
            ({ report }) => report.customerId === customerId && report.orderId === orderId,
        );
        return succeed(found?.report ?? null);
    }

    /**
     * The hook for Demo, standing for Ubigo's review: approves the refund a report gets, a full
     * or partial amount, once, and gives it at once. Nothing is saved when the refund fails.
     */
    async reviewReport(
        reportId: ProblemReportId,
        amount: Money,
    ): Promise<Result<ProblemReport, ReviewReportFailure>> {
        const record = await this.store.get(reportId);
        if (record === undefined) {
            return fail(ProblemReportFailure.NotFound);
        }
        const stored = fromPersistedProblemReport(record);
        const paid = await this.checkout.paidFor(stored.report.orderId);
        if (paid !== undefined && amount > paid.mostRefund) {
            return fail(ProblemReportFailure.OverOrderTotal);
        }
        const reviewed = stored.report.withRefundAmount(amount);
        if (!reviewed.isOk) {
            return reviewed;
        }
        const settled = await this.settle(reviewed.value);
        if (!settled.isOk) {
            return settled;
        }
        await this.save({ ...stored, report: settled.value });
        return settled;
    }

    /**
     * The hook for Demo, standing for Ubigo granting goodwill credits to a customer when
     * something went wrong (FND-66): once for each idempotency key.
     */
    grantGoodwill(
        customerId: CustomerId,
        amount: Money,
        idempotencyKey: IdempotencyKey,
    ): Promise<Result<CreditGrant, GrantCreditsFailure>> {
        const source = CreditSource.SupportGoodwill;
        return this.credits.grant({ idempotencyKey, customerId, source, amount });
    }

    /** A customer's reports never stop their account being deleted. */
    hasActiveOrder(): Promise<boolean> {
        return Promise.resolve(false);
    }

    /** Removes a deleted customer's reports (REQ-PROF-7). */
    async eraseCustomer(customerId: CustomerId): Promise<void> {
        const all = await this.allReports();
        const deletes = all
            .filter((stored) => stored.report.customerId === customerId)
            .map((stored) => this.store.deleting(stored.report.id));
        await this.backend.write(deletes);
    }

    /**
     * Makes a report of a problem with one of a customer's orders, read from checkout, and
     * refunds missing items at once; nothing is saved when that refund fails.
     */
    private async newReport(
        customerId: CustomerId,
        request: IReportProblemRequest,
    ): Promise<Result<ProblemReport, ReportProblemFailure>> {
        const receipt = await this.checkout.receipt(request.orderId);
        if (!receipt.isOk) {
            return receipt;
        }
        const paid = await this.checkout.paidFor(request.orderId);
        const linesPaid = paid?.linesPaid ?? List<Money>();
        const checked = await this.checkedReport(customerId, request, receipt.value, linesPaid);
        if (!checked.isOk) {
            return checked;
        }
        const settled = await this.settle(checked.value);
        if (!settled.isOk) {
            return settled;
        }
        const { idempotencyKey } = request;
        await this.save({ report: settled.value, idempotencyKey });
        return settled;
    }

    /**
     * The report a request makes of a delivered or collected order, once it keeps every rule,
     * its items priced at what was paid for each line.
     */
    private async checkedReport(
        customerId: CustomerId,
        request: IReportProblemRequest,
        { snapshot, bill }: IOrderReceipt,
        linesPaid: List<Money>,
    ): Promise<Result<ProblemReport, ReportProblemFailure>> {
        const collectedAt = snapshot.version.changedTo(OrderStatus.Collected);
        const deliveredAt = snapshot.version.changedTo(OrderStatus.Delivered) ?? collectedAt;
        const now = this.clock.now();
        const closed = reportWindowFailure(deliveredAt, now);
        if (closed !== undefined) {
            return fail(closed);
        }
        const items = reportedItems(snapshot.order.lines, linesPaid, request.items);
        if (!items.isOk) {
            return items;
        }
        const isPickup = collectedAt !== undefined;
        const late = await this.veryLateFailure(request, deliveredAt, isPickup);
        if (late !== undefined) {
            return fail(late);
        }
        return ProblemReport.report({
            id: this.random.newId('ProblemReportId'),
            orderId: request.orderId,
            customerId,
            kind: request.kind,
            items: items.value,
            photos: List(request.photos),
            reportedAt: now,
            cardPaymentId: bill.cardPaymentId,
            refundMethod: request.refundMethod,
        });
    }

    /**
     * Why a very late delivery cannot be reported: it came no more than 30 minutes past its
     * latest estimate (FND-100), or the order was a pickup, which is never very late (U209);
     * undefined for any other problem.
     */
    private async veryLateFailure(
        request: IReportProblemRequest,
        deliveredAt: Instant | undefined,
        isPickup: boolean,
    ): Promise<VeryLateFailure | undefined> {
        if (request.kind !== ProblemKind.VeryLate) {
            return undefined;
        }
        if (isPickup) {
            return ProblemReportFailure.VeryLateNotForPickup;
        }
        const estimate = await this.estimates.latestEstimateOf(request.orderId);
        const delivered = required(deliveredAt, 'the delivery of a delivered order');
        const isLate = estimate !== undefined && isVeryLate(estimate, delivered);
        return isLate ? undefined : ProblemReportFailure.NotVeryLate;
    }

    /** A report with its refund given, when it is due; else the report as it was. */
    private async settle(report: ProblemReport): Promise<Result<ProblemReport, RefundFailure>> {
        const amount = report.isRefundDue() ? report.refundAmount : null;
        if (amount === null) {
            return succeed(report);
        }
        const given =
            report.refundMethod === RefundMethod.Card
                ? await this.refundToCard(report, amount)
                : await this.grantRefund(report, amount, `refund-${report.id}`);
        if (!given.isOk) {
            return given;
        }
        const now = this.clock.now();
        const refunded = report.refunded(now);
        return succeed(refunded);
    }

    /**
     * Refunds to the card first, up to what is left of its payment; then gives back the credits
     * spent on the order, the latest-expiring first with their own expiry (U202); and grants
     * whatever is still left as new credits (FND-100).
     */
    private async refundToCard(
        report: ProblemReport,
        amount: Money,
    ): Promise<Result<unknown, RefundFailure>> {
        const { customerId } = report;
        const paymentId = required(report.cardPaymentId, 'the card payment of a card refund');
        const refundable = await this.cards.refundableOf(customerId, paymentId);
        const cardShare = Math.min(amount, refundable);
        const toCard = toMoney(cardShare);
        if (toCard > NO_MONEY) {
            const idempotencyKey = toIdempotencyKey(`refund-${report.id}`);
            const request = { paymentId, amount: toCard, idempotencyKey };
            const refund = await this.cards.refundCustomer(customerId, request);
            if (!refund.isOk) {
                return refund;
            }
        }
        const rest = toMoney(amount - toCard);
        const returned = await this.returnSpentCredits(report, rest);
        const left = toMoney(rest - returned);
        return left > NO_MONEY
            ? this.grantRefund(report, left, `refund-rest-${report.id}`)
            : succeed(null);
    }

    /** Gives back up to an amount of the credits spent on a report's order; how much came back. */
    private async returnSpentCredits(report: ProblemReport, amount: Money): Promise<Money> {
        if (amount === NO_MONEY) {
            return NO_MONEY;
        }
        const idempotencyKey = toIdempotencyKey(`refund-credits-${report.id}`);
        const { customerId, orderId } = report;
        return this.credits.returnOrderCredits({ idempotencyKey, customerId, orderId, amount });
    }

    /** Grants a refund as credits, once for its key; Credits never refuses a refund above 0. */
    private async grantRefund(
        report: ProblemReport,
        amount: Money,
        key: string,
    ): Promise<Result<CreditGrant, never>> {
        const idempotencyKey = toIdempotencyKey(key);
        const { customerId } = report;
        const source = CreditSource.SupportRefund;
        const granted = await this.credits.grant({ idempotencyKey, customerId, source, amount });
        if (!granted.isOk) {
            throw new Error(`Credits for ${report.id} were refused: ${granted.code}.`);
        }
        return granted;
    }

    private async save(stored: IStoredProblemReport): Promise<void> {
        const record = toPersistedProblemReport(stored);
        await this.store.put(record);
    }

    private async allReports(): Promise<readonly IStoredProblemReport[]> {
        const records = await this.store.getAll();
        return records.map(fromPersistedProblemReport);
    }
}
