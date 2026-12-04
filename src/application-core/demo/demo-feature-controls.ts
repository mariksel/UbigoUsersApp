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
import type { IMembershipSnapshot } from '../membership/membership-snapshot';
import type { IDemoPart, IDemoWarehouse } from './demo-feature-views';
import type { DemoOutcome } from './demo-outcome';
import type { SampleOrderKind } from './sample-order-kind';

/**
 * The developer controls for the extended features (I02-E08-025, docs/design/modules/demo.md):
 * they put each new fake into the states the screens show, without waiting for the simulated
 * world. Each acts for the signed-in customer, and none uses up the "fail the next call" switch,
 * which stays for the screens. The fake is `FakeDemoFeatureControls`.
 */
export abstract class DemoFeatureControls {
    /** Places a sample combined, scheduled or pickup order for the signed-in customer. */
    abstract placeSampleOrderOf(kind: SampleOrderKind): Promise<DemoOutcome>;

    /** A restaurant accepts or declines its part of a combined delivery now (FND-55). */
    abstract answerPart(
        orderId: OrderId,
        restaurantId: RestaurantId,
        isAccepted: boolean,
    ): Promise<DemoOutcome>;

    /** An order's delivery runs late by a while. */
    abstract delayDelivery(orderId: OrderId, by: Duration): Promise<DemoOutcome>;

    /** The restaurant finds an order's line sold out and suggests a substitute (FND-77). */
    abstract raiseSoldOut(orderId: OrderId, lineIndex: Count): Promise<DemoOutcome>;

    /** The restaurant marks a pickup order collected, which ends it (FND-100). */
    abstract markCollected(orderId: OrderId): Promise<DemoOutcome>;

    /** The customer shows no ID at handover, so the 18+ items stay with the driver (FND-87). */
    abstract failIdCheck(orderId: OrderId): Promise<DemoOutcome>;

    /** An order's parts, one for each restaurant, in the order placed. */
    abstract parts(orderId: OrderId): Promise<readonly IDemoPart[]>;

    /** The order's driver writes any text in its chat now (FND-90, U206). */
    abstract sendDriverMessage(orderId: OrderId, text: string): Promise<DemoOutcome>;

    /** The next card charge is refused, whatever it pays for. */
    abstract refuseNextCharge(): Promise<DemoOutcome>;

    /** The signed-in customer's membership now, or undefined for none. */
    abstract membership(): Promise<IMembershipSnapshot | undefined>;

    /** Starts a membership on the customer's first saved card, as joining does (FND-78). */
    abstract startMembership(): Promise<DemoOutcome>;

    /** Ends the membership now, benefits and all. */
    abstract endMembership(): Promise<DemoOutcome>;

    /** Ends the trial or the month in progress now, so the next month is charged at once. */
    abstract renewMembershipNow(): Promise<DemoOutcome>;

    /** The signed-in customer's refunds to a card still on their way, the oldest first (U216). */
    abstract refundsOnTheWay(): Promise<readonly CardRefund[]>;

    /** A refund to a card arrives now, without waiting its 5 days (U216). */
    abstract arriveRefundNow(refundId: RefundId): Promise<DemoOutcome>;

    /** The signed-in customer's credit grants. */
    abstract creditGrants(): Promise<readonly CreditGrant[]>;

    /** A credit grant expires now. */
    abstract expireCreditGrant(grantId: CreditGrantId): Promise<DemoOutcome>;

    /** Ubigo grants the signed-in customer goodwill credits (FND-66). */
    abstract grantGoodwill(amount: Money): Promise<DemoOutcome>;

    /** The sample promo codes. */
    abstract promoCodes(): readonly Promotion[];

    /** The sample stamp cards. */
    abstract stampCards(): readonly Promotion[];

    /** Ubigo adds a promo code to the signed-in customer's wallet (FND-100). */
    abstract addCodeToWallet(promotionId: PromotionId): Promise<DemoOutcome>;

    /** A stamp on the signed-in customer's stamp card, as a delivered order adds (FND-100). */
    abstract addStamp(promotionId: PromotionId): Promise<DemoOutcome>;

    /** Whether discovery and search list the sample shops. */
    abstract areSampleShopsIncluded(): Promise<boolean>;

    /** Lists the sample shops, or leaves them out. */
    abstract includeSampleShops(isIncluded: boolean): Promise<DemoOutcome>;

    /** Ubigo's products. */
    abstract ubigoProducts(): readonly MenuItem[];

    /** Ubigo's warehouses, each with its stock now. */
    abstract warehouses(): Promise<readonly IDemoWarehouse[]>;

    /** Sets how many of a Ubigo product a warehouse has (FND-97). */
    abstract setWarehouseStock(
        warehouseId: WarehouseId,
        productId: MenuItemId,
        quantity: Count,
    ): Promise<DemoOutcome>;

    /** Every public review still served, the newest first. */
    abstract reviews(): Promise<readonly Review[]>;

    /** The restaurant replies to a review (FND-85). */
    abstract replyToReview(reviewId: ReviewId, text: string): Promise<DemoOutcome>;

    /** Ubigo hides a review. */
    abstract hideReview(reviewId: ReviewId): Promise<DemoOutcome>;

    /** The signed-in customer's open group order as its host, or undefined for none. */
    abstract openGroupOrder(): Promise<GroupOrder | undefined>;

    /** A sample friend joins the open group order by its link (FND-75). */
    abstract friendJoins(): Promise<DemoOutcome>;

    /** A sample friend who joined adds an item to the open group order. */
    abstract friendAddsItem(): Promise<DemoOutcome>;

    /** A sample friend changes the quantity of their line, by its `groupLineKey`, from 1. */
    abstract friendChangesQuantity(lineKey: string, quantity: Count): Promise<DemoOutcome>;

    /** A sample friend removes their line, by its `groupLineKey`. */
    abstract friendRemovesLine(lineKey: string): Promise<DemoOutcome>;

    /** The signed-in customer's problem reports that wait for Ubigo's review. */
    abstract reportsToReview(): Promise<readonly ProblemReport[]>;

    /** Ubigo approves a full or partial refund for a report (FND-82, FND-100). */
    abstract approveRefund(reportId: ProblemReportId, amount: Money): Promise<DemoOutcome>;
}
