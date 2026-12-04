import type { IChargeRequest } from '../../application-core/payments/charge-request';
import type { IRefundRequest } from '../../application-core/payments/refund-request';
import type { CustomerId } from '../../domain/account/customer-id';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import type { PaymentId } from '../../domain/payments/payment-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeCardPaymentsApi } from '../payments/fake-card-payments-api';
import type { OrderChargeFailure } from './order-card-payments';
import { OrderCardPayments } from './order-card-payments';

/**
 * The Orders fake's card payments, served by the Payments fake as the backend: charges and
 * refunds for a named customer, with no session and no "fail the next call".
 */
export class PaymentsOrderCardPayments extends OrderCardPayments {
    constructor(private readonly payments: FakeCardPaymentsApi) {
        super();
    }

    async charge(
        customerId: CustomerId,
        request: IChargeRequest,
    ): Promise<Result<PaymentId, OrderChargeFailure>> {
        const charged = await this.payments.chargeCustomer(customerId, request);
        if (charged.isOk) {
            return succeed(charged.value.id);
        }
        const { code } = charged;
        if (
            code === PaymentFailure.CardNotFound ||
            code === PaymentFailure.CardRefused ||
            code === PaymentFailure.CardExpired
        ) {
            return fail(code);
        }
        throw new Error(`The Payments fake refused a charge with ${code}.`);
    }

    async refund(customerId: CustomerId, request: IRefundRequest): Promise<void> {
        await this.payments.refundCustomer(customerId, request);
    }
}
