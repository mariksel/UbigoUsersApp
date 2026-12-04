import { List } from 'immutable';
import { afterEach, describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { IReportProblemRequest } from '../../application-core/problem-reports/problem-reports-api';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { toCustomerId } from '../../domain/account/customer-id';
import { CreditSource } from '../../domain/credits/credit-source';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import { toPaymentId } from '../../domain/payments/payment-id';
import { ProblemKind } from '../../domain/problem-reports/problem-kind';
import type { ProblemReport } from '../../domain/problem-reports/problem-report';
import { ProblemReportFailure } from '../../domain/problem-reports/problem-report-failure';
import { toProblemReportId } from '../../domain/problem-reports/problem-report-id';
import { PHOTO } from '../../domain/problem-reports/problem-reports.testing';
import { ReportPhoto } from '../../domain/problem-reports/report-photo';
import { RefundMethod } from '../../domain/problem-reports/refund-method';
import { RefundStatus } from '../../domain/problem-reports/refund-status';
import { VERY_LATE_AFTER } from '../../domain/problem-reports/very-late';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { FakeProblemReportsApi } from './fake-problem-reports-api';
import { PROBLEM_REPORTS_STORE } from './problem-reports-store';
import { SAMPLE_REPORT_ID } from './sample-problem-reports';
import {
    DEMO_ORDER,
    GrantsRecorder,
    RefundsRecorder,
    StubCheckout,
    StubEstimates,
    StubSignedIn,
} from './problem-reports.testing';

// Not the demo order's ID: the sample data already holds a report of the demo order.
const CASH_ORDER_ID = toOrderId('cash-order');
const CARD_ORDER_ID = toOrderId('card-order');
const ON_THE_WAY_ID = toOrderId('on-the-way');
const PICKUP_ID = toOrderId('pickup');
const CUSTOMER_ID = DEMO_ORDER.customerId;
const SOMEONE_ELSE = toCustomerId('someone-else');
const PAYMENT_ID = toPaymentId('payment-1');
const KEY_1 = toIdempotencyKey('report-1');
const KEY_2 = toIdempotencyKey('report-2');
const REFUND = toMoney(300);
const NOTHING = toMoney(0);
const BURGER_PRICE: Money = DEMO_ORDER.lines.first()!.linePrice();
const AN_HOUR = Duration.ofMinutes(60);
const BURGER_PAID = toMoney(900);
const FRIES_PAID = toMoney(250);
const TWENTY_THREE_HOURS = Duration.ofMinutes(23 * 60);
const ONE_MILLISECOND = Duration.ofMilliseconds(1);
const JUST_TOO_LATE = TWENTY_THREE_HOURS.plus(ONE_MILLISECOND);
const FRACTIONS = Array.from({ length: 32 }, (_, index) => index / 32);

/** The Problem Reports fake over a fake backend, with what it uses. */
interface ITestReports {
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: ITestFakeBackend['factory'];
    readonly clock: ManualClock;
    readonly signedIn: StubSignedIn;
    readonly estimates: StubEstimates;
    readonly grants: GrantsRecorder;
    readonly refunds: RefundsRecorder;
    readonly checkout: StubCheckout;
    readonly reports: FakeProblemReportsApi;
}

const OPENED: IndexedDbFakeBackendData[] = [];

/**
 * The fake with the demo customer signed in, an hour after their cash order and their card order
 * were delivered, on time, and with an order on its way.
 */
function testReports(storage?: ITestFakeBackend['factory']): ITestReports {
    const { backend, factory } = testFakeBackend(storage);
    OPENED.push(backend);
    const clock = new ManualClock();
    const start = clock.now();
    const signedIn = new StubSignedIn();
    const checkout = new StubCheckout()
        .has(CASH_ORDER_ID, OrderStatus.Delivered, start, null)
        .has(CARD_ORDER_ID, OrderStatus.Delivered, start, PAYMENT_ID)
        .has(ON_THE_WAY_ID, OrderStatus.OnTheWay, start, null)
        .has(PICKUP_ID, OrderStatus.Collected, start, null);
    clock.advanceBy(AN_HOUR);
    const estimates = new StubEstimates();
    const grants = new GrantsRecorder();
    const refunds = new RefundsRecorder();
    const random = new FixedRandomSource(FRACTIONS);
    const reports = new FakeProblemReportsApi(
        backend,
        signedIn,
        checkout,
        estimates,
        grants,
        refunds,
        clock,
        random,
    );
    return { backend, factory, clock, signedIn, estimates, grants, refunds, checkout, reports };
}

/** A report of a problem with the burger, with a photo, refunded as credits. */
function reporting(
    orderId: OrderId,
    kind: ProblemKind = ProblemKind.WrongItem,
    refundMethod: RefundMethod = RefundMethod.Credits,
): IReportProblemRequest {
    return {
        orderId,
        idempotencyKey: KEY_1,
        kind,
        items: [{ lineIndex: toCount(0), quantity: toCount(1) }],
        photos: [PHOTO],
        refundMethod,
    };
}

/** The value of a result that must have succeeded. */
function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

/** Reports a problem, which must be taken. */
async function reported(
    fake: ITestReports,
    request: IReportProblemRequest = reporting(CASH_ORDER_ID),
): Promise<ProblemReport> {
    const result = await fake.reports.reportProblem(request);
    return valueOf(result);
}

/** The records in the fake's store, besides the sample report it is seeded with. */
async function recordsOf(fake: ITestReports): Promise<readonly unknown[]> {
    const records = await fake.backend.store(PROBLEM_REPORTS_STORE).getAll();
    return records.filter((record) => record.reportId !== SAMPLE_REPORT_ID);
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('reporting a problem with a delivered order', () => {
    it('makes a report that awaits review, with the items named and the photos', async () => {
        const fake = testReports();

        const report = await reported(fake);

        const status = report.refundStatus();
        const names = report.items.map((item) => item.name).toArray();
        const firstLine = DEMO_ORDER.lines.first();
        const now = fake.clock.now();
        expect(status).toBe(RefundStatus.AwaitingReview);
        expect(names).toEqual([firstLine?.name]);
        const photos = report.photos.toArray();
        expect(photos).toEqual([PHOTO]);
        expect(report.reportedAt).toEqual(now);
        expect(report.customerId).toBe(CUSTOMER_ID);
        expect(report.refundMethod).toBe(RefundMethod.Credits);
        expect(fake.grants.asked).toEqual([]);
    });

    it('refunds missing items at once as credits, at their price', async () => {
        const fake = testReports();
        const request = reporting(CASH_ORDER_ID, ProblemKind.MissingItem);

        const report = await reported(fake, request);

        const status = report.refundStatus();
        expect(status).toBe(RefundStatus.Refunded);
        expect(report.refundAmount).toBe(BURGER_PRICE);
        expect(fake.grants.asked).toEqual([
            {
                idempotencyKey: `refund-${report.id}`,
                customerId: CUSTOMER_ID,
                source: CreditSource.SupportRefund,
                amount: BURGER_PRICE,
            },
        ]);
    });

    it('refunds missing items at once to the card, when the customer chose it', async () => {
        const fake = testReports();
        const request = reporting(CARD_ORDER_ID, ProblemKind.MissingItem, RefundMethod.Card);

        const report = await reported(fake, request);

        const status = report.refundStatus();
        expect(status).toBe(RefundStatus.Refunded);
        expect(fake.refunds.asked).toEqual([
            {
                customerId: CUSTOMER_ID,
                request: {
                    paymentId: PAYMENT_ID,
                    amount: BURGER_PRICE,
                    idempotencyKey: `refund-${report.id}`,
                },
            },
        ]);
        expect(fake.grants.asked).toEqual([]);
    });

    it('refunds the card first, up to what is left of it, and the rest as credits', async () => {
        const fake = testReports();
        fake.refunds.refundable = REFUND;
        const request = reporting(CARD_ORDER_ID, ProblemKind.MissingItem, RefundMethod.Card);

        const report = await reported(fake, request);

        const rest = BURGER_PRICE - REFUND;
        expect(fake.refunds.asked[0]?.request.amount).toBe(REFUND);
        expect(fake.grants.asked).toEqual([
            {
                idempotencyKey: `refund-rest-${report.id}`,
                customerId: CUSTOMER_ID,
                source: CreditSource.SupportRefund,
                amount: rest,
            },
        ]);
    });

    it('gives everything as credits when nothing is left of the card payment', async () => {
        const fake = testReports();
        fake.refunds.refundable = NOTHING;
        const request = reporting(CARD_ORDER_ID, ProblemKind.MissingItem, RefundMethod.Card);

        await reported(fake, request);

        expect(fake.refunds.asked).toEqual([]);
        expect(fake.grants.asked[0]?.amount).toBe(BURGER_PRICE);
    });

    it('reports nothing when the card refund for missing items fails', async () => {
        const fake = testReports();
        fake.refunds.isRefusingNext = true;
        const request = reporting(CARD_ORDER_ID, ProblemKind.MissingItem, RefundMethod.Card);

        const result = await fake.reports.reportProblem(request);

        const records = await recordsOf(fake);
        expect(result).toEqual({ isOk: false, code: PaymentFailure.RefundTooLarge });
        expect(records).toEqual([]);
    });

    it('refuses the card for an order no card paid', async () => {
        const fake = testReports();
        const request = reporting(CASH_ORDER_ID, ProblemKind.WrongItem, RefundMethod.Card);

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.RefundMethodFixed });
    });

    it('makes one report when it is sent twice with one key', async () => {
        const fake = testReports();
        const first = await reported(fake);

        const again = await reported(fake);

        const records = await recordsOf(fake);
        expect(again).toEqual(first);
        expect(records).toHaveLength(1);
    });

    it('takes one report per order', async () => {
        const fake = testReports();
        await reported(fake);
        const another = { ...reporting(CASH_ORDER_ID), idempotencyKey: KEY_2 };

        const result = await fake.reports.reportProblem(another);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.AlreadyReported });
    });

    it('takes a report 24 hours after delivery', async () => {
        const fake = testReports();
        fake.clock.advanceBy(TWENTY_THREE_HOURS);
        const request = reporting(CASH_ORDER_ID);

        const result = await fake.reports.reportProblem(request);

        expect(result.isOk).toBe(true);
    });

    it('refuses a report more than 24 hours after delivery', async () => {
        const fake = testReports();
        fake.clock.advanceBy(JUST_TOO_LATE);
        const request = reporting(CASH_ORDER_ID);

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.WindowClosed });
    });

    it('refunds a missing item at what it was paid, after the promotions on it (U201)', async () => {
        const fake = testReports();
        fake.checkout.linesPaid = List.of(BURGER_PAID, FRIES_PAID);
        const request = reporting(CASH_ORDER_ID, ProblemKind.MissingItem);

        const report = await reported(fake, request);

        expect(report.refundAmount).toBe(900);
        expect(report.items.first()?.quantity).toBe(1);
    });

    it('refuses more units of a line than it has (U201)', async () => {
        const fake = testReports();
        const items = [{ lineIndex: toCount(0), quantity: toCount(2) }];
        const request = { ...reporting(CASH_ORDER_ID), items };

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.UnitsNotOrdered });
    });

    it('refuses a photo over 1 MB, reporting nothing (U209)', async () => {
        const fake = testReports();
        const dataUrl = `data:image/jpeg;base64,${'A'.repeat(1_333_336)}`;
        const large = ReportPhoto.create({ dataUrl });
        const request = { ...reporting(CASH_ORDER_ID), photos: [large] };

        const result = await fake.reports.reportProblem(request);

        const report = await fake.reports.reportOf(CASH_ORDER_ID);
        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.PhotoTooLarge });
        expect(report).toEqual({ isOk: true, value: null });
    });

    it('takes a report of a collected pickup order', async () => {
        const fake = testReports();
        const request = reporting(PICKUP_ID, ProblemKind.WrongItem);

        const result = await fake.reports.reportProblem(request);

        expect(result.isOk).toBe(true);
    });

    it('never takes a pickup order as very late (U209)', async () => {
        const fake = testReports();
        const request = reporting(PICKUP_ID, ProblemKind.VeryLate);

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({
            isOk: false,
            code: ProblemReportFailure.VeryLateNotForPickup,
        });
    });

    it('refuses an order not delivered yet', async () => {
        const fake = testReports();
        const request = reporting(ON_THE_WAY_ID);

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.NotDelivered });
    });

    it.each([
        ['no items', { items: [] }, ProblemReportFailure.NoItems],
        [
            'an unknown item',
            { items: [{ lineIndex: toCount(9), quantity: toCount(1) }] },
            ProblemReportFailure.UnknownItem,
        ],
        [
            'four photos',
            { photos: [PHOTO, PHOTO, PHOTO, PHOTO] },
            ProblemReportFailure.TooManyPhotos,
        ],
    ])('refuses a report with %s', async (_case, change, code) => {
        const fake = testReports();
        const request = { ...reporting(CASH_ORDER_ID), ...change };

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({ isOk: false, code });
    });

    it('takes a very late delivery: more than 30 minutes past its latest estimate', async () => {
        const fake = testReports();
        const deliveredAt = fake.clock.now().minus(AN_HOUR);
        const late = VERY_LATE_AFTER.plus(ONE_MILLISECOND);
        fake.estimates.latest = deliveredAt.minus(late);
        const request = reporting(CASH_ORDER_ID, ProblemKind.VeryLate);

        const result = await fake.reports.reportProblem(request);

        expect(result.isOk).toBe(true);
    });

    it.each([
        ['30 minutes past its estimate', VERY_LATE_AFTER],
        ['on time', Duration.none],
    ])('refuses a very late delivery that came %s', async (_case, late) => {
        const fake = testReports();
        const deliveredAt = fake.clock.now().minus(AN_HOUR);
        fake.estimates.latest = deliveredAt.minus(late);
        const request = reporting(CASH_ORDER_ID, ProblemKind.VeryLate);

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.NotVeryLate });
    });

    it('refuses a very late delivery with no estimate', async () => {
        const fake = testReports();
        fake.estimates.latest = undefined;
        const request = reporting(CASH_ORDER_ID, ProblemKind.VeryLate);

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.NotVeryLate });
    });

    it('passes on an order checkout cannot find', async () => {
        const fake = testReports();
        const unknown = toOrderId('unknown');
        const request = reporting(unknown);

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({ isOk: false, code: OrderFailure.NotFound });
    });

    it('needs sign-in', async () => {
        const fake = testReports();
        fake.signedIn.current = undefined;
        const request = reporting(CASH_ORDER_ID);

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so', async () => {
        const fake = testReports();
        fake.backend.failNextCall();
        const request = reporting(CASH_ORDER_ID);

        const result = await fake.reports.reportProblem(request);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe("reading an order's report", () => {
    it("gives the customer's report of the order", async () => {
        const fake = testReports();
        const report = await reported(fake);

        const result = await fake.reports.reportOf(CASH_ORDER_ID);

        expect(result).toEqual({ isOk: true, value: report });
    });

    it("gives none for an order with no report, or another customer's", async () => {
        const fake = testReports();
        await reported(fake);
        const none = await fake.reports.reportOf(CARD_ORDER_ID);
        fake.signedIn.current = SOMEONE_ELSE;

        const others = await fake.reports.reportOf(CASH_ORDER_ID);

        expect(none).toEqual({ isOk: true, value: null });
        expect(others).toEqual({ isOk: true, value: null });
    });

    it('needs sign-in', async () => {
        const fake = testReports();
        fake.signedIn.current = undefined;

        const result = await fake.reports.reportOf(CASH_ORDER_ID);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so', async () => {
        const fake = testReports();
        fake.backend.failNextCall();

        const result = await fake.reports.reportOf(CASH_ORDER_ID);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe("Ubigo's review, through the hook for Demo", () => {
    it('refunds the amount approved as credits at once', async () => {
        const fake = testReports();
        const report = await reported(fake);

        const result = await fake.reports.reviewReport(report.id, REFUND);

        const refunded = valueOf(result);
        const now = fake.clock.now();
        const kept = await fake.reports.reportOf(CASH_ORDER_ID);
        const status = refunded.refundStatus();
        expect(status).toBe(RefundStatus.Refunded);
        expect(refunded.refundedAt).toEqual(now);
        expect(kept).toEqual(result);
        expect(fake.grants.asked[0]?.amount).toBe(REFUND);
    });

    it('refunds the amount approved to the card, when the customer chose it', async () => {
        const fake = testReports();
        const request = reporting(CARD_ORDER_ID, ProblemKind.DamagedItem, RefundMethod.Card);
        const report = await reported(fake, request);

        await fake.reports.reviewReport(report.id, REFUND);

        expect(fake.refunds.asked[0]?.request.amount).toBe(REFUND);
    });

    it('saves nothing when the card refund fails', async () => {
        const fake = testReports();
        const request = reporting(CARD_ORDER_ID, ProblemKind.DamagedItem, RefundMethod.Card);
        const report = await reported(fake, request);
        fake.refunds.isRefusingNext = true;

        const result = await fake.reports.reviewReport(report.id, REFUND);

        const kept = await fake.reports.reportOf(CARD_ORDER_ID);
        expect(result).toEqual({ isOk: false, code: PaymentFailure.RefundTooLarge });
        expect(valueOf(kept)?.refundAmount).toBeNull();
    });

    it('refuses a second review, as it refuses one of missing items', async () => {
        const fake = testReports();
        const request = reporting(CASH_ORDER_ID, ProblemKind.MissingItem);
        const report = await reported(fake, request);

        const result = await fake.reports.reviewReport(report.id, REFUND);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.AlreadyReviewed });
    });

    it('approves at most the food total plus the delivery fee (U201)', async () => {
        const fake = testReports();
        fake.checkout.mostRefund = toMoney(299);
        const report = await reported(fake);

        const result = await fake.reports.reviewReport(report.id, REFUND);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.OverOrderTotal });
    });

    it('refuses a refund of nothing', async () => {
        const fake = testReports();
        const report = await reported(fake);

        const result = await fake.reports.reviewReport(report.id, NOTHING);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.NoRefundAmount });
    });

    it('refuses an unknown report', async () => {
        const fake = testReports();
        const unknown = toProblemReportId('unknown');

        const result = await fake.reports.reviewReport(unknown, REFUND);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.NotFound });
    });

    it('grants goodwill credits as Ubigo would', async () => {
        const fake = testReports();

        const result = await fake.reports.grantGoodwill(SOMEONE_ELSE, REFUND, KEY_1);

        expect(result.isOk).toBe(true);
        expect(fake.grants.asked).toEqual([
            {
                idempotencyKey: KEY_1,
                customerId: SOMEONE_ELSE,
                source: CreditSource.SupportGoodwill,
                amount: REFUND,
            },
        ]);
    });
});

describe("the Problem Reports fake's storage", () => {
    it('keeps the reports across a restart', async () => {
        const fake = testReports();
        const report = await reported(fake);
        await fake.backend.close();
        const restarted = testReports(fake.factory);

        const result = await restarted.reports.reportOf(CASH_ORDER_ID);

        expect(result).toEqual({ isOk: true, value: report });
    });

    it("erases a deleted customer's reports, and never stops the deletion", async () => {
        const fake = testReports();
        await reported(fake);

        await fake.reports.eraseCustomer(CUSTOMER_ID);
        const isActive = await fake.reports.hasActiveOrder();

        const records = await recordsOf(fake);
        expect(records).toEqual([]);
        expect(isActive).toBe(false);
    });

    it('goes back to the sample report on a reset', async () => {
        const fake = testReports();
        await reported(fake);

        await fake.backend.reset();

        const records = await recordsOf(fake);
        const sample = await fake.backend.store(PROBLEM_REPORTS_STORE).get(SAMPLE_REPORT_ID);
        expect(records).toEqual([]);
        expect(sample?.refundAmount).toBeNull();
    });
});
