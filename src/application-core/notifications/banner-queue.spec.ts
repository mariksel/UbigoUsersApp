import { describe, expect, it } from 'vitest';

import { NotificationEvent } from '../../domain/notifications/notification-event';
import type { IOrderTarget } from '../../domain/notifications/notification-target';
import { chatTarget, orderTarget } from '../../domain/notifications/notification-target';
import {
    SAMPLE_CONVERSATION_ID,
    SAMPLE_ORDER_ID,
    sampleNotification,
} from '../../domain/notifications/notification.testing';
import { toOrderId } from '../../domain/system/ids/order-id';
import { Instant } from '../../domain/system/time/instant';
import type { IBannerQueue } from './banner-queue';
import {
    BANNER_TIME,
    dismissBanner,
    EMPTY_BANNER_QUEUE,
    expireBanner,
    followView,
    queueBanner,
} from './banner-queue';

const START = Instant.ofEpochMilliseconds(0);
const SIX_SECONDS = START.plus(BANNER_TIME);
const JUST_BEFORE = Instant.ofEpochMilliseconds(5999);
const OTHER_ORDER_ID = toOrderId('order-2');
const ORDER_IN_VIEW = orderTarget(SAMPLE_ORDER_ID);
const CHAT_IN_VIEW = chatTarget(SAMPLE_CONVERSATION_ID);
const OTHER_ORDER_IN_VIEW: IOrderTarget = orderTarget(OTHER_ORDER_ID);

const ACCEPTED = sampleNotification(NotificationEvent.OrderAccepted, 'n-1');
const ON_THE_WAY = sampleNotification(NotificationEvent.OrderOnTheWay, 'n-2');
const REPLY = sampleNotification(NotificationEvent.SupportReply, 'n-3');
const OTHER_ORDER = sampleNotification(NotificationEvent.OrderDelivered, 'n-4', 0, OTHER_ORDER_ID);

/** A queue showing the accepted order's banner since the start, with others waiting. */
function queueOf(...waiting: Parameters<typeof queueBanner>[1][]): IBannerQueue {
    return [ACCEPTED, ...waiting].reduce(
        (queue, notification) => queueBanner(queue, notification, START, undefined),
        EMPTY_BANNER_QUEUE,
    );
}

const shownId = (queue: IBannerQueue): string | undefined => queue.shown?.notification.id;
const waitingIds = (queue: IBannerQueue): string[] =>
    queue.waiting.map((notification) => notification.id).toArray();

describe('queueing a banner', () => {
    it('shows it at once for 6 seconds when none is on screen', () => {
        const queue = queueBanner(EMPTY_BANNER_QUEUE, ACCEPTED, START, undefined);

        expect(queue.shown).toEqual({ notification: ACCEPTED, until: SIX_SECONDS });
        expect(queue.waiting.size).toBe(0);
    });

    it('makes it wait its turn while another is on screen', () => {
        const queue = queueOf(ON_THE_WAY, REPLY);

        const shown = shownId(queue);
        const waiting = waitingIds(queue);
        expect(shown).toBe('n-1');
        expect(waiting).toEqual(['n-2', 'n-3']);
    });

    it.each([
        ['its order', ON_THE_WAY, ORDER_IN_VIEW],
        ['its chat', REPLY, CHAT_IN_VIEW],
    ])('adds none when the screen in view shows %s', (_case, notification, inView) => {
        const queue = queueBanner(EMPTY_BANNER_QUEUE, notification, START, inView);

        expect(queue).toBe(EMPTY_BANNER_QUEUE);
    });

    it('adds one when the screen in view shows something else', () => {
        const queue = queueBanner(EMPTY_BANNER_QUEUE, ON_THE_WAY, START, OTHER_ORDER_IN_VIEW);

        const shown = shownId(queue);
        expect(shown).toBe('n-2');
    });
});

describe("a banner's time", () => {
    it('keeps it on screen until 6 seconds have passed', () => {
        const queue = queueOf(ON_THE_WAY);

        const expired = expireBanner(queue, JUST_BEFORE, undefined);

        expect(expired).toBe(queue);
    });

    it('ends it after 6 seconds, showing the next for 6 seconds from then', () => {
        const queue = queueOf(ON_THE_WAY);
        const later = SIX_SECONDS.plus(BANNER_TIME);

        const expired = expireBanner(queue, SIX_SECONDS, undefined);

        expect(expired.shown).toEqual({ notification: ON_THE_WAY, until: later });
        expect(expired.waiting.size).toBe(0);
    });

    it('leaves the screen empty when none is waiting', () => {
        const queue = queueOf();

        const expired = expireBanner(queue, SIX_SECONDS, undefined);

        expect(expired).toEqual(EMPTY_BANNER_QUEUE);
    });

    it('changes nothing when no banner is on screen', () => {
        const expired = expireBanner(EMPTY_BANNER_QUEUE, SIX_SECONDS, undefined);

        expect(expired).toBe(EMPTY_BANNER_QUEUE);
    });
});

describe('dismissing a banner', () => {
    it('shows the next at once', () => {
        const queue = queueOf(ON_THE_WAY);

        const dismissed = dismissBanner(queue, START, undefined);

        expect(dismissed.shown).toEqual({ notification: ON_THE_WAY, until: SIX_SECONDS });
    });

    it('skips those about what the screen in view now shows', () => {
        const queue = queueOf(ON_THE_WAY, REPLY);

        const dismissed = dismissBanner(queue, START, ORDER_IN_VIEW);

        const shown = shownId(dismissed);
        expect(shown).toBe('n-3');
    });

    it('changes nothing when no banner is on screen', () => {
        const dismissed = dismissBanner(EMPTY_BANNER_QUEUE, START, undefined);

        expect(dismissed).toBe(EMPTY_BANNER_QUEUE);
    });
});

describe('following the screen in view', () => {
    it('drops waiting banners about what it shows', () => {
        const queue = queueOf(REPLY, OTHER_ORDER);

        const followed = followView(queue, START, OTHER_ORDER_IN_VIEW);

        const shown = shownId(followed);
        const waiting = waitingIds(followed);
        expect(shown).toBe('n-1');
        expect(waiting).toEqual(['n-3']);
    });

    it('replaces the banner on screen when it is about what it shows', () => {
        const queue = queueOf(ON_THE_WAY, REPLY);

        const followed = followView(queue, START, ORDER_IN_VIEW);

        const shown = shownId(followed);
        const waiting = waitingIds(followed);
        expect(shown).toBe('n-3');
        expect(waiting).toEqual([]);
    });

    it('changes nothing when it shows nothing queued', () => {
        const queue = queueOf(REPLY);

        const followed = followView(queue, START, OTHER_ORDER_IN_VIEW);

        expect(followed).toBe(queue);
    });
});
