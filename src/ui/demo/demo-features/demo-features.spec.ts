import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { List, OrderedMap } from 'immutable';
import type { Mock } from 'vitest';
import { describe, expect, it, vi } from 'vitest';

import type { IDemoWarehouse } from '../../../application-core/demo/demo-feature-views';
import type { DemoOutcome } from '../../../application-core/demo/demo-outcome';
import type { IMembershipSnapshot } from '../../../application-core/membership/membership-snapshot';
import { Clock } from '../../../application-core/system/time/clock';
import { ManualClock } from '../../../application-core/system/time/manual-clock.testing';
import { DemoFeatureService } from '../../../application/demo/demo-feature-service';
import { CreditGrant } from '../../../domain/credits/credit-grant';
import { toCreditGrantId } from '../../../domain/credits/credit-grant-id';
import { expiryOf } from '../../../domain/credits/credit-expiry';
import { CreditSource } from '../../../domain/credits/credit-source';
import type { GroupOrder } from '../../../domain/group-orders/group-order';
import { MembershipState } from '../../../domain/membership/membership-state';
import { CardRefund } from '../../../domain/payments/card-refund';
import { toPaymentId } from '../../../domain/payments/payment-id';
import { toRefundId } from '../../../domain/payments/refund-id';
import type { ProblemReport } from '../../../domain/problem-reports/problem-report';
import { toProblemReportId } from '../../../domain/problem-reports/problem-report-id';
import type { Promotion } from '../../../domain/promotions/promotion';
import { toPromotionId } from '../../../domain/promotions/promotion-id';
import type { MenuItem } from '../../../domain/restaurants/menu-item';
import { toMenuItemId } from '../../../domain/restaurants/menu-item-id';
import type { Review } from '../../../domain/restaurants/review';
import { toReviewId } from '../../../domain/restaurants/review-id';
import type { Warehouse } from '../../../domain/restaurants/warehouse';
import { toWarehouseId } from '../../../domain/restaurants/warehouse-id';
import { WarehouseStock } from '../../../domain/restaurants/warehouse-stock';
import type { OrderId } from '../../../domain/system/ids/order-id';
import { toOrderId } from '../../../domain/system/ids/order-id';
import { toRestaurantId } from '../../../domain/system/ids/restaurant-id';
import { toCount } from '../../../domain/system/math/math';
import { toMoney } from '../../../domain/system/money/numbers';
import { fail, succeed } from '../../../domain/system/results/result';
import { Duration } from '../../../domain/system/time/duration';
import { DemoFeatures } from './demo-features';

