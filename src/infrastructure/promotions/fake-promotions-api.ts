import { List } from 'immutable';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { ICustomerPromotions } from '../../application-core/promotions/customer-promotions';
import type {
    ICheckCodeRequest,
    IRedeemCodeRequest,
} from '../../application-core/promotions/promo-code-request';
import type {
    CheckCodeFailure,
    ReadPromotionsFailure,
    RedeemCodeFailure,
    SaveCodeFailure,
} from '../../application-core/promotions/promotions-api';
import { PromotionsApi } from '../../application-core/promotions/promotions-api';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import { CreditSource } from '../../domain/credits/credit-source';
import type { IDeliveredOrder } from '../../domain/promotions/delivered-order';
import type {
    FreeDishClaimFailure,
    IFreeDishReward,
} from '../../domain/promotions/free-dish-reward';
import { checkFreeDishClaim, isFreeDishClaimable } from '../../domain/promotions/free-dish-reward';
import { toPromoCodeText } from '../../domain/promotions/numbers';
import type {
    CodeConditionFailure,
    ICodeUseCounts,
} from '../../domain/promotions/promo-code-check';
import { checkPromoCode, usesFailureOf } from '../../domain/promotions/promo-code-check';
import { CodeAudience } from '../../domain/promotions/promo-code-terms';
import type { IPromoCodeUse } from '../../domain/promotions/promo-code-use';
import type { Promotion } from '../../domain/promotions/promotion';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import { PromotionFailure } from '../../domain/promotions/promotion-failure';
import type { PromotionId } from '../../domain/promotions/promotion-id';
import { isAutomaticKind, PromotionKind } from '../../domain/promotions/promotion-kind';
import type { IPromotionStack } from '../../domain/promotions/promotion-stack';
import { stackPromotions } from '../../domain/promotions/promotion-stack';
import type { IPromotionOrder } from '../../domain/promotions/promotion-order';
import type { IStampCard } from '../../domain/promotions/stamp-card';
import type { StampRewardId } from '../../domain/promotions/stamp-reward-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Money } from '../../domain/system/money/numbers';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { required } from '../../domain/system/validation/required';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { ICreditGrants } from '../credits/credit-grants';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { toIsoTime } from '../system/time/iso-time';
import { customerPromotionKey } from './customer-promotion-key';
import type { IOrderToPromote } from './order-promotion-rules';
import { checkCodeForOrder, creditsEarnedOf, fitsOrder } from './order-promotion-rules';
import type { IPersistedPromoCodeUse } from './persisted-promo-code-use';
import type { IPersistedSavedCode } from './persisted-saved-code';
import { SAVED_CODE_SCHEMA_VERSION } from './persisted-saved-code';
import type { IPersistedStampCard } from './persisted-stamp-card';
import type { IPersistedStampReward } from './persisted-stamp-reward';
import { fromPersistedStampReward, toPersistedStampReward } from './persisted-stamp-reward';
import {
    fromPersistedPromoCodeUse,
    PROMO_CODE_USES_STORE,
    SAVED_CODES_STORE,
    STAMP_CARDS_STORE,
    STAMP_REWARDS_STORE,
    toPersistedPromoCodeUse,
} from './promotions-stores';
import type { IPromotionsSettlement } from './promotions-settlement';
import type { IStampedCard } from './stamp-rules';
import { stampedCard } from './stamp-rules';

/** What the Promotions fake works with besides its stores. */
export interface IPromotionsFakeDependencies {
    /** The fake backend, for the stores and the "fail the next call" switch. */
    readonly backend: IndexedDbFakeBackendData;
    /** The customer the fake answers for. */
    readonly signedIn: Pick<FakeSignedInCustomer, 'customerId'>;
    /** The time. */
    readonly clock: Clock;
    /** Randomness, for the keys of the credits a stamp card rewards. */
    readonly random: RandomSource;
    /** Credits, for the rewards stamp cards pay as credits. */
    readonly grants: ICreditGrants;
    /** The promotions the backend offers. */
    readonly promotions: List<Promotion>;
}

/** The uses of one code, by every customer and by one. */
function countUses(
    uses: readonly IPersistedPromoCodeUse[],
    promotion: Promotion,
    customerId: CustomerId,
): ICodeUseCounts {
    const ofCode = uses.filter((use) => use.promotionId === promotion.id);
    const byCustomer = ofCode.filter((use) => use.customerId === customerId);
    return { total: toCount(ofCode.length), byCustomer: toCount(byCustomer.length) };
}

