import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    output,
    signal,
} from '@angular/core';

import type { IDemoPart, IDemoWarehouse } from '../../../application-core/demo/demo-feature-views';
import type { DemoOutcome } from '../../../application-core/demo/demo-outcome';
import type { SampleOrderKind } from '../../../application-core/demo/sample-order-kind';
import { SAMPLE_ORDER_KINDS } from '../../../application-core/demo/sample-order-kind';
import type { IMembershipSnapshot } from '../../../application-core/membership/membership-snapshot';
import { Clock } from '../../../application-core/system/time/clock';
import { DemoFeatureService } from '../../../application/demo/demo-feature-service';
import type { CreditGrant } from '../../../domain/credits/credit-grant';
import type { CreditGrantId } from '../../../domain/credits/credit-grant-id';
import type { GroupOrder } from '../../../domain/group-orders/group-order';
import type { CardRefund } from '../../../domain/payments/card-refund';
import type { RefundId } from '../../../domain/payments/refund-id';
import type { ProblemReport } from '../../../domain/problem-reports/problem-report';
import type { ProblemReportId } from '../../../domain/problem-reports/problem-report-id';
import type { PromotionId } from '../../../domain/promotions/promotion-id';
import type { MenuItemId } from '../../../domain/restaurants/menu-item-id';
import type { Review } from '../../../domain/restaurants/review';
import type { ReviewId } from '../../../domain/restaurants/review-id';
import type { WarehouseId } from '../../../domain/restaurants/warehouse-id';
import type { OrderId } from '../../../domain/system/ids/order-id';
import type { RestaurantId } from '../../../domain/system/ids/restaurant-id';
import type { Count } from '../../../domain/system/math/math';
import { Duration } from '../../../domain/system/time/duration';
import { toCount } from '../../../domain/system/math/math';
import { Button } from '../../system/components/button/button';
import { ButtonVariant } from '../../system/components/button/button-look';
import { Switch } from '../../system/components/switch/switch';
import { TextField } from '../../system/components/text-field/text-field';
import { TEXT } from '../../system/text/text';
import { outcomeMessage } from '../demo-view';
import type { IDemoChoice } from './demo-features-view';
import {
    amountFrom,
    countFrom,
    friendLineRows,
    grantRows,
    groupOrderLine,
    lineIndexFrom,
    membershipLine,
    partsLine,
    productChoices,
    promotionChoices,
    quantityFrom,
    refundRows,
    reportRows,
    reviewRows,
    stockQuantity,
    warehouseChoices,
} from './demo-features-view';

const WORDS = TEXT.demo.features;

/** How late the "late delivery" control makes a delivery. */
const LATE_MINUTES = 20;
const LATE_BY = Duration.ofMinutes(LATE_MINUTES);

const NO_REPLIES: ReadonlyMap<ReviewId, string> = new Map();
const NO_REFUNDS: ReadonlyMap<ProblemReportId, string> = new Map();
const NO_QUANTITIES: ReadonlyMap<string, string> = new Map();

/** What a select's change event carries: the chosen option's value. */
const valueOf = (event: Event): string =>
    event.target instanceof HTMLSelectElement ? event.target.value : '';

/**
 * The demo controls for the extended features (I02-E08-025, docs/design/modules/demo.md), on the
 * demo page: sample combined, scheduled and pickup orders; the chosen order's parts accepted or
 * declined, a late delivery, a sold-out item, collection, ID check and driver message; a refused
 * charge and the membership; credits; promo codes and stamps; the sample shops, warehouse stock
 * and reviews; a friend joining a group order, adding an item, and changing or removing their
 * lines; and Ubigo's review of a problem report. Each says what it did, or why it was refused,
 * through the page's one status line.
 */
