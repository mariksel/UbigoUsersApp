import type { IDemoPart, IDemoWarehouse } from '../../../application-core/demo/demo-feature-views';
import type { IMembershipSnapshot } from '../../../application-core/membership/membership-snapshot';
import type { CreditGrant } from '../../../domain/credits/credit-grant';
import type { CreditGrantId } from '../../../domain/credits/credit-grant-id';
import type { GroupOrder } from '../../../domain/group-orders/group-order';
import type { CardRefund } from '../../../domain/payments/card-refund';
import type { RefundId } from '../../../domain/payments/refund-id';
import { groupLineKey } from '../../../domain/group-orders/group-order';
import type { ProblemReport } from '../../../domain/problem-reports/problem-report';
import type { ProblemReportId } from '../../../domain/problem-reports/problem-report-id';
import type { Promotion } from '../../../domain/promotions/promotion';
import type { PromotionId } from '../../../domain/promotions/promotion-id';
import type { MenuItem } from '../../../domain/restaurants/menu-item';
import type { MenuItemId } from '../../../domain/restaurants/menu-item-id';
import type { Review } from '../../../domain/restaurants/review';
import type { ReviewId } from '../../../domain/restaurants/review-id';
import type { WarehouseId } from '../../../domain/restaurants/warehouse-id';
import type { Count } from '../../../domain/system/math/math';
import { toCount } from '../../../domain/system/math/math';
import type { Money } from '../../../domain/system/money/numbers';
import { toMoney } from '../../../domain/system/money/numbers';
import type { Instant } from '../../../domain/system/time/instant';
import { dateText } from '../../orders/order-format';
import { formatLek } from '../../system/text/format';
import { TEXT } from '../../system/text/text';

const WORDS = TEXT.demo.features;

/** A whole number written in a field, or undefined when the field holds none. */
const WHOLE_NUMBER = /^\d{1,7}$/u;

/** One of a list's entries as the page offers it to choose: its value and its label. */
export interface IDemoChoice<TValue extends string> {
    /** What choosing it picks. */
    readonly value: TValue;
    /** What the page shows. */
    readonly label: string;
}

/** A credit grant as the page lists it. */
export interface IGrantRow {
    /** The grant. */
    readonly id: CreditGrantId;
    /** `Cashback · 120 ALL left · expires 9 Dec, 10:00`. */
    readonly label: string;
}

/** A refund to a card on its way, as the page lists it. */
export interface IRefundRow {
    /** The refund. */
    readonly id: RefundId;
    /** `Refund of 750 ALL to the card, made 4 Dec, 12:00, on its way`. */
    readonly label: string;
}

/** A public review as the page lists it. */
export interface IReviewRow {
    /** The review. */
    readonly id: ReviewId;
    /** `4★ · Ana D. · Great pizza.` */
    readonly label: string;
    /** The restaurant's reply, as `Reply: …`, or empty for none. */
    readonly replyLine: string;
}

/** A friend's line of the open group order, which the friend controls act on. */
export interface IFriendLineRow {
    /** The line's `groupLineKey`. */
    readonly key: string;
    /** `Ana: Caesar salad × 1`. */
    readonly label: string;
    /** How many, as the quantity field starts. */
    readonly quantity: Count;
}

/** A problem report waiting for review, as the page lists it. */
export interface IReportRow {
    /** The report. */
    readonly id: ProblemReportId;
    /** `Damaged item: Pepperoni`. */
    readonly label: string;
    /** What its items cost, offered as the full refund. */
    readonly fullRefund: Money;
}

/** The membership's line: its state, and until when, or that there is none. */
export function membershipLine(snapshot: IMembershipSnapshot | undefined): string {
    if (snapshot === undefined) {
        return WORDS.noMembership;
    }
    const state = WORDS.membershipStates[snapshot.state];
    const until = snapshot.benefitsEndAt ?? snapshot.renewsAt;
    const untilText = until === null ? '' : dateText(until);
    return WORDS.membership(state, untilText);
}

/** The grants that still hold credits at a moment, each with its line. */
export function grantRows(grants: readonly CreditGrant[], now: Instant): readonly IGrantRow[] {
    return grants
        .filter((grant) => grant.availableAt(now) > 0)
        .map((grant) => {
            const source = WORDS.creditSources[grant.source];
            const available = grant.availableAt(now);
            const remaining = formatLek(available);
            const expires = dateText(grant.expiresAt);
            return { id: grant.id, label: WORDS.grant(source, remaining, expires) };
        });
}

/** The refunds to a card on their way, each with its line. */
export function refundRows(refunds: readonly CardRefund[]): readonly IRefundRow[] {
    return refunds.map((refund) => {
        const amount = formatLek(refund.amount);
        const refunded = dateText(refund.refundedAt);
        return { id: refund.id, label: WORDS.refund(amount, refunded) };
    });
}

