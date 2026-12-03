import { describe, expect, it, vi } from 'vitest';

import type { SessionStore } from '../../application-core/account/session-store';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import { toOrderId } from '../../domain/system/ids/order-id';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeOrdersApi } from '../orders/fake-orders-api';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { FakeTrackingApi } from '../tracking/fake-tracking-api';
import type { SmsInbox } from '../../application-core/account/sms-inbox';
import type { ISmsMessage } from '../../application-core/account/sms-message';
import { SignInCode } from '../../domain/account/sign-in-code';
import type { FakeAuthApi } from '../account/fake-auth-api';
import type { FakeSupportChatApi } from '../support/fake-support-chat-api';
import { AccountDemoHooks } from './account-demo-hooks';
import { OrdersDemoHooks } from './orders-demo-hooks';
import { SupportDemoHooks } from './support-demo-hooks';
import { TrackingDemoHooks } from './tracking-demo-hooks';

const ORDER = toOrderId('order-1');
const DONE = succeed(undefined);

/** An order snapshot that is in progress or not. */
const snapshot = (isActive: boolean): IOrderSnapshot =>
    ({ version: { isActive: () => isActive } }) as unknown as IOrderSnapshot;

const ACTIVE = snapshot(true);
const ENDED = snapshot(false);

/** The Orders fake's demo methods, recording their calls. */
function fakeOrders(): {
    listOrders: ReturnType<typeof vi.fn>;
    advanceOrder: ReturnType<typeof vi.fn>;
    cancelAsSupport: ReturnType<typeof vi.fn>;
    declineNextOrder: ReturnType<typeof vi.fn>;
} {
    const page = succeed({ items: [ACTIVE, ENDED] });
    const advanced = succeed({});
    const refused = fail('order.cannotCancel');
    return {
        listOrders: vi.fn(() => Promise.resolve(page)),
        advanceOrder: vi.fn(() => Promise.resolve(advanced)),
        cancelAsSupport: vi.fn(() => Promise.resolve(refused)),
        declineNextOrder: vi.fn(),
    };
}

/** The Orders hooks over a recording fake and fresh storage. */
function testHooks(): {
    hooks: OrdersDemoHooks;
    orders: ReturnType<typeof fakeOrders>;
    backend: ReturnType<typeof testFakeBackend>['backend'];
} {
    const orders = fakeOrders();
    const { backend } = testFakeBackend();
    const random = {} as RandomSource;
    const hooks = new OrdersDemoHooks(orders as unknown as FakeOrdersApi, backend, random);
    return { hooks, orders, backend };
}

describe('the Orders demo hooks', () => {
    it('list the orders in progress', async () => {
        const { hooks } = testHooks();

        const listed = await hooks.ordersInProgress();

        expect(listed).toEqual([ACTIVE]);
    });

    it('give the last list again while the next call is to fail, leaving it for the screens', async () => {
        const { hooks, orders, backend } = testHooks();
        await hooks.ordersInProgress();
        backend.failNextCall();

        const listed = await hooks.ordersInProgress();

        const isFailing = backend.isNextCallFailing();
        expect(listed).toEqual([ACTIVE]);
        expect(orders.listOrders).toHaveBeenCalledOnce();
        expect(isFailing).toBe(true);
    });

    it('list nothing when the history cannot be read', async () => {
        const { hooks, orders } = testHooks();
        const failure = fail('account.sessionEnded');
        orders.listOrders.mockResolvedValue(failure);

        const listed = await hooks.ordersInProgress();

        expect(listed).toEqual([]);
    });

    it('advance the chosen order', async () => {
        const { hooks, orders } = testHooks();

        const outcome = await hooks.advanceOrder(ORDER);

        expect(outcome).toEqual(DONE);
        expect(orders.advanceOrder).toHaveBeenCalledWith(ORDER);
    });

    it('cancel the chosen order as support, or say why not', async () => {
        const { hooks } = testHooks();

        const outcome = await hooks.cancelAsSupport(ORDER);

        expect(outcome).toEqual({ isOk: false, code: 'order.cannotCancel' });
    });

    it('make the next order be declined', async () => {
        const { hooks, orders } = testHooks();

        const outcome = await hooks.declineNextOrder();

        expect(outcome).toEqual(DONE);
        expect(orders.declineNextOrder).toHaveBeenCalledOnce();
    });
});

describe('the Tracking demo hook', () => {
    it('moves the driver of the chosen order on', async () => {
        const moved = succeed({});
        const moveDriverOn = vi.fn(() => Promise.resolve(moved));
        const tracking = { moveDriverOn } as unknown as FakeTrackingApi;
        const hooks = new TrackingDemoHooks(tracking);

        const outcome = await hooks.moveDriverOn(ORDER);

        expect(outcome).toEqual(DONE);
        expect(moveDriverOn).toHaveBeenCalledWith(ORDER);
    });
});

describe('the Support demo hook', () => {
    it('sends the pending replies now', async () => {
        const sendPendingRepliesNow = vi.fn(() => Promise.resolve());
        const support = { sendPendingRepliesNow } as unknown as FakeSupportChatApi;
        const hooks = new SupportDemoHooks(support);

        const outcome = await hooks.sendReplyNow();

        expect(outcome).toEqual(DONE);
        expect(sendPendingRepliesNow).toHaveBeenCalledOnce();
    });
});

describe('the Account demo hooks', () => {
    const code = SignInCode.create({ digits: '482913' });

    /** The hooks over an inbox holding a message, or none, and a recording Auth fake. */
    function accountHooks(message: ISmsMessage | undefined): {
        hooks: AccountDemoHooks;
        endAllSessions: ReturnType<typeof vi.fn>;
    } {
        const inbox = { lastMessage: () => message } as unknown as SmsInbox;
        const endAllSessions = vi.fn(() => Promise.resolve());
        const auth = { endAllSessions } as unknown as FakeAuthApi;
        const sessions = {} as SessionStore;
        const hooks = new AccountDemoHooks(inbox, auth, sessions);
        return { hooks, endAllSessions };
    }

    it.each([
        ['the last code', { code } as ISmsMessage, code],
        ['nothing before any code', undefined, undefined],
    ])('show %s', (_case, message, expected) => {
        const { hooks } = accountHooks(message);

        const shown = hooks.lastSmsCode();

        expect(shown).toBe(expected);
    });

    it('end every session at the fake backend', async () => {
        const { hooks, endAllSessions } = accountHooks(undefined);

        const outcome = await hooks.endSession();

        expect(outcome).toEqual(DONE);
        expect(endAllSessions).toHaveBeenCalledOnce();
    });
});