@Component({
    selector: 'app-demo-features',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Switch, TextField],
    templateUrl: './demo-features.html',
    styleUrl: './demo-features.css',
})
export class DemoFeatures {
    private readonly demo = inject(DemoFeatureService);
    private readonly clock = inject(Clock);
    private readonly membership = signal<IMembershipSnapshot | undefined>(undefined);
    private readonly grants = signal<readonly CreditGrant[]>([]);
    private readonly cardRefunds = signal<readonly CardRefund[]>([]);
    private readonly warehouses = signal<readonly IDemoWarehouse[]>([]);
    private readonly reviews = signal<readonly Review[]>([]);
    private readonly groupOrder = signal<GroupOrder | undefined>(undefined);
    private readonly reports = signal<readonly ProblemReport[]>([]);
    private readonly parts = signal<readonly IDemoPart[]>([]);
    private readonly replies = signal<ReadonlyMap<ReviewId, string>>(NO_REPLIES);
    private readonly refunds = signal<ReadonlyMap<ProblemReportId, string>>(NO_REFUNDS);
    private readonly lineQuantities = signal<ReadonlyMap<string, string>>(NO_QUANTITIES);
    protected readonly text = WORDS;
    protected readonly secondary = ButtonVariant.Secondary;
    protected readonly outline = ButtonVariant.Outline;
    protected readonly isBusy = signal(false);
    protected readonly soldOutLine = signal('1');
    protected readonly driverText = signal<string>(WORDS.driverTextStart);
    protected readonly goodwillAmount = signal('300');
    protected readonly quantity = signal('0');
    protected readonly areShopsIncluded = signal(false);
    protected readonly codes: readonly IDemoChoice<PromotionId>[];
    protected readonly stampCards: readonly IDemoChoice<PromotionId>[];
    protected readonly products: readonly IDemoChoice<MenuItemId>[];
    protected readonly chosenCode = signal<PromotionId | undefined>(undefined);
    protected readonly chosenStampCard = signal<PromotionId | undefined>(undefined);
    protected readonly chosenProduct = signal<MenuItemId | undefined>(undefined);
    protected readonly chosenWarehouse = signal<WarehouseId | undefined>(undefined);
    protected readonly membershipLine = computed(() => {
        const snapshot = this.membership();
        return membershipLine(snapshot);
    });
    protected readonly refundRows = computed(() => {
        const refunds = this.cardRefunds();
        return refundRows(refunds);
    });
    protected readonly grantRows = computed(() => {
        const grants = this.grants();
        const now = this.clock.now();
        return grantRows(grants, now);
    });
    protected readonly warehouseChoices = computed(() => {
        const warehouses = this.warehouses();
        return warehouseChoices(warehouses);
    });
    protected readonly stockLine = computed(() => {
        const warehouses = this.warehouses();
        const warehouseId = this.chosenWarehouse();
        const productId = this.chosenProduct();
        const quantity = stockQuantity(warehouses, warehouseId, productId);
        return WORDS.stockOf(quantity);
    });
    protected readonly reviewRows = computed(() => {
        const reviews = this.reviews();
        return reviewRows(reviews);
    });
    protected readonly groupOrderLine = computed(() => {
        const groupOrder = this.groupOrder();
        return groupOrderLine(groupOrder);
    });
    protected readonly hasGroupOrder = computed(() => this.groupOrder() !== undefined);
    protected readonly friendLineRows = computed(() => {
        const groupOrder = this.groupOrder();
        return friendLineRows(groupOrder);
    });
    protected readonly reportRows = computed(() => {
        const reports = this.reports();
        return reportRows(reports);
    });
    protected readonly partRows = computed(() => this.parts());
    protected readonly sampleOrderKinds = SAMPLE_ORDER_KINDS;
    protected readonly partsLine = computed(() => {
        const parts = this.parts();
        return partsLine(parts);
    });
    protected readonly hasOrder = computed(() => this.orderId() !== undefined);
    protected readonly isAmountValid = computed(() => {
        const text = this.goodwillAmount();
        return amountFrom(text) !== undefined;
    });
    protected readonly isQuantityValid = computed(() => {
        const text = this.quantity();
        return countFrom(text) !== undefined;
    });
    protected readonly isLineValid = computed(() => {
        const text = this.soldOutLine();
        return lineIndexFrom(text) !== undefined;
    });
    /** The order chosen on the page, which the order controls act on. */
    readonly orderId = input<OrderId | undefined>(undefined);
    /** Changes when the page reads its orders again, as after signing in: the controls do too. */
    readonly revision = input(0);
    /** After a control changed an order, so the page lists the orders again. */
    readonly orderChanged = output();
    /** What a control did, or why it was refused, for the page's status line. */
    readonly said = output<string>();

    constructor() {
        const codes = this.demo.promoCodes();
        const stampCards = this.demo.stampCards();
        const products = this.demo.ubigoProducts();
        this.codes = promotionChoices(codes);
        this.stampCards = promotionChoices(stampCards);
        this.products = productChoices(products);
        this.chosenCode.set(this.codes[0]?.value);
        this.chosenStampCard.set(this.stampCards[0]?.value);
        this.chosenProduct.set(this.products[0]?.value);
        effect(() => {
            const orderId = this.orderId();
            void this.refreshParts(orderId);
        });
        effect(() => {
            this.revision();
            void this.refresh();
        });
    }