const DONE: DemoOutcome = succeed(undefined);
const REFUSED: DemoOutcome = fail('payment.cardRefused');
const ORDER = toOrderId('order-1');
const CLOCK = new ManualClock();
const START = CLOCK.now();
const LULJA = toRestaurantId('byrektore-lulja');
const KODRA = toRestaurantId('kodra-burger-co');
const PARTS = [
    { restaurantId: LULJA, restaurantName: 'Byrektore Lulja' },
    { restaurantId: KODRA, restaurantName: 'Kodra Burger Co.' },
];
const LATE_BY = Duration.ofMinutes(20);
const GRANT_ID = toCreditGrantId('grant-1');
const GRANT = CreditGrant.create({
    id: GRANT_ID,
    idempotencyKey: null,
    source: CreditSource.Cashback,
    amount: toMoney(120),
    earnedAt: START,
    expiresAt: expiryOf(START),
    remaining: toMoney(120),
});
const REFUND_ID = toRefundId('refund-1');
const REFUND = CardRefund.createNew({
    id: REFUND_ID,
    paymentId: toPaymentId('payment-1'),
    amount: toMoney(300),
    refundedAt: START,
});
const CODE_ID = toPromotionId('promo-code-1');
const STAMP_ID = toPromotionId('promo-stamps-1');
const CODE = {
    id: CODE_ID,
    title: 'Ten percent off',
    code: { text: 'DEMO10' },
} as unknown as Promotion;
const STAMP_CARD = { id: STAMP_ID, title: 'Burger stamps', code: null } as unknown as Promotion;
const PRODUCT_ID = toMenuItemId('ubigo-water');
const PRODUCT = { id: PRODUCT_ID, name: 'Water 0.5 l' } as unknown as MenuItem;
const WAREHOUSE_ID = toWarehouseId('ubigo-west');
const WAREHOUSE: IDemoWarehouse = {
    warehouse: { id: WAREHOUSE_ID, name: 'Ubigo West', area: 'Laprakë' } as unknown as Warehouse,
    stock: WarehouseStock.create({
        warehouseId: WAREHOUSE_ID,
        quantities: OrderedMap([[PRODUCT_ID, toCount(12)]]),
    }),
};
const REVIEW_ID = toReviewId('review-1');
const REVIEW = {
    id: REVIEW_ID,
    reviewer: { firstName: 'Ana', lastInitial: 'D' },
    stars: 4,
    comment: 'Hot and quick.',
    reply: { text: 'Thank you.' },
} as unknown as Review;
const REPORT_ID = toProblemReportId('report-1');
const REPORT = {
    id: REPORT_ID,
    kind: 'damagedItem',
    items: List([{ name: 'Pizza', price: toMoney(900) }]),
} as unknown as ProblemReport;
const ANA_LINE_KEY = 'ana|pizzeria-vesa|salad';
const GROUP_ORDER = {
    hostId: 'host',
    members: List([
        { customerId: 'host', name: { firstName: 'Demo' } },
        { customerId: 'ana', name: { firstName: 'Ana' } },
    ]),
    lines: List([
        {
            memberId: 'ana',
            restaurantId: 'pizzeria-vesa',
            line: { name: 'Caesar salad', quantity: 1, key: (): string => 'salad' },
        },
    ]),
} as unknown as GroupOrder;
const ANA_LINE = 'Ana: Caesar salad × 1';

/** The component's controls the page cannot reach while their buttons are disabled. */
interface IGuardedControls {
    raiseSoldOut(): Promise<void>;
    grantGoodwill(): Promise<void>;
    addCodeToWallet(): Promise<void>;
    addStamp(): Promise<void>;
    setStock(): Promise<void>;
    emptyStock(): Promise<void>;
    delayDelivery(): Promise<void>;
    chooseCode(event: Event): void;
}
const MEMBERSHIP = {
    state: MembershipState.Trial,
    benefitsEndAt: null,
    renewsAt: CLOCK.now(),
} as unknown as IMembershipSnapshot;

type Act = Mock<(...args: never[]) => Promise<DemoOutcome>>;

/**
 * The service: its controls, recording each call and reporting it done, keyed by name for the
 * tests, and its readers, giving the sample values.
 */
function recordingService(): Record<string, Act> {
    const done = (): Promise<DemoOutcome> => Promise.resolve(DONE);
    const controls = [
        'raiseSoldOut',
        'markCollected',
        'failIdCheck',
        'sendDriverMessage',
        'refuseNextCharge',
        'arriveRefundNow',
        'startMembership',
        'renewMembershipNow',
        'endMembership',
        'expireCreditGrant',
        'grantGoodwill',
        'addCodeToWallet',
        'addStamp',
        'includeSampleShops',
        'setWarehouseStock',
        'replyToReview',
        'hideReview',
        'friendJoins',
        'friendAddsItem',
        'friendChangesQuantity',
        'friendRemovesLine',
        'approveRefund',
        'placeSampleOrderOf',
        'answerPart',
        'delayDelivery',
    ];
    const entries = controls.map((name): [string, Act] => [name, vi.fn(done)]);
    const readers: Record<string, unknown> = {
        parts: vi.fn(() => Promise.resolve(PARTS)),
        membership: vi.fn(() => Promise.resolve(MEMBERSHIP)),
        creditGrants: vi.fn(() => Promise.resolve([GRANT])),
        refundsOnTheWay: vi.fn(() => Promise.resolve([REFUND])),
        promoCodes: () => [CODE],
        stampCards: () => [STAMP_CARD],
        areSampleShopsIncluded: vi.fn(() => Promise.resolve(false)),
        ubigoProducts: () => [PRODUCT],
        warehouses: vi.fn(() => Promise.resolve([WAREHOUSE])),
        reviews: vi.fn(() => Promise.resolve([REVIEW])),
        openGroupOrder: vi.fn(() => Promise.resolve(GROUP_ORDER)),
        reportsToReview: vi.fn(() => Promise.resolve([REPORT])),
    };
    const acts: Record<string, Act> = Object.fromEntries(entries);
    return { ...readers, ...acts } as Record<string, Act>;
}

