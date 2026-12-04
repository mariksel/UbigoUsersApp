import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { DemoControls } from '../../application-core/demo/demo-controls';
import { DemoFailure } from '../../application-core/demo/demo-failure';
import { DemoFeatureControls } from '../../application-core/demo/demo-feature-controls';
import { SampleOrderKind } from '../../application-core/demo/sample-order-kind';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { GroupOrdersApi } from '../../application-core/group-orders/group-orders-api';
import { Clock } from '../../application-core/system/time/clock';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { DemoFeatureService } from '../../application/demo/demo-feature-service';
import { AccountFailure } from '../../application-core/account/account-failure';
import { groupLineKey } from '../../domain/group-orders/group-order';
import { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import { MembershipFailure } from '../../domain/membership/membership-failure';
import { MembershipState } from '../../domain/membership/membership-state';
import { OrderFailure } from '../../domain/orders/order-failure';
import { SoldOutFailure } from '../../domain/orders/sold-out-failure';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import { toRefundId } from '../../domain/payments/refund-id';
import { CARD_REFUNDS_STORE } from '../../infrastructure/payments/card-refunds-store';
import { SAVED_CARDS_STORE } from '../../infrastructure/payments/saved-cards-store';
import { CREDITS_STORE } from '../../infrastructure/credits/credits-store';
import type { IPersistedCardRefund } from '../../infrastructure/payments/persisted-card-refund';
import { CARD_REFUND_SCHEMA_VERSION } from '../../infrastructure/payments/persisted-card-refund';
import { toCreditGrantId } from '../../domain/credits/credit-grant-id';
import { toProblemReportId } from '../../domain/problem-reports/problem-report-id';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { fail, succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { DEMO_CUSTOMER_ID } from '../../infrastructure/account/persisted-account';
import { FakeDemoFeatureControls } from '../../infrastructure/demo/fake-demo-feature-controls';
import { PROBLEM_REPORT_SCHEMA_VERSION } from '../../infrastructure/problem-reports/persisted-problem-report';
import { PROBLEM_REPORTS_STORE } from '../../infrastructure/problem-reports/problem-reports-store';
import { STAMP_CARDS_STORE } from '../../infrastructure/promotions/promotions-stores';
import { SamplePromotionId } from '../../infrastructure/promotions/sample-promotions';
import { SampleRestaurantId } from '../../infrastructure/restaurants/sample-restaurants';
import { toIsoTime } from '../../infrastructure/system/time/iso-time';
import { GROUP_ORDERS_STORE } from '../../infrastructure/group-orders/group-orders-store';
import {
    SAMPLE_GROUP_ORDER_ID,
    SAMPLE_JOIN_CODE,
} from '../../infrastructure/group-orders/sample-group-orders';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { FAKE_BACKEND_PROVIDERS } from '../fake-backend.providers';

const DONE: DemoOutcome = succeed(undefined);
const UNKNOWN_ORDER = toOrderId('no-such-order');
const UNKNOWN_PROMOTION = toPromotionId('no-such-promotion');
const A_DAY = Duration.ofMinutes(24 * 60);
const REFUND_NOT_FOUND = fail(PaymentFailure.RefundNotFound);
const CARD_NOT_FOUND = fail(PaymentFailure.CardNotFound);
const UNKNOWN_GRANT = toCreditGrantId('no-such-grant');
const FIRST_LINE = toCount(0);
const MISSING_LINE = toCount(99);
const NO_STOCK = toCount(0);
const GOODWILL = toMoney(100);
const ALREADY_MEMBER = fail(MembershipFailure.AlreadyMember);
const NOT_MEMBER = fail(MembershipFailure.NotMember);
const CARD_REFUSED = fail(PaymentFailure.CardRefused);
const ORDER_NOT_FOUND = fail(OrderFailure.NotFound);
const UNAVAILABLE = fail(NetworkFailure.Unavailable);
const GROUP_ORDER_NOT_FOUND = fail(GroupOrderFailure.NotFound);
const NOTHING_TO_ACT_ON = fail(DemoFailure.NothingToActOn);
const LATE_BY = Duration.ofMinutes(20);
const TEN_HOURS = Duration.ofMinutes(10 * 60);
const { ByrektoreLulja, KodraBurgerCo } = SampleRestaurantId;

let opened: IndexedDbFakeBackendData | undefined;

afterEach(async () => {
    await opened?.close();
    opened = undefined;
});

interface IBound {
    readonly service: DemoFeatureService;
    readonly demo: DemoControls;
    readonly backend: IndexedDbFakeBackendData;
    readonly clock: ManualClock;
}

/** The fake backend's bindings over fresh storage, on a manual clock, signed in or not. */
async function bound(isSignedIn = true): Promise<IBound> {
    const test = testFakeBackend();
    opened = test.backend;
    const clock = new ManualClock();
    TestBed.configureTestingModule({
        providers: [
            ...FAKE_BACKEND_PROVIDERS,
            { provide: IndexedDbFakeBackendData, useValue: test.backend },
            { provide: Clock, useValue: clock },
        ],
    });
    const status = TestBed.inject(ApplicationInitStatus);
    await status.donePromise;
    const demo = TestBed.inject(DemoControls);
    if (isSignedIn) {
        await demo.signInAsDemoCustomer();
    }
    const service = TestBed.inject(DemoFeatureService);
    return { service, demo, backend: test.backend, clock };
}

/** The demo customer's stamps on a card, as stored. */
async function stampsOn(backend: IndexedDbFakeBackendData, promotionId: string): Promise<number> {
    const all = await backend.store(STAMP_CARDS_STORE).getAll();
    const card = all.find(
        (record) => record.promotionId === promotionId && record.customerId === DEMO_CUSTOMER_ID,
    );
    return card?.stamps ?? 0;
}

/** The item at an index of a list, failing the test if the list is too short. */
function itemAt<TItem>(items: readonly TItem[], index: number): TItem {
    const item = items[index];
    if (item === undefined) {
        throw new Error(`No item at index ${index}.`);
    }
    return item;
}

/** The ID of the demo order the demo controls place. */
async function placedOrder(demo: DemoControls): Promise<ReturnType<typeof toOrderId>> {
    await demo.placeSampleOrder();
    const inProgress = await demo.ordersInProgress();
    const first = itemAt(inProgress, 0);
    return first.order.id;
}

/** The newest order of the signed-in customer still in progress. */
async function newestOrder(demo: DemoControls): Promise<ReturnType<typeof toOrderId>> {
    const inProgress = await demo.ordersInProgress();
    const first = itemAt(inProgress, 0);
    return first.order.id;
}

describe('the bindings of the controls for the extended features', () => {
    it('bind DemoFeatureControls to the fake the service uses', async () => {
        await bound(false);

        const controls = TestBed.inject(DemoFeatureControls);

        expect(controls).toBeInstanceOf(FakeDemoFeatureControls);
    });
});

describe('the controls, with no one signed in', () => {
    it('refuse what acts for a customer, and list nothing of theirs', async () => {
        const { service } = await bound(false);
        const ended = fail(AccountFailure.SessionEnded);

        const outcomes = [
            await service.startMembership(),
            await service.endMembership(),
            await service.addCodeToWallet(SamplePromotionId.CodeDemoSushi),
            await service.addStamp(SamplePromotionId.KodraStampCard),
            await service.grantGoodwill(GOODWILL),
            await service.friendJoins(),
        ];
        const membership = await service.membership();
        const grants = await service.creditGrants();
        const groupOrder = await service.openGroupOrder();
        const reports = await service.reportsToReview();
        const allEnded = Array.from({ length: outcomes.length }, () => ended);

        expect(outcomes).toEqual(allEnded);
        expect(membership).toBeUndefined();
        expect(grants).toEqual([]);
        expect(groupOrder).toBeUndefined();
        expect(reports).toEqual([]);
    });
});

describe('the membership controls', () => {
    it('start a trial, renew it now, and end it', async () => {
        const { service } = await bound();

        const before = await service.membership();
        const started = await service.startMembership();
        const trial = await service.membership();
        const again = await service.startMembership();
        const renewed = await service.renewMembershipNow();
        const active = await service.membership();
        const ended = await service.endMembership();
        const over = await service.membership();
        const endAgain = await service.endMembership();

        expect(before).toBeUndefined();
        expect(started).toEqual(DONE);
        expect(trial?.state).toBe(MembershipState.Trial);
        expect(trial?.membership.hasTrial).toBe(true);
        expect(again).toEqual(ALREADY_MEMBER);
        expect(renewed).toEqual(DONE);
        expect(active?.state).toBe(MembershipState.Active);
        expect(active?.version.paidMonths.size).toBe(1);
        expect(ended).toEqual(DONE);
        expect(over?.state).toBe(MembershipState.Ended);
        expect(endAgain).toEqual(NOT_MEMBER);
    });

    it('start a later membership with its first month charged, and none if the card refuses', async () => {
        const { service, clock } = await bound();
        await service.startMembership();
        await service.endMembership();
        clock.advanceBy(A_DAY);

        await service.refuseNextCharge();
        const refused = await service.startMembership();
        const afterRefusal = await service.membership();
        const started = await service.startMembership();
        const paid = await service.membership();

        expect(refused).toEqual(CARD_REFUSED);
        expect(afterRefusal?.state).toBe(MembershipState.Ended);
        expect(started).toEqual(DONE);
        expect(paid?.membership.hasTrial).toBe(false);
        expect(paid?.state).toBe(MembershipState.Active);
    });

    it('bring a paid month to its end more than once', async () => {
        const { service } = await bound();
        await service.startMembership();

        await service.renewMembershipNow();
        await service.renewMembershipNow();
        const twice = await service.membership();

        expect(twice?.version.paidMonths.size).toBe(2);
    });
});

describe('the money controls with nothing to start from', () => {
    it('refuse a membership while the next call is set to fail, and with no saved card', async () => {
        const { service, demo, backend } = await bound();
        demo.failNextCall();
        const whileFailing = await service.startMembership();
        backend.takeNetworkFailure();
        const cards = backend.store(SAVED_CARDS_STORE);
        const saved = await cards.getAll();
        const deletes = saved.map((record) => cards.deleting(record.cardId));
        await backend.write(deletes);

        const withNoCard = await service.startMembership();

        expect(whileFailing).toEqual(UNAVAILABLE);
        expect(withNoCard).toEqual(CARD_NOT_FOUND);
    });

    it('list no credit grants for a customer with no credits', async () => {
        const { service, backend } = await bound();
        await backend.store(CREDITS_STORE).delete(DEMO_CUSTOMER_ID);

        const grants = await service.creditGrants();

        expect(grants).toEqual([]);
    });
});

describe('the card refund controls', () => {
    /** A refund to a card as stored, made at a moment, arrived or not. */
    const refundRecord = (
        refundId: string,
        customerId: string,
        refundedAt: string,
        arrivedAt: string | null,
    ): IPersistedCardRefund => ({
        schemaVersion: CARD_REFUND_SCHEMA_VERSION,
        refundId,
        paymentId: 'payment-1',
        customerId,
        idempotencyKey: `${refundId}-key`,
        amount: 300,
        refundedAt,
        arrivedAt,
    });

    it("list the customer's refunds on their way, oldest first, and make one arrive now", async () => {
        const { service, backend, clock } = await bound();
        const moment = clock.now();
        const dayBefore = moment.minus(A_DAY);
        const now = toIsoTime(moment);
        const earlier = toIsoTime(dayBefore);
        const refunds = backend.store(CARD_REFUNDS_STORE);
        const records = [
            refundRecord('refund-new', DEMO_CUSTOMER_ID, now, null),
            refundRecord('refund-old', DEMO_CUSTOMER_ID, earlier, null),
            refundRecord('refund-arrived', DEMO_CUSTOMER_ID, earlier, now),
            refundRecord('refund-other', 'sample-friend-ana', earlier, null),
        ];
        const puts = records.map((record) => refunds.putting(record));
        await backend.write(puts);
        const oldId = toRefundId('refund-old');

        const listed = await service.refundsOnTheWay();
        const arrived = await service.arriveRefundNow(oldId);
        const after = await service.refundsOnTheWay();
        const unknownId = toRefundId('no-such-refund');
        const unknown = await service.arriveRefundNow(unknownId);

        const listedIds = listed.map((refund) => refund.id);
        const afterIds = after.map((refund) => refund.id);
        expect(listedIds).toEqual(['refund-old', 'refund-new']);
        expect(arrived).toEqual(DONE);
        expect(afterIds).toEqual(['refund-new']);
        expect(unknown).toEqual(REFUND_NOT_FOUND);
    });

    it('list none while nobody is signed in', async () => {
        const { service } = await bound(false);

        const listed = await service.refundsOnTheWay();

        expect(listed).toEqual([]);
    });
});

describe('the credits controls', () => {
    it('list the sample grants, expire one and grant goodwill', async () => {
        const { service } = await bound();
        const grants = await service.creditGrants();
        const first = itemAt(grants, 0);
        const goodwill = toMoney(150);

        const expired = await service.expireCreditGrant(first.id);
        const granted = await service.grantGoodwill(goodwill);
        const after = await service.creditGrants();

        expect(grants).toHaveLength(4);
        expect(expired).toEqual(DONE);
        expect(granted).toEqual(DONE);
        expect(after).toHaveLength(5);
    });

    it('refuse to expire a grant there is not', async () => {
        const { service } = await bound();

        const expired = await service.expireCreditGrant(UNKNOWN_GRANT);

        expect(expired.isOk).toBe(false);
    });
});

describe('the promotions controls', () => {
    it('list the sample codes and stamp cards', async () => {
        const { service } = await bound(false);

        const codes = service.promoCodes();
        const cards = service.stampCards();
        const isEveryCodeSet = codes.every((code) => code.code !== null);
        const cardIds = cards.map((card) => card.id);

        expect(codes.length).toBeGreaterThan(10);
        expect(isEveryCodeSet).toBe(true);
        expect(cardIds).toEqual([
            SamplePromotionId.KodraStampCard,
            SamplePromotionId.LuljaStampCard,
        ]);
    });

    it('add a code to the wallet, and a stamp to a card', async () => {
        const { service, backend } = await bound();
        const stampsBefore = await stampsOn(backend, SamplePromotionId.LuljaStampCard);

        const added = await service.addCodeToWallet(SamplePromotionId.CodeDemoSushi);
        const stamped = await service.addStamp(SamplePromotionId.LuljaStampCard);
        const stampsAfter = await stampsOn(backend, SamplePromotionId.LuljaStampCard);

        expect(added).toEqual(DONE);
        expect(stamped).toEqual(DONE);
        expect(stampsAfter).toBe(stampsBefore + 1);
    });

    it('complete a stamp card with its last stamp, which starts it again', async () => {
        const { service, backend } = await bound();
        const stampsBefore = await stampsOn(backend, SamplePromotionId.KodraStampCard);

        await service.addStamp(SamplePromotionId.KodraStampCard);
        const stampsAfter = await stampsOn(backend, SamplePromotionId.KodraStampCard);

        expect(stampsBefore).toBe(4);
        expect(stampsAfter).toBe(0);
    });

    it('refuse a code or a stamp card the sample data does not have', async () => {
        const { service } = await bound();
        const missing = fail(DemoFailure.NotInSampleData);

        const code = await service.addCodeToWallet(UNKNOWN_PROMOTION);
        const stamp = await service.addStamp(SamplePromotionId.CodeDemo10);

        expect(code).toEqual(missing);
        expect(stamp).toEqual(missing);
    });
});

describe('the restaurants controls', () => {
    it('switch the sample shops on and off', async () => {
        const { service } = await bound(false);

        const wasIncluded = await service.areSampleShopsIncluded();
        const included = await service.includeSampleShops(true);
        const isIncludedDuring = await service.areSampleShopsIncluded();
        await service.includeSampleShops(false);
        const isIncludedAfter = await service.areSampleShopsIncluded();

        expect(wasIncluded).toBe(false);
        expect(included).toEqual(DONE);
        expect(isIncludedDuring).toBe(true);
        expect(isIncludedAfter).toBe(false);
    });

    it("set a warehouse's stock of a product to none", async () => {
        const { service } = await bound(false);
        const products = service.ubigoProducts();
        const warehouses = await service.warehouses();
        const warehouse = itemAt(warehouses, 0);
        const product = itemAt(products, 0);

        const set = await service.setWarehouseStock(warehouse.warehouse.id, product.id, NO_STOCK);
        const after = await service.warehouses();
        const stock = after[0]?.stock;
        const quantity = stock?.quantityOf(product.id);
        const isEveryStockListed = warehouses.every((listed) => listed.stock !== null);

        expect(isEveryStockListed).toBe(true);
        expect(set).toEqual(DONE);
        expect(quantity).toBe(0);
    });

    it('list the reviews, newest first, reply to one and hide one', async () => {
        const { service } = await bound(false);
        const reviews = await service.reviews();
        const newest = itemAt(reviews, 0);
        const next = itemAt(reviews, 1);

        const replied = await service.replyToReview(newest.id, 'Thank you, see you soon.');
        const hidden = await service.hideReview(next.id);
        const after = await service.reviews();
        const times = reviews.map((review) => review.postedAt.epochMilliseconds);
        const newestFirst = times.toSorted((first, second) => second - first);

        expect(times).toEqual(newestFirst);
        expect(replied).toEqual(DONE);
        expect(hidden).toEqual(DONE);
        expect(after).toHaveLength(reviews.length - 1);
        expect(after[0]?.reply?.text).toBe('Thank you, see you soon.');
    });

    it('refuse an empty reply', async () => {
        const { service } = await bound(false);
        const reviews = await service.reviews();
        const review = itemAt(reviews, 0);

        const replied = await service.replyToReview(review.id, ' ');

        expect(replied.isOk).toBe(false);
    });
});

describe('the order controls', () => {
    it("list an order's parts, and raise a sold-out item on it", async () => {
        const { service, demo } = await bound();
        const orderId = await placedOrder(demo);
        await demo.advanceOrder(orderId);

        const parts = await service.parts(orderId);
        const raised = await service.raiseSoldOut(orderId, FIRST_LINE);
        const restaurantNames = parts.map((part) => part.restaurantName);

        expect(restaurantNames).toEqual(['Pizzeria Vesa']);
        expect(raised).toEqual(DONE);
    });

    it('refuse a sold-out item, collection or an ID check for no such order', async () => {
        const { service } = await bound();

        const parts = await service.parts(UNKNOWN_ORDER);
        const raised = await service.raiseSoldOut(UNKNOWN_ORDER, FIRST_LINE);
        const collected = await service.markCollected(UNKNOWN_ORDER);
        const checked = await service.failIdCheck(UNKNOWN_ORDER);

        expect(parts).toEqual([]);
        expect(raised).toEqual(ORDER_NOT_FOUND);
        expect(collected.isOk).toBe(false);
        expect(checked.isOk).toBe(false);
    });

    it('refuse a sold-out item for a line the order does not have', async () => {
        const { service, demo } = await bound();
        const orderId = await placedOrder(demo);

        const raised = await service.raiseSoldOut(orderId, MISSING_LINE);

        expect(raised).toEqual({ isOk: false, code: SoldOutFailure.LineNotFound });
    });

    it('have the driver write, refusing while the next call is set to fail, which stays set', async () => {
        const { service, demo, backend } = await bound();
        const orderId = await placedOrder(demo);
        demo.failNextCall();

        const refused = await service.sendDriverMessage(orderId, 'Ready when you are.');
        const isStillFailing = backend.isNextCallFailing();
        backend.takeNetworkFailure();
        const sent = await service.sendDriverMessage(orderId, 'Ready when you are.');

        expect(refused).toEqual(UNAVAILABLE);
        expect(isStillFailing).toBe(true);
        expect(sent).not.toEqual(UNAVAILABLE);
    });
});

describe('the group order controls', () => {
    it('find the sample group order the demo customer hosts, with code 7K2M-QX9P', async () => {
        const { service } = await bound();

        const sample = await service.openGroupOrder();
        const joined = await service.friendJoins();
        const after = await service.openGroupOrder();

        expect(sample?.joinToken).toBe(SAMPLE_JOIN_CODE);
        expect(sample?.members.size).toBe(2);
        expect(sample?.lines.size).toBe(2);
        expect(joined).toEqual(DONE);
        expect(after?.members.size).toBe(3);
    });

    it("have a friend change the quantity of their line, then remove it, but not the host's", async () => {
        const { service } = await bound();
        const sample = await service.openGroupOrder();
        const lines = sample?.lines.toArray() ?? [];
        const [hostLine, friendLine] = lines.map((line) => groupLineKey(line));
        const three = toCount(3);

        const changed = await service.friendChangesQuantity(friendLine ?? '', three);
        const afterChange = await service.openGroupOrder();
        const hostRefused = await service.friendRemovesLine(hostLine ?? '');
        const removed = await service.friendRemovesLine(friendLine ?? '');
        const gone = await service.friendChangesQuantity(friendLine ?? '', three);
        const afterRemove = await service.openGroupOrder();

        expect(changed).toEqual(DONE);
        expect(afterChange?.lines.last()?.line.quantity).toBe(3);
        expect(hostRefused).toEqual(NOTHING_TO_ACT_ON);
        expect(removed).toEqual(DONE);
        expect(gone).toEqual(NOTHING_TO_ACT_ON);
        expect(afterRemove?.lines.size).toBe(1);
    });

    it('refuse when the customer hosts no open group order', async () => {
        const { service, backend } = await bound();
        await backend.store(GROUP_ORDERS_STORE).delete(SAMPLE_GROUP_ORDER_ID);

        const joined = await service.friendJoins();
        const added = await service.friendAddsItem();

        expect(joined).toEqual(GROUP_ORDER_NOT_FOUND);
        expect(added).toEqual(GROUP_ORDER_NOT_FOUND);
    });

    it('have the sample friends join, one adding an item, until none is left', async () => {
        const { service, backend } = await bound();
        await backend.store(GROUP_ORDERS_STORE).delete(SAMPLE_GROUP_ORDER_ID);
        const api = TestBed.inject(GroupOrdersApi);
        await api.startGroupOrder({ idempotencyKey: toIdempotencyKey('group-1') });

        const noFriendYet = await service.friendAddsItem();
        const first = await service.friendJoins();
        const added = await service.friendAddsItem();
        const second = await service.friendJoins();
        const third = await service.friendJoins();
        const groupOrder = await service.openGroupOrder();

        expect(noFriendYet).toEqual(NOTHING_TO_ACT_ON);
        expect(first).toEqual(DONE);
        expect(added).toEqual(DONE);
        expect(second).toEqual(DONE);
        expect(third).toEqual(NOTHING_TO_ACT_ON);
        expect(groupOrder?.members.size).toBe(3);
    });

    it('refuse while the next call is set to fail', async () => {
        const { service, demo } = await bound();
        demo.failNextCall();

        const joined = await service.friendJoins();

        expect(joined).toEqual(UNAVAILABLE);
    });
});

describe('the problem report controls', () => {
    it("list the customer's reports awaiting review, and approve a refund", async () => {
        const { service, backend, clock } = await bound();
        const now = clock.now();
        const reportedAt = toIsoTime(now);
        await backend.store(PROBLEM_REPORTS_STORE).put({
            schemaVersion: PROBLEM_REPORT_SCHEMA_VERSION,
            reportId: 'report-1',
            idempotencyKey: 'report-key-1',
            orderId: 'order-1',
            customerId: DEMO_CUSTOMER_ID,
            kind: 'damagedItem',
            items: [{ lineIndex: 0, name: 'Pizza', quantity: 1, priceLek: 900 }],
            photos: [],
            reportedAt,
            cardPaymentId: null,
            refundMethod: 'credits',
            refundAmount: null,
            refundedAt: null,
        });
        const reportId = toProblemReportId('report-1');
        const refund = toMoney(900);

        const reports = await service.reportsToReview();
        const approved = await service.approveRefund(reportId, refund);
        const after = await service.reportsToReview();
        const reportIds = reports.map((report) => report.id);
        const afterIds = after.map((report) => report.id);

        expect(reportIds).toEqual(['report-1', 'sample-report-1']);
        expect(approved).toEqual(DONE);
        expect(afterIds).toEqual(['sample-report-1']);
    });
});

describe('the sample order controls', () => {
    it('place a combined order, whose parts the restaurants answer, and make it late', async () => {
        const { service, demo } = await bound();

        const placed = await service.placeSampleOrderOf(SampleOrderKind.Combined);
        const orderId = await newestOrder(demo);
        const parts = await service.parts(orderId);
        const restaurantNames = parts.map((part) => part.restaurantName);
        const accepted = await service.answerPart(orderId, ByrektoreLulja, true);
        const declined = await service.answerPart(orderId, KodraBurgerCo, false);
        const again = await service.answerPart(orderId, KodraBurgerCo, true);
        const late = await service.delayDelivery(orderId, LATE_BY);

        expect(placed).toEqual(DONE);
        expect(restaurantNames).toEqual(['Byrektore Lulja', 'Kodra Burger Co.']);
        expect(accepted).toEqual(DONE);
        expect(declined).toEqual(DONE);
        expect(again.isOk).toBe(false);
        expect(late).toEqual(DONE);
    });

    it('place a pickup order and a scheduled one', async () => {
        const { service } = await bound();

        const pickup = await service.placeSampleOrderOf(SampleOrderKind.Pickup);
        const scheduled = await service.placeSampleOrderOf(SampleOrderKind.Scheduled);

        expect(pickup).toEqual(DONE);
        expect(scheduled).toEqual(DONE);
    });

    it('refuse a scheduled order when no slot is left today', async () => {
        const { service, clock } = await bound();
        clock.advanceBy(TEN_HOURS);

        const scheduled = await service.placeSampleOrderOf(SampleOrderKind.Scheduled);

        expect(scheduled.isOk).toBe(false);
    });

    it('refuse a part or a delay for no such order', async () => {
        const { service } = await bound();

        const answered = await service.answerPart(UNKNOWN_ORDER, ByrektoreLulja, true);
        const late = await service.delayDelivery(UNKNOWN_ORDER, LATE_BY);

        expect(answered.isOk).toBe(false);
        expect(late.isOk).toBe(false);
    });
});