/**
 * Why a code could not be used on an order on the backend's side, or the free-dish reward it
 * claims could not be had (U189).
 */
export type OrderCodeFailure = CodeUseFailure | FreeDishClaimFailure;

/** Why a code could not be used on an order. */
type CodeUseFailure =
    | typeof PromotionFailure.CodeUnknown
    | typeof PromotionFailure.OneCodePerOrder
    | CodeConditionFailure;

/** The restaurants of an order's parts, as the promotions read them. */
const restaurantsOf = (order: IOrderToPromote): readonly RestaurantId[] =>
    order.parts.map((part) => part.place.restaurantId);

/** The order a code is used on, and by whom. */
interface ICodeTarget {
    readonly customerId: CustomerId;
    readonly code: string;
    readonly orderId: OrderId;
}

/** Whether a code was sent to a customer, as Ubigo adds a code to the customer's wallet. */
const isSentTo = (promotion: Promotion, customerId: CustomerId): boolean =>
    promotion.code?.audience === CodeAudience.SentTo && promotion.code.sentTo.has(customerId);

/**
 * The promotions backend while the fakes are bound (docs/design/modules/promotions.md): the
 * promotions it offers are kept in the code, as the sample restaurants are; the uses of promo
 * codes, the codes in customers' wallets and their stamp cards are kept in the fake backend's
 * `promo-code-uses`, `saved-codes` and `stamp-cards` stores. Whether a promotion runs is worked
 * out from its dates, its hours and the clock. The free dishes stamp cards reward are kept in the
 * `stamp-rewards` store, each with when it was earned and the order it was claimed on (U189).
 *
 * Besides the port, it serves the Orders fake's `IPromotionsSettlement` seam: giving a code's use
 * back, stamping delivered orders and granting their rewards, giving a free dish back, and
 * adding codes to a wallet.
 */
export class FakePromotionsApi extends PromotionsApi implements IPromotionsSettlement {
    private readonly backend: IndexedDbFakeBackendData;
    private readonly signedIn: Pick<FakeSignedInCustomer, 'customerId'>;
    private readonly clock: Clock;
    private readonly random: RandomSource;
    private readonly grants: ICreditGrants;
    private readonly promotions: List<Promotion>;
    private readonly uses: FakeStore<IPersistedPromoCodeUse>;
    private readonly saved: FakeStore<IPersistedSavedCode>;
    private readonly stamps: FakeStore<IPersistedStampCard>;
    private readonly rewards: FakeStore<IPersistedStampReward>;
    private work: Promise<unknown> = Promise.resolve();

    constructor(dependencies: IPromotionsFakeDependencies) {
        super();
        this.backend = dependencies.backend;
        this.signedIn = dependencies.signedIn;
        this.clock = dependencies.clock;
        this.random = dependencies.random;
        this.grants = dependencies.grants;
        this.promotions = dependencies.promotions;
        this.uses = this.backend.store(PROMO_CODE_USES_STORE);
        this.saved = this.backend.store(SAVED_CODES_STORE);
        this.stamps = this.backend.store(STAMP_CARDS_STORE);
        this.rewards = this.backend.store(STAMP_REWARDS_STORE);
    }

