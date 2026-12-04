import { describe, expect, it } from 'vitest';

import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toCount } from '../../domain/system/math/math';
import { required } from '../../domain/system/validation/required';
import { SampleRestaurantId, SampleShopId } from '../restaurants/sample-restaurants';
import { DELIVERY_PARTS_STORE } from './delivery-parts-store';
import type { ITestDeliveries } from './delivery-parts.testing';
import { MISO, placingDelivery, testDeliveries } from './delivery-parts.testing';
import { BYREK, QOFTE, signIn } from './orders.testing';
import type { IPersistedDelivery, IPersistedPart } from './persisted-delivery';
import { isPersistedDelivery, persistedDelivery, storedDeliveryOf } from './persisted-delivery';

const { ByrektoreLulja, KodraBurgerCo, HanaSushiBar, ZgaraEAgimit } = SampleRestaurantId;
const { MarketFiku } = SampleShopId;

/** A delivery placed and cancelled in part, as the store keeps it. */
async function aStoredRecord(test: ITestDeliveries): Promise<IPersistedDelivery> {
    const request = placingDelivery([
        [ByrektoreLulja, [BYREK]],
        [ZgaraEAgimit, [QOFTE]],
        [HanaSushiBar, [MISO]],
    ]);
    const placed = await test.deliveries.placeDelivery(request);
    if (!placed.isOk) {
        throw new Error(placed.code);
    }
    await test.deliveries.cancelPart(placed.value.orderId, HanaSushiBar);
    const store = test.backend.store(DELIVERY_PARTS_STORE);
    const record = await store.get(placed.value.orderId);
    if (record === undefined) {
        throw new Error('The delivery was not stored.');
    }
    return record;
}

describe('a delivery as stored', () => {
    it('reads back as it was written', async () => {
        const test = testDeliveries();
        await signIn(test);
        const record = await aStoredRecord(test);

        const stored = storedDeliveryOf(record);
        const written = persistedDelivery(stored);

        const isValid = isPersistedDelivery(record);
        expect(written).toEqual(record);
        expect(isValid).toBe(true);
    });

    it('keeps an added part, with when it was added', async () => {
        const test = testDeliveries();
        await signIn(test);
        const record = await aStoredRecord(test);
        const first = required(record.parts[0], 'The first part');
        const added: IPersistedPart = {
            ...first,
            restaurantId: KodraBurgerCo,
            addedAt: record.plan.deliveredAt,
        };
        const withAddOn: IPersistedDelivery = {
            ...record,
            parts: [...record.parts, added],
            addOnKeys: ['add-1'],
        };

        const stored = storedDeliveryOf(withAddOn);

        const last = stored.parts.at(-1);
        expect(last?.part.wasAddedOn()).toBe(true);
        const written = persistedDelivery(stored);
        expect(written).toEqual(withAddOn);
    });

    it.each<[string, (record: IPersistedDelivery) => unknown]>([
        ['the old schema version', (record): unknown => ({ ...record, schemaVersion: 1 })],
        [
            'a cancellation without who',
            (record): unknown => ({
                ...record,
                parts: record.parts.map((part) => ({ ...part, cancelledBy: null })),
            }),
        ],
        [
            'an unknown canceller',
            (record): unknown => ({
                ...record,
                parts: record.parts.map((part) => ({ ...part, cancelledBy: 'driver' })),
            }),
        ],
        [
            'a canceller without a time',
            (record): unknown => ({
                ...record,
                parts: record.parts.map((part) => ({
                    ...part,
                    cancelledAt: null,
                    cancelledBy: 'customer',
                })),
            }),
        ],
        ['no order ID', (record): unknown => ({ ...record, orderId: 7 })],
        ['no parts', (record): unknown => ({ ...record, parts: [] })],
        [
            'a part with no lines',
            (record): unknown => ({ ...record, parts: [{ ...record.parts[0], lines: [] }] }),
        ],
        [
            'an unknown decline reason',
            (record): unknown => ({
                ...record,
                parts: [{ ...record.parts[0], declineReason: 'bored' }],
            }),
        ],
        [
            'a negative preparation time',
            (record): unknown => ({
                ...record,
                parts: [{ ...record.parts[0], preparationMs: -1 }],
            }),
        ],
        ['a part that is not an object', (record): unknown => ({ ...record, parts: ['part'] })],
        ['no plan', (record): unknown => ({ ...record, plan: null })],
        [
            'a stop without times',
            (record): unknown => ({
                ...record,
                plan: { ...record.plan, stops: [{ restaurantId: 'a' }] },
            }),
        ],
        ['keys that are not text', (record): unknown => ({ ...record, addOnKeys: [1] })],
        ['not an object', (): unknown => 'delivery'],
    ])('is refused with %s', async (_name, change) => {
        const test = testDeliveries();
        await signIn(test);
        const record = await aStoredRecord(test);

        const changed = change(record);

        const isValid = isPersistedDelivery(changed);
        expect(isValid).toBe(false);
    });
});

