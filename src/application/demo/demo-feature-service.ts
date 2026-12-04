import type { DemoFeatureControls } from '../../application-core/demo/demo-feature-controls';
import type { CreditGrant } from '../../domain/credits/credit-grant';
import type { CardRefund } from '../../domain/payments/card-refund';
import type { RefundId } from '../../domain/payments/refund-id';
import type { CreditGrantId } from '../../domain/credits/credit-grant-id';
import type { GroupOrder } from '../../domain/group-orders/group-order';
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
import type { IMembershipSnapshot } from '../../application-core/membership/membership-snapshot';
import type { IDemoPart, IDemoWarehouse } from '../../application-core/demo/demo-feature-views';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { SampleOrderKind } from '../../application-core/demo/sample-order-kind';

/**
 * The use cases of the controls for the extended features (I02-E08-025,
 * docs/design/modules/demo.md): each control, on the DemoFeatureControls port. The demo page
 * calls it; it exists only while the fakes are bound.
 */
export class DemoFeatureService {
    constructor(private readonly controls: DemoFeatureControls) {}

    /** Places a sample combined, scheduled or pickup order for the signed-in customer. */
    placeSampleOrderOf(kind: SampleOrderKind): Promise<DemoOutcome> {
        return this.controls.placeSampleOrderOf(kind);
    }

    /** A restaurant accepts or declines its part of a combined delivery now (FND-55). */
    answerPart(
        orderId: OrderId,
        restaurantId: RestaurantId,
        isAccepted: boolean,
    ): Promise<DemoOutcome> {
        return this.controls.answerPart(orderId, restaurantId, isAccepted);
    }

    /** An order's delivery runs late by a while. */
    delayDelivery(orderId: OrderId, by: Duration): Promise<DemoOutcome> {
        return this.controls.delayDelivery(orderId, by);
    }

    /** The restaurant finds an order's line sold out and suggests a substitute (FND-77). */
    raiseSoldOut(orderId: OrderId, lineIndex: Count): Promise<DemoOutcome> {
        return this.controls.raiseSoldOut(orderId, lineIndex);
    }

    /** The restaurant marks a pickup order collected, which ends it (FND-100). */
    markCollected(orderId: OrderId): Promise<DemoOutcome> {
        return this.controls.markCollected(orderId);
    }

    /** The customer shows no ID at handover, so the 18+ items stay with the driver (FND-87). */
    failIdCheck(orderId: OrderId): Promise<DemoOutcome> {
        return this.controls.failIdCheck(orderId);
    }

    /** An order's parts, one for each restaurant, in the order placed. */
    parts(orderId: OrderId): Promise<readonly IDemoPart[]> {
        return this.controls.parts(orderId);
    }

    /** The order's driver writes any text in its chat now (FND-90, U206). */
    sendDriverMessage(orderId: OrderId, text: string): Promise<DemoOutcome> {
        return this.controls.sendDriverMessage(orderId, text);
    }

    /** The next card charge is refused, whatever it pays for. */
    refuseNextCharge(): Promise<DemoOutcome> {
        return this.controls.refuseNextCharge();
    }

    /** The signed-in customer's membership now, or undefined for none. */
    membership(): Promise<IMembershipSnapshot | undefined> {
        return this.controls.membership();
    }

    /** Starts a membership on the customer's first saved card, as joining does (FND-78). */
    startMembership(): Promise<DemoOutcome> {
        return this.controls.startMembership();
    }

    /** Ends the membership now, benefits and all. */
    endMembership(): Promise<DemoOutcome> {
        return this.controls.endMembership();
    }

    /** Ends the trial or the month in progress now, so the next month is charged at once. */
    renewMembershipNow(): Promise<DemoOutcome> {
        return this.controls.renewMembershipNow();
    }

    /** The signed-in customer's refunds to a card still on their way, the oldest first (U216). */
    refundsOnTheWay(): Promise<readonly CardRefund[]> {
        return this.controls.refundsOnTheWay();
    }

    /** A refund to a card arrives now, without waiting its 5 days (U216). */
    arriveRefundNow(refundId: RefundId): Promise<DemoOutcome> {
        return this.controls.arriveRefundNow(refundId);
    }

