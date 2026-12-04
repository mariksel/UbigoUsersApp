import { describe, expect, it } from 'vitest';

import {
    MISSING_FIELDS,
    WRONG_REPORT,
} from '../../domain/problem-reports/problem-reports.testing';
import { ProblemReport } from '../../domain/problem-reports/problem-report';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { Result } from '../../domain/system/results/result';
import { isPersistedProblemReport } from './persisted-problem-report';
import { SAMPLE_REPORT_ID } from './sample-problem-reports';
import type { IStoredProblemReport } from './problem-reports-store';
import {
    PROBLEM_REPORTS_STORE,
    fromPersistedProblemReport,
    toPersistedProblemReport,
} from './problem-reports-store';

const KEY = toIdempotencyKey('report-1');

/** The value of a result that must have succeeded. */
function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

/** A report of missing items to the card, refunded. */
function refundedReport(): ProblemReport {
    const made = ProblemReport.report(MISSING_FIELDS);
    return valueOf(made).refunded(MISSING_FIELDS.reportedAt);
}

const WRONG: IStoredProblemReport = { report: WRONG_REPORT, idempotencyKey: KEY };
const REFUNDED: IStoredProblemReport = { report: refundedReport(), idempotencyKey: KEY };
const RECORD = toPersistedProblemReport(REFUNDED);

describe('a stored problem report', () => {
    it.each([
        ['awaiting review', WRONG],
        ['refunded to the card', REFUNDED],
    ])('reads back as it was written, %s', (_case, stored) => {
        const record = toPersistedProblemReport(stored);
        const isRecord = isPersistedProblemReport(record);

        const read = fromPersistedProblemReport(record);

        expect(isRecord).toBe(true);
        expect(read).toEqual(stored);
    });

    it('is keyed by its ID, and starts with the sample report', () => {
        const key = PROBLEM_REPORTS_STORE.keyOf(RECORD);
        const now = REFUNDED.report.reportedAt;

        const seed = PROBLEM_REPORTS_STORE.seed({ now });

        const ids = seed.map(PROBLEM_REPORTS_STORE.keyOf);
        expect(key).toBe(REFUNDED.report.id);
        expect(ids).toEqual([SAMPLE_REPORT_ID]);
    });

    it.each([
        ['not an object', null],
        ['of another schema version', { ...RECORD, schemaVersion: 1 }],
        ['with an item of no units', { ...RECORD, items: [{ ...RECORD.items[0]!, quantity: 0 }] }],
        ['of an unknown kind', { ...RECORD, kind: 'cold' }],
        ['with an item of no name', { ...RECORD, items: [{ ...RECORD.items[0]!, name: ' ' }] }],
        [
            'with an item of no price',
            { ...RECORD, items: [{ ...RECORD.items[0]!, priceLek: -1 }] },
        ],
        ['with photos that are not a list', { ...RECORD, photos: 'none' }],
        ['with a bad report time', { ...RECORD, reportedAt: 'yesterday' }],
        ['with an unknown refund method', { ...RECORD, refundMethod: 'cash' }],
        ['with a refund of nothing', { ...RECORD, refundAmount: 0 }],
        ['with a bad refund time', { ...RECORD, refundedAt: 'soon' }],
        ['with a bad card payment', { ...RECORD, cardPaymentId: 'not an ID' }],
    ])('is refused when it is %s', (_case, value) => {
        const isRecord = isPersistedProblemReport(value);

        expect(isRecord).toBe(false);
    });
});

describe('a problem report stored at schema version 1', () => {
    it('reads each item as one unit at the price it stored', () => {
        const [migration] = PROBLEM_REPORTS_STORE.migrations;
        const { lineIndex, name, priceLek } = RECORD.items[0]!;
        const oldItem = { lineIndex, name, priceLek };
        const old = { ...RECORD, schemaVersion: 1, items: [oldItem] };

        const migrated = migration?.migrate(old);

        expect(migrated).toEqual({ ...old, items: [{ ...oldItem, quantity: 1 }] });
    });

    it('cannot be read when its items are not a list', () => {
        const [migration] = PROBLEM_REPORTS_STORE.migrations;
        const old = { ...RECORD, schemaVersion: 1, items: 'none' };

        const migrated = migration?.migrate(old);

        expect(migrated).toBeUndefined();
    });
});