    /** Reads everything the controls show again. */
    protected async refresh(): Promise<void> {
        const [
            membership,
            grants,
            isIncluded,
            warehouses,
            reviews,
            groupOrder,
            reports,
            cardRefunds,
        ] = await Promise.all([
            this.demo.membership(),
            this.demo.creditGrants(),
            this.demo.areSampleShopsIncluded(),
            this.demo.warehouses(),
            this.demo.reviews(),
            this.demo.openGroupOrder(),
            this.demo.reportsToReview(),
            this.demo.refundsOnTheWay(),
        ]);
        this.membership.set(membership);
        this.grants.set(grants);
        this.areShopsIncluded.set(isIncluded);
        this.warehouses.set(warehouses);
        this.reviews.set(reviews);
        this.groupOrder.set(groupOrder);
        this.reports.set(reports);
        this.cardRefunds.set(cardRefunds);
        const firstWarehouse = warehouses[0]?.warehouse.id;
        this.chosenWarehouse.update((chosen) => chosen ?? firstWarehouse);
    }

    protected async placeSampleOrderOf(kind: SampleOrderKind): Promise<void> {
        const control = WORDS.placeSampleOrderOf[kind];
        await this.act(control, () => this.demo.placeSampleOrderOf(kind));
        this.orderChanged.emit();
    }

    protected async answerPart(restaurantId: RestaurantId, isAccepted: boolean): Promise<void> {
        const control = isAccepted ? WORDS.acceptPart : WORDS.declinePart;
        await this.actOnOrder(control, (orderId) =>
            this.demo.answerPart(orderId, restaurantId, isAccepted),
        );
    }

    protected async delayDelivery(): Promise<void> {
        await this.actOnOrder(WORDS.delayDelivery, (orderId) =>
            this.demo.delayDelivery(orderId, LATE_BY),
        );
    }

    protected async raiseSoldOut(): Promise<void> {
        const lineText = this.soldOutLine();
        const lineIndex = lineIndexFrom(lineText);
        if (lineIndex === undefined) {
            return;
        }
        await this.actOnOrder(WORDS.raiseSoldOut, (orderId) =>
            this.demo.raiseSoldOut(orderId, lineIndex),
        );
    }

    protected async markCollected(): Promise<void> {
        await this.actOnOrder(WORDS.markCollected, (orderId) => this.demo.markCollected(orderId));
    }

    protected async failIdCheck(): Promise<void> {
        await this.actOnOrder(WORDS.failIdCheck, (orderId) => this.demo.failIdCheck(orderId));
    }

    protected async sendDriverMessage(): Promise<void> {
        const text = this.driverText();
        await this.actOnOrder(WORDS.sendDriverMessage, (orderId) =>
            this.demo.sendDriverMessage(orderId, text),
        );
    }

    protected async refuseNextCharge(): Promise<void> {
        await this.act(WORDS.refuseNextCharge, () => this.demo.refuseNextCharge());
    }

    protected async arriveRefundNow(refundId: RefundId): Promise<void> {
        await this.act(WORDS.arriveRefund, () => this.demo.arriveRefundNow(refundId));
    }

    protected async startMembership(): Promise<void> {
        await this.act(WORDS.startMembership, () => this.demo.startMembership());
    }

    protected async renewMembershipNow(): Promise<void> {
        await this.act(WORDS.renewMembershipNow, () => this.demo.renewMembershipNow());
    }

    protected async endMembership(): Promise<void> {
        await this.act(WORDS.endMembership, () => this.demo.endMembership());
    }

    protected async expireGrant(grantId: CreditGrantId): Promise<void> {
        await this.act(WORDS.expireGrant, () => this.demo.expireCreditGrant(grantId));
    }

    protected async grantGoodwill(): Promise<void> {
        const amountText = this.goodwillAmount();
        const amount = amountFrom(amountText);
        if (amount === undefined) {
            return;
        }
        await this.act(WORDS.grantGoodwill, () => this.demo.grantGoodwill(amount));
    }

    protected chooseCode(event: Event): void {
        const chosen = this.codes.find((code) => code.value === valueOf(event));
        this.chosenCode.set(chosen?.value);
    }

    protected chooseStampCard(event: Event): void {
        const chosen = this.stampCards.find((card) => card.value === valueOf(event));
        this.chosenStampCard.set(chosen?.value);
    }

    protected async addCodeToWallet(): Promise<void> {
        const promotionId = this.chosenCode();
        if (promotionId === undefined) {
            return;
        }
        await this.act(WORDS.addCodeToWallet, () => this.demo.addCodeToWallet(promotionId));
    }

    protected async addStamp(): Promise<void> {
        const promotionId = this.chosenStampCard();
        if (promotionId === undefined) {
            return;
        }
        await this.act(WORDS.addStamp, () => this.demo.addStamp(promotionId));
    }