    /** The signed-in customer's credit grants. */
    creditGrants(): Promise<readonly CreditGrant[]> {
        return this.controls.creditGrants();
    }

    /** A credit grant expires now. */
    expireCreditGrant(grantId: CreditGrantId): Promise<DemoOutcome> {
        return this.controls.expireCreditGrant(grantId);
    }

    /** Ubigo grants the signed-in customer goodwill credits (FND-66). */
    grantGoodwill(amount: Money): Promise<DemoOutcome> {
        return this.controls.grantGoodwill(amount);
    }

    /** The sample promo codes. */
    promoCodes(): readonly Promotion[] {
        return this.controls.promoCodes();
    }

    /** The sample stamp cards. */
    stampCards(): readonly Promotion[] {
        return this.controls.stampCards();
    }

    /** Ubigo adds a promo code to the signed-in customer's wallet (FND-100). */
    addCodeToWallet(promotionId: PromotionId): Promise<DemoOutcome> {
        return this.controls.addCodeToWallet(promotionId);
    }

    /** A stamp on the signed-in customer's stamp card, as a delivered order adds (FND-100). */
    addStamp(promotionId: PromotionId): Promise<DemoOutcome> {
        return this.controls.addStamp(promotionId);
    }

    /** Whether discovery and search list the sample shops. */
    areSampleShopsIncluded(): Promise<boolean> {
        return this.controls.areSampleShopsIncluded();
    }

    /** Lists the sample shops, or leaves them out. */
    includeSampleShops(isIncluded: boolean): Promise<DemoOutcome> {
        return this.controls.includeSampleShops(isIncluded);
    }

    /** Ubigo's products. */
    ubigoProducts(): readonly MenuItem[] {
        return this.controls.ubigoProducts();
    }

    /** Ubigo's warehouses, each with its stock now. */
    warehouses(): Promise<readonly IDemoWarehouse[]> {
        return this.controls.warehouses();
    }

    /** Sets how many of a Ubigo product a warehouse has (FND-97). */
    setWarehouseStock(
        warehouseId: WarehouseId,
        productId: MenuItemId,
        quantity: Count,
    ): Promise<DemoOutcome> {
        return this.controls.setWarehouseStock(warehouseId, productId, quantity);
    }

    /** Every public review still served, the newest first. */
    reviews(): Promise<readonly Review[]> {
        return this.controls.reviews();
    }

    /** The restaurant replies to a review (FND-85). */
    replyToReview(reviewId: ReviewId, text: string): Promise<DemoOutcome> {
        return this.controls.replyToReview(reviewId, text);
    }

    /** Ubigo hides a review. */
    hideReview(reviewId: ReviewId): Promise<DemoOutcome> {
        return this.controls.hideReview(reviewId);
    }

    /** The signed-in customer's open group order as its host, or undefined for none. */
    openGroupOrder(): Promise<GroupOrder | undefined> {
        return this.controls.openGroupOrder();
    }

    /** A sample friend joins the open group order by its link (FND-75). */
    friendJoins(): Promise<DemoOutcome> {
        return this.controls.friendJoins();
    }

    /** A sample friend who joined adds an item to the open group order. */
    friendAddsItem(): Promise<DemoOutcome> {
        return this.controls.friendAddsItem();
    }

    /** A sample friend changes the quantity of their line, by its `groupLineKey`, from 1. */
    friendChangesQuantity(lineKey: string, quantity: Count): Promise<DemoOutcome> {
        return this.controls.friendChangesQuantity(lineKey, quantity);
    }

    /** A sample friend removes their line, by its `groupLineKey`. */
    friendRemovesLine(lineKey: string): Promise<DemoOutcome> {
        return this.controls.friendRemovesLine(lineKey);
    }

    /** The signed-in customer's problem reports that wait for Ubigo's review. */
    reportsToReview(): Promise<readonly ProblemReport[]> {
        return this.controls.reportsToReview();
    }

    /** Ubigo approves a full or partial refund for a report (FND-82, FND-100). */
    approveRefund(reportId: ProblemReportId, amount: Money): Promise<DemoOutcome> {
        return this.controls.approveRefund(reportId, amount);
    }
}
