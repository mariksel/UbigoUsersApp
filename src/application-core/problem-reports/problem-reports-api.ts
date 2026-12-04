import type { ProblemKind } from '../../domain/problem-reports/problem-kind';
import type { NewReportFailure, ProblemReport } from '../../domain/problem-reports/problem-report';
import type { ProblemReportFailure } from '../../domain/problem-reports/problem-report-failure';
import type { RefundMethod } from '../../domain/problem-reports/refund-method';
import type { ReportPhoto } from '../../domain/problem-reports/report-photo';
import type { IItemToReport } from '../../domain/problem-reports/reported-item';
import type { ReportedItemsFailure } from '../../domain/problem-reports/reported-items';
import type { ReportWindowFailure } from '../../domain/problem-reports/report-window';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from '../account/account-failure';
import type { ReadOrderFailure } from '../orders/orders-api';
import type { RefundFailure } from '../payments/card-payments-api';

/**
 * A customer's report of a problem with one of their delivered orders, or collected pickup
 * orders (FND-82, FND-100).
 */
export interface IReportProblemRequest {
    /** The delivered order. */
    readonly orderId: OrderId;
    /** The GUID it is sent with, so sending it again makes one report (O-3). */
    readonly idempotencyKey: IdempotencyKey;
    /** What went wrong. */
    readonly kind: ProblemKind;
    /**
     * The affected items: their lines' places in the order, from 0, each once, and how many of
     * each line's units, so one of several can be reported (U201); at least one.
     */
    readonly items: readonly IItemToReport[];
    /** The photos the customer added: up to 3, each at most 1600 px and 1 MB (U209). */
    readonly photos: readonly ReportPhoto[];
    /** Credits, or back to the card for a card-paid order. */
    readonly refundMethod: RefundMethod;
}

/**
 * Why a problem could not be reported: the order, the window, one report already made, the items
 * or photos, a delivery that was not very late, or the card chosen for an order no card paid; or,
 * for missing items, refunded at once, why the card refund failed, and then nothing is reported.
 */
export type ReportProblemFailure =
    | ReadOrderFailure
    | ReportWindowFailure
    | typeof ProblemReportFailure.AlreadyReported
    | ReportedItemsFailure
    | typeof ProblemReportFailure.NotVeryLate
    | typeof ProblemReportFailure.PhotoTooLarge
    | typeof ProblemReportFailure.PhotoUnreadable
    | typeof ProblemReportFailure.VeryLateNotForPickup
    | NewReportFailure
    | RefundFailure;

/** Why an order's report could not be read. */
export type ReadReportFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/**
 * The backend's problem reports (FND-82, FND-100, docs/design/modules/problem-reports.md): up to
 * 24 hours after delivery the customer reports one problem with an order, naming the affected
 * items, with up to 3 photos, and chooses credits or, for a card-paid order, the card. Missing
 * items are refunded at once at their price; Ubigo reviews other problems and approves a full or
 * partial amount. A card refund goes to the card first, as any drop in a card order's total does
 * (FND-100). Every call needs sign-in. The fake is `FakeProblemReportsApi`.
 */
export abstract class ProblemReportsApi {
    /**
     * Reports a problem with one of the signed-in customer's delivered orders. Sending again with
     * the same key gives the report already made.
     */
    abstract reportProblem(
        request: IReportProblemRequest,
    ): Promise<Result<ProblemReport, ReportProblemFailure>>;

    /** The signed-in customer's report about an order, or null when there is none. */
    abstract reportOf(orderId: OrderId): Promise<Result<ProblemReport | null, ReadReportFailure>>;
}