    protected async includeShops(): Promise<void> {
        const isIncluded = !this.areShopsIncluded();
        await this.act(WORDS.includeShops, () => this.demo.includeSampleShops(isIncluded));
    }

    protected chooseWarehouse(event: Event): void {
        const choices = this.warehouseChoices();
        const chosen = choices.find((choice) => choice.value === valueOf(event));
        this.chosenWarehouse.set(chosen?.value);
    }

    protected chooseProduct(event: Event): void {
        const chosen = this.products.find((product) => product.value === valueOf(event));
        this.chosenProduct.set(chosen?.value);
    }

    protected async setStock(): Promise<void> {
        const quantityText = this.quantity();
        const quantity = countFrom(quantityText);
        if (quantity !== undefined) {
            await this.setStockTo(quantity);
        }
    }

    protected async emptyStock(): Promise<void> {
        const none = toCount(0);
        await this.setStockTo(none);
    }

    protected replyTo(reviewId: ReviewId): string {
        return this.replies().get(reviewId) ?? '';
    }

    protected writeReply(reviewId: ReviewId, text: string): void {
        this.replies.update((replies) => new Map(replies).set(reviewId, text));
    }

    protected async reply(reviewId: ReviewId): Promise<void> {
        const text = this.replyTo(reviewId);
        await this.act(WORDS.reply, () => this.demo.replyToReview(reviewId, text));
    }

    protected async hide(reviewId: ReviewId): Promise<void> {
        await this.act(WORDS.hide, () => this.demo.hideReview(reviewId));
    }

    protected async friendJoins(): Promise<void> {
        await this.act(WORDS.friendJoins, () => this.demo.friendJoins());
    }

    protected async friendAddsItem(): Promise<void> {
        await this.act(WORDS.friendAddsItem, () => this.demo.friendAddsItem());
    }

    protected quantityOf(lineKey: string, quantity: number): string {
        return this.lineQuantities().get(lineKey) ?? String(quantity);
    }

    protected writeQuantity(lineKey: string, text: string): void {
        this.lineQuantities.update((quantities) => new Map(quantities).set(lineKey, text));
    }

    protected async friendChangesQuantity(lineKey: string, current: number): Promise<void> {
        const text = this.quantityOf(lineKey, current);
        const quantity = quantityFrom(text);
        if (quantity === undefined) {
            this.said.emit(WORDS.lineQuantityInvalid);
            return;
        }
        await this.act(WORDS.friendChangesQuantity, () =>
            this.demo.friendChangesQuantity(lineKey, quantity),
        );
        this.lineQuantities.set(NO_QUANTITIES);
    }

    protected async friendRemovesLine(lineKey: string): Promise<void> {
        await this.act(WORDS.friendRemovesLine, () => this.demo.friendRemovesLine(lineKey));
    }

    protected refundFor(reportId: ProblemReportId, fullRefund: number): string {
        return this.refunds().get(reportId) ?? String(fullRefund);
    }

    protected writeRefund(reportId: ProblemReportId, text: string): void {
        this.refunds.update((refunds) => new Map(refunds).set(reportId, text));
    }

    protected async approveRefund(reportId: ProblemReportId, fullRefund: number): Promise<void> {
        const text = this.refundFor(reportId, fullRefund);
        const amount = amountFrom(text);
        if (amount === undefined) {
            this.said.emit(WORDS.amountInvalid);
            return;
        }
        await this.act(WORDS.approveRefund, () => this.demo.approveRefund(reportId, amount));
    }

    private async setStockTo(quantity: Count): Promise<void> {
        const warehouseId = this.chosenWarehouse();
        const productId = this.chosenProduct();
        if (warehouseId === undefined || productId === undefined) {
            return;
        }
        await this.act(WORDS.setStock, () =>
            this.demo.setWarehouseStock(warehouseId, productId, quantity),
        );
    }

    private async refreshParts(orderId: OrderId | undefined): Promise<void> {
        const parts = orderId === undefined ? [] : await this.demo.parts(orderId);
        this.parts.set(parts);
    }

    private async actOnOrder(
        control: string,
        action: (orderId: OrderId) => Promise<DemoOutcome>,
    ): Promise<void> {
        const orderId = this.orderId();
        if (orderId === undefined) {
            return;
        }
        await this.act(control, () => action(orderId));
        this.orderChanged.emit();
    }

    /** Runs a control with the controls disabled, says how it went, and reads everything again. */
    private async act(control: string, action: () => Promise<DemoOutcome>): Promise<void> {
        this.isBusy.set(true);
        try {
            const outcome = await action();
            const message = outcomeMessage(control, outcome);
            this.said.emit(message);
            await this.refresh();
        } finally {
            this.isBusy.set(false);
        }
    }
}
