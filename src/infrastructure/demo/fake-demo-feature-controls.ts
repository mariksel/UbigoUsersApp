import { DemoFeatureControls } from '../../application-core/demo/demo-feature-controls';
import type { IDemoPart, IDemoWarehouse } from '../../application-core/demo/demo-feature-views';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { SampleOrderKind } from '../../application-core/demo/sample-order-kind';
import type { IMembershipSnapshot } from '../../application-core/membership/membership-snapshot';
import type { CreditGrant } from '../../domain/credits/credit-grant';
import type { CreditGrantId } from '../../domain/credits/credit-grant-id';
import type { GroupOrder } from '../../domain/group-orders/group-order';
import type { CardRefund } from '../../domain/payments/card-refund';
import type { RefundId } from '../../domain/payments/refund-id';
import type { ProblemReport } from '../../domain/problem-reports/problem-report';
import type { ProblemReportId } from '../../domain/problem-reports/problem-report-id';
import type { Promotion } from '../../domain/promotions/promotion';
import type { PromotionId } from '../../domain/promotions/promotion-id';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import type { Review } from '../../domain/restaurants/review';
import type { ReviewId } from '../../domain/restaurants/review-id';
import type { WarehouseId } from '../../domain/restaurants/warehouse-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Count } from '../../domain/system/math/math';
import type { Money } from '../../domain/system/money/numbers';
import type { Duration } from '../../domain/system/time/duration';
import type { DriverChatDemoHooks } from './driver-chat-demo-hooks';
import type { GroupOrdersDemoHooks } from './group-orders-demo-hooks';
import type { MoneyDemoHooks } from './money-demo-hooks';
import type { OrderExtrasDemoHooks } from './order-extras-demo-hooks';
import type { ProblemReportsDemoHooks } from './problem-reports-demo-hooks';
import type { PromotionsDemoHooks } from './promotions-demo-hooks';
import type { RestaurantsDemoHooks } from './restaurants-demo-hooks';
import type { SampleOrdersDemoHooks } from './sample-orders-demo-hooks';

/** Each module's demo hooks, which the controls for the extended features act through. */
export interface IDemoFeatureParts {
    /** Orders: sold out, collected, the ID check, the parts. */
    readonly orders: Pick<
        OrderExtrasDemoHooks,
        'raiseSoldOut' | 'markCollected' | 'failIdCheck' | 'parts'
    >;
    /** Orders: sample orders, a part's answer, a late delivery. */
    readonly sampleOrders: Pick<
        SampleOrdersDemoHooks,
        'placeSampleOrder' | 'answerPart' | 'delayDelivery'
    >;
    /** Support: the driver writes. */
    readonly driverChat: Pick<DriverChatDemoHooks, 'sendDriverMessage'>;
    /** Payments, Credits and Membership. */
    readonly money: Pick<
        MoneyDemoHooks,
        | 'refuseNextCharge'
        | 'membership'
        | 'startMembership'
        | 'endMembership'
        | 'renewMembershipNow'
        | 'refundsOnTheWay'
        | 'arriveRefundNow'
        | 'creditGrants'
        | 'expireCreditGrant'
    >;
    /** Promotions: codes and stamps. */
    readonly promotions: Pick<
        PromotionsDemoHooks,
        'promoCodes' | 'stampCards' | 'addCodeToWallet' | 'addStamp'
    >;
    /** Restaurants: the sample shops, the warehouses and the reviews. */
    readonly restaurants: Pick<
        RestaurantsDemoHooks,
        | 'areSampleShopsIncluded'
        | 'includeSampleShops'
        | 'ubigoProducts'
        | 'warehouses'
        | 'setWarehouseStock'
        | 'reviews'
        | 'replyToReview'
        | 'hideReview'
    >;
    /** Group Orders: a friend joins, adds, changes a quantity and removes a line. */
    readonly groupOrders: Pick<
        GroupOrdersDemoHooks,
        | 'openGroupOrder'
        | 'friendJoins'
        | 'friendAddsItem'
        | 'friendChangesQuantity'
        | 'friendRemovesLine'
    >;
    /** Problem Reports: Ubigo's review, and goodwill. */
    readonly problemReports: Pick<
        ProblemReportsDemoHooks,
        'reportsToReview' | 'approveRefund' | 'grantGoodwill'
    >;
}

/**
 * The controls for the extended features on the fakes (I02-E08-025): each through the demo hooks
 * of the module it acts on.
 */
export class FakeDemoFeatureControls extends DemoFeatureControls {
    constructor(private readonly hooks: IDemoFeatureParts) {
        super();
    }

    placeSampleOrderOf(kind: SampleOrderKind): Promise<DemoOutcome> {
        return this.hooks.sampleOrders.placeSampleOrder(kind);
    }

    answerPart(
        orderId: OrderId,
        restaurantId: RestaurantId,
        isAccepted: boolean,
    ): Promise<DemoOutcome> {
        return this.hooks.sampleOrders.answerPart(orderId, restaurantId, isAccepted);
    }

