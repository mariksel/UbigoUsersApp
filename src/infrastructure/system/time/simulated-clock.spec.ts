import { describe, expect, it, vi } from 'vitest';

import { ClockSpeed } from '../../../application-core/system/time/clock-speed';
import { MANUAL_CLOCK_START } from '../../../application-core/system/time/manual-clock.testing';
import { Duration } from '../../../domain/system/time/duration';
import type { Instant } from '../../../domain/system/time/instant';
import { testFakeBackend } from '../fake-backend/fake-backend.testing';
import { StorageDatabase } from '../fake-backend/storage-database';
import { putRaw } from '../fake-backend/store-definition.testing';
import {
    CLOCK_ANCHOR_KEY,
    CLOCK_STORE,
    fromPersistedClockAnchor,
    toPersistedClockAnchor,
} from './persisted-clock-anchor';
import { SimulatedClock } from './simulated-clock';

const ONE_MINUTE = Duration.ofMinutes(1);

/** How long after the manual clock's start a moment is, in milliseconds. */
const sinceStart = (moment: Instant): number =>
    moment.epochMilliseconds - MANUAL_CLOCK_START.epochMilliseconds;

/** A simulated clock over fresh storage, with the device time behind it. */
function testClock(): ReturnType<typeof testFakeBackend> & { clock: SimulatedClock } {
    const test = testFakeBackend();
    const clock = new SimulatedClock(test.deviceTime, test.backend);
    return { ...test, clock };
}

describe('the simulated clock', () => {
    it('starts at the device time at 1×', () => {
        const { clock, deviceTime } = testClock();
        deviceTime.advanceBy(ONE_MINUTE);

        const now = clock.now();

        const passed = sinceStart(now);
        expect(passed).toBe(60_000);
        expect(clock.speed).toBe(ClockSpeed.One);
    });

    it('runs faster at a higher speed, without jumping', async () => {
        const { clock, deviceTime } = testClock();
        deviceTime.advanceBy(ONE_MINUTE);

        await clock.setSpeed(ClockSpeed.Thirty);
        const atChange = clock.now();
        deviceTime.advanceBy(ONE_MINUTE);
        const later = clock.now();

        const passedAtChange = sinceStart(atChange);
        const passedLater = sinceStart(later);
        expect(passedAtChange).toBe(60_000);
        expect(passedLater).toBe(60_000 + 30 * 60_000);
    });

    it('goes on from its stored anchor when the app is reloaded', async () => {
        const first = testClock();
        await first.clock.setSpeed(ClockSpeed.Ten);
        first.deviceTime.advanceBy(ONE_MINUTE);
        await first.backend.close();
        const deviceNow = first.deviceTime.now();
        const reloaded = testFakeBackend(first.factory, deviceNow);
        const clock = new SimulatedClock(reloaded.deviceTime, reloaded.backend);

        await clock.load();
        const now = clock.now();

        const passed = sinceStart(now);
        expect(passed).toBe(600_000);
        expect(clock.speed).toBe(ClockSpeed.Ten);
    });

    it('stays at the device time at 1× when nothing is stored', async () => {
        const { clock } = testClock();

        await clock.load();

        const now = clock.now();
        expect(now).toEqual(MANUAL_CLOCK_START);
    });

    it('goes back to the device time at 1× on a reset', async () => {
        const { clock, deviceTime, backend } = testClock();
        await clock.setSpeed(ClockSpeed.Thirty);
        deviceTime.advanceBy(ONE_MINUTE);

        await backend.reset();
        await clock.load();

        const now = clock.now();
        const deviceNow = deviceTime.now();
        expect(now).toEqual(deviceNow);
        expect(clock.speed).toBe(ClockSpeed.One);
    });

    it('tells its listeners when its anchor changes, until they are called off', async () => {
        const { clock } = testClock();
        const listener = vi.fn<() => void>();
        const subscription = clock.onChange(listener);

        await clock.setSpeed(ClockSpeed.Two);
        subscription.stop();
        await clock.setSpeed(ClockSpeed.Five);

        expect(listener).toHaveBeenCalledOnce();
    });

    it('goes back to real time when stored data no migration can read is reset', async () => {
        const first = testClock();
        await first.clock.setSpeed(ClockSpeed.Ten);
        await first.backend.close();
        const unreadable = { schemaVersion: 9 };
        await putRaw(first.factory, StorageDatabase.FakeBackend, 'clock', 'anchor', unreadable);
        const reloaded = testFakeBackend(first.factory);
        const clock = new SimulatedClock(reloaded.deviceTime, reloaded.backend);

        await clock.load();

        const wasReset = reloaded.backend.wasResetForUnreadableData();
        expect(clock.speed).toBe(ClockSpeed.One);
        expect(wasReset).toBe(true);
    });
});

describe('the stored clock anchor', () => {
    it('reads back the anchor it stored', () => {
        const anchor = {
            simulatedAt: MANUAL_CLOCK_START,
            deviceAt: MANUAL_CLOCK_START,
            speed: ClockSpeed.Five,
        };

        const persisted = toPersistedClockAnchor(anchor);
        const read = fromPersistedClockAnchor(persisted);

        const key = CLOCK_STORE.keyOf(persisted);
        expect(read).toEqual(anchor);
        expect(key).toBe(CLOCK_ANCHOR_KEY);
    });

    it.each([
        ['a speed the clock does not offer', { speed: 3 }],
        ['a time that is not ISO-8601 UTC', { deviceAt: 'yesterday' }],
        ['another schema version', { schemaVersion: 2 }],
    ])('refuses one with %s', (_case, change) => {
        const persisted = toPersistedClockAnchor({
            simulatedAt: MANUAL_CLOCK_START,
            deviceAt: MANUAL_CLOCK_START,
            speed: ClockSpeed.One,
        });
        const changed = { ...persisted, ...change };

        const isRecord = CLOCK_STORE.isRecord(changed);

        expect(isRecord).toBe(false);
    });

    it('throws on reading a speed the clock does not offer, which is a bug', () => {
        const persisted = toPersistedClockAnchor({
            simulatedAt: MANUAL_CLOCK_START,
            deviceAt: MANUAL_CLOCK_START,
            speed: ClockSpeed.One,
        });
        const changed = { ...persisted, speed: 3 };

        const reading = (): unknown => fromPersistedClockAnchor(changed);

        expect(reading).toThrow(RangeError);
    });

    it('has no sample data', () => {
        const seeds = CLOCK_STORE.seed({ now: MANUAL_CLOCK_START });

        expect(seeds).toEqual([]);
    });
});
