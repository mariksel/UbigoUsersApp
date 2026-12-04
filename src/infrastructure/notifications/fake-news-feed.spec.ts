import { Set } from 'immutable';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CreditGrant } from '../../domain/credits/credit-grant';
import { toCreditGrantId } from '../../domain/credits/credit-grant-id';
import { CreditSource } from '../../domain/credits/credit-source';
import { GroupOrder } from '../../domain/group-orders/group-order';
import { GroupOrderStatus } from '../../domain/group-orders/group-order-status';
import { FRIEND, HOST, NEW_GROUP_ORDER } from '../../domain/group-orders/group-orders.testing';
import type { Notification } from '../../domain/notifications/notification';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { ProblemReport } from '../../domain/problem-reports/problem-report';
import { WRONG_FIELDS } from '../../domain/problem-reports/problem-reports.testing';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toMoney } from '../../domain/system/money/numbers';
import { MEMBERSHIP_TRIAL } from '../../domain/membership/membership-terms';
import { Duration } from '../../domain/system/time/duration';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Instant } from '../../domain/system/time/instant';
import type { ISubscription } from '../../application-core/system/subscription';
import {
    CREDITS_STORE,
    fromPersistedCreditLedger,
    toPersistedCreditLedger,
} from '../credits/credits-store';
import { GROUP_ORDERS_STORE, toPersistedGroupOrder } from '../group-orders/group-orders-store';
import { MEMBERSHIPS_STORE } from '../membership/memberships-store';
import { MEMBERSHIP_SCHEMA_VERSION } from '../membership/persisted-membership';
import type { ITestOrders } from '../orders/orders.testing';
import { signIn, testOrders, ZGARA_ORDER } from '../orders/orders.testing';
import { ORDERS_STORE } from '../orders/orders-store';
import {
    PROBLEM_REPORTS_STORE,
    toPersistedProblemReport,
} from '../problem-reports/problem-reports-store';
import { toIsoTime } from '../system/time/iso-time';
import { FakeNewsFeed, READ_EVERY } from './fake-news-feed';
import { NEWS_CURSORS_STORE } from './news-cursors-store';
import { TRIAL_REMINDER } from './news-rules';
import type { IDeclinedPart } from './notification-rules';

const KEY = toIdempotencyKey('key-1');
const SECOND = Duration.ofSeconds(1);
const OPENED: ITestOrders[] = [];

/** What a feed told, with whether each was a catch-up. */
interface ITold {
    readonly notification: Notification;
    readonly isCatchUp: boolean;
}

/** The parts the feed reads as declined, set by each test. */
class StubOrderFacts {
    declined: readonly IDeclinedPart[] = [];

    declinedParts(orderId: OrderId): Promise<readonly IDeclinedPart[]> {
        const parts = this.declined.filter((part) => part.orderId === orderId);
        return Promise.resolve(parts);
    }
}

interface ITestFeed {
    readonly test: ITestOrders;
    readonly facts: StubOrderFacts;
    readonly feed: FakeNewsFeed;
    readonly told: readonly ITold[];
    readonly membershipAsked: readonly Instant[];
    readonly watching: ISubscription;
}

/** A feed over the Orders fake and its backend, watched, with what it told. */
function feedOver(test: ITestOrders): ITestFeed {
    const membershipAsked: Instant[] = [];
    const facts = new StubOrderFacts();
    const membership = {
        isCustomerMemberAt: (_customer: unknown, at: Instant): Promise<boolean> => {
            membershipAsked.push(at);
            return Promise.resolve(false);
        },
    };
    const feed = new FakeNewsFeed({
        backend: test.backend,
        clock: test.clock,
        scheduler: test.scheduler,
        orders: test.orders,
        membership,
        orderFacts: facts,
    });
    const told: ITold[] = [];
    const watching = feed.watch((notification, isCatchUp) => {
        told.push({ notification, isCatchUp });
    });
    return { test, facts, feed, told, membershipAsked, watching };
}

/** A fresh backend, signed in as the demo customer or another. */
async function signedIn(customer?: Parameters<typeof signIn>[1]): Promise<ITestOrders> {
    const test = testOrders();
    OPENED.push(test);
    await signIn(test, customer);
    return test;
}

/** Lets the feed read once, when its wake-up is due, and waits until it waits again. */
async function readOnce(test: ITestOrders): Promise<void> {
    test.scheduler.runDue();
    await vi.waitFor(() => {
        expect(test.scheduler.waitingCount).toBe(1);
    });
}

/** Moves the clock on to the feed's next read, and lets it read. */
async function readNext(test: ITestOrders): Promise<void> {
    test.clock.advanceBy(READ_EVERY);
    await readOnce(test);
}

