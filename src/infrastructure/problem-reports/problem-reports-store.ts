import { List } from 'immutable';

import { toCustomerId } from '../../domain/account/customer-id';
import { toPaymentId } from '../../domain/payments/payment-id';
import type { ProblemKind } from '../../domain/problem-reports/problem-kind';
import { PROBLEM_KINDS } from '../../domain/problem-reports/problem-kind';
import { ProblemReport } from '../../domain/problem-reports/problem-report';
import { toProblemReportId } from '../../domain/problem-reports/problem-report-id';
import { RefundMethod } from '../../domain/problem-reports/refund-method';
import { ReportPhoto } from '../../domain/problem-reports/report-photo';
import type { IReportedItem } from '../../domain/problem-reports/reported-item';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { required } from '../../domain/system/validation/required';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedProblemReport, IPersistedReportedItem } from './persisted-problem-report';
import { sampleProblemReports } from './sample-problem-reports';
import {
    PROBLEM_REPORT_MIGRATIONS,
    PROBLEM_REPORT_SCHEMA_VERSION,
    isPersistedProblemReport,
} from './persisted-problem-report';

/** What the fake stores for one order problem: the problem, and its idempotency key (O-3). */
export interface IStoredProblemReport {
    /** The report. */
    readonly report: ProblemReport;
    /** The key the customer sent it with. */
    readonly idempotencyKey: IdempotencyKey;
}

/**
 * The fake backend's `problem-reports` store: each customer's reports of problems with delivered
 * orders and their refunds (FND-82, FND-100), one per order. It starts, and a reset restores it,
 * with the sample report waiting for Ubigo's review (I02-E08-026). Schema version 2 adds each
 * item's units (U201); seed version 2 added the sample report.
 */
export const PROBLEM_REPORTS_STORE: IStoreDefinition<IPersistedProblemReport> = {
    database: StorageDatabase.FakeBackend,
    name: 'problem-reports',
    schemaVersion: PROBLEM_REPORT_SCHEMA_VERSION,
    seedVersion: 2,
    keyOf: (record) => record.reportId,
    seed: sampleProblemReports,
    migrations: PROBLEM_REPORT_MIGRATIONS,
    isRecord: isPersistedProblemReport,
};

const toPersistedItem = (item: IReportedItem): IPersistedReportedItem => ({
    lineIndex: item.lineIndex,
    name: item.name,
    quantity: item.quantity,
    priceLek: item.price,
});

/** A problem report as it is stored. */
export function toPersistedProblemReport({
    report,
    idempotencyKey,
}: IStoredProblemReport): IPersistedProblemReport {
    return {
        schemaVersion: PROBLEM_REPORT_SCHEMA_VERSION,
        reportId: report.id,
        idempotencyKey,
        orderId: report.orderId,
        customerId: report.customerId,
        kind: report.kind,
        items: report.items.map(toPersistedItem).toArray(),
        photos: report.photos.map((photo) => photo.dataUrl).toArray(),
        reportedAt: toIsoTime(report.reportedAt),
        cardPaymentId: report.cardPaymentId,
        refundMethod: report.refundMethod,
        refundAmount: report.refundAmount,
        refundedAt: report.refundedAt === null ? null : toIsoTime(report.refundedAt),
    };
}

const itemOf = (record: IPersistedReportedItem): IReportedItem => ({
    lineIndex: toCount(record.lineIndex),
    name: record.name,
    quantity: toCount(record.quantity),
    price: toMoney(record.priceLek),
});

const photoOf = (dataUrl: string): ReportPhoto => ReportPhoto.create({ dataUrl });

/** A stored kind as the domain's; the stored check lets only known ones in. */
function kindOf(kind: string): ProblemKind {
    const known = PROBLEM_KINDS.find((each) => each === kind);
    return required(known, `the problem kind "${kind}"`);
}

/** A stored refund method as the domain's; the stored check lets only known ones in. */
const methodOf = (method: string): RefundMethod =>
    method === RefundMethod.Card ? RefundMethod.Card : RefundMethod.Credits;

/** A stored problem report as the fake uses it. It throws when the record breaks its rules. */
export function fromPersistedProblemReport(record: IPersistedProblemReport): IStoredProblemReport {
    const { cardPaymentId, refundAmount, refundedAt } = record;
    const items = record.items.map(itemOf);
    const photos = record.photos.map(photoOf);
    const report = ProblemReport.create({
        id: toProblemReportId(record.reportId),
        orderId: toOrderId(record.orderId),
        customerId: toCustomerId(record.customerId),
        kind: kindOf(record.kind),
        items: List(items),
        photos: List(photos),
        reportedAt: fromIsoTime(record.reportedAt),
        cardPaymentId: cardPaymentId === null ? null : toPaymentId(cardPaymentId),
        refundMethod: methodOf(record.refundMethod),
        refundAmount: refundAmount === null ? null : toMoney(refundAmount),
        refundedAt: refundedAt === null ? null : fromIsoTime(refundedAt),
    });
    return { report, idempotencyKey: toIdempotencyKey(record.idempotencyKey) };
}
