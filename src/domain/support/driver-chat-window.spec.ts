import { describe, expect, it } from 'vitest';

import { Duration } from '../system/time/duration';
import { Instant } from '../system/time/instant';
import type { IDriverChatTimes } from './driver-chat-window';
import { DriverChatState, WRITING_AFTER_DELIVERY, driverChatState } from './driver-chat-window';

const ASSIGNED_AT = Instant.ofEpochMilliseconds(1_796_414_400_000);
const ONE_MILLISECOND = Duration.ofMilliseconds(1);
const AN_HOUR = Duration.ofMinutes(60);
const DELIVERED_AT = ASSIGNED_AT.plus(AN_HOUR);
const BEFORE_ASSIGNMENT = Instant.ofEpochMilliseconds(1_796_414_399_999);
const LAST_MOMENT = DELIVERED_AT.plus(WRITING_AFTER_DELIVERY);
const TOO_LATE = LAST_MOMENT.plus(ONE_MILLISECOND);

const ON_ITS_WAY: IDriverChatTimes = {
    driverAssignedAt: ASSIGNED_AT,
    deliveredAt: undefined,
    endedUndeliveredAt: undefined,
};
const DELIVERED: IDriverChatTimes = { ...ON_ITS_WAY, deliveredAt: DELIVERED_AT };
const CANCELLED: IDriverChatTimes = { ...ON_ITS_WAY, endedUndeliveredAt: DELIVERED_AT };
const CANCELLED_FIRST: IDriverChatTimes = { ...ON_ITS_WAY, endedUndeliveredAt: BEFORE_ASSIGNMENT };
const NO_DRIVER: IDriverChatTimes = { ...ON_ITS_WAY, driverAssignedAt: undefined };

describe('the chat with the driver', () => {
    it.each([
        ['before the driver is assigned', ON_ITS_WAY, BEFORE_ASSIGNMENT, DriverChatState.NotOpen],
        ['once the driver is assigned', ON_ITS_WAY, ASSIGNED_AT, DriverChatState.Writable],
        ['for an order with no driver', NO_DRIVER, DELIVERED_AT, DriverChatState.NotOpen],
        ['an hour after delivery', DELIVERED, LAST_MOMENT, DriverChatState.Writable],
        ['just over an hour after delivery', DELIVERED, TOO_LATE, DriverChatState.ReadOnly],
        ['once the order was cancelled', CANCELLED, DELIVERED_AT, DriverChatState.ReadOnly],
        ['when cancelled before assignment', CANCELLED_FIRST, TOO_LATE, DriverChatState.NotOpen],
    ])('is, %s, %s', (_case, times, now, state) => {
        const result = driverChatState(times, now);

        expect(result).toBe(state);
    });
});
