import { describe, expect, it } from 'vitest';

import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { required } from '../../domain/system/validation/required';
import { isPersistedOrder, persistedOrder, storedOrderOf } from './persisted-order';
import { sampleOrders } from './sample-orders';

const SAMPLES = sampleOrders({ now: MANUAL_CLOCK_START });
const [FIRST] = SAMPLES;
const RECORD = required(FIRST, 'the sample order');
const [LINE] = RECORD.lines;
const SAMPLE_LINE = required(LINE, 'the sample line');

describe('an order as stored', () => {
    it('comes back as it was kept', () => {
        const stored = storedOrderOf(RECORD);

        const again = persistedOrder(stored);

        expect(again).toEqual(RECORD);
    });

    it('is recognised', () => {
        const isOrder = isPersistedOrder(RECORD);

        expect(isOrder).toBe(true);
    });

    it.each<[string, unknown]>([
        ['not an object', 'order'],
        ['another schema version', { ...RECORD, schemaVersion: 2 }],
        ['no ID', { ...RECORD, id: 7 }],
        ['a number of 0', { ...RECORD, number: 0 }],
        ['no restaurant position', { ...RECORD, restaurantPosition: { latitude: 'north' } }],
        ['no lines', { ...RECORD, lines: [] }],
        ['a line that is not an object', { ...RECORD, lines: [null] }],
        ['a line with no options', { ...RECORD, lines: [{ ...SAMPLE_LINE, options: null }] }],
        ['an option with no price', { ...RECORD, lines: [{ ...SAMPLE_LINE, options: [{}] }] }],
        ['prices that do not add up', { ...RECORD, totalLek: 1 }],
        ['no note', { ...RECORD, noteForRestaurant: null }],
        ['an address with no street', { ...RECORD, deliveryAddress: { street: '' } }],
        [
            'an address in no city',
            { ...RECORD, deliveryAddress: { ...RECORD.deliveryAddress, city: 'Atlantis' } },
        ],
        ['no timeline', { ...RECORD, timeline: null }],
        ['a timeline with no times', { ...RECORD, timeline: {} }],
        ['no count of changes told', { ...RECORD, toldCount: 0 }],
    ])('is not recognised with %s', (_name, value) => {
        const isOrder = isPersistedOrder(value);

        expect(isOrder).toBe(false);
    });
});