    currentPromotions(): Promise<Result<List<Promotion>, NetworkFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return Promise.resolve(networkFailure);
        }
        const now = this.clock.now();
        const current = this.promotions.filter(
            (promotion) =>
                promotion.kind !== PromotionKind.PromoCode && promotion.isRunningAt(now),
        );
        const found = succeed(current);
        return Promise.resolve(found);
    }

    async customerPromotions(): Promise<Result<ICustomerPromotions, ReadPromotionsFailure>> {
        const customer = await this.customer();
        if (!customer.isOk) {
            return customer;
        }
        const codes = await this.walletCodesOf(customer.value);
        const stampCards = await this.stampCardsOf(customer.value);
        const promotions: ICustomerPromotions = { codes, stampCards };
        return succeed(promotions);
    }

    async automaticPromotions(
        order: IPromotionOrder,
    ): Promise<Result<List<Promotion>, ReadPromotionsFailure>> {
        const customer = await this.customer();
        if (!customer.isOk) {
            return customer;
        }
        const now = this.clock.now();
        const fitting = this.promotions.filter((promotion) =>
            promotion.fitsAutomatically(order, now),
        );
        return succeed(fitting);
    }

    async saveCode(code: string): Promise<Result<Promotion, SaveCodeFailure>> {
        const customer = await this.customer();
        if (!customer.isOk) {
            return customer;
        }
        const promotion = this.codeNamed(code);
        if (promotion === undefined) {
            return fail(PromotionFailure.CodeUnknown);
        }
        await this.addCodeToWallet(customer.value, promotion.id);
        return succeed(promotion);
    }

    async checkCode(request: ICheckCodeRequest): Promise<Result<Promotion, CheckCodeFailure>> {
        const customer = await this.customer();
        if (!customer.isOk) {
            return customer;
        }
        const promotion = this.codeNamed(request.code);
        if (promotion === undefined) {
            return fail(PromotionFailure.CodeUnknown);
        }
        await this.addCodeToWallet(customer.value, promotion.id);
        const all = await this.uses.getAll();
        return this.checkWith(promotion, request.order, customer.value, all);
    }

    async redeemCode(
        request: IRedeemCodeRequest,
    ): Promise<Result<IPromoCodeUse, RedeemCodeFailure>> {
        const customer = await this.customer();
        if (!customer.isOk) {
            return customer;
        }
        return this.serially(() => this.redeem(request, customer.value));
    }

    async releaseCode(orderId: OrderId): Promise<void> {
        await this.serially(async () => {
            const all = await this.uses.getAll();
            const deletes = all
                .filter((use) => use.orderId === orderId)
                .map((use) => this.uses.deleting(use.idempotencyKey));
            await this.backend.write(deletes);
        });
    }

    async recordDelivered(order: IDeliveredOrder): Promise<void> {
        const now = this.clock.now();
        const cards = this.promotions.filter(
            (promotion) =>
                promotion.kind === PromotionKind.LoyaltyStamps &&
                promotion.datesFailureAt(now) === undefined &&
                order.restaurantIds.some((id) => promotion.scope.restaurants?.has(id) === true),
        );
        const stamping = cards.map((card) => this.stamp(card, order));
        await Promise.all(stamping);
    }

    async addCodeToWallet(customerId: CustomerId, promotionId: PromotionId): Promise<boolean> {
        const isCode = this.promotions.some(
            (promotion) => promotion.id === promotionId && promotion.code !== null,
        );
        if (!isCode) {
            return false;
        }
        const key = customerPromotionKey(customerId, promotionId);
        const savedAt = this.clock.now();
        await this.saved.update(
            key,
            (current) =>
                current ?? {
                    schemaVersion: SAVED_CODE_SCHEMA_VERSION,
                    customerId,
                    promotionId,
                    savedAt: toIsoTime(savedAt),
                },
        );
        return true;
    }

    /**
     * What promotions take off an order on the backend's side, for the Orders fake (FND-65,
     * FND-70, FND-71, FND-100): every automatic promotion that fits one of its parts, then the
     * one promo code typed, refused naming the condition that stops it. The order's own use of
     * its code, as when items are added to it, does not count against the code. No session, and
     * Demo's "fail the next call" is left alone.
     */
    async promotionsForOrder(
        order: IOrderToPromote,
        orderId: OrderId | null,
    ): Promise<Result<IPromotionStack, OrderCodeFailure>> {
        const automatic = this.promotions.filter(
            (promotion) => isAutomaticKind(promotion.kind) && fitsOrder(promotion, order),
        );
        const freeDish = await this.freeDishFor(order, orderId);
        if (!freeDish.isOk) {
            return freeDish;
        }
        if (order.promoCode === null) {
            const stack = stackPromotions(order, automatic, null, freeDish.value);
            return succeed(stack);
        }
        const code = this.codeNamed(order.promoCode);
        if (code === undefined) {
            return fail(PromotionFailure.CodeUnknown);
        }
        const all = await this.uses.getAll();
        const others = all.filter((use) => orderId === null || use.orderId !== orderId);
        const counts = countUses(others, code, order.customerId);
        const checked = checkCodeForOrder(code, order, counts);
        if (!checked.isOk) {
            return checked;
        }
        const stack = stackPromotions(order, automatic, code, freeDish.value);
        return succeed(stack);
    }

    /**
     * Uses an order's promo code on the backend's side as the order is placed or added to, once
     * for each key, for the Orders fake; an order without a code uses nothing.
     */
    async redeemForOrder(
        order: IOrderToPromote,
        orderId: OrderId,
        key: IdempotencyKey,
    ): Promise<Result<null, OrderCodeFailure>> {
        return this.serially(async () => {
            const reward = await this.useFreeDish(order, orderId);
            if (!reward.isOk) {
                return reward;
            }
            const used = await this.redeemCodeOn(order, orderId, key);
            if (!used.isOk && reward.value !== null) {
                await this.putRewardUse(reward.value, null);
            }
            return used;
        });
    }

    /**
     * The dish a free-dish reward a customer claims adds, for the Orders fake, as
     * `OrderPromotions.freeDishToClaim` describes (U189). No session, and Demo's "fail the next
     * call" is left alone.
     */
    async freeDishToClaim(
        customerId: CustomerId,
        rewardId: StampRewardId,
        restaurantIds: readonly RestaurantId[],
        placedOrderId: OrderId | null,
    ): Promise<Result<IFreeDishReward, FreeDishClaimFailure>> {
        const reward = await this.rewardOf(rewardId);
        const at = this.clock.now();
        return checkFreeDishClaim(reward, {
            customerId,
            restaurantIds,
            orderId: placedOrderId,
            at,
        });
    }

    /**
     * Gives back the free-dish reward an order was placed with, so it can be claimed again
     * within its 30 days, as when the order is declined or cancelled before its restaurant
     * accepts it (U189). Safe to repeat.
     */
    async releaseReward(orderId: OrderId): Promise<void> {
        await this.serially(async () => {
            const used = await this.rewardUsedBy(orderId);
            if (used !== undefined) {
                await this.putRewardUse(used, null);
            }
        });
    }

    /**
     * Grants the credits a delivered order earned (FND-66, FND-100): each cashback promotion that
     * applied to it gives its percentage of the food total after promotions, rounded to the
     * nearest 10 ALL (U168, U187), and each campaign or other automatic promotion whose reward is
     * credits gives its amount, as a promotion's reward. The Orders fake calls it once per order.
     */
    async grantEarnedCredits(order: IOrderToPromote, foodAfterPromotions: Money): Promise<void> {
        const earned = creditsEarnedOf(this.promotions, order, foodAfterPromotions);
        const granting = earned.map((credits) => {
            const idempotencyKey = this.random.newId('IdempotencyKey');
            return this.grants.grant({
                idempotencyKey,
                customerId: order.customerId,
                source: credits.source,
                amount: credits.amount,
            });
        });
        await Promise.all(granting);
    }

    /** Uses an order's promo code once for a key, if it has one. */
    private async redeemCodeOn(
        order: IOrderToPromote,
        orderId: OrderId,
        key: IdempotencyKey,
    ): Promise<Result<null, OrderCodeFailure>> {
        const code = order.promoCode;
        if (code === null) {
            return succeed(null);
        }
        const target: ICodeTarget = { customerId: order.customerId, code, orderId };
        const used = await this.redeemWith(target, key, (promotion, uses) => {
            const counts = countUses(uses, promotion, order.customerId);
            return checkCodeForOrder(promotion, order, counts);
        });
        return used.isOk ? succeed(null) : used;
    }

    /**
     * The stamp card whose free dish an order gets (U189): the reward it claims, checked as a
     * claim, or, for an order already placed that names none, the one it was placed with; null
     * for none, or for a stamp card the backend no longer offers.
     */
    private async freeDishFor(
        order: IOrderToPromote,
        orderId: OrderId | null,
    ): Promise<Result<Promotion | null, FreeDishClaimFailure>> {
        const claimed = order.freeDishReward;
        const reward =
            claimed === null
                ? await this.placedRewardOf(orderId)
                : await this.checkedReward(order, claimed, orderId);
        if (!reward.isOk) {
            return reward;
        }
        const promotionId = reward.value?.promotionId;
        const card = this.promotions.find((promotion) => promotion.id === promotionId);
        return succeed(card ?? null);
    }

    /** The reward an order was placed with, or null for none or an order not yet placed. */
    private async placedRewardOf(
        orderId: OrderId | null,
    ): Promise<Result<IFreeDishReward | null, never>> {
        const used = orderId === null ? undefined : await this.rewardUsedBy(orderId);
        return succeed(used ?? null);
    }

    /** A reward an order claims, checked as a claim at the moment. */
    private async checkedReward(
        order: IOrderToPromote,
        rewardId: StampRewardId,
        orderId: OrderId | null,
    ): Promise<Result<IFreeDishReward, FreeDishClaimFailure>> {
        const restaurantIds = restaurantsOf(order);
        return this.freeDishToClaim(order.customerId, rewardId, restaurantIds, orderId);
    }

    /**
     * Has the free-dish reward an order claims, once: the reward used, or null when it claims
     * none or has it already (U189).
     */
    private async useFreeDish(
        order: IOrderToPromote,
        orderId: OrderId,
    ): Promise<Result<IFreeDishReward | null, FreeDishClaimFailure>> {
        const claimed = order.freeDishReward;
        if (claimed === null) {
            return succeed(null);
        }
        const checked = await this.checkedReward(order, claimed, orderId);
        if (!checked.isOk) {
            return checked;
        }
        if (checked.value.usedByOrderId === orderId) {
            return succeed(null);
        }
        const used = await this.putRewardUse(checked.value, orderId);
        return succeed(used);
    }

    /** Stores who has a reward: an order, or none again. */
    private async putRewardUse(
        reward: IFreeDishReward,
        usedByOrderId: OrderId | null,
    ): Promise<IFreeDishReward> {
        const changed: IFreeDishReward = Object.freeze({ ...reward, usedByOrderId });
        const record = toPersistedStampReward(changed);
        await this.rewards.put(record);
        return changed;
    }

    private async rewardOf(rewardId: StampRewardId): Promise<IFreeDishReward | undefined> {
        const record = await this.rewards.get(rewardId);
        return record === undefined ? undefined : fromPersistedStampReward(record);
    }

    private async rewardUsedBy(orderId: OrderId): Promise<IFreeDishReward | undefined> {
        const all = await this.rewards.getAll();
        const record = all.find((each) => each.usedByOrderId === orderId);
        return record === undefined ? undefined : fromPersistedStampReward(record);
    }

    /** The signed-in customer, after Demo's "fail the next call" switch has had its say. */
    private async customer(): Promise<Result<CustomerId, ReadPromotionsFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.signedIn.customerId();
        return customerId === undefined ? fail(AccountFailure.SessionEnded) : succeed(customerId);
    }

    /** The promo code with a text as typed, or undefined for none. */
    private codeNamed(typed: string): Promotion | undefined {
        const text = toPromoCodeText(typed);
        return this.promotions.find((candidate) => candidate.code?.text === text);
    }

    private checkWith(
        promotion: Promotion,
        order: IPromotionOrder,
        customerId: CustomerId,
        uses: readonly IPersistedPromoCodeUse[],
    ): Result<Promotion, CheckCodeFailure> {
        const counts = countUses(uses, promotion, customerId);
        const at = this.clock.now();
        return checkPromoCode(promotion, { order, customerId, uses: counts, at });
    }

    /**
     * Uses a code on an order, once for each idempotency key, after checking it. An order that
     * already carries it, as when items are added to a placed order, keeps its one use, which
     * does not count against the check; an order that carries another code is refused (FND-70,
     * FND-100).
     */
    private async redeem(
        request: IRedeemCodeRequest,
        customerId: CustomerId,
    ): Promise<Result<IPromoCodeUse, RedeemCodeFailure>> {
        return this.redeemWith(
            { customerId, code: request.code, orderId: request.orderId },
            request.idempotencyKey,
            (promotion, uses) => this.checkWith(promotion, request.order, customerId, uses),
        );
    }

    /** Uses a code on an order once for a key, after a check against the other uses. */
    private async redeemWith<TCode extends CheckCodeFailure>(
        target: ICodeTarget,
        key: IdempotencyKey,
        check: (
            promotion: Promotion,
            uses: readonly IPersistedPromoCodeUse[],
        ) => Result<Promotion, TCode>,
    ): Promise<Result<IPromoCodeUse, TCode | CodeUseFailure>> {
        const stored = await this.uses.get(key);
        if (stored !== undefined) {
            const replayed = fromPersistedPromoCodeUse(stored);
            return succeed(replayed);
        }
        const promotion = this.codeNamed(target.code);
        if (promotion === undefined) {
            return fail(PromotionFailure.CodeUnknown);
        }
        await this.addCodeToWallet(target.customerId, promotion.id);
        const all = await this.uses.getAll();
        const carried = all.find((use) => use.orderId === target.orderId);
        if (carried !== undefined && carried.promotionId !== promotion.id) {
            return fail(PromotionFailure.OneCodePerOrder);
        }
        const others = all.filter((use) => use !== carried);
        const checked = check(promotion, others);
        if (!checked.isOk) {
            return checked;
        }
        if (carried !== undefined) {
            const extended = fromPersistedPromoCodeUse(carried);
            return succeed(extended);
        }
        const use: IPromoCodeUse = {
            promotionId: promotion.id,
            customerId: target.customerId,
            orderId: target.orderId,
            idempotencyKey: key,
            usedAt: this.clock.now(),
        };
        const record = toPersistedPromoCodeUse(use);
        await this.uses.put(record);
        return succeed(use);
    }

    /**
     * The codes in a customer's wallet, saved or sent to them, while they can still be used: not
     * ended, and not used up.
     */
    private async walletCodesOf(customerId: CustomerId): Promise<List<Promotion>> {
        const saved = await this.saved.getAll();
        const uses = await this.uses.getAll();
        const now = this.clock.now();
        return this.promotions.filter((promotion) => {
            const terms = promotion.code;
            const isSaved = saved.some(
                (record) =>
                    record.customerId === customerId && record.promotionId === promotion.id,
            );
            if (terms === null || !(isSaved || isSentTo(promotion, customerId))) {
                return false;
            }
            const counts = countUses(uses, promotion, customerId);
            const isEnded = promotion.datesFailureAt(now) === PromotionFailure.Ended;
            return !isEnded && usesFailureOf(terms, counts) === undefined;
        });
    }

    /** A customer's stamp cards, for the stamp card promotions the backend offers. */
    private async stampCardsOf(customerId: CustomerId): Promise<List<IStampCard>> {
        const records = await this.stamps.getAll();
        const stored = await this.rewards.getAll();
        const now = this.clock.now();
        const rewards = stored
            .map(fromPersistedStampReward)
            .filter((reward) => reward.customerId === customerId)
            .filter((reward) => isFreeDishClaimable(reward, now))
            .toSorted((first, second) => (first.earnedAt.isBefore(second.earnedAt) ? -1 : 1));
        return this.promotions.flatMap((promotion) => {
            const record = records.find(
                (candidate) =>
                    candidate.customerId === customerId && candidate.promotionId === promotion.id,
            );
            if (record === undefined) {
                return [];
            }
            const freeDishes = rewards.filter((reward) => reward.promotionId === promotion.id);
            const card: IStampCard = {
                promotion,
                stamps: toCount(record.stamps),
                freeDishesEarned: toCount(freeDishes.length),
                freeDishes: List(freeDishes),
            };
            return [card];
        });
    }

    /**
     * Stamps a customer's card for a delivered order, once per order; a completed card earns its
     * reward: credits are granted, and a free dish is kept as a reward of its own, earned now,
     * to claim within 30 days (U189).
     */
    private async stamp(card: Promotion, order: IDeliveredOrder): Promise<void> {
        const key = customerPromotionKey(order.customerId, card.id);
        let outcome: IStampedCard | undefined;
        await this.stamps.update(key, (current) => {
            outcome = stampedCard({ card, order, current });
            return outcome.record;
        });
        const stamped = required(outcome, 'the outcome of a stamp');
        if (stamped.isRewardEarned && card.benefit.kind === BenefitKind.FreeDish) {
            const restaurantId = required(card.scope.restaurants?.first(), "a card's restaurant");
            const reward: IFreeDishReward = {
                id: this.random.newId('StampRewardId'),
                customerId: order.customerId,
                promotionId: card.id,
                restaurantId,
                menuItemId: card.benefit.menuItemId,
                earnedAt: this.clock.now(),
                usedByOrderId: null,
            };
            const record = toPersistedStampReward(reward);
            await this.rewards.put(record);
        }
        if (stamped.isRewardEarned && card.benefit.kind === BenefitKind.CreditsReward) {
            const idempotencyKey = this.random.newId('IdempotencyKey');
            await this.grants.grant({
                idempotencyKey,
                customerId: order.customerId,
                source: CreditSource.PromotionReward,
                amount: card.benefit.amount,
            });
        }
    }

    /** Runs calls that read and then write one at a time, so a code's limits hold. */
    private serially<TValue>(call: () => Promise<TValue>): Promise<TValue> {
        const result = this.work.then(call);
        this.work = result.catch(() => undefined);
        return result;
    }
}
