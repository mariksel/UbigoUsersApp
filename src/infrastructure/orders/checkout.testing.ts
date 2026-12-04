import type { GroupPlacingFailure } from '../../application-core/orders/checkout-api';
import type { IReturnCreditsRequest } from '../../application-core/credits/return-credits-request';
import type { ISpendCreditsRequest } from '../../application-core/credits/spend-credits-request';
import type { IChargeRequest } from '../../application-core/payments/charge-request';
import type { IRefundRequest } from '../../application-core/payments/refund-request';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import type { CustomerId } from '../../domain/account/customer-id';
import { CreditFailure } from '../../domain/credits/credit-failure';
import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import { toCreditSpendId } from '../../domain/credits/credit-spend-id';
import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import type { IPriceDiscount } from '../../domain/orders/pricing/price-discount';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import type { PaymentId } from '../../domain/payments/payment-id';
import { toPaymentId } from '../../domain/payments/payment-id';
import type { FreeDishClaimFailure } from '../../domain/promotions/free-dish-reward';
import { PromotionFailure } from '../../domain/promotions/promotion-failure';
import type { StampRewardId } from '../../domain/promotions/stamp-reward-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import { NO_MONEY } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { ICheckoutServices } from './checkout-pricing';
import { FakeCheckoutApi } from './fake-checkout-api';
import type { OrderChargeFailure } from './order-card-payments';
import { OrderCardPayments } from './order-card-payments';
import type { IReturnPartRequest, OrderSpendFailure } from './order-credits';
import { OrderCredits } from './order-credits';
import { OrderMembership } from './order-membership';
import type { IFreeDishToAdd, IOrderPromotionsRequest } from './order-promotions';
import { OrderPromotions } from './order-promotions';
import type { ITestDeliveries } from './delivery-parts.testing';
import { testDeliveries } from './delivery-parts.testing';
import { OrderGroups } from './order-groups';
import type { ITestOrders } from './orders.testing';
import { WarehouseStops } from './warehouse-stops';
import { FakeWarehouses } from '../restaurants/fake-warehouses';

/**
 * How many fractions the checkout's random source cycles through: a prime, apart from the
 * Orders fake's 37, so the IDs they make differ.
 */
const DRAW_COUNT = 41;
/** Where in its step each fraction falls, so none is a fraction the Orders fake draws. */
const DRAW_OFFSET = 0.5;
/** The fractions the checkout's random source draws, for IDs and keys. */
const DRAWS: readonly number[] = Array.from(
    { length: DRAW_COUNT },
    (_, index) => (index + DRAW_OFFSET) / DRAW_COUNT,
);

/** Whether a card event charged or refunded. */
export const CardEventKind = { Charge: 'charge', Refund: 'refund' } as const;
/** Whether a card event charged or refunded. */
export type CardEventKind = (typeof CardEventKind)[keyof typeof CardEventKind];

/** A card charge or refund a test saw. */
export interface ICardEvent {
    /** Charge or refund. */
    readonly kind: CardEventKind;
    /** How much. */
    readonly amount: Money;
    /** The key it was made with. */
    readonly key: string;
}

/** Card payments in memory: a charge succeeds unless the card is refused, unknown or expired. */
export class MemoryCardPayments extends OrderCardPayments {
    private byKey = new Map<string, PaymentId>();
    /** What was charged and refunded, in order. */
    events: readonly ICardEvent[] = [];
    /** The cards that are refused. */
    refusedCards: readonly string[] = [];
    /** The cards that are unknown. */
    unknownCards: readonly string[] = [];
    /** The cards that have expired (U209). */
    expiredCards: readonly string[] = [];

