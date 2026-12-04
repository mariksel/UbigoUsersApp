import { List } from 'immutable';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { ICardPaymentRecord } from '../../application-core/payments/card-payment-record';
import type {
    ChargeFailure,
    ReadCardsFailure,
    ReadPaymentFailure,
    RefundFailure,
    RemoveCardFailure,
    SaveCardFailure,
} from '../../application-core/payments/card-payments-api';
import { CardPaymentsApi } from '../../application-core/payments/card-payments-api';
import type { IChargeRequest } from '../../application-core/payments/charge-request';
import type { IRefundRequest } from '../../application-core/payments/refund-request';
import type { ISaveCardRequest } from '../../application-core/payments/save-card-request';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { IAccountDeletionHook } from '../account/account-deletion-hook';
import type { Clock } from '../../application-core/system/time/clock';
import type { Scheduler } from '../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../application-core/system/time/wake-up';
import type { CustomerId } from '../../domain/account/customer-id';
import { toCustomerId } from '../../domain/account/customer-id';
import type { CardId } from '../../domain/payments/card-id';
import { CardPayment } from '../../domain/payments/card-payment';
import { CardRefund } from '../../domain/payments/card-refund';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import type { PaymentId } from '../../domain/payments/payment-id';
import type { RefundId } from '../../domain/payments/refund-id';
import { checkRefund, refundableAmount } from '../../domain/payments/refundable';
import { SavedCard } from '../../domain/payments/saved-card';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { FakeStore } from '../system/fake-backend/fake-store';
import { toIsoTime } from '../system/time/iso-time';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import {
    CARD_PAYMENTS_STORE,
    fromPersistedCardPayment,
    toPersistedCardPayment,
} from './card-payments-store';
import {
    CARD_REFUNDS_STORE,
    fromPersistedCardRefund,
    toPersistedCardRefund,
} from './card-refunds-store';
import type { IPersistedCardPayment } from './persisted-card-payment';
import type { IPersistedCardRefund } from './persisted-card-refund';
import type { IPersistedSavedCard } from './persisted-saved-card';
import {
    fromPersistedSavedCard,
    outcomeOf,
    SAVED_CARDS_STORE,
    toPersistedSavedCard,
} from './saved-cards-store';
import { lastFourOf, TestCardOutcome, testCardOf } from './test-cards';

/**
 * Who a deleted customer's past payments and refunds belong to once they are anonymised: no one
 * (FND-100, U209).
 */
export const ANONYMISED_CUSTOMER_ID: CustomerId = toCustomerId('anonymised');

/** The signed-in customer, or the failure to answer with. */
type Caller = Result<CustomerId, typeof AccountFailure.SessionEnded | NetworkFailure>;

/** Oldest first, then by ID, so cards saved at the same moment keep one order. */
function bySavedAt(first: IPersistedSavedCard, second: IPersistedSavedCard): number {
    const byTime = first.savedAt.localeCompare(second.savedAt);
    return byTime === 0 ? first.cardId.localeCompare(second.cardId) : byTime;
}

/** Oldest first, then by ID, so refunds made at the same moment keep one order. */
function byRefundedAt(first: IPersistedCardRefund, second: IPersistedCardRefund): number {
    const byTime = first.refundedAt.localeCompare(second.refundedAt);
    return byTime === 0 ? first.refundId.localeCompare(second.refundId) : byTime;
}

/** A stored refund on its way, as it is once it reached the card at a moment (U216). */
const arrivedRecord = (record: IPersistedCardRefund, at: Instant): IPersistedCardRefund => ({
    ...record,
    arrivedAt: toIsoTime(at),
});

/**
 * The card payment provider and the backend's saved cards and payments while the fakes are bound
 * (docs/design/modules/payments.md): it saves only the test cards of `TEST_CARDS`, keeping their
 * brand, last four digits and expiry, charges them in full, and refunds payments back to them up
 * to what was charged. A card already expired is not saved (U223), and one whose expiry month
 * has ended since is not charged (U209). A refund is on its way for 5 days on the simulated
 * clock, then arrives, the Scheduler waking the fake to mark it (U216). One idempotency key
 * never saves, charges or refunds twice. Its state is in the fake backend's `saved-cards`,
 * `card-payments` and `card-refunds` stores.
 *
 * Other fakes that act as the backend, such as Membership's on a renewal, charge and refund with
 * `chargeCustomer` and `refundCustomer`, which need no session, as the server needs none.
 */
