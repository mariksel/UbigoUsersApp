import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Duration } from '../../../domain/system/time/duration';
import { BrowserDeviceTime } from './browser-device-time';

describe('the browser device time', () => {
    beforeEach(() => {
        vi.useFakeTimers({ now: Date.UTC(2026, 11, 3, 12) });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('reads the device clock', () => {
        const deviceTime = new BrowserDeviceTime();

        const now = deviceTime.now();

        const expected = Date.UTC(2026, 11, 3, 12);
        expect(now.epochMilliseconds).toBe(expected);
    });

    it('fires a timer after its delay', () => {
        const deviceTime = new BrowserDeviceTime();
        const callback = vi.fn<() => void>();
        const delay = Duration.ofSeconds(2);
        deviceTime.startTimer(delay, callback);

        vi.advanceTimersByTime(2000);

        expect(callback).toHaveBeenCalledOnce();
    });

    it('does not fire a timer called off', () => {
        const deviceTime = new BrowserDeviceTime();
        const callback = vi.fn<() => void>();
        const delay = Duration.ofSeconds(2);
        const timer = deviceTime.startTimer(delay, callback);

        timer.cancel();
        vi.advanceTimersByTime(2000);

        expect(callback).not.toHaveBeenCalled();
    });
});
