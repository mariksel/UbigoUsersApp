import { List } from 'immutable';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { IBoughtGiftCard } from '../../application-core/gift-cards/bought-gift-card';
import type { IBuyGiftCardRequest } from '../../application-core/gift-cards/buy-gift-card-request';
import type {
    BuyGiftCardFailure,
    ReadBoughtGiftCardsFailure,
    RedeemGiftCardFailure,
} from '../../application-core/gift-cards/gift-cards-api';
import { GiftCardsApi } from '../../application-core/gift-cards/gift-cards-api';
import type { IRedeemGiftCardRequest } from '../../application-core/gift-cards/redeem-gift-card-request';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import { CreditSource } from '../../domain/credits/credit-source';
import { GiftCard } from '../../domain/gift-cards/gift-card';
import { giftCardMoney } from '../../domain/gift-cards/gift-card-amount';
import type { GiftCardCode } from '../../domain/gift-cards/gift-card-code';
import { readGiftCardCode } from '../../domain/gift-cards/gift-card-code';
import { GiftCardFailure } from '../../domain/gift-cards/gift-card-failure';
import { GiftCardRedemption } from '../../domain/gift-cards/gift-card-redemption';
import { giftCardStatusAt } from '../../domain/gift-cards/gift-card-status';
import { PaymentPurpose } from '../../domain/payments/payment-purpose';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { ICreditGrants } from '../credits/credit-grants';
import type { FakeCardPaymentsApi } from '../payments/fake-card-payments-api';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { randomGiftCardCode } from './gift-card-codes';
import type { IStoredGiftCard } from './gift-cards-store';
import { fromPersistedGiftCard, GIFT_CARDS_STORE, toPersistedGiftCard } from './gift-cards-store';
import type { IPersistedGiftCard } from './persisted-gift-card';

/** The signed-in customer, or the failure to answer with. */
type Caller = Result<CustomerId, typeof AccountFailure.SessionEnded | NetworkFailure>;

/** Newest bought first. */
const byNewestBought = (first: IBoughtGiftCard, second: IBoughtGiftCard): number =>
    second.giftCard.boughtAt.epochMilliseconds - first.giftCard.boughtAt.epochMilliseconds;

/** A stored gift card as its buyer sees it at a moment. */
function boughtGiftCardAt({ giftCard, redeemed }: IStoredGiftCard, now: Instant): IBoughtGiftCard {
    const redeemedAt = redeemed === null ? null : redeemed.redemption.redeemedAt;
    const status = giftCardStatusAt(giftCard, redeemedAt, now);
    const expiresAt = giftCard.expiresAt();
    return { giftCard, expiresAt, redeemedAt, status };
}

/**
 * The backend's gift cards while the fakes are bound (docs/design/modules/gift-cards.md). Buying
 * charges the buyer's saved card through the Payments fake and, only once it is charged, keeps
 * the card with a new random code in the fake backend's `gift-cards` store. Redeeming a code
 * grants its amount as credits through the Credits fake, once, to whoever redeems it, the buyer
 * included, while it is within 12 months of its purchase; the credits expire 12 months after the
 * redemption, as every grant does from when it is made (FND-93, FND-68, FND-100).
 */
