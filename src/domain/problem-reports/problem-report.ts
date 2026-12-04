import type { List } from 'immutable';

import type { CustomerId } from '../account/customer-id';
import type { PaymentId } from '../payments/payment-id';
import type { FieldsOf } from '../system/classes/fields-of';
import type { OrderId } from '../system/ids/order-id';
import { NO_MONEY, sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import type { Instant } from '../system/time/instant';
import { ProblemKind } from './problem-kind';
import { ProblemReportFailure } from './problem-report-failure';
import type { ProblemReportId } from './problem-report-id';
import { RefundMethod } from './refund-method';
import { RefundStatus } from './refund-status';
import type { ReportPhoto } from './report-photo';
import { MAX_PHOTOS } from './report-photo';
import type { IReportedItem } from './reported-item';

/** What a new report is made from: everything but its refund, which follows from it. */
export type NewProblemReport = Omit<FieldsOf<ProblemReport>, 'refundAmount' | 'refundedAt'>;

/** Why a new report cannot be made as it is. */
export type NewReportFailure =
    typeof ProblemReportFailure.TooManyPhotos | typeof ProblemReportFailure.RefundMethodFixed;

/** Why Ubigo's review cannot set a refund. */
export type SetRefundFailure =
    typeof ProblemReportFailure.AlreadyReviewed | typeof ProblemReportFailure.NoRefundAmount;

/** Why a report's items and photos break its rules, or undefined when they keep them. */
function contentInvalidity(fields: FieldsOf<ProblemReport>): string | undefined {
    const lineIndexes = fields.items.map((item) => item.lineIndex).toSet();
    if (fields.items.isEmpty() || lineIndexes.size !== fields.items.size) {
        return 'names one item or more, each once';
    }
    return fields.photos.size > MAX_PHOTOS ? `has at most ${MAX_PHOTOS} photos` : undefined;
}

/** Why a report's refund breaks its rules, or undefined when it keeps them. */
function refundInvalidity(fields: FieldsOf<ProblemReport>): string | undefined {
    if (fields.refundMethod === RefundMethod.Card && fields.cardPaymentId === null) {
        return 'is refunded to a card only when a card paid the order';
    }
    if (fields.refundAmount !== null && fields.refundAmount <= NO_MONEY) {
        return 'refunds more than nothing';
    }
    if (fields.kind === ProblemKind.MissingItem && fields.refundAmount === null) {
        return 'refunds missing items at once';
    }
    return fields.refundedAt === null || fields.refundAmount !== null
        ? undefined
        : 'is refunded only once its amount is known';
}

/**
 * A customer's report of a problem with a delivered order: the affected items, and the problem,
 * missing, wrong, damaged or very late, with up to 3 photos, made up to 24 hours after delivery,
 * one per order. The customer chooses when reporting whether the refund comes as credits or,
 * for a card-paid order, back to the card. Missing items are refunded at once at their price;
 * Ubigo reviews any other problem and approves a full or partial amount (FND-82, FND-100,
 * docs/design/modules/problem-reports.md).
 */
export class ProblemReport {
    /** A report from its fields, which must keep its rules. */
    static create(fields: FieldsOf<ProblemReport>): ProblemReport {
        const problem = contentInvalidity(fields) ?? refundInvalidity(fields);
        if (problem !== undefined) {
            throw new RangeError(`Problem report ${fields.id} ${problem}.`);
        }
        return new ProblemReport(
            fields.id,
            fields.orderId,
            fields.customerId,
            fields.kind,
            fields.items,
            fields.photos,
            fields.reportedAt,
            fields.cardPaymentId,
            fields.refundMethod,
            fields.refundAmount,
            fields.refundedAt,
        );
    }

    /**
     * A report just made. Missing items get their refund at once, at their price; any other
     * problem awaits Ubigo's review. It is refused with more than 3 photos, or with the card
     * chosen for an order no card paid (FND-82, FND-100).
     */
    static report(fields: NewProblemReport): Result<ProblemReport, NewReportFailure> {
        if (fields.photos.size > MAX_PHOTOS) {
            return fail(ProblemReportFailure.TooManyPhotos);
        }
        if (fields.refundMethod === RefundMethod.Card && fields.cardPaymentId === null) {
            return fail(ProblemReportFailure.RefundMethodFixed);
        }
        const prices = fields.items.map((item) => item.price);
        const isMissing = fields.kind === ProblemKind.MissingItem;
        const refundAmount = isMissing ? sumMoney(prices) : null;
        const report = ProblemReport.create({ ...fields, refundAmount, refundedAt: null });
        return succeed(report);
    }

    declare private readonly brand: never;

    private constructor(
        /** The backend's ID for it. */
        readonly id: ProblemReportId,
        /** The delivered order it is about. */
        readonly orderId: OrderId,
        /** The customer who reported it. */
        readonly customerId: CustomerId,
        /** What went wrong. */
        readonly kind: ProblemKind,
        /** The items of the order it names, each once, in the order's order. */
        readonly items: List<IReportedItem>,
        /** The photos the customer added, up to 3. */
        readonly photos: List<ReportPhoto>,
        /** When it was reported. */
        readonly reportedAt: Instant,
        /** The card payment the order was paid with; null when no card paid it. */
        readonly cardPaymentId: PaymentId | null,
        /** How the customer chose to be refunded. */
        readonly refundMethod: RefundMethod,
        /** The refund: missing items' price, or what Ubigo approved; null until reviewed. */
        readonly refundAmount: Money | null,
        /** When the refund was given; null until then. */
        readonly refundedAt: Instant | null,
    ) {
        Object.freeze(this);
    }

    /** Where its refund is. */
    refundStatus(): RefundStatus {
        return this.refundedAt === null ? RefundStatus.AwaitingReview : RefundStatus.Refunded;
    }

    /** Whether its refund is known but not given yet. */
    isRefundDue(): boolean {
        return this.refundAmount !== null && this.refundedAt === null;
    }

    /** It with the refund Ubigo approved on review, once, for more than nothing. */
    withRefundAmount(amount: Money): Result<ProblemReport, SetRefundFailure> {
        if (this.refundAmount !== null) {
            return fail(ProblemReportFailure.AlreadyReviewed);
        }
        if (amount <= NO_MONEY) {
            return fail(ProblemReportFailure.NoRefundAmount);
        }
        const reviewed = this.with({ refundAmount: amount });
        return succeed(reviewed);
    }

    /** It with its refund given at a moment; only a refund that is due can be given. */
    refunded(at: Instant): ProblemReport {
        if (!this.isRefundDue()) {
            throw new RangeError(`The refund of problem report ${this.id} is not due.`);
        }
        return this.with({ refundedAt: at });
    }

    private with(changes: Partial<FieldsOf<ProblemReport>>): ProblemReport {
        return ProblemReport.create({ ...this.fields(), ...changes });
    }

    private fields(): FieldsOf<ProblemReport> {
        return {
            id: this.id,
            orderId: this.orderId,
            customerId: this.customerId,
            kind: this.kind,
            items: this.items,
            photos: this.photos,
            reportedAt: this.reportedAt,
            cardPaymentId: this.cardPaymentId,
            refundMethod: this.refundMethod,
            refundAmount: this.refundAmount,
            refundedAt: this.refundedAt,
        };
    }
}
