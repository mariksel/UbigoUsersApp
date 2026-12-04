import { afterEach, describe, expect, it } from 'vitest';

import type { IRefundRequest } from '../../application-core/payments/refund-request';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { toCustomerId } from '../../domain/account/customer-id';
import { CardBrand } from '../../domain/payments/card-brand';
import { toCardId } from '../../domain/payments/card-id';
import { CardPayment } from '../../domain/payments/card-payment';
import { CardRefund } from '../../domain/payments/card-refund';
import { toCardLastFour } from '../../domain/payments/numbers';
import { toPaymentId } from '../../domain/payments/payment-id';
import { PaymentPurpose } from '../../domain/payments/payment-purpose';
import { toRefundId } from '../../domain/payments/refund-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toMoney } from '../../domain/system/money/numbers';
import { succeed } from '../../domain/system/results/result';
import { CARD_PAYMENTS_STORE, toPersistedCardPayment } from '../payments/card-payments-store';
import { CARD_REFUNDS_STORE, toPersistedCardRefund } from '../payments/card-refunds-store';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { PaymentsCardRefunds } from './card-refunds';

const CUSTOMER_ID = toCustomerId('customer-1');
const SOMEONE_ELSE = toCustomerId('someone-else');
const PAYMENT_ID = toPaymentId('payment-1');
const KEY = toIdempotencyKey('key-1');
const PAID = toMoney(2000);
const REFUNDED = toMoney(500);

const PAYMENT = CardPayment.create({
    id: PAYMENT_ID,
    cardId: toCardId('card-1'),
    cardBrand: CardBrand.Visa,
    lastFour: toCardLastFour('4242'),
    amount: PAID,
    purpose: PaymentPurpose.Order,
    paidAt: MANUAL_CLOCK_START,
});

const REFUND = CardRefund.createNew({
    id: toRefundId('refund-1'),
    paymentId: PAYMENT_ID,
    amount: REFUNDED,
    refundedAt: MANUAL_CLOCK_START,
});

const OPENED: IndexedDbFakeBackendData[] = [];

/** Card refunds over a fake backend holding the test payment, with one refund of it. */
async function testRefunds(asked: IRefundRequest[] = []): Promise<PaymentsCardRefunds> {
    const { backend } = testFakeBackend();
    OPENED.push(backend);
    const payment = toPersistedCardPayment(PAYMENT, CUSTOMER_ID, KEY);
    const refund = toPersistedCardRefund(REFUND, CUSTOMER_ID, KEY);
    await backend.store(CARD_PAYMENTS_STORE).put(payment);
    await backend.store(CARD_REFUNDS_STORE).put(refund);
    const payments = {
        refundCustomer: (
            _customerId: unknown,
            request: IRefundRequest,
        ): ReturnType<PaymentsCardRefunds['refundCustomer']> => {
            asked.push(request);
            const result = succeed(REFUND);
            return Promise.resolve(result);
        },
    };
    return new PaymentsCardRefunds(backend, payments);
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe("card refunds, through Payments' fake", () => {
    it('leave what the payment paid less what was refunded of it', async () => {
        const refunds = await testRefunds();

        const left = await refunds.refundableOf(CUSTOMER_ID, PAYMENT_ID);

        expect(left).toBe(PAID - REFUNDED);
    });

    it.each([
        ['an unknown payment', CUSTOMER_ID, toPaymentId('unknown')],
        ["another customer's payment", SOMEONE_ELSE, PAYMENT_ID],
    ])('leave nothing of %s', async (_case, customerId, paymentId) => {
        const refunds = await testRefunds();

        const left = await refunds.refundableOf(customerId, paymentId);

        expect(left).toBe(0);
    });

    it("refund through Payments' fake", async () => {
        const asked: IRefundRequest[] = [];
        const refunds = await testRefunds(asked);
        const request = { paymentId: PAYMENT_ID, amount: REFUNDED, idempotencyKey: KEY };

        const result = await refunds.refundCustomer(CUSTOMER_ID, request);

        expect(result).toEqual({ isOk: true, value: REFUND });
        expect(asked).toEqual([request]);
    });
});
