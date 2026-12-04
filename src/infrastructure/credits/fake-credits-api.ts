import { AccountFailure } from '../../application-core/account/account-failure';
import type { ICreditWallet } from '../../application-core/credits/credit-wallet';
import type {
    ReadCreditsFailure,
    ReturnCreditsFailure,
    SpendCreditsFailure,
} from '../../application-core/credits/credits-api';
import { CreditsApi } from '../../application-core/credits/credits-api';
import type { IReturnCreditsRequest } from '../../application-core/credits/return-credits-request';
import type { ISpendCreditsRequest } from '../../application-core/credits/spend-credits-request';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import { toCustomerId } from '../../domain/account/customer-id';
import { CreditFailure } from '../../domain/credits/credit-failure';
import { CreditGrant } from '../../domain/credits/credit-grant';
import type { CreditGrantId } from '../../domain/credits/credit-grant-id';
import type {
    ICreditLedgerChange,
    IReturnPartOfCredits,
    ReturnFailure,
    ReturnPartFailure,
    SpendFailure,
} from '../../domain/credits/credit-ledger';
import { CreditLedger } from '../../domain/credits/credit-ledger';
import type { CreditSpend } from '../../domain/credits/credit-spend';
import { NO_MONEY } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import type { FailureCode, Result } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { fail, succeed } from '../../domain/system/results/result';
import { required } from '../../domain/system/validation/required';
import type { IAccountDeletionHook } from '../account/account-deletion-hook';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type {
    GrantCreditsFailure,
    ICreditGrants,
    IGrantCreditsRequest,
    IOrderCreditReturns,
    IReturnOrderCreditsRequest,
} from './credit-grants';
import {
    CREDITS_STORE,
    fromPersistedCreditLedger,
    toPersistedCreditLedger,
} from './credits-store';
import type { IPersistedCreditLedger } from './persisted-credit-ledger';

/** A change to a customer's ledger: the result it comes to, and the ledger to keep. */
interface ILedgerOutcome<TValue, TCode extends FailureCode> {
    readonly result: Result<TValue, TCode>;
    readonly ledger: CreditLedger;
}

/** Why Demo could not expire a grant. */
export type ExpireGrantFailure = typeof CreditFailure.GrantNotFound;

/** The outcome of a ledger change that gives a spend, from the domain's result. */
function spendOutcome<TCode extends FailureCode>(
    ledger: CreditLedger,
    result: Result<ICreditLedgerChange, TCode>,
): ILedgerOutcome<CreditSpend, TCode> {
    if (!result.isOk) {
        return { result, ledger };
    }
    const spent = succeed(result.value.spend);
    return { result: spent, ledger: result.value.ledger };
}

/**
 * The credit ledger while the fakes are bound (docs/design/modules/credits.md): each customer's
 * grants and spends, kept together in the fake backend's `credits` store. The balance and what
 * has expired are worked out from the stored times and the clock, so a grant expires on the
 * clock with nothing to wake (FND-68).
 *
 * Besides the port, it grants credits for the other fakes (`ICreditGrants`), serves the Orders
 * fake's credits on the backend's side (balance, spend, and returning a spend whole or in part),
 * deletes a deleted account's credits, and offers Demo a grant expired at once.
 */