export class FakeCardPaymentsApi extends CardPaymentsApi implements IAccountDeletionHook {
    private readonly cards: FakeStore<IPersistedSavedCard>;
    private readonly payments: FakeStore<IPersistedCardPayment>;
    private readonly refunds: FakeStore<IPersistedCardRefund>;
    private isRefusingNext = false;
    private work: Promise<unknown> = Promise.resolve();
    private arrival: IWakeUp | undefined = undefined;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly signedIn: FakeSignedInCustomer,
        private readonly clock: Clock,
        private readonly random: RandomSource,
        private readonly scheduler: Scheduler,
    ) {
        super();
        this.cards = backend.store(SAVED_CARDS_STORE);
        this.payments = backend.store(CARD_PAYMENTS_STORE);
        this.refunds = backend.store(CARD_REFUNDS_STORE);
        backend.afterReset(() => {
            this.isRefusingNext = false;
            void this.serially(() => this.settleArrivals());
        });
    }

    async listCards(): Promise<Result<List<SavedCard>, ReadCardsFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const records = await this.cardsOf(caller.value);
        const cards = List(records).map(fromPersistedSavedCard);
        return succeed(cards);
    }

    async saveCard(request: ISaveCardRequest): Promise<Result<SavedCard, SaveCardFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        return this.serially(() => this.save(caller.value, request));
    }

    async removeCard(cardId: CardId): Promise<Result<null, RemoveCardFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const record = await this.cardOf(caller.value, cardId);
        if (record === undefined) {
            return fail(PaymentFailure.CardNotFound);
        }
        await this.cards.delete(cardId);
        return succeed(null);
    }

    async charge(request: IChargeRequest): Promise<Result<CardPayment, ChargeFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        return this.chargeCustomer(caller.value, request);
    }

    async refund(request: IRefundRequest): Promise<Result<CardRefund, RefundFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        return this.refundCustomer(caller.value, request);
    }

    async paymentOf(
        paymentId: PaymentId,
    ): Promise<Result<ICardPaymentRecord, ReadPaymentFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const record = await this.paymentRecordOf(caller.value, paymentId);
        if (record === undefined) {
            return fail(PaymentFailure.PaymentNotFound);
        }
        const payment = fromPersistedCardPayment(record);
        const refunds = await this.refundsOf(paymentId);
        const refundable = refundableAmount(payment, refunds);
        return succeed({ payment, refunds, refundable });
    }

    /**
     * Charges a customer's saved card as the backend does, with no session: for other fakes that
     * act as the backend, such as Membership's on a renewal. As `charge` otherwise.
     */
    chargeCustomer(
        customerId: CustomerId,
        request: IChargeRequest,
    ): Promise<Result<CardPayment, ChargeFailure>> {
        return this.serially(() => this.chargeNow(customerId, request));
    }

    /**
     * Refunds a customer's card payment as the backend does, with no session: for other fakes
     * that act as the backend, such as Orders' when a part drops. As `refund` otherwise.
     */
    refundCustomer(
        customerId: CustomerId,
        request: IRefundRequest,
    ): Promise<Result<CardRefund, RefundFailure>> {
        return this.serially(() => this.refundNow(customerId, request));
    }

    /** One of a customer's saved cards, or undefined when they have no such card. */
    async savedCardOf(customerId: CustomerId, cardId: CardId): Promise<SavedCard | undefined> {
        const record = await this.cardOf(customerId, cardId);
        return record === undefined ? undefined : fromPersistedSavedCard(record);
    }

    /** Orders in progress are the Orders fake's to report: saved cards hold none. */
    hasActiveOrder(): Promise<boolean> {
        return Promise.resolve(false);
    }

    /**
     * Deletes a deleted customer's saved cards (FND-100, U191), in one transaction; their past
     * payments and refunds stay for accounting, anonymised, so nothing links them to the
     * customer any more (U209).
     */
    async eraseCustomer(customerId: CustomerId): Promise<void> {
        const cards = await this.cards.getAll();
        const payments = await this.payments.getAll();
        const refunds = await this.refunds.getAll();
        const isTheirs = (record: { readonly customerId: string }): boolean =>
            record.customerId === customerId;
        const anonymous = ANONYMISED_CUSTOMER_ID;
        const deletes = cards.filter(isTheirs).map((card) => this.cards.deleting(card.cardId));
        const keptPayments = payments
            .filter(isTheirs)
            .map((record) => this.payments.putting({ ...record, customerId: anonymous }));
        const keptRefunds = refunds
            .filter(isTheirs)
            .map((record) => this.refunds.putting({ ...record, customerId: anonymous }));
        await this.backend.write([...deletes, ...keptPayments, ...keptRefunds]);
    }

    /**
     * Refuses the next charge to a card that would otherwise be approved, as a demo control can
     * ask, then approves again. A reset forgets it.
     */
    refuseNextCharge(): void {
        this.isRefusingNext = true;
    }

    /**
     * Marks every refund due by now as arrived, at its due moment, and has the Scheduler wake it
     * at the next one due (U216). The app initializer calls it once the clock is loaded.
     */
    start(): Promise<void> {
        return this.serially(() => this.settleArrivals());
    }

    /**
     * Makes a refund to a card arrive now, as Demo's control asks, without waiting its 5 days
     * (U216); one arrived already stays as it was. No such refund fails as
     * `payment.refundNotFound`.
     */
    arriveRefundNow(
        refundId: RefundId,
    ): Promise<Result<CardRefund, typeof PaymentFailure.RefundNotFound>> {
        return this.serially(async () => {
            const record = await this.refunds.get(refundId);
            if (record === undefined) {
                return fail(PaymentFailure.RefundNotFound);
            }
            const refund = fromPersistedCardRefund(record);
            if (refund.hasArrived()) {
                return succeed(refund);
            }
            const now = this.clock.now();
            const arrived = refund.arrived(now);
            const stored = arrivedRecord(record, now);
            await this.refunds.put(stored);
            await this.settleArrivals();
            return succeed(arrived);
        });
    }

    private async save(
        customerId: CustomerId,
        request: ISaveCardRequest,
    ): Promise<Result<SavedCard, SaveCardFailure>> {
        const all = await this.cardsOf(customerId);
        const saved = all.find((record) => record.idempotencyKey === request.idempotencyKey);
        if (saved !== undefined) {
            const card = fromPersistedSavedCard(saved);
            return succeed(card);
        }
        const testCard = testCardOf(request.cardNumber);
        if (testCard === undefined) {
            return fail(PaymentFailure.CardNumberInvalid);
        }
        const card = SavedCard.create({
            id: this.random.newId('CardId'),
            cardBrand: testCard.cardBrand,
            lastFour: lastFourOf(testCard),
            expiryMonth: request.expiryMonth,
            expiryYear: request.expiryYear,
            savedAt: this.clock.now(),
        });
        if (card.isExpiredAt(card.savedAt)) {
            return fail(PaymentFailure.CardExpired);
        }
        const { idempotencyKey } = request;
        const { outcome } = testCard;
        const record = toPersistedSavedCard(card, { customerId, idempotencyKey, outcome });
        await this.cards.put(record);
        return succeed(card);
    }

    private async chargeNow(
        customerId: CustomerId,
        request: IChargeRequest,
    ): Promise<Result<CardPayment, ChargeFailure>> {
        const all = await this.payments.getAll();
        const made = all.find(
            (record) =>
                record.customerId === customerId &&
                record.idempotencyKey === request.idempotencyKey,
        );
        if (made !== undefined) {
            const payment = fromPersistedCardPayment(made);
            return succeed(payment);
        }
        const card = await this.cardOf(customerId, request.cardId);
        if (card === undefined) {
            return fail(PaymentFailure.CardNotFound);
        }
        const saved = fromPersistedSavedCard(card);
        const now = this.clock.now();
        if (saved.isExpiredAt(now)) {
            return fail(PaymentFailure.CardExpired);
        }
        if (this.isRefused(card)) {
            return fail(PaymentFailure.CardRefused);
        }
        const { cardBrand, lastFour } = saved;
        const payment = CardPayment.create({
            id: this.random.newId('PaymentId'),
            cardId: request.cardId,
            cardBrand,
            lastFour,
            amount: request.amount,
            purpose: request.purpose,
            paidAt: now,
        });
        const record = toPersistedCardPayment(payment, customerId, request.idempotencyKey);
        await this.payments.put(record);
        return succeed(payment);
    }

    private async refundNow(
        customerId: CustomerId,
        request: IRefundRequest,
    ): Promise<Result<CardRefund, RefundFailure>> {
        const all = await this.refunds.getAll();
        const made = all.find(
            (record) =>
                record.customerId === customerId &&
                record.idempotencyKey === request.idempotencyKey,
        );
        if (made !== undefined) {
            const refund = fromPersistedCardRefund(made);
            return succeed(refund);
        }
        const record = await this.paymentRecordOf(customerId, request.paymentId);
        if (record === undefined) {
            return fail(PaymentFailure.PaymentNotFound);
        }
        const payment = fromPersistedCardPayment(record);
        const earlier = await this.refundsOf(payment.id);
        const allowed = checkRefund(payment, earlier, request.amount);
        if (!allowed.isOk) {
            return allowed;
        }
        const refund = CardRefund.createNew({
            id: this.random.newId('RefundId'),
            paymentId: payment.id,
            amount: request.amount,
            refundedAt: this.clock.now(),
        });
        const stored = toPersistedCardRefund(refund, customerId, request.idempotencyKey);
        await this.refunds.put(stored);
        await this.settleArrivals();
        return succeed(refund);
    }

    /**
     * Marks each refund on its way whose 5 days are over as arrived at the end of them, in one
     * transaction, then has the Scheduler wake it when the next one is due (U216).
     */
    private async settleArrivals(): Promise<void> {
        this.arrival?.cancel();
        this.arrival = undefined;
        const now = this.clock.now();
        const records = await this.refunds.getAll();
        const onTheWay = records
            .map((record) => {
                const refund = fromPersistedCardRefund(record);
                return { record, refund };
            })
            .filter(({ refund }) => !refund.hasArrived());
        const due = onTheWay.filter(({ refund }) => !refund.dueAt().isAfter(now));
        const arrivals = due.map(({ record, refund }) => {
            const dueAt = refund.dueAt();
            const arrived = arrivedRecord(record, dueAt);
            return this.refunds.putting(arrived);
        });
        if (arrivals.length > 0) {
            await this.backend.write(arrivals);
        }
        const next = onTheWay
            .map(({ refund }) => refund.dueAt())
            .filter((at) => at.isAfter(now))
            .reduce<Instant | undefined>(
                (soonest, at) => (soonest === undefined ? at : earlierOf(soonest, at)),
                undefined,
            );
        if (next !== undefined) {
            this.arrival = this.scheduler.wakeAt(next, () => {
                void this.serially(() => this.settleArrivals());
            });
        }
    }

    /** Whether the fake provider refuses a charge to a card: always, or once when told to. */
    private isRefused(card: IPersistedSavedCard): boolean {
        if (outcomeOf(card) === TestCardOutcome.Refuses) {
            return true;
        }
        const isRefusing = this.isRefusingNext;
        this.isRefusingNext = false;
        return isRefusing;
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

    private async cardsOf(customerId: CustomerId): Promise<readonly IPersistedSavedCard[]> {
        const all = await this.cards.getAll();
        return all.filter((record) => record.customerId === customerId).toSorted(bySavedAt);
    }

    private async cardOf(
        customerId: CustomerId,
        cardId: CardId,
    ): Promise<IPersistedSavedCard | undefined> {
        const record = await this.cards.get(cardId);
        return record?.customerId === customerId ? record : undefined;
    }

    private async paymentRecordOf(
        customerId: CustomerId,
        paymentId: PaymentId,
    ): Promise<IPersistedCardPayment | undefined> {
        const record = await this.payments.get(paymentId);
        return record?.customerId === customerId ? record : undefined;
    }

    private async refundsOf(paymentId: PaymentId): Promise<List<CardRefund>> {
        const all = await this.refunds.getAll();
        const records = all
            .filter((record) => record.paymentId === paymentId)
            .toSorted(byRefundedAt);
        return List(records).map(fromPersistedCardRefund);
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