/** Grants the signed-in demo customer 300 ALL now, as another fake would. */
async function grantNow(test: ITestOrders): Promise<void> {
    const customer = await test.orders.currentCustomer();
    const store = test.backend.store(CREDITS_STORE);
    const record = await store.get(customer ?? '');
    if (record === undefined) {
        throw new Error('The demo customer has no ledger.');
    }
    const grant = CreditGrant.createNew({
        id: toCreditGrantId('grant-new'),
        idempotencyKey: KEY,
        source: CreditSource.SupportGoodwill,
        amount: toMoney(300),
        earnedAt: test.clock.now(),
    });
    const ledger = fromPersistedCreditLedger(record).withGrant(grant);
    const updated = toPersistedCreditLedger(ledger);
    await store.put(updated);
}

/** The host's group order, with the friend joined at a moment, open or placed as an order. */
function groupOrderWith(friendJoinedAt: Instant, orderId: OrderId | null): GroupOrder {
    const friend = { ...FRIEND, joinedAt: friendJoinedAt };
    const members = NEW_GROUP_ORDER.members.push(friend);
    return GroupOrder.create({
        id: NEW_GROUP_ORDER.id,
        joinToken: NEW_GROUP_ORDER.joinToken,
        hostId: NEW_GROUP_ORDER.hostId,
        startedAt: NEW_GROUP_ORDER.startedAt,
        members,
        restaurants: NEW_GROUP_ORDER.restaurants,
        lines: NEW_GROUP_ORDER.lines,
        status: orderId === null ? GroupOrderStatus.Open : GroupOrderStatus.Placed,
        orderId,
    });
}

/** Keeps a group order as the Group Orders fake would. */
async function saveGroupOrder(test: ITestOrders, groupOrder: GroupOrder): Promise<void> {
    const appliedKeys = Set<typeof KEY>();
    const record = toPersistedGroupOrder({ groupOrder, startKey: KEY, appliedKeys });
    await test.backend.store(GROUP_ORDERS_STORE).put(record);
}

/** Places an order from Zgara e Agimit for the signed-in customer, giving its ID. */
async function placeOrder(test: ITestOrders): Promise<OrderId> {
    const placed = await test.orders.placeOrder(ZGARA_ORDER);
    if (!placed.isOk) {
        throw new Error(`The order was not placed: ${placed.code}.`);
    }
    return placed.value.order.id;
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((test) => test.backend.close());
    await Promise.all(closing);
});

describe('the news feed', () => {
    it("starts a customer's cursor at the first read, telling nothing of the past", async () => {
        const test = await signedIn();
        const { told } = feedOver(test);

        await readOnce(test);

        const cursor = await test.backend.store(NEWS_CURSORS_STORE).get('demo-customer');
        expect(told).toEqual([]);
        const now = test.clock.now();
        const nowIso = toIsoTime(now);
        expect(cursor?.toldUpTo).toBe(nowIso);
    });

    it('tells credits received after the first read, live', async () => {
        const test = await signedIn();
        const { told } = feedOver(test);
        await readOnce(test);
        test.clock.advanceBy(SECOND);
        await grantNow(test);

        await readNext(test);
        await readNext(test);

        expect(told).toMatchObject([
            {
                notification: { id: 'creditsReceived-grant-new', amount: 300 },
                isCatchUp: false,
            },
        ]);
    });

    it('tells what came while no one watched as a catch-up, at the first read after', async () => {
        const test = await signedIn();
        const first = feedOver(test);
        await readOnce(test);
        first.watching.stop();
        test.clock.advanceBy(SECOND);
        await grantNow(test);

        const restarted = feedOver(test);
        await readNext(test);

        expect(restarted.told).toMatchObject([
            { notification: { event: NotificationEvent.CreditsReceived }, isCatchUp: true },
        ]);
    });

    it('reads nothing while no one is signed in, and keeps waking', async () => {
        const test = testOrders();
        OPENED.push(test);
        const { told, membershipAsked } = feedOver(test);

        await readOnce(test);

        expect(told).toEqual([]);
        expect(membershipAsked).toEqual([]);
    });

    it('stops waking once no one watches', () => {
        const test = testOrders();
        OPENED.push(test);
        const feed = new FakeNewsFeed({
            backend: test.backend,
            clock: test.clock,
            scheduler: test.scheduler,
            orders: test.orders,
            membership: { isCustomerMemberAt: (): Promise<boolean> => Promise.resolve(false) },
            orderFacts: new StubOrderFacts(),
        });

        const watching = feed.watch(() => undefined);
        const waitingWhileWatched = test.scheduler.waitingCount;
        watching.stop();

        expect(waitingWhileWatched).toBe(1);
        expect(test.scheduler.waitingCount).toBe(0);
    });

    it('starts again at a reset, telling what came after it live', async () => {
        const test = await signedIn();
        const { told } = feedOver(test);
        await readOnce(test);

        await test.backend.reset();
        await signIn(test);
        await readOnce(test);
        test.clock.advanceBy(SECOND);
        await grantNow(test);
        await readNext(test);

        expect(told).toMatchObject([
            { notification: { event: NotificationEvent.CreditsReceived }, isCatchUp: false },
        ]);
    });
});

