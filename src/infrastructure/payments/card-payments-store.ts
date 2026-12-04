import type { CustomerId } from '../../domain/account/customer-id';
import { CardBrand } from '../../domain/payments/card-brand';
import { toCardId } from '../../domain/payments/card-id';
import { CardPayment } from '../../domain/payments/card-payment';
import { toCardLastFour } from '../../domain/payments/numbers';
import { toPaymentId } from '../../domain/payments/payment-id';
import { PaymentPurpose } from '../../domain/payments/payment-purpose';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toMoney } from '../../domain/system/money/numbers';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedCardPayment } from './persisted-card-payment';
import { CARD_PAYMENT_SCHEMA_VERSION, isPersistedCardPayment } from './persisted-card-payment';
import { sampleCardPayments } from './sample-cards';
import { oneOf } from './stored-values';

/**
 * The fake backend's `card-payments` store: every charge to a saved card
 * (docs/design/data/persistence.md#data-ownership). It starts, and a reset restarts it, with the
 * payments for the sample gift cards (U212).
 */
export const CARD_PAYMENTS_STORE: IStoreDefinition<IPersistedCardPayment> = {
    database: StorageDatabase.FakeBackend,
    name: 'card-payments',
    schemaVersion: CARD_PAYMENT_SCHEMA_VERSION,
    seedVersion: 2,
    keyOf: (record) => record.paymentId,
    seed: ({ now }) => sampleCardPayments(now),
    migrations: [],
    isRecord: isPersistedCardPayment,
};

/** A card payment as it is stored, with the customer and the key of the call that made it. */
export function toPersistedCardPayment(
    payment: CardPayment,
    customerId: CustomerId,
    idempotencyKey: IdempotencyKey,
): IPersistedCardPayment {
    return {
        schemaVersion: CARD_PAYMENT_SCHEMA_VERSION,
        paymentId: payment.id,
        customerId,
        idempotencyKey,
        cardId: payment.cardId,
        cardBrand: payment.cardBrand,
        lastFour: payment.lastFour,
        amount: payment.amount,
        purpose: payment.purpose,
        paidAt: toIsoTime(payment.paidAt),
    };
}

const BRANDS: readonly CardBrand[] = Object.values(CardBrand);
const PURPOSES: readonly PaymentPurpose[] = Object.values(PaymentPurpose);

/** A stored card payment as the domain's. */
export function fromPersistedCardPayment(record: IPersistedCardPayment): CardPayment {
    return CardPayment.create({
        id: toPaymentId(record.paymentId),
        cardId: toCardId(record.cardId),
        cardBrand: oneOf(BRANDS, record.cardBrand),
        lastFour: toCardLastFour(record.lastFour),
        amount: toMoney(record.amount),
        purpose: oneOf(PURPOSES, record.purpose),
        paidAt: fromIsoTime(record.paidAt),
    });
}