    charge(
        _customerId: CustomerId,
        request: IChargeRequest,
    ): Promise<Result<PaymentId, OrderChargeFailure>> {
        if (this.unknownCards.includes(request.cardId)) {
            const result = fail(PaymentFailure.CardNotFound);
            return Promise.resolve(result);
        }
        if (this.refusedCards.includes(request.cardId)) {
            const result = fail(PaymentFailure.CardRefused);
            return Promise.resolve(result);
        }
        if (this.expiredCards.includes(request.cardId)) {
            const result = fail(PaymentFailure.CardExpired);
            return Promise.resolve(result);
        }
        const known = this.byKey.get(request.idempotencyKey);
        if (known !== undefined) {
            const result = succeed(known);
            return Promise.resolve(result);
        }
        const paymentId = toPaymentId(`payment-${this.byKey.size + 1}`);
        this.byKey = new Map([...this.byKey, [request.idempotencyKey, paymentId]]);
        this.events = [
            ...this.events,
            { kind: CardEventKind.Charge, amount: request.amount, key: request.idempotencyKey },
        ];
        const result = succeed(paymentId);
        return Promise.resolve(result);
    }

    refund(_customerId: CustomerId, request: IRefundRequest): Promise<void> {
        this.events = [
            ...this.events,
            { kind: CardEventKind.Refund, amount: request.amount, key: request.idempotencyKey },
        ];
        return Promise.resolve();
    }

    /** The amounts charged, less those refunded. */
    net(): number {
        return this.events.reduce(
            (sum, event) =>
                event.kind === CardEventKind.Charge ? sum + event.amount : sum - event.amount,
            0,
        );
    }
}

/** A spend of credits the ledger in memory keeps. */
interface IMemorySpend {
    readonly id: CreditSpendId;
    readonly amount: Money;
    readonly isReturned: boolean;
}

/** A credit ledger in memory, with one balance for every customer. */
export class MemoryCredits extends OrderCredits {
    /** The spends made, by key. */
    private spends = new Map<string, IMemorySpend>();
    /** The keys of the part returns made. */
    private partReturns: readonly string[] = [];
    /** The balance. */
    balance: Money = NO_MONEY;

    balanceAt(_customerId: CustomerId, _at: Instant): Promise<Money> {
        return Promise.resolve(this.balance);
    }

    spend(
        _customerId: CustomerId,
        request: ISpendCreditsRequest,
    ): Promise<Result<CreditSpendId, OrderSpendFailure>> {
        const known = this.spends.get(request.idempotencyKey);
        if (known !== undefined) {
            const result = succeed(known.id);
            return Promise.resolve(result);
        }
        if (request.amount > request.orderTotal) {
            const result = fail(CreditFailure.OverOrderTotal);
            return Promise.resolve(result);
        }
        if (request.amount > this.balance) {
            const result = fail(CreditFailure.NotEnough);
            return Promise.resolve(result);
        }
        const id = toCreditSpendId(`spend-${this.spends.size + 1}`);
        const spend = { id, amount: request.amount, isReturned: false };
        this.spends = new Map([...this.spends, [request.idempotencyKey, spend]]);
        this.balance = toMoney(this.balance - request.amount);
        const result = succeed(id);
        return Promise.resolve(result);
    }

    returnSpend(_customerId: CustomerId, request: IReturnCreditsRequest): Promise<void> {
        const entry = [...this.spends].find(([, spend]) => spend.id === request.spendId);
        if (entry !== undefined && !entry[1].isReturned) {
            const [key, spend] = entry;
            this.spends = new Map([...this.spends, [key, { ...spend, isReturned: true }]]);
            this.balance = toMoney(this.balance + spend.amount);
        }
        return Promise.resolve();
    }

    returnPart(_customerId: CustomerId, request: IReturnPartRequest): Promise<void> {
        const entry = [...this.spends].find(([, spend]) => spend.id === request.spendId);
        const isKnown = this.partReturns.includes(request.idempotencyKey);
        if (entry !== undefined && !entry[1].isReturned && !isKnown) {
            const [key, spend] = entry;
            const left = toMoney(spend.amount - request.amount);
            this.spends = new Map([...this.spends, [key, { ...spend, amount: left }]]);
            this.balance = toMoney(this.balance + request.amount);
            this.partReturns = [...this.partReturns, request.idempotencyKey];
        }
        return Promise.resolve();
    }