describe("the news feed for a group order's members", () => {
    it('tells of a friend joining, a refund and the trial ending, charging months due first', async () => {
        const test = await signedIn(HOST.customerId);
        const { told, membershipAsked } = feedOver(test);
        await readOnce(test);
        const now = test.clock.now().plus(SECOND);
        test.clock.setTo(now);
        const groupOrder = groupOrderWith(now, null);
        await saveGroupOrder(test, groupOrder);
        const report = ProblemReport.create({
            ...WRONG_FIELDS,
            customerId: HOST.customerId,
            refundAmount: toMoney(400),
            refundedAt: now,
        });
        const reportRecord = toPersistedProblemReport({ report, idempotencyKey: KEY });
        await test.backend.store(PROBLEM_REPORTS_STORE).put(reportRecord);
        const trialEnd = now.plus(TRIAL_REMINDER);
        const joinedAt = trialEnd.minus(MEMBERSHIP_TRIAL);
        await test.backend.store(MEMBERSHIPS_STORE).put({
            schemaVersion: MEMBERSHIP_SCHEMA_VERSION,
            customerId: HOST.customerId,
            membershipId: 'membership-1',
            idempotencyKey: 'key-1',
            cardId: 'card-1',
            joinedAt: toIsoTime(joinedAt),
            hasTrial: true,
            paidMonths: [],
            unpaidMonthAt: null,
            cancelledAt: null,
        });

        await readNext(test);

        const events = told.map(({ notification }) => notification.event);
        const sorted = events.toSorted();
        expect(sorted).toEqual([
            NotificationEvent.FriendJoined,
            NotificationEvent.ProblemRefunded,
            NotificationEvent.TrialEnding,
        ]);
        expect(membershipAsked).toHaveLength(1);
    });

    it('tells a friend of the host placing it, from the time its order was placed', async () => {
        const test = await signedIn(FRIEND.customerId);
        const { told } = feedOver(test);
        await readOnce(test);
        test.clock.advanceBy(SECOND);
        const orderId = await placeOrder(test);
        const groupOrder = groupOrderWith(NEW_GROUP_ORDER.startedAt, orderId);
        await saveGroupOrder(test, groupOrder);

        await readNext(test);

        expect(told).toMatchObject([
            {
                notification: {
                    event: NotificationEvent.GroupOrderPlaced,
                    orderId,
                    personName: 'Arta',
                },
                isCatchUp: false,
            },
        ]);
    });
});

describe("the news feed for a combined delivery's parts", () => {
    it('tells a declined part when its restaurant answers, not at the next status change', async () => {
        const test = await signedIn();
        const { facts, told } = feedOver(test);
        await readOnce(test);
        const orderId = await placeOrder(test);
        test.clock.advanceBy(SECOND);
        const answeredAt = test.clock.now();
        facts.declined = [
            {
                orderId,
                index: 1,
                restaurantName: 'Kodra Burger Co.',
                reason: DeclineReason.KitchenBusy,
                answeredAt,
            },
        ];

        await readNext(test);
        await readNext(test);

        expect(told).toMatchObject([
            {
                notification: {
                    id: `partDeclined-${orderId}-1`,
                    event: NotificationEvent.PartDeclined,
                    restaurantName: 'Kodra Burger Co.',
                    receivedAt: answeredAt,
                },
                isCatchUp: false,
            },
        ]);
    });

    it("tells no part of another customer's delivery", async () => {
        const test = await signedIn();
        const { facts, told } = feedOver(test);
        await readOnce(test);
        const orderId = await placeOrder(test);
        await test.backend
            .store(ORDERS_STORE)
            .update(orderId, (record) =>
                record === undefined ? undefined : { ...record, customerId: 'someone-else' },
            );
        facts.declined = [
            {
                orderId,
                index: 0,
                restaurantName: 'Zgara e Agimit',
                reason: DeclineReason.KitchenBusy,
                answeredAt: test.clock.now().plus(SECOND),
            },
        ];

        await readNext(test);

        expect(told).toEqual([]);
    });
});