export class FakeCreditsApi
    extends CreditsApi
    implements ICreditGrants, IOrderCreditReturns, IAccountDeletionHook
{
    private readonly store: FakeStore<IPersistedCreditLedger>;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly signedIn: Pick<FakeSignedInCustomer, 'customerId'>,
        private readonly clock: Clock,
        private readonly random: RandomSource,
    ) {
        super();
        this.store = backend.store(CREDITS_STORE);
    }

    async wallet(): Promise<Result<ICreditWallet, ReadCreditsFailure>> {
        const customer = await this.customer();
        if (!customer.isOk) {
            return customer;
        }
        const ledger = await this.ledgerOf(customer.value);
        const now = this.clock.now();
        const wallet: ICreditWallet = {
            balance: ledger.balanceAt(now),
            expiringSoon: ledger.expiringSoonAt(now),
            grants: ledger.availableAt(now),
        };
        return succeed(wallet);
    }

    async spend(request: ISpendCreditsRequest): Promise<Result<CreditSpend, SpendCreditsFailure>> {
        const customer = await this.customer();
        if (!customer.isOk) {
            return customer;
        }
        const id = this.random.newId('CreditSpendId');
        const at = this.clock.now();
        return this.change(customer.value, (ledger) => {
            const result = ledger.spend({ ...request, id, at });
            return spendOutcome(ledger, result);
        });
    }

    async returnSpend(
        request: IReturnCreditsRequest,
    ): Promise<Result<CreditSpend, ReturnCreditsFailure>> {
        const customer = await this.customer();
        if (!customer.isOk) {
            return customer;
        }
        const at = this.clock.now();
        return this.change(customer.value, (ledger) => {
            const result = ledger.returnSpend({ ...request, at });
            return spendOutcome(ledger, result);
        });
    }

    /**
     * Grants credits to a customer, earned now, once for each idempotency key. The backend does
     * this on its own side, so Demo's "fail the next call" switch, which stands for the app's
     * network, is left for the app's next call.
     */
    grant(request: IGrantCreditsRequest): Promise<Result<CreditGrant, GrantCreditsFailure>> {
        if (request.amount <= 0) {
            const refused = fail(CreditFailure.NoAmount);
            return Promise.resolve(refused);
        }
        const id = this.random.newId('CreditGrantId');
        const earnedAt = this.clock.now();
        return this.change(request.customerId, (ledger) => {
            const existing = ledger.grantWithKey(request.idempotencyKey);
            if (existing !== undefined) {
                return { result: succeed(existing), ledger };
            }
            const grant = CreditGrant.createNew({
                id,
                idempotencyKey: request.idempotencyKey,
                source: request.source,
                amount: request.amount,
                earnedAt,
            });
            const granted = ledger.withGrant(grant);
            return { result: succeed(grant), ledger: granted };
        });
    }

    /**
     * Demo's "expire a credit grant now": the grant, in whichever customer's ledger holds it,
     * expires at the clock's time now, so it no longer counts.
     */
    async expireGrant(grantId: CreditGrantId): Promise<Result<CreditGrant, ExpireGrantFailure>> {
        const records = await this.store.getAll();
        const holder = records.find((record) =>
            record.grants.some((grant) => grant.id === grantId),
        );
        if (holder === undefined) {
            return fail(CreditFailure.GrantNotFound);
        }
        const customerId = toCustomerId(holder.customerId);
        const at = this.clock.now();
        return this.change(customerId, (ledger) => {
            const expired = ledger.expiringGrant(grantId, at);
            if (expired === undefined) {
                return { result: fail(CreditFailure.GrantNotFound), ledger };
            }
            const found = expired.grants.get(grantId);
            const grant = required(found, 'the expired grant');
            return { result: succeed(grant), ledger: expired };
        });
    }

    /**
     * A customer's balance of unexpired credits at a moment, as the backend reads it on its own
     * side, for checkout: no session, and Demo's "fail the next call" is left alone.
     */
    async balanceOf(customerId: CustomerId, at: Instant): Promise<Money> {
        const ledger = await this.ledgerOf(customerId);
        return ledger.balanceAt(at);
    }

    /**
     * Spends a named customer's credits on the backend's side, as checkout does when an order is
     * placed or a tip added; the same key gives the same spend (FND-67).
     */
    spendFor(
        customerId: CustomerId,
        request: ISpendCreditsRequest,
    ): Promise<Result<CreditSpend, SpendFailure>> {
        const id = this.random.newId('CreditSpendId');
        const at = this.clock.now();
        return this.change(customerId, (ledger) => {
            const result = ledger.spend({ ...request, id, at });
            return spendOutcome(ledger, result);
        });
    }

    /**
     * Returns a named customer's whole spend, or what is still spent of it, on the backend's
     * side, as when its order is declined or cancelled (FND-69).
     */
    returnSpendFor(
        customerId: CustomerId,
        request: IReturnCreditsRequest,
    ): Promise<Result<CreditSpend, ReturnFailure>> {
        const at = this.clock.now();
        return this.change(customerId, (ledger) => {
            const result = ledger.returnSpend({ ...request, at });
            return spendOutcome(ledger, result);
        });
    }

    /**
     * Returns part of a named customer's spend on the backend's side, as when its order's total
     * goes down after it was placed (FND-100, U148).
     */
    returnPartFor(
        customerId: CustomerId,
        request: IReturnPartOfCredits,
    ): Promise<Result<CreditSpend, ReturnPartFailure>> {
        return this.change(customerId, (ledger) => {
            const result = ledger.returnPart(request);
            return spendOutcome(ledger, result);
        });
    }

    async returnOrderCredits(request: IReturnOrderCreditsRequest): Promise<Money> {
        const { customerId, orderId, idempotencyKey } = request;
        const ledger = await this.ledgerOf(customerId);
        const spend = ledger.spends.find(
            (each) => each.orderId === orderId && each.returnedAt === null,
        );
        if (spend === undefined) {
            return NO_MONEY;
        }
        const known = spend.partReturnWithKey(idempotencyKey);
        if (known !== undefined) {
            return known.amount;
        }
        const left = spend.leftSpent();
        const most = Math.min(request.amount, left);
        const amount = toMoney(most);
        if (amount === NO_MONEY) {
            return NO_MONEY;
        }
        const at = this.clock.now();
        const returned = await this.returnPartFor(customerId, {
            spendId: spend.id,
            amount,
            idempotencyKey,
            at,
        });
        return returned.isOk ? amount : NO_MONEY;
    }

    /** No order is kept here, so credits never stop an account's deletion. */
    hasActiveOrder(): Promise<boolean> {
        return Promise.resolve(false);
    }

    /** Deletes a deleted customer's credits, as deleting the account does (FND-100, U191). */
    async eraseCustomer(customerId: CustomerId): Promise<void> {
        await this.store.delete(customerId);
    }

    /** The signed-in customer, after Demo's "fail the next call" switch has had its say. */
    private async customer(): Promise<Result<CustomerId, ReadCreditsFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.signedIn.customerId();
        return customerId === undefined ? fail(AccountFailure.SessionEnded) : succeed(customerId);
    }

    private async ledgerOf(customerId: CustomerId): Promise<CreditLedger> {
        const record = await this.store.get(customerId);
        return record === undefined
            ? CreditLedger.empty(customerId)
            : fromPersistedCreditLedger(record);
    }

    /**
     * Reads a customer's ledger and keeps what a change makes of it, in one transaction, so no
     * other change comes between, as two spends sent at once would. The change's result.
     */
    private async change<TValue, TCode extends FailureCode>(
        customerId: CustomerId,
        change: (ledger: CreditLedger) => ILedgerOutcome<TValue, TCode>,
    ): Promise<Result<TValue, TCode>> {
        let outcome: ILedgerOutcome<TValue, TCode> | undefined;
        await this.store.update(customerId, (current) => {
            const ledger =
                current === undefined
                    ? CreditLedger.empty(customerId)
                    : fromPersistedCreditLedger(current);
            outcome = change(ledger);
            return toPersistedCreditLedger(outcome.ledger);
        });
        return required(outcome, 'the outcome of a change to the credit ledger').result;
    }
}
