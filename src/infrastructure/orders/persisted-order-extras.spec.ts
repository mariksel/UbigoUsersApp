import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { Duration } from '../../domain/system/time/duration';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import { SoldOutPrompt } from '../../domain/orders/sold-out-prompt';
import { toSoldOutPromptId } from '../../domain/orders/sold-out-prompt-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { IPickupTimes } from './pickup-times';
import { arrangements, slotAt, tirane } from './arrangements.testing';
import { ORDER_EXTRAS_STORE } from './order-extras-store';
import type { IPersistedSoldOutPrompt, IStoredOrderExtras } from './persisted-order-extras';
import {
    isPersistedOrderExtras,
    NO_EXTRAS,
    orderExtrasOf,
    persistedOrderExtras,
} from './persisted-order-extras';
import {
    isPersistedPickupOrAbsent,
    persistedPickupTimes,
    pickupTimesOf,
} from './persisted-pickup-times';

const ORDER_ID = toOrderId('order-1');
const RAISED_AT = tirane(13, 2);
const ANSWERED_AT = tirane(13, 3);

function prompt(lineIndex: number, answer: SoldOutAnswer | null): SoldOutPrompt {
    return SoldOutPrompt.create({
        id: toSoldOutPromptId(`prompt-${lineIndex}`),
        orderId: ORDER_ID,
        lineIndex: toCount(lineIndex),
        substituteItemId: toMenuItemId('kodra-onion-rings'),
        substituteName: 'Onion rings',
        substitutePrice: toMoney(300),
        isSubstituteAgeRestricted: false,
        raisedAt: RAISED_AT,
        answer,
        answeredAt: answer === null ? null : ANSWERED_AT,
    });
}

const EXTRAS: IStoredOrderExtras = Object.freeze({
    arrangements: arrangements({
        fulfilment: Fulfilment.Pickup,
        slot: slotAt(19),
        isAgeConfirmed: true,
    }),
    soldOutPrompts: List([prompt(0, null), prompt(1, SoldOutAnswer.RemoveItem)]),
    handover: Object.freeze({
        ageRestrictedLines: Object.freeze([toCount(1)]),
        isIdCheckFailing: true,
    }),
    deliveryDelay: Duration.ofMinutes(40),
});
const RECORD = persistedOrderExtras(ORDER_ID, EXTRAS);
const [PROMPT] = RECORD.soldOutPrompts;
const ARRANGEMENTS = RECORD.arrangements;

/** A stored prompt as kept before prompts held their substitute's 18+ mark. */
const withoutMark = ({
    isSubstituteAgeRestricted: _isSubstituteAgeRestricted,
    ...stored
}: IPersistedSoldOutPrompt): Omit<IPersistedSoldOutPrompt, 'isSubstituteAgeRestricted'> => stored;