    /** How many spends were made. */
    spendCount(): number {
        return this.spends.size;
    }

    /** What is still spent of a spend. */
    spentOf(spendId: CreditSpendId): Money {
        const spend = [...this.spends.values()].find((each) => each.id === spendId);
        return spend === undefined || spend.isReturned ? NO_MONEY : spend.amount;
    }
}

/** Memberships in memory: whether the one customer is a member. */
export class MemoryMembership extends OrderMembership {
    /** Whether the customer is a member. */
    isMember = false;

    isMemberAt(_customerId: CustomerId, _at: Instant): Promise<boolean> {
        return Promise.resolve(this.isMember);
    }
}

/** Promotions in memory: fixed automatic discounts, and promo codes that give one discount. */
export class MemoryPromotions extends OrderPromotions {
    /** The automatic discounts every order gets. */
    automatic: readonly IPriceDiscount[] = [];
    /** The codes that apply, with their discount. */
    codes: ReadonlyMap<string, IPriceDiscount> = new Map();
    /** The code uses counted, by key. */
    redeemed: readonly string[] = [];
    /** Whether redeeming is refused, as when a code has just run out. */
    isRedeemRefused = false;
    /** The orders whose code use was given back. */
    released: readonly OrderId[] = [];
    /** The orders recorded as delivered, with their food total after promotions. */
    delivered: readonly (readonly [OrderId, Money])[] = [];
    /** The moments whose terms each order was priced by, in turn. */
    pricedAt: readonly Instant[] = [];
    /** The free-dish rewards that can be claimed, with the dish each adds. */
    freeDishes: ReadonlyMap<string, IFreeDishToAdd> = new Map();
    /** The orders whose free-dish reward was given back. */
    rewardsReleased: readonly OrderId[] = [];
    /** What the item-level deals take off each line, by part and line; nothing unless set. */
    lineDeals: readonly (readonly Money[])[] | undefined = undefined;

    discountsFor(
        request: IOrderPromotionsRequest,
        _placedOrderId: OrderId | null,
    ): Promise<Result<readonly IPriceDiscount[], PromotionFailure>> {
        this.pricedAt = [...this.pricedAt, request.at];
        const code = request.promoCode;
        if (code === null) {
            const result = succeed(this.automatic);
            return Promise.resolve(result);
        }
        const discount = this.codes.get(code);
        if (discount === undefined) {
            const result = fail(PromotionFailure.CodeUnknown);
            return Promise.resolve(result);
        }
        const result = succeed([...this.automatic, discount]);
        return Promise.resolve(result);
    }

    itemDealsOnLines(
        request: IOrderPromotionsRequest,
        _placedOrderId: OrderId | null,
    ): Promise<readonly (readonly Money[])[]> {
        const none = request.parts.map((part) => part.lines.map(() => NO_MONEY).toArray());
        return Promise.resolve(this.lineDeals ?? none);
    }

    redeem(
        _request: IOrderPromotionsRequest,
        _orderId: OrderId,
        key: string,
    ): Promise<Result<null, PromotionFailure>> {
        if (this.isRedeemRefused) {
            const result = fail(PromotionFailure.UsedUp);
            return Promise.resolve(result);
        }
        if (!this.redeemed.includes(key)) {
            this.redeemed = [...this.redeemed, key];
        }
        const result = succeed(null);
        return Promise.resolve(result);
    }

    releaseCode(orderId: OrderId): Promise<void> {
        this.released = [...this.released, orderId];
        return Promise.resolve();
    }

    freeDishToClaim(
        _customerId: CustomerId,
        rewardId: StampRewardId,
        restaurantIds: readonly RestaurantId[],
        _placedOrderId: OrderId | null,
    ): Promise<Result<IFreeDishToAdd, FreeDishClaimFailure>> {
        const dish = this.freeDishes.get(rewardId);
        if (dish === undefined) {
            const result = fail(PromotionFailure.RewardNotFound);
            return Promise.resolve(result);
        }
        if (!restaurantIds.includes(dish.restaurantId)) {
            const result = fail(PromotionFailure.RewardWrongRestaurant);
            return Promise.resolve(result);
        }
        const result = succeed(dish);
        return Promise.resolve(result);
    }