/** A host that hands the controls the chosen order. */
@Component({
    selector: 'app-host',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DemoFeatures],
    template: `
        <p role="status">{{ said() }}</p>
        <app-demo-features
            [orderId]="orderId()"
            (orderChanged)="changes.set(changes() + 1)"
            (said)="said.set($event)"
        />
    `,
})
class Host {
    readonly orderId = signal<OrderId | undefined>(ORDER);
    readonly changes = signal(0);
    readonly said = signal('');
}

/** Lets the page settle after its promises. */
async function settled(fixture: ComponentFixture<Host>): Promise<void> {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
}

/** The controls over a recording service, rendered and settled. */
async function render(readers: Record<string, unknown> = {}): Promise<{
    element: HTMLElement;
    service: ReturnType<typeof recordingService>;
    fixture: ComponentFixture<Host>;
}> {
    const service = { ...recordingService(), ...readers } as Record<string, Act>;
    TestBed.configureTestingModule({
        providers: [
            { provide: DemoFeatureService, useValue: service },
            { provide: Clock, useValue: CLOCK },
        ],
    });
    const fixture = TestBed.createComponent(Host);
    await settled(fixture);
    const element = fixture.nativeElement as HTMLElement;
    return { element, service, fixture };
}

/** The component's controls, reached past their disabled buttons. */
function controlsOf(fixture: ComponentFixture<Host>): IGuardedControls {
    const isControls = By.directive(DemoFeatures);
    const found = fixture.debugElement.query(isControls);
    return found.componentInstance as IGuardedControls;
}

/** The button with this text or accessible name. */
function button(element: HTMLElement, name: string): HTMLButtonElement {
    const buttons = [...element.querySelectorAll('button')];
    const found = buttons.find(
        (candidate) =>
            candidate.textContent.trim() === name || candidate.getAttribute('aria-label') === name,
    );
    if (found === undefined) {
        throw new Error(`No button "${name}".`);
    }
    return found;
}

/** Clicks a button and lets the page settle. */
async function click(fixture: ComponentFixture<Host>, name: string): Promise<void> {
    const element = fixture.nativeElement as HTMLElement;
    const target = button(element, name);
    target.click();
    await settled(fixture);
}

/** Types into the field with this label, and lets the page settle. */
async function type(fixture: ComponentFixture<Host>, label: string, text: string): Promise<void> {
    const element = fixture.nativeElement as HTMLElement;
    const labels = [...element.querySelectorAll('label')];
    const found = labels.find((candidate) => candidate.textContent.trim() === label);
    const field = element.querySelector<HTMLInputElement>(`#${found?.htmlFor ?? 'none'}`);
    if (field === null) {
        throw new Error(`No field "${label}".`);
    }
    field.value = text;
    const typed = new Event('input');
    field.dispatchEvent(typed);
    await settled(fixture);
}