describe("an order's extras as stored", () => {
    it('come back as they were kept', () => {
        const again = orderExtrasOf(RECORD);

        const isFrozen = Object.isFrozen(again);
        expect(again).toEqual(EXTRAS);
        expect(isFrozen).toBe(true);
    });

    it('are a delivery as soon as possible when none are stored', () => {
        const none = orderExtrasOf(undefined);

        expect(none).toBe(NO_EXTRAS);
    });

    it('keep an order with no slot', () => {
        const record = persistedOrderExtras(ORDER_ID, NO_EXTRAS);

        const again = orderExtrasOf(record);

        const isRecord = isPersistedOrderExtras(record);
        expect(again).toEqual(NO_EXTRAS);
        expect(isRecord).toBe(true);
    });

    it('gain no delivery delay from version 1', () => {
        const { deliveryDelayMs, ...old } = RECORD;
        const migration = ORDER_EXTRAS_STORE.migrations[0];

        const migrated = migration?.migrate({ ...old, schemaVersion: 1 });

        expect(migration?.fromVersion).toBe(1);
        expect([deliveryDelayMs, migrated]).toEqual([
            2_400_000,
            { ...old, schemaVersion: 1, deliveryDelayMs: 0 },
        ]);
    });

    it("gain each substitute's 18+ mark from the sample menus at version 2 (U228)", () => {
        const migration = ORDER_EXTRAS_STORE.migrations[1];
        const rings = withoutMark(PROMPT!);
        const beer = { ...rings, substituteItemId: 'fiku-beer-0-5l' };
        const old = { ...RECORD, schemaVersion: 2, soldOutPrompts: [rings, beer, 7] };

        const migrated = migration?.migrate(old);

        expect(migration?.fromVersion).toBe(2);
        expect(migrated?.['soldOutPrompts']).toEqual([
            { ...rings, isSubstituteAgeRestricted: false },
            { ...beer, isSubstituteAgeRestricted: true },
            7,
        ]);
    });

    it('leave a version 2 record with no list of prompts for the check to refuse', () => {
        const migration = ORDER_EXTRAS_STORE.migrations[1];
        const old = { schemaVersion: 2, soldOutPrompts: 'none' };

        const migrated = migration?.migrate(old);

        expect(migrated).toEqual(old);
    });

    it('are recognised, kept by order, and start with none', () => {
        const isExtras = isPersistedOrderExtras(RECORD);

        const key = ORDER_EXTRAS_STORE.keyOf(RECORD);
        const seed = ORDER_EXTRAS_STORE.seed({ now: RAISED_AT });
        expect(isExtras).toBe(true);
        expect(key).toBe('order-1');
        expect(seed).toEqual([]);
    });

    it.each<[string, unknown]>([
        ['not an object', 'extras'],
        ['another schema version', { ...RECORD, schemaVersion: 2 }],
        [
            'a prompt with no 18+ mark',
            { ...RECORD, soldOutPrompts: [{ ...PROMPT, isSubstituteAgeRestricted: 'no' }] },
        ],
        ['no order ID', { ...RECORD, orderId: 7 }],
        ['a negative delivery delay', { ...RECORD, deliveryDelayMs: -1 }],
        ['no arrangements', { ...RECORD, arrangements: null }],
        [
            'an unknown fulfilment',
            { ...RECORD, arrangements: { ...ARRANGEMENTS, fulfilment: 'drone' } },
        ],
        [
            'a slot off the quarter hour',
            {
                ...RECORD,
                arrangements: { ...ARRANGEMENTS, slotStart: '2026-12-03T18:07:00.000Z' },
            },
        ],
        [
            'a slot that is not a time',
            { ...RECORD, arrangements: { ...ARRANGEMENTS, slotStart: 'soon' } },
        ],
        [
            'no leave-at-the-door flag',
            { ...RECORD, arrangements: { ...ARRANGEMENTS, isLeftAtDoor: 'yes' } },
        ],
        ['prompts that are not a list', { ...RECORD, soldOutPrompts: {} }],
        [
            'a prompt with no substitute name',
            { ...RECORD, soldOutPrompts: [{ ...PROMPT, substituteName: '' }] },
        ],
        [
            'a prompt with no price',
            { ...RECORD, soldOutPrompts: [{ ...PROMPT, substitutePriceLek: -1 }] },
        ],
        [
            'a prompt with a line of -1',
            { ...RECORD, soldOutPrompts: [{ ...PROMPT, lineIndex: -1 }] },
        ],
        [
            'an answer with no time',
            { ...RECORD, soldOutPrompts: [{ ...PROMPT, answer: 'removeItem' }] },
        ],
        [
            'an unknown answer',
            {
                ...RECORD,
                soldOutPrompts: [
                    { ...PROMPT, answer: 'shrug', answeredAt: '2026-12-03T12:03:00.000Z' },
                ],
            },
        ],
        ['no 18+ lines', { ...RECORD, handover: { isIdCheckFailing: false } }],
        [
            'an 18+ line of -1',
            { ...RECORD, handover: { ageRestrictedLines: [-1], isIdCheckFailing: false } },
        ],
        ['no ID check flag', { ...RECORD, handover: { ageRestrictedLines: [] } }],
    ])('are not recognised with %s', (_name, value) => {
        const isExtras = isPersistedOrderExtras(value);

        expect(isExtras).toBe(false);
    });
});

describe("a pickup order's times as stored", () => {
    const times: IPickupTimes = Object.freeze({
        readyAt: tirane(13, 10),
        collectedAt: tirane(13, 20),
    });

    it.each<[string, IPickupTimes]>([
        ['collected', times],
        ['not yet collected', { ...times, collectedAt: null }],
    ])('come back as they were kept when %s', (_name, kept) => {
        const persisted = persistedPickupTimes(kept);

        const again = pickupTimesOf(persisted);

        const isTimes = isPersistedPickupOrAbsent(persisted);
        expect(again).toEqual(kept);
        expect(isTimes).toBe(true);
    });

    it.each([null, undefined])('are none for a delivery stored as %s', (persisted) => {
        const again = pickupTimesOf(persisted);

        const isTimes = isPersistedPickupOrAbsent(persisted);
        const none = persistedPickupTimes(null);
        expect(again).toBeNull();
        expect(isTimes).toBe(true);
        expect(none).toBeNull();
    });

    it.each<[string, unknown]>([
        ['not an object', 'soon'],
        ['no ready time', { collectedAt: null }],
        [
            'a collected time that is not a time',
            { readyAt: '2026-12-03T12:10:00.000Z', collectedAt: 7 },
        ],
    ])('are not recognised with %s', (_name, value) => {
        const isTimes = isPersistedPickupOrAbsent(value);

        expect(isTimes).toBe(false);
    });
});
