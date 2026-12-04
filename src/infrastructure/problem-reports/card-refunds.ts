import type { IRefundRequest } from '../../application-core/payments/refund-request';
import type { RefundFailure } from '../../application-core/payments/card-payments-api';
import type { CustomerId } from '../../domain/account/customer-id';
import type { CardRefund } from '../../domain/payments/card-refund';
import type { PaymentId } from '../../domain/payments/payment-id';
import { refundableAmount } from '../../domain/payments/refundable';
import { NO_MONEY } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { CARD_PAYMENTS_STORE, fromPersistedCardPayment } from '../payments/card-payments-store';
import { CARD_REFUNDS_STORE, fromPersistedCardRefund } from '../payments/card-refunds-store';
import type { FakeCardPaymentsApi } from '../payments/fake-card-payments-api';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';

/** Refunds to a customer's card, as the backend makes them, with no session. */
export interface ICardRefunds {
    /** What is left of a customer's card payment to refund; nothing for no such payment. */
    refundableOf(customerId: CustomerId, paymentId: PaymentId): Promise<Money>;
    /** Refunds some of a customer's card payment; the same key gives the refund already made. */
    refundCustomer(
        customerId: CustomerId,
        request: IRefundRequest,
    ): Promise<Result<CardRefund, RefundFailure>>;
}

/** Card refunds through Payments' fake, reading what is left to refund from its stores. */
export class PaymentsCardRefunds implements ICardRefunds {
    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly payments: Pick<FakeCardPaymentsApi, 'refundCustomer'>,
    ) {}

    async refundableOf(customerId: CustomerId, paymentId: PaymentId): Promise<Money> {
        const record = await this.backend.store(CARD_PAYMENTS_STORE).get(paymentId);
        if (record?.customerId !== customerId) {
            return NO_MONEY;
        }
        const payment = fromPersistedCardPayment(record);
        const all = await this.backend.store(CARD_REFUNDS_STORE).getAll();
        const refunds = all
            .filter((refund) => refund.paymentId === paymentId)
            .map(fromPersistedCardRefund);
        return refundableAmount(payment, refunds);
    }

    refundCustomer(
        customerId: CustomerId,
        request: IRefundRequest,
    ): Promise<Result<CardRefund, RefundFailure>> {
        return this.payments.refundCustomer(customerId, request);
    }
}
