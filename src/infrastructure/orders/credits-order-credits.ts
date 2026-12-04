import type { IReturnCreditsRequest } from '../../application-core/credits/return-credits-request';
import type { ISpendCreditsRequest } from '../../application-core/credits/spend-credits-request';
import type { CustomerId } from '../../domain/account/customer-id';
import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { Clock } from '../../application-core/system/time/clock';
import type { FakeCreditsApi } from '../credits/fake-credits-api';
import type { IReturnPartRequest, OrderSpendFailure } from './order-credits';
import { OrderCredits } from './order-credits';

/**
 * The Orders fake's credits, served by the Credits fake as the backend: a named customer's
 * balance, spends and returns, with no session and no "fail the next call".
 */
export class CreditsOrderCredits extends OrderCredits {
    constructor(
        private readonly credits: FakeCreditsApi,
        private readonly clock: Clock,
    ) {
        super();
    }

    balanceAt(customerId: CustomerId, at: Instant): Promise<Money> {
        return this.credits.balanceOf(customerId, at);
    }

    async spend(
        customerId: CustomerId,
        request: ISpendCreditsRequest,
    ): Promise<Result<CreditSpendId, OrderSpendFailure>> {
        const spent = await this.credits.spendFor(customerId, request);
        return spent.isOk ? succeed(spent.value.id) : spent;
    }

    async returnSpend(customerId: CustomerId, request: IReturnCreditsRequest): Promise<void> {
        await this.credits.returnSpendFor(customerId, request);
    }

    async returnPart(customerId: CustomerId, request: IReturnPartRequest): Promise<void> {
        const at = this.clock.now();
        await this.credits.returnPartFor(customerId, { ...request, at });
    }
}