/** Chooses an option of the select with this label. */
async function choose(
    fixture: ComponentFixture<Host>,
    label: string,
    value: string,
): Promise<void> {
    const element = fixture.nativeElement as HTMLElement;
    const labels = [...element.querySelectorAll('label.select')];
    const found = labels.find((candidate) => candidate.textContent.includes(label));
    const select = found?.querySelector('select');
    if (select === null || select === undefined) {
        throw new Error(`No select "${label}".`);
    }
    select.value = value;
    const changed = new Event('change');
    select.dispatchEvent(changed);
    await settled(fixture);
}

const statusOf = (element: HTMLElement): string =>
    element.querySelector('[role="status"]')?.textContent.trim() ?? '';

describe('the controls for the extended features', () => {
    it('show the membership, the credits, the stock, the reviews, the group order and the reports', async () => {
        const { element } = await render();
        const text = element.textContent;

        expect(text).toContain('Its parts: Byrektore Lulja, Kodra Burger Co.');
        expect(text).toContain('Membership: free trial, until');
        expect(text).toContain('Cashback · 120 ALL left · expires');
        expect(text).toContain('In stock now: 12.');
        expect(text).toContain('4★ · Ana D. · Hot and quick.');
        expect(text).toContain('Reply: Thank you.');
        expect(text).toContain('Open group order: 2 members, 1 line.');
        expect(text).toContain('Damaged item: Pizza');
    });

    it('act on the chosen order, and tell the page it changed', async () => {
        const { service, fixture } = await render();

        await type(fixture, 'Line number', '2');
        await click(fixture, 'Raise a sold-out item');
        await click(fixture, 'Mark collected');
        await click(fixture, 'Fail the ID check');
        await type(fixture, 'Driver message', 'At the door.');
        await click(fixture, 'Send as the driver');
        const changes = fixture.componentInstance.changes();

        expect(service['raiseSoldOut']).toHaveBeenCalledWith(ORDER, 1);
        expect(service['markCollected']).toHaveBeenCalledWith(ORDER);
        expect(service['failIdCheck']).toHaveBeenCalledWith(ORDER);
        expect(service['sendDriverMessage']).toHaveBeenCalledWith(ORDER, 'At the door.');
        expect(changes).toBe(4);
    });

    it('place sample orders of each kind, answer a part and make the delivery late', async () => {
        const { service, fixture } = await render();

        await click(fixture, 'Place a combined order');
        await click(fixture, 'Place a scheduled order');
        await click(fixture, 'Place a pickup order');
        await click(fixture, 'Accept Byrektore Lulja’s part');
        await click(fixture, 'Decline Kodra Burger Co.’s part');
        await click(fixture, 'Make the delivery 20 minutes late');
        const changes = fixture.componentInstance.changes();

        expect(service['placeSampleOrderOf']?.mock.calls).toEqual([
            ['combined'],
            ['scheduled'],
            ['pickup'],
        ]);
        expect(service['answerPart']?.mock.calls).toEqual([
            [ORDER, LULJA, true],
            [ORDER, KODRA, false],
        ]);
        expect(service['delayDelivery']).toHaveBeenCalledWith(ORDER, LATE_BY);
        expect(changes).toBe(6);
    });

    it('leave the order controls off while no order is chosen', async () => {
        const { element, fixture } = await render();

        fixture.componentInstance.orderId.set(undefined);
        await settled(fixture);
        const markCollected = button(element, 'Mark collected');

        expect(markCollected.disabled).toBe(true);
        expect(element.textContent).not.toContain('Its parts:');
    });

    it('refuse a line number of 0 or a goodwill amount that is not a number', async () => {
        const { element, fixture } = await render();

        await type(fixture, 'Line number', '0');
        await type(fixture, 'Goodwill amount in ALL', 'lots');
        const raise = button(element, 'Raise a sold-out item');
        const grant = button(element, 'Grant goodwill credits');

        expect(raise.disabled).toBe(true);
        expect(grant.disabled).toBe(true);
        expect(element.textContent).toContain('Enter a whole number of ALL above 0.');
    });

    it('act on payments, the membership and credits', async () => {
        const { service, fixture } = await render();

        await click(fixture, 'Refuse the next card charge');
        await click(fixture, 'Start a membership');
        await click(fixture, 'Renew now');
        await click(fixture, 'End the membership now');
        await click(fixture, 'Expire');
        await type(fixture, 'Goodwill amount in ALL', '250');
        await click(fixture, 'Grant goodwill credits');

        expect(service['refuseNextCharge']).toHaveBeenCalledOnce();
        expect(service['startMembership']).toHaveBeenCalledOnce();
        expect(service['renewMembershipNow']).toHaveBeenCalledOnce();
        expect(service['endMembership']).toHaveBeenCalledOnce();
        expect(service['expireCreditGrant']).toHaveBeenCalledWith(GRANT_ID);
        expect(service['grantGoodwill']).toHaveBeenCalledWith(250);
    });

    it('list the refunds to a card on their way, and make one arrive now', async () => {
        const { element, service, fixture } = await render();
        const listed = element.textContent;

        await click(fixture, 'Arrive now');
        const said = statusOf(element);

        expect(listed).toContain('Refund of 300 ALL to the card, made');
        expect(service['arriveRefundNow']).toHaveBeenCalledWith(REFUND_ID);
        expect(said).toBe('Done: Arrive now.');
    });

    it('say no refund to a card is on its way when there is none', async () => {
        const none = vi.fn(() => Promise.resolve([]));
        const { element } = await render({ refundsOnTheWay: none });

        expect(element.textContent).toContain('No refund to a card is on its way.');
    });

    it('add a chosen code to the wallet and a stamp to a chosen card', async () => {
        const { service, fixture } = await render();

        await choose(fixture, 'Promo code', CODE_ID);
        await click(fixture, 'Add the code to the wallet');
        await choose(fixture, 'Stamp card', STAMP_ID);
        await click(fixture, 'Add a stamp');

        expect(service['addCodeToWallet']).toHaveBeenCalledWith(CODE_ID);
        expect(service['addStamp']).toHaveBeenCalledWith(STAMP_ID);
    });

    it('switch the sample shops, and set or empty a warehouse’s stock', async () => {
        const { service, fixture } = await render();

        await click(fixture, 'List the sample shops');
        await choose(fixture, 'Warehouse', WAREHOUSE_ID);
        await choose(fixture, 'Ubigo product', PRODUCT_ID);
        await type(fixture, 'Quantity', '7');
        await click(fixture, 'Set the stock');
        await click(fixture, 'Empty it');

        expect(service['includeSampleShops']).toHaveBeenCalledWith(true);
        expect(service['setWarehouseStock']).toHaveBeenNthCalledWith(
            1,
            WAREHOUSE_ID,
            PRODUCT_ID,
            7,
        );
        expect(service['setWarehouseStock']).toHaveBeenNthCalledWith(
            2,
            WAREHOUSE_ID,
            PRODUCT_ID,
            0,
        );
    });

    it('reply to a review and hide it', async () => {
        const { service, fixture } = await render();
        const label = '4★ · Ana D. · Hot and quick.';

        await type(fixture, 'Reply as the restaurant', 'See you soon.');
        await click(fixture, `Send the reply to ${label}`);
        await click(fixture, `Hide ${label}`);

        expect(service['replyToReview']).toHaveBeenCalledWith(REVIEW_ID, 'See you soon.');
        expect(service['hideReview']).toHaveBeenCalledWith(REVIEW_ID);
    });

    it('have a friend join and add an item, and approve a refund', async () => {
        const { service, fixture } = await render();

        await click(fixture, 'A friend joins');
        await click(fixture, 'A friend adds an item');
        await click(fixture, 'Approve the refund for Damaged item: Pizza');
        await type(fixture, 'Refund in ALL', '400');
        await click(fixture, 'Approve the refund for Damaged item: Pizza');

        expect(service['friendJoins']).toHaveBeenCalledOnce();
        expect(service['friendAddsItem']).toHaveBeenCalledOnce();
        expect(service['approveRefund']).toHaveBeenNthCalledWith(1, REPORT_ID, 900);
        expect(service['approveRefund']).toHaveBeenNthCalledWith(2, REPORT_ID, 400);
    });

    it('refuse a refund that is not an amount, saying why', async () => {
        const { service, element, fixture } = await render();

        await type(fixture, 'Refund in ALL', 'none');
        await click(fixture, 'Approve the refund for Damaged item: Pizza');

        expect(service['approveRefund']).not.toHaveBeenCalled();
        const said = statusOf(element);

        expect(said).toBe('Enter a whole number of ALL above 0.');
    });

    it('say why a control was refused', async () => {
        const { service, element, fixture } = await render();
        service['startMembership']?.mockResolvedValueOnce(REFUSED);

        await click(fixture, 'Start a membership');

        const said = statusOf(element);

        expect(said).toBe(
            'Start a membership failed. The card was refused (payment.cardRefused).',
        );
    });

    it("have a friend change their line's quantity and remove it", async () => {
        const { service, fixture } = await render();

        await click(fixture, `Change the quantity of ${ANA_LINE}`);
        await type(fixture, `Quantity of ${ANA_LINE}`, '3');
        await click(fixture, `Change the quantity of ${ANA_LINE}`);
        await click(fixture, `Remove ${ANA_LINE}`);

        expect(service['friendChangesQuantity']).toHaveBeenNthCalledWith(1, ANA_LINE_KEY, 1);
        expect(service['friendChangesQuantity']).toHaveBeenNthCalledWith(2, ANA_LINE_KEY, 3);
        expect(service['friendRemovesLine']).toHaveBeenCalledWith(ANA_LINE_KEY);
    });

    it('refuse a quantity below 1, saying why', async () => {
        const { service, element, fixture } = await render();

        await type(fixture, `Quantity of ${ANA_LINE}`, '0');
        await click(fixture, `Change the quantity of ${ANA_LINE}`);

        const said = statusOf(element);
        expect(service['friendChangesQuantity']).not.toHaveBeenCalled();
        expect(said).toBe('Enter a whole number, 1 or more.');
    });

    it('say no friend has added an item when the group order has no friend lines', async () => {
        const empty = { hostId: 'host', members: GROUP_ORDER.members, lines: List() };
        const { element } = await render({ openGroupOrder: () => Promise.resolve(empty) });

        const text = element.textContent;

        expect(text).toContain('No friend has added an item.');
    });

    it('do nothing from a control whose fields are not valid, or that has nothing to act on', async () => {
        const nothing = {
            promoCodes: (): readonly Promotion[] => [],
            stampCards: (): readonly Promotion[] => [],
            warehouses: (): Promise<readonly IDemoWarehouse[]> => Promise.resolve([]),
        };
        const { service, fixture } = await render(nothing);
        await type(fixture, 'Line number', '0');
        await type(fixture, 'Goodwill amount in ALL', 'none');
        await type(fixture, 'Quantity', 'x');
        fixture.componentInstance.orderId.set(undefined);
        await settled(fixture);
        const controls = controlsOf(fixture);
        const notASelect = new Event('change');

        controls.chooseCode(notASelect);
        await controls.raiseSoldOut();
        await controls.grantGoodwill();
        await controls.addCodeToWallet();
        await controls.addStamp();
        await controls.setStock();
        await controls.emptyStock();
        await controls.delayDelivery();

        const guarded = [
            'raiseSoldOut',
            'grantGoodwill',
            'addCodeToWallet',
            'addStamp',
            'setWarehouseStock',
            'delayDelivery',
        ];
        const calls = guarded.flatMap((name) => service[name]?.mock.calls ?? []);
        expect(calls).toEqual([]);
    });
});
