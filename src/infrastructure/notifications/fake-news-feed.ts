import type { ISubscription } from '../../application-core/system/subscription';
import type { Clock } from '../../application-core/system/time/clock';
import type { Scheduler } from '../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../application-core/system/time/wake-up';
import type { Notification } from '../../domain/notifications/notification';
import { Duration } from '../../domain/system/time/duration';
import { toOrderId } from '../../domain/system/ids/order-id';
import { byTime } from '../../domain/system/time/instant';
import type { Instant } from '../../domain/system/time/instant';
import { CREDITS_STORE, fromPersistedCreditLedger } from '../credits/credits-store';
import type { IPersistedCreditLedger } from '../credits/persisted-credit-ledger';
import { fromPersistedGroupOrder, GROUP_ORDERS_STORE } from '../group-orders/group-orders-store';
import type { IPersistedGroupOrder } from '../group-orders/persisted-group-order';
import type { FakeMembershipApi } from '../membership/fake-membership-api';
import { fromPersistedMembership, MEMBERSHIPS_STORE } from '../membership/memberships-store';
import type { IPersistedMembership } from '../membership/persisted-membership';
import type { FakeOrdersApi } from '../orders/fake-orders-api';
import { ORDERS_STORE } from '../orders/orders-store';
import type { IPersistedOrder } from '../orders/persisted-order';
import type { IPersistedProblemReport } from '../problem-reports/persisted-problem-report';
import {
    fromPersistedProblemReport,
    PROBLEM_REPORTS_STORE,
} from '../problem-reports/problem-reports-store';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { INewsWindow } from './news-rules';
import { creditNews, groupNews, isIn, membershipNews, reportNews } from './news-rules';
import type { FakeOrderFacts } from './fake-order-facts';
import { notificationOfDeclinedPart } from './notification-rules';
import type { IPersistedNewsCursor } from './news-cursors-store';
import { NEWS_CURSOR_SCHEMA_VERSION, NEWS_CURSORS_STORE } from './news-cursors-store';

/** A customer, as the Orders fake names the one signed in; Notifications does not use Account. */
type Customer = NonNullable<Awaited<ReturnType<FakeOrdersApi['currentCustomer']>>>;

const READ_EVERY_SECONDS = 5;

/**
 * How often the push service reads the backend's state for news while someone watches: every 5
 * seconds on the clock. The fakes of Credits, Membership, Problem Reports and Group Orders tell
 * no one of their changes, so reading is how their news is found.
 */
export const READ_EVERY = Duration.ofSeconds(READ_EVERY_SECONDS);

/** What the news feed reads. */
export interface INewsFeedParts {
    /** System's fake backend, whose stores it reads. */
    readonly backend: IndexedDbFakeBackendData;
    /** The clock, which says what is due. */
    readonly clock: Clock;
    /** The Scheduler, which wakes it to read again. */
    readonly scheduler: Scheduler;
    /** The Orders fake: who is signed in, and when a group order's order was placed. */
    readonly orders: Pick<FakeOrdersApi, 'currentCustomer' | 'storedOrder'>;
    /** The Membership fake, which charges the months due when asked, as the backend would. */
    readonly membership: Pick<FakeMembershipApi, 'isCustomerMemberAt'>;
    /** The parts of each combined delivery its restaurants declined, and when. */
    readonly orderFacts: Pick<FakeOrderFacts, 'declinedParts'>;
}

/** Calls back with a notification, and whether it came while no one watched. */
type NewsListener = (notification: Notification, isCatchUp: boolean) => void;

/**
 * The news the fake push service finds by reading the backend's state rather than being told of a
 * change (FND-100, answering U192): credits received and expiring, the trial ending, renewals
 * charged and refused, a problem report's refund, a friend joining the customer's group order and
 * its host placing it. While someone watches, it reads every 5 seconds on the clock, for the
 * signed-in customer, the time since it last read for them, kept in the `news-cursors` store, so
 * each piece of news is told once. A customer's first read only starts their cursor, so the
 * sample data's past is not told. What came while no one watched is told as a catch-up, to be
 * listed without a banner.
 */
export class FakeNewsFeed {
    private readonly cursors: FakeStore<IPersistedNewsCursor>;
    private readonly credits: FakeStore<IPersistedCreditLedger>;
    private readonly memberships: FakeStore<IPersistedMembership>;
    private readonly reports: FakeStore<IPersistedProblemReport>;
    private readonly groups: FakeStore<IPersistedGroupOrder>;
    private readonly orders: FakeStore<IPersistedOrder>;
    private listeners: readonly NewsListener[] = [];
    private readCustomers: ReadonlySet<Customer> = new Set();
    private wakeUp: IWakeUp | undefined;
    private work: Promise<void> = Promise.resolve();

    constructor(private readonly parts: INewsFeedParts) {
        const { backend } = parts;
        this.cursors = backend.store(NEWS_CURSORS_STORE);
        this.credits = backend.store(CREDITS_STORE);
        this.memberships = backend.store(MEMBERSHIPS_STORE);
        this.reports = backend.store(PROBLEM_REPORTS_STORE);
        this.groups = backend.store(GROUP_ORDERS_STORE);
        this.orders = backend.store(ORDERS_STORE);
        backend.afterReset(() => {
            this.readCustomers = new Set();
            this.wakeSoon();
        });
    }