describe('a delivery stored at schema version 1', () => {
    /** The record as version 1 wrote it: no part says who cancelled it, no line its 18+ mark. */
    function versionOne(record: IPersistedDelivery): Record<string, unknown> {
        const parts = record.parts.map(({ cancelledBy: _cancelledBy, ...part }) => ({
            ...part,
            lines: part.lines.map(({ isAgeRestricted: _isAgeRestricted, ...line }) => line),
        }));
        return { ...record, schemaVersion: 1, parts };
    }

    it("migrates a cancelled part as the customer's, and the others as not cancelled", async () => {
        const test = testDeliveries();
        await signIn(test);
        const record = await aStoredRecord(test);
        const [first, second] = DELIVERY_PARTS_STORE.migrations;
        const migration = required(first, 'the migration');
        const marking = required(second, 'the second migration');

        const old = versionOne(record);
        const migrated = migration.migrate(old);
        const migratedRecord = required(migrated, 'the migrated record');
        const marked = marking.migrate(migratedRecord);

        expect(migration.fromVersion).toBe(1);
        expect({ ...marked, schemaVersion: 3 }).toEqual(record);
        const cancellers = record.parts.map((part) => part.cancelledBy);
        expect(cancellers).toEqual([null, null, 'customer']);
    });

    it.each([
        ['parts that are not a list', { schemaVersion: 1, parts: 'none' }],
        ['a part that is not an object', { schemaVersion: 1, parts: ['part'] }],
    ])('leaves %s for the check to refuse', (_name, record) => {
        const migration = required(DELIVERY_PARTS_STORE.migrations[0], 'the migration');

        const migrated = migration.migrate(record);

        expect(migrated).toEqual(record);
    });
});

describe('a delivery stored at schema version 2', () => {
    const beer = {
        menuItemId: toMenuItemId('fiku-beer-0-5l'),
        optionIds: [],
        quantity: toCount(1),
    };

    it('migrates each line with its 18+ mark from the sample menus (FND-87)', async () => {
        const test = testDeliveries();
        await signIn(test);
        const request = placingDelivery([
            [ByrektoreLulja, [BYREK]],
            [MarketFiku, [beer]],
        ]);
        const placed = await test.deliveries.placeDelivery(request);
        const orderId = placed.isOk ? placed.value.orderId : undefined;
        const store = test.backend.store(DELIVERY_PARTS_STORE);
        const key = required(orderId, 'the order');
        const stored = await store.get(key);
        const record = required(stored, 'the record');
        const parts = record.parts.map((part) => ({
            ...part,
            lines: part.lines.map(({ isAgeRestricted: _isAgeRestricted, ...line }) => line),
        }));
        const migration = required(DELIVERY_PARTS_STORE.migrations[1], 'the migration');

        const migrated = migration.migrate({ ...record, schemaVersion: 2, parts });

        const marks = record.parts.flatMap((part) =>
            part.lines.map((line) => line.isAgeRestricted),
        );
        expect(migration.fromVersion).toBe(2);
        expect(marks).toEqual([false, true]);
        expect({ ...migrated, schemaVersion: 3 }).toEqual(record);
    });

    it.each([
        ['parts that are not a list', { schemaVersion: 2, parts: 'none' }],
        ['a part that is not an object', { schemaVersion: 2, parts: ['part'] }],
        ['a line that is not an object', { schemaVersion: 2, parts: [{ lines: ['line'] }] }],
        ['a part with no lines', { schemaVersion: 2, parts: [{ lines: null }] }],
    ])('leaves %s for the check to refuse', (_name, record) => {
        const migration = required(DELIVERY_PARTS_STORE.migrations[1], 'the migration');

        const migrated = migration.migrate(record);

        expect(migrated).toEqual(record);
    });
});
