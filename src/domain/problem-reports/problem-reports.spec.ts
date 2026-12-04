import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { deepFrozen } from '../system/classes/deep-freeze.testing';
import type { FieldsOf } from '../system/classes/fields-of';
import { toMoney } from '../system/money/numbers';
import type { Result } from '../system/results/result';
import { Duration } from '../system/time/duration';
import { ProblemReport } from './problem-report';
import { ProblemReportFailure } from './problem-report-failure';
import { ProblemKind } from './problem-kind';
import {
    BURGER,
    FRIES,
    MISSING_FIELDS,
    PHOTO,
    WRONG_FIELDS,
    WRONG_REPORT,
} from './problem-reports.testing';
import { RefundMethod } from './refund-method';
import { RefundStatus } from './refund-status';
import { MAX_PHOTOS, ReportPhoto } from './report-photo';
import { REPORT_WINDOW, reportWindowFailure } from './report-window';
import type { IReportedItem } from './reported-item';
import { VERY_LATE_AFTER, isVeryLate } from './very-late';

const WRONG = deepFrozen(WRONG_REPORT);
const REFUND = toMoney(650);
const NOTHING = toMoney(0);
const NOW = WRONG_REPORT.reportedAt;
const ONE_MILLISECOND = Duration.ofMilliseconds(1);
const FOUR_PHOTOS = List.of(PHOTO, PHOTO, PHOTO, PHOTO);

/** The value of a result that must have succeeded. */
function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

/** A report's fields, to make it again. */
function fieldsOf(report: ProblemReport): FieldsOf<ProblemReport> {
    return {
        ...WRONG_FIELDS,
        kind: report.kind,
        items: report.items,
        photos: report.photos,
        cardPaymentId: report.cardPaymentId,
        refundMethod: report.refundMethod,
        refundAmount: report.refundAmount,
        refundedAt: report.refundedAt,
    };
}

describe('a new problem report', () => {
    it('awaits review for a problem other than missing items', () => {
        const result = ProblemReport.report(WRONG_FIELDS);

        const report = valueOf(result);
        const status = report.refundStatus();
        const isDue = report.isRefundDue();
        expect(status).toBe(RefundStatus.AwaitingReview);
        expect(report.refundAmount).toBeNull();
        expect(isDue).toBe(false);
    });

    it("refunds missing items at once at their lines' price", () => {
        const result = ProblemReport.report(MISSING_FIELDS);

        const report = valueOf(result);
        const isDue = report.isRefundDue();
        expect(report.refundAmount).toBe(BURGER.price + FRIES.price);
        expect(isDue).toBe(true);
    });

    it('takes up to 3 photos', () => {
        const three = List.of(PHOTO, PHOTO, PHOTO);
        const fields = { ...WRONG_FIELDS, photos: three };

        const result = ProblemReport.report(fields);

        expect(valueOf(result).photos.size).toBe(MAX_PHOTOS);
    });

    it('refuses more than 3 photos', () => {
        const fields = { ...WRONG_FIELDS, photos: FOUR_PHOTOS };

        const result = ProblemReport.report(fields);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.TooManyPhotos });
    });

    it('refuses the card for an order no card paid', () => {
        const fields = { ...WRONG_FIELDS, refundMethod: RefundMethod.Card };

        const result = ProblemReport.report(fields);

        expect(result).toEqual({ isOk: false, code: ProblemReportFailure.RefundMethodFixed });
    });
});

describe('a problem report', () => {
    it('is due once Ubigo approved an amount, and then refunded', () => {
        const reviewed = WRONG.withRefundAmount(REFUND);
        const due = valueOf(reviewed);

        const refunded = due.refunded(NOW);

        const isDue = due.isRefundDue();
        const status = refunded.refundStatus();
        expect(isDue).toBe(true);
        expect(status).toBe(RefundStatus.Refunded);
        expect(refunded.refundedAt).toBe(NOW);
    });

    it('cannot be refunded before its refund is due', () => {
        const refunding = (): ProblemReport => WRONG.refunded(NOW);

        expect(refunding).toThrow(RangeError);
    });

    it('takes Ubigo’s amount once, for more than nothing', () => {
        const reviewed = WRONG.withRefundAmount(REFUND);

        const again = valueOf(reviewed).withRefundAmount(REFUND);
        const nothing = WRONG.withRefundAmount(NOTHING);

        expect(again).toEqual({ isOk: false, code: ProblemReportFailure.AlreadyReviewed });
        expect(nothing).toEqual({ isOk: false, code: ProblemReportFailure.NoRefundAmount });
    });

    it.each([
        ['no items', { items: List<IReportedItem>() }],
        ['an item twice', { items: WRONG.items.concat(WRONG.items) }],
        ['four photos', { photos: FOUR_PHOTOS }],
        ['a card refund with no card payment', { refundMethod: RefundMethod.Card }],
        ['a refund of nothing', { refundAmount: NOTHING }],
        ['a refund given before it was set', { refundedAt: NOW }],
        ['missing items with no refund', { kind: ProblemKind.MissingItem }],
    ])('cannot be made with %s', (_case, change) => {
        const fields = { ...fieldsOf(WRONG), ...change };

        const making = (): ProblemReport => ProblemReport.create(fields);

        expect(making).toThrow(RangeError);
    });
});

describe('a very late delivery', () => {
    const estimate = NOW;

    it.each([
        ['on time', Duration.none, false],
        ['30 minutes late', VERY_LATE_AFTER, false],
        ['just over 30 minutes late', VERY_LATE_AFTER.plus(ONE_MILLISECOND), true],
    ])('delivered %s is very late: %s', (_case, late, isExpected) => {
        const deliveredAt = estimate.plus(late);

        const isLate = isVeryLate(estimate, deliveredAt);

        expect(isLate).toBe(isExpected);
    });
});

describe('the 24-hour window for reporting', () => {
    const deliveredAt = NOW;

    it.each([
        ['at delivery', Duration.none, undefined],
        ['24 hours after', REPORT_WINDOW, undefined],
        ['just after 24 hours', REPORT_WINDOW.plus(ONE_MILLISECOND), 'problemReport.windowClosed'],
    ])('%s gives %s', (_case, after, failure) => {
        const now = deliveredAt.plus(after);

        const result = reportWindowFailure(deliveredAt, now);

        expect(result).toBe(failure);
    });

    it('has not opened for an order not delivered', () => {
        const result = reportWindowFailure(undefined, NOW);

        expect(result).toBe(ProblemReportFailure.NotDelivered);
    });
});

describe('a report photo', () => {
    it('keeps an image data URL', () => {
        const photo = PHOTO;

        expect(photo.dataUrl).toMatch(/^data:image\/png;base64,/);
    });

    it.each(['photo.png', 'data:text/plain;base64,aGk=', ''])('refuses %j', (dataUrl) => {
        const making = (): ReportPhoto => ReportPhoto.create({ dataUrl });

        expect(making).toThrow(RangeError);
    });
});