/** Promotions offered by their codes, or by their titles when they have none. */
export function promotionChoices(
    promotions: readonly Promotion[],
): readonly IDemoChoice<PromotionId>[] {
    return promotions.map((promotion) => ({
        value: promotion.id,
        label:
            promotion.code === null
                ? promotion.title
                : `${promotion.code.text} · ${promotion.title}`,
    }));
}

/** The warehouses offered by name and area. */
export function warehouseChoices(
    warehouses: readonly IDemoWarehouse[],
): readonly IDemoChoice<WarehouseId>[] {
    return warehouses.map(({ warehouse }) => ({
        value: warehouse.id,
        label: `${warehouse.name} · ${warehouse.area}`,
    }));
}

/** Ubigo's products offered by name. */
export function productChoices(products: readonly MenuItem[]): readonly IDemoChoice<MenuItemId>[] {
    return products.map((product) => ({ value: product.id, label: product.name }));
}

/** How many of a product a warehouse has now, or none when the backend holds no stock for it. */
export function stockQuantity(
    warehouses: readonly IDemoWarehouse[],
    warehouseId: WarehouseId | undefined,
    productId: MenuItemId | undefined,
): number {
    const listed = warehouses.find(({ warehouse }) => warehouse.id === warehouseId);
    if (listed?.stock === null || listed === undefined || productId === undefined) {
        return 0;
    }
    return listed.stock.quantityOf(productId);
}

/** The reviews, each with its line and its reply's. */
export function reviewRows(reviews: readonly Review[]): readonly IReviewRow[] {
    return reviews.map((review) => {
        const reviewer =
            review.reviewer === null
                ? WORDS.unnamedReviewer
                : `${review.reviewer.firstName} ${review.reviewer.lastInitial}.`;
        const label = WORDS.review(review.stars, reviewer, review.comment);
        const replyLine = review.reply === null ? '' : WORDS.reviewReply(review.reply.text);
        return { id: review.id, label, replyLine };
    });
}

/** The reports waiting for review, each with its line and its items' cost. */
export function reportRows(reports: readonly ProblemReport[]): readonly IReportRow[] {
    return reports.map((report) => {
        const kind = WORDS.problemKinds[report.kind];
        const items = report.items.map((item) => item.name).join(', ');
        const cost = report.items.reduce((sum, item) => sum + item.price, 0);
        const fullRefund = toMoney(cost);
        return { id: report.id, label: WORDS.report(kind, items), fullRefund };
    });
}

/** The open group order's lines added by friends, not its host, in the order they were added. */
export function friendLineRows(groupOrder: GroupOrder | undefined): readonly IFriendLineRow[] {
    if (groupOrder === undefined) {
        return [];
    }
    const friendLines = groupOrder.lines.filter((line) => line.memberId !== groupOrder.hostId);
    return friendLines.toArray().map((groupLine) => {
        const member = groupOrder.members.find((each) => each.customerId === groupLine.memberId);
        const name = member?.name?.firstName ?? WORDS.aFriend;
        const { line } = groupLine;
        const key = groupLineKey(groupLine);
        return {
            key,
            label: WORDS.friendLine(name, line.name, line.quantity),
            quantity: line.quantity,
        };
    });
}

/** The open group order's line, or that there is none. */
export function groupOrderLine(groupOrder: GroupOrder | undefined): string {
    if (groupOrder === undefined) {
        return WORDS.noGroupOrder;
    }
    return WORDS.groupOrder(groupOrder.members.size, groupOrder.lines.size);
}

/** An order's parts' line: their restaurants, in order, or that it has none. */
export function partsLine(parts: readonly IDemoPart[]): string {
    if (parts.length === 0) {
        return WORDS.noParts;
    }
    const names = parts.map((part) => part.restaurantName).join(', ');
    return WORDS.parts(names);
}

/** A whole number of ALL above 0 from a field, or undefined when it holds none. */
export function amountFrom(text: string): Money | undefined {
    const trimmed = text.trim();
    if (!WHOLE_NUMBER.test(trimmed)) {
        return undefined;
    }
    const amount = Number(trimmed);
    return amount > 0 ? toMoney(amount) : undefined;
}

/** A whole number, 0 or more, from a field, or undefined when it holds none. */
export function countFrom(text: string): Count | undefined {
    const trimmed = text.trim();
    if (!WHOLE_NUMBER.test(trimmed)) {
        return undefined;
    }
    const number = Number(trimmed);
    return toCount(number);
}

/** A quantity from 1, from the number written, or undefined for none. */
export function quantityFrom(text: string): Count | undefined {
    const number = countFrom(text);
    return number === undefined || number === 0 ? undefined : number;
}

/** A line's place from 0, from the line number written from 1, or undefined for none. */
export function lineIndexFrom(text: string): Count | undefined {
    const number = countFrom(text);
    return number === undefined || number === 0 ? undefined : toCount(number - 1);
}