    releaseReward(orderId: OrderId): Promise<void> {
        this.rewardsReleased = [...this.rewardsReleased, orderId];
        return Promise.resolve();
    }

    recordDelivered(
        _request: IOrderPromotionsRequest,
        orderId: OrderId,
        foodAfterPromotions: Money,
    ): Promise<void> {
        this.delivered = [...this.delivered, [orderId, foodAfterPromotions]];
        return Promise.resolve();
    }
}

/**
 * Group orders in memory: those marked placed, as host, group order and order. A test sets what
 * the check refuses with, and what marking refuses with, as when a group order closes between.
 */
export class MemoryGroups extends OrderGroups {
    /** The group orders marked placed. */
    placed: readonly (readonly [CustomerId, GroupOrderId, OrderId])[] = [];
    /** Why the check refuses, or null to allow. */
    checkRefusal: GroupPlacingFailure | null = null;
    /** Why marking refuses, or null to mark. */
    markRefusal: GroupPlacingFailure | null = null;

    checkPlacing(): Promise<Result<null, GroupPlacingFailure>> {
        const checked = this.checkRefusal === null ? succeed(null) : fail(this.checkRefusal);
        return Promise.resolve(checked);
    }

    markPlaced(
        host: CustomerId,
        groupOrderId: GroupOrderId,
        orderId: OrderId,
    ): Promise<Result<null, GroupPlacingFailure>> {
        if (this.markRefusal !== null) {
            const refused = fail(this.markRefusal);
            return Promise.resolve(refused);
        }
        this.placed = [...this.placed, [host, groupOrderId, orderId]];
        const marked = succeed(null);
        return Promise.resolve(marked);
    }
}

/** The Checkout fake over the Orders fake for a test, with its services in memory. */
/** The Checkout fake for a test, over promotions of the test's choosing. */
export interface ITestCheckoutOf<TPromotions extends OrderPromotions> extends ITestDeliveries {
    readonly checkout: FakeCheckoutApi;
    readonly groups: MemoryGroups;
    readonly cards: MemoryCardPayments;
    readonly credits: MemoryCredits;
    readonly membership: MemoryMembership;
    readonly promotions: TPromotions;
    /** Ubigo's warehouses and their stock, on the test's storage. */
    readonly warehouses: FakeWarehouses;
}

/** The Checkout fake for a test, with promotions held in memory. */
export type ITestCheckout = ITestCheckoutOf<MemoryPromotions>;

/** The Checkout fake for a test, over the storage given or a fresh one, starting at a moment. */
export function testCheckout(factory?: ITestOrders['factory'], start?: Instant): ITestCheckout {
    const test = testDeliveries(factory, start);
    const promotions = new MemoryPromotions();
    return checkoutOver(test, promotions);
}

/**
 * The Checkout fake for a test over its orders and deliveries, with the promotions given, such
 * as the Promotions fake's on the same storage.
 */
export function checkoutOver<TPromotions extends OrderPromotions>(
    test: ITestDeliveries,
    promotions: TPromotions,
): ITestCheckoutOf<TPromotions> {
    const groups = new MemoryGroups();
    const cards = new MemoryCardPayments();
    const credits = new MemoryCredits();
    const membership = new MemoryMembership();
    const services: ICheckoutServices = { cards, credits, membership, promotions };
    const random = new FixedRandomSource(DRAWS);
    const warehouses = new FakeWarehouses(test.backend);
    const stops = new WarehouseStops(test.backend, warehouses);
    const checkout = new FakeCheckoutApi(
        test.backend,
        test.clock,
        test.scheduler,
        random,
        { orders: test.orders, deliveries: test.deliveries, groups, warehouses: stops },
        services,
    );
    return { ...test, checkout, cards, credits, membership, promotions, groups, warehouses };
}