    /** Calls back with each piece of news from now on, and what came while no one watched. */
    watch(listener: NewsListener): ISubscription {
        this.listeners = [...this.listeners, listener];
        this.wakeSoon();
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((watching) => watching !== listener);
                if (this.listeners.length === 0) {
                    this.wakeUp?.cancel();
                    this.wakeUp = undefined;
                }
            },
        };
    }

    /** Reads again as soon as the Scheduler wakes it. */
    private wakeSoon(): void {
        const now = this.parts.clock.now();
        this.wakeAt(now);
    }

    private wakeAt(at: Instant): void {
        this.wakeUp?.cancel();
        this.wakeUp = undefined;
        if (this.listeners.length === 0) {
            return;
        }
        this.wakeUp = this.parts.scheduler.wakeAt(at, () => {
            this.wakeUp = undefined;
            this.work = this.work.then(() => this.readNews()).catch(() => undefined);
        });
    }

    /** Reads and tells the signed-in customer's news since the last read, then waits again. */
    private async readNews(): Promise<void> {
        const now = this.parts.clock.now();
        const customer = await this.parts.orders.currentCustomer();
        if (customer !== undefined) {
            await this.readFor(customer, now);
        }
        const next = now.plus(READ_EVERY);
        this.wakeAt(next);
    }

    private async readFor(customer: Customer, now: Instant): Promise<void> {
        const cursor = await this.cursors.get(customer);
        await this.cursors.put({
            schemaVersion: NEWS_CURSOR_SCHEMA_VERSION,
            customerId: customer,
            toldUpTo: toIsoTime(now),
        });
        const isCatchUp = !this.readCustomers.has(customer);
        this.readCustomers = new Set([...this.readCustomers, customer]);
        if (cursor === undefined) {
            return;
        }
        const window: INewsWindow = { after: fromIsoTime(cursor.toldUpTo), upTo: now };
        const news = await this.newsOf(customer, window);
        const inOrder = news.toSorted((first, second) =>
            byTime(first.receivedAt, second.receivedAt),
        );
        inOrder.forEach((notification) => {
            this.listeners.forEach((listener) => {
                listener(notification, isCatchUp);
            });
        });
    }

    private async newsOf(
        customer: Customer,
        window: INewsWindow,
    ): Promise<readonly Notification[]> {
        const credits = await this.creditNewsOf(customer, window);
        const membership = await this.membershipNewsOf(customer, window);
        const reports = await this.reportNewsOf(customer, window);
        const groups = await this.groupNewsOf(customer, window);
        const parts = await this.partNewsOf(customer, window);
        return [...credits, ...membership, ...reports, ...groups, ...parts];
    }

    /**
     * Each part of the customer's combined deliveries that its restaurant declined in the
     * window, told when it answers, while the rest goes ahead (FND-59, U212).
     */
    private async partNewsOf(
        customer: Customer,
        window: INewsWindow,
    ): Promise<readonly Notification[]> {
        const records = await this.orders.getAll();
        const mine = records.filter((record) => record.customerId === customer);
        const reading = mine.map((record) => {
            const orderId = toOrderId(record.id);
            return this.parts.orderFacts.declinedParts(orderId);
        });
        const declined = await Promise.all(reading);
        return declined
            .flat()
            .filter((part) => isIn(part.answeredAt, window))
            .map(notificationOfDeclinedPart);
    }

    private async creditNewsOf(
        customer: Customer,
        window: INewsWindow,
    ): Promise<readonly Notification[]> {
        const record = await this.credits.get(customer);
        if (record === undefined) {
            return [];
        }
        const ledger = fromPersistedCreditLedger(record);
        return creditNews(ledger, window);
    }

    /** The membership's news, once the months due by now are charged, as the backend would. */
    private async membershipNewsOf(
        customer: Customer,
        window: INewsWindow,
    ): Promise<readonly Notification[]> {
        await this.parts.membership.isCustomerMemberAt(customer, window.upTo);
        const record = await this.memberships.get(customer);
        if (record === undefined) {
            return [];
        }
        const { membership, version } = fromPersistedMembership(record);
        return membershipNews(membership, version, window);
    }

    private async reportNewsOf(
        customer: Customer,
        window: INewsWindow,
    ): Promise<readonly Notification[]> {
        const records = await this.reports.getAll();
        return records
            .map((record) => fromPersistedProblemReport(record).report)
            .filter((report) => report.customerId === customer)
            .flatMap((report) => reportNews(report, window));
    }

    private async groupNewsOf(
        customer: Customer,
        window: INewsWindow,
    ): Promise<readonly Notification[]> {
        const records = await this.groups.getAll();
        const mine = records
            .map((record) => fromPersistedGroupOrder(record).groupOrder)
            .filter((groupOrder) => groupOrder.isMember(customer));
        const news = mine.map(async (groupOrder) => {
            const { orderId } = groupOrder;
            const placed =
                orderId === null ? undefined : await this.parts.orders.storedOrder(orderId);
            const placedAt = placed?.order.placedAt;
            return groupNews(groupOrder, customer, placedAt, window);
        });
        const each = await Promise.all(news);
        return each.flat();
    }
}