export class FakeGiftCardsApi extends GiftCardsApi {
    private readonly store: FakeStore<IPersistedGiftCard>;
    private work: Promise<unknown> = Promise.resolve();

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly signedIn: FakeSignedInCustomer,
        private readonly payments: FakeCardPaymentsApi,
        private readonly credits: ICreditGrants,
        private readonly clock: Clock,
        private readonly random: RandomSource,
    ) {
        super();
        this.store = backend.store(GIFT_CARDS_STORE);
    }

    async buy(request: IBuyGiftCardRequest): Promise<Result<GiftCard, BuyGiftCardFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        return this.serially(() => this.buyNow(caller.value, request));
    }

    async boughtGiftCards(): Promise<Result<List<IBoughtGiftCard>, ReadBoughtGiftCardsFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const customerId = caller.value;
        const all = await this.serially(() => this.store.getAll());
        const now = this.clock.now();
        const bought = all
            .filter((record) => record.buyerId === customerId)
            .map(fromPersistedGiftCard)
            .map((stored) => boughtGiftCardAt(stored, now));
        const newestFirst = List(bought).sort(byNewestBought);
        return succeed(newestFirst);
    }

    async redeem(
        request: IRedeemGiftCardRequest,
    ): Promise<Result<GiftCardRedemption, RedeemGiftCardFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        return this.serially(() => this.redeemNow(caller.value, request));
    }

    private async buyNow(
        customerId: CustomerId,
        request: IBuyGiftCardRequest,
    ): Promise<Result<GiftCard, BuyGiftCardFailure>> {
        const all = await this.store.getAll();
        const bought = all.find(
            (record) =>
                record.buyerId === customerId && record.idempotencyKey === request.idempotencyKey,
        );
        if (bought !== undefined) {
            const { giftCard } = fromPersistedGiftCard(bought);
            return succeed(giftCard);
        }
        const amount = giftCardMoney(request.amount);
        const charged = await this.payments.chargeCustomer(customerId, {
            cardId: request.cardId,
            amount,
            purpose: PaymentPurpose.GiftCard,
            idempotencyKey: request.idempotencyKey,
        });
        if (!charged.isOk) {
            return charged;
        }
        const code = await this.newCode();
        const giftCard = GiftCard.create({
            id: this.random.newId('GiftCardId'),
            code,
            amount,
            buyerId: customerId,
            paymentId: charged.value.id,
            boughtAt: this.clock.now(),
        });
        const stored = { giftCard, idempotencyKey: request.idempotencyKey, redeemed: null };
        await this.save(stored);
        return succeed(giftCard);
    }

    private async redeemNow(
        customerId: CustomerId,
        request: IRedeemGiftCardRequest,
    ): Promise<Result<GiftCardRedemption, RedeemGiftCardFailure>> {
        const code = readGiftCardCode(request.code);
        const record = code === undefined ? undefined : await this.store.get(code);
        if (record === undefined) {
            return fail(GiftCardFailure.CodeNotFound);
        }
        const stored = fromPersistedGiftCard(record);
        if (stored.redeemed !== null) {
            const { redemption, idempotencyKey } = stored.redeemed;
            const isRetry =
                redemption.redeemedBy === customerId && idempotencyKey === request.idempotencyKey;
            return isRetry ? succeed(redemption) : fail(GiftCardFailure.AlreadyRedeemed);
        }
        const { giftCard } = stored;
        const now = this.clock.now();
        const expiresAt = giftCard.expiresAt();
        if (now.isAtOrAfter(expiresAt)) {
            return fail(GiftCardFailure.Expired);
        }
        await this.grantCredits(customerId, giftCard);
        const redemption = GiftCardRedemption.create({
            giftCardId: giftCard.id,
            amount: giftCard.amount,
            redeemedBy: customerId,
            redeemedAt: now,
        });
        const redeemed = { redemption, idempotencyKey: request.idempotencyKey };
        await this.save({ ...stored, redeemed });
        return succeed(redemption);
    }

    /**
     * Grants a gift card's amount as credits, once for the card: a retry after the grant was
     * made, but before the card was marked redeemed, grants nothing more.
     */
    private async grantCredits(customerId: CustomerId, giftCard: GiftCard): Promise<void> {
        const idempotencyKey = toIdempotencyKey(`gift-card.${giftCard.id}`);
        const granted = await this.credits.grant({
            idempotencyKey,
            customerId,
            source: CreditSource.GiftCard,
            amount: giftCard.amount,
        });
        if (!granted.isOk) {
            throw new Error(`A gift card's credits could not be granted: ${granted.code}.`);
        }
    }

    /** A random code no gift card has yet. */
    private async newCode(): Promise<GiftCardCode> {
        const code = randomGiftCardCode(this.random);
        const taken = await this.store.get(code);
        return taken === undefined ? code : this.newCode();
    }

    private async save(stored: IStoredGiftCard): Promise<void> {
        const record = toPersistedGiftCard(stored);
        await this.store.put(record);
    }

    /** The signed-in customer, after the "fail the next call" switch is asked. */
    private async caller(): Promise<Caller> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.signedIn.customerId();
        return customerId === undefined ? fail(AccountFailure.SessionEnded) : succeed(customerId);
    }

    /** Runs a step after every step queued before it, so two never interleave. */
    private serially<T>(step: () => Promise<T>): Promise<T> {
        const result = this.work.then(step);
        this.work = result.then(
            () => undefined,
            () => undefined,
        );
        return result;
    }
}