    delayDelivery(orderId: OrderId, by: Duration): Promise<DemoOutcome> {
        return this.hooks.sampleOrders.delayDelivery(orderId, by);
    }

    raiseSoldOut(orderId: OrderId, lineIndex: Count): Promise<DemoOutcome> {
        return this.hooks.orders.raiseSoldOut(orderId, lineIndex);
    }

    markCollected(orderId: OrderId): Promise<DemoOutcome> {
        return this.hooks.orders.markCollected(orderId);
    }

    failIdCheck(orderId: OrderId): Promise<DemoOutcome> {
        return this.hooks.orders.failIdCheck(orderId);
    }

    parts(orderId: OrderId): Promise<readonly IDemoPart[]> {
        return this.hooks.orders.parts(orderId);
    }

    sendDriverMessage(orderId: OrderId, text: string): Promise<DemoOutcome> {
        return this.hooks.driverChat.sendDriverMessage(orderId, text);
    }

    refuseNextCharge(): Promise<DemoOutcome> {
        return this.hooks.money.refuseNextCharge();
    }

    membership(): Promise<IMembershipSnapshot | undefined> {
        return this.hooks.money.membership();
    }

    startMembership(): Promise<DemoOutcome> {
        return this.hooks.money.startMembership();
    }

    endMembership(): Promise<DemoOutcome> {
        return this.hooks.money.endMembership();
    }

    renewMembershipNow(): Promise<DemoOutcome> {
        return this.hooks.money.renewMembershipNow();
    }

    refundsOnTheWay(): Promise<readonly CardRefund[]> {
        return this.hooks.money.refundsOnTheWay();
    }

    arriveRefundNow(refundId: RefundId): Promise<DemoOutcome> {
        return this.hooks.money.arriveRefundNow(refundId);
    }

    creditGrants(): Promise<readonly CreditGrant[]> {
        return this.hooks.money.creditGrants();
    }

    expireCreditGrant(grantId: CreditGrantId): Promise<DemoOutcome> {
        return this.hooks.money.expireCreditGrant(grantId);
    }

    grantGoodwill(amount: Money): Promise<DemoOutcome> {
        return this.hooks.problemReports.grantGoodwill(amount);
    }

    promoCodes(): readonly Promotion[] {
        return this.hooks.promotions.promoCodes();
    }

    stampCards(): readonly Promotion[] {
        return this.hooks.promotions.stampCards();
    }

    addCodeToWallet(promotionId: PromotionId): Promise<DemoOutcome> {
        return this.hooks.promotions.addCodeToWallet(promotionId);
    }

    addStamp(promotionId: PromotionId): Promise<DemoOutcome> {
        return this.hooks.promotions.addStamp(promotionId);
    }

    areSampleShopsIncluded(): Promise<boolean> {
        return this.hooks.restaurants.areSampleShopsIncluded();
    }

    includeSampleShops(isIncluded: boolean): Promise<DemoOutcome> {
        return this.hooks.restaurants.includeSampleShops(isIncluded);
    }

    ubigoProducts(): readonly MenuItem[] {
        return this.hooks.restaurants.ubigoProducts();
    }

    warehouses(): Promise<readonly IDemoWarehouse[]> {
        return this.hooks.restaurants.warehouses();
    }

    setWarehouseStock(
        warehouseId: WarehouseId,
        productId: MenuItemId,
        quantity: Count,
    ): Promise<DemoOutcome> {
        return this.hooks.restaurants.setWarehouseStock(warehouseId, productId, quantity);
    }

    reviews(): Promise<readonly Review[]> {
        return this.hooks.restaurants.reviews();
    }

    replyToReview(reviewId: ReviewId, text: string): Promise<DemoOutcome> {
        return this.hooks.restaurants.replyToReview(reviewId, text);
    }

    hideReview(reviewId: ReviewId): Promise<DemoOutcome> {
        return this.hooks.restaurants.hideReview(reviewId);
    }

    openGroupOrder(): Promise<GroupOrder | undefined> {
        return this.hooks.groupOrders.openGroupOrder();
    }

    friendJoins(): Promise<DemoOutcome> {
        return this.hooks.groupOrders.friendJoins();
    }

    friendAddsItem(): Promise<DemoOutcome> {
        return this.hooks.groupOrders.friendAddsItem();
    }

    friendChangesQuantity(lineKey: string, quantity: Count): Promise<DemoOutcome> {
        return this.hooks.groupOrders.friendChangesQuantity(lineKey, quantity);
    }

    friendRemovesLine(lineKey: string): Promise<DemoOutcome> {
        return this.hooks.groupOrders.friendRemovesLine(lineKey);
    }

    reportsToReview(): Promise<readonly ProblemReport[]> {
        return this.hooks.problemReports.reportsToReview();
    }

    approveRefund(reportId: ProblemReportId, amount: Money): Promise<DemoOutcome> {
        return this.hooks.problemReports.approveRefund(reportId, amount);
    }
}
