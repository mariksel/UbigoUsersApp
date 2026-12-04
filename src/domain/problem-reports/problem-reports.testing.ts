import { List } from 'immutable';

import { toCustomerId } from '../account/customer-id';
import { toPaymentId } from '../payments/payment-id';
import { toOrderId } from '../system/ids/order-id';
import { toCount } from '../system/math/math';
import { toMoney } from '../system/money/numbers';
import { Instant } from '../system/time/instant';
import { ProblemKind } from './problem-kind';
import type { NewProblemReport } from './problem-report';
import { ProblemReport } from './problem-report';
import { toProblemReportId } from './problem-report-id';
import { RefundMethod } from './refund-method';
import { ReportPhoto } from './report-photo';
import type { IReportedItem } from './reported-item';

const BURGERS_LEK = 1300;
const FRIES_LEK = 250;

/** 2026-12-04 at 20:00 UTC, when the test reports are made. */
const REPORTED_EPOCH_MILLISECONDS = 1_796_414_400_000;

/** A PNG of one pixel, as a data URL. */
export const PHOTO = ReportPhoto.create({
    dataUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
});

/** The first line of the test order: two burgers at 650 lek each. */
export const BURGER: IReportedItem = {
    lineIndex: toCount(0),
    name: 'Burger',
    quantity: toCount(2),
    price: toMoney(BURGERS_LEK),
};

/** The second line of the test order: fries. */
export const FRIES: IReportedItem = {
    lineIndex: toCount(1),
    name: 'Fries',
    quantity: toCount(1),
    price: toMoney(FRIES_LEK),
};

/** The card payment of the test order paid by card. */
export const CARD_PAYMENT_ID = toPaymentId('payment-1');

/** A report of a wrong burger, with a photo, about an order paid in cash, as credits. */
export const WRONG_FIELDS: NewProblemReport = {
    id: toProblemReportId('report-1'),
    orderId: toOrderId('order-1'),
    customerId: toCustomerId('customer-1'),
    kind: ProblemKind.WrongItem,
    items: List.of(BURGER),
    photos: List.of(PHOTO),
    reportedAt: Instant.ofEpochMilliseconds(REPORTED_EPOCH_MILLISECONDS),
    cardPaymentId: null,
    refundMethod: RefundMethod.Credits,
};

/** The report of a wrong burger, made, awaiting review. */
export const WRONG_REPORT = ProblemReport.create({
    ...WRONG_FIELDS,
    refundAmount: null,
    refundedAt: null,
});

/** The fields of a report of a missing burger and fries, about an order paid by card. */
export const MISSING_FIELDS: NewProblemReport = {
    ...WRONG_FIELDS,
    kind: ProblemKind.MissingItem,
    items: List.of(BURGER, FRIES),
    cardPaymentId: CARD_PAYMENT_ID,
    refundMethod: RefundMethod.Card,
};
