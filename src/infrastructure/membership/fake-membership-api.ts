import { List } from 'immutable';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { IJoinMembershipRequest } from '../../application-core/membership/join-membership-request';
import type {
    CancelMembershipFailure,
    JoinMembershipFailure,
    ReadMembershipFailure,
} from '../../application-core/membership/membership-api';
import { MembershipApi } from '../../application-core/membership/membership-api';
import type { IMembershipSnapshot } from '../../application-core/membership/membership-snapshot';
import { membershipSnapshotAt } from '../../application-core/membership/membership-snapshot';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { IAccountDeletionHook } from '../account/account-deletion-hook';
import type { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import { Membership } from '../../domain/membership/membership';
import { MembershipFailure } from '../../domain/membership/membership-failure';
import { isMemberAt, isOverAt, monthsDue } from '../../domain/membership/membership-periods';
import { MEMBERSHIP_MONTHLY_PRICE } from '../../domain/membership/membership-terms';
import { MembershipVersion } from '../../domain/membership/membership-version';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import { PaymentPurpose } from '../../domain/payments/payment-purpose';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { FakeCardPaymentsApi } from '../payments/fake-card-payments-api';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IStoredMembership } from './memberships-store';
import {
    fromPersistedMembership,
    MEMBERSHIPS_STORE,
    toPersistedMembership,
} from './memberships-store';
import type { IPersistedMembership } from './persisted-membership';

/** The signed-in customer, or the failure to answer with. */
type Caller = Result<CustomerId, typeof AccountFailure.SessionEnded | NetworkFailure>;

/** A new membership's version: nothing paid, unpaid or cancelled yet. */
const NEW_VERSION = MembershipVersion.create({
    paidMonths: List(),
    unpaidMonthAt: null,
    cancelledAt: null,
});

/**
 * The backend's memberships while the fakes are bound (docs/design/modules/membership.md). It
 * keeps each customer's latest membership in the fake backend's `memberships` store, and works
 * the trial and the paid months out from the clock: each month due by now is charged, 1,500 ALL,
 * to the member's card through the Payments fake when the membership is next read, in order
 * (FND-78). A refused month is retried at each read for 3 days from its start; then the
 * membership ends. Each customer has one free trial ever; a customer whose membership is over
 * can join again, paying the first month at once (FND-100).
 *
 * Other fakes that act as the backend, such as Orders' when it prices free delivery, ask
 * `isCustomerMemberAt`, which needs no session.
 */
export class FakeMembershipApi extends MembershipApi implements IAccountDeletionHook {
    private readonly store: FakeStore<IPersistedMembership>;
    private work: Promise<unknown> = Promise.resolve();

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly signedIn: FakeSignedInCustomer,
        private readonly payments: FakeCardPaymentsApi,
        private readonly clock: Clock,
        private readonly random: RandomSource,
    ) {
        super();
        this.store = backend.store(MEMBERSHIPS_STORE);
    }

    async membership(): Promise<Result<IMembershipSnapshot | undefined, ReadMembershipFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const stored = await this.serially(() => this.renewed(caller.value));
        const snapshot = stored === undefined ? undefined : this.snapshotOf(stored);
        return succeed(snapshot);
    }

    async join(
        request: IJoinMembershipRequest,
    ): Promise<Result<IMembershipSnapshot, JoinMembershipFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        return this.serially(() => this.joinNow(caller.value, request));
    }

    async cancel(): Promise<Result<IMembershipSnapshot, CancelMembershipFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        return this.serially(() => this.cancelNow(caller.value));
    }

    async isMemberAt(at: Instant): Promise<Result<boolean, ReadMembershipFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const isMember = await this.isCustomerMemberAt(caller.value, at);
        return succeed(isMember);
    }

    /**
     * Whether a customer has the member's benefits at a moment, as the backend knows with no
     * session: for other fakes that act as the backend. Months due by now are charged first.
     */
    async isCustomerMemberAt(customerId: CustomerId, at: Instant): Promise<boolean> {
        const stored = await this.serially(() => this.renewed(customerId));
        return stored !== undefined && isMemberAt(stored.membership, stored.version, at);
    }

    /** Orders in progress are the Orders fake's to report: a membership holds none. */
    hasActiveOrder(): Promise<boolean> {
        return Promise.resolve(false);
    }

    /**
     * Cancels a deleted customer's membership at once, with no refund, by forgetting it
     * (FND-100, U191).
     */
    eraseCustomer(customerId: CustomerId): Promise<void> {
        return this.serially(() => this.store.delete(customerId));
    }

    private async joinNow(
        customerId: CustomerId,
        request: IJoinMembershipRequest,
    ): Promise<Result<IMembershipSnapshot, JoinMembershipFailure>> {
        const existing = await this.renewed(customerId);
        if (existing?.idempotencyKey === request.idempotencyKey) {
            const snapshot = this.snapshotOf(existing);
            return succeed(snapshot);
        }
        if (existing !== undefined && !this.isOver(existing)) {
            return fail(MembershipFailure.AlreadyMember);
        }
        const card = await this.payments.savedCardOf(customerId, request.cardId);
        if (card === undefined) {
            return fail(PaymentFailure.CardNotFound);
        }
        const hasTrial = existing === undefined;
        const now = this.clock.now();
        if (card.isExpiredAt(now)) {
            return fail(PaymentFailure.CardExpired);
        }
        const membership = Membership.create({
            id: this.random.newId('MembershipId'),
            customerId,
            cardId: card.id,
            joinedAt: now,
            hasTrial,
        });
        const joined = await this.withMonthsCharged({
            membership,
            version: NEW_VERSION,
            idempotencyKey: request.idempotencyKey,
        });
        if (joined.version.unpaidMonthAt !== null) {
            return fail(PaymentFailure.CardRefused);
        }
        await this.save(joined);
        const snapshot = this.snapshotOf(joined);
        return succeed(snapshot);
    }

    private async cancelNow(
        customerId: CustomerId,
    ): Promise<Result<IMembershipSnapshot, CancelMembershipFailure>> {
        const stored = await this.renewed(customerId);
        if (stored === undefined || this.isOver(stored)) {
            return fail(MembershipFailure.NotMember);
        }
        if (stored.version.cancelledAt !== null) {
            return fail(MembershipFailure.AlreadyCancelled);
        }
        const now = this.clock.now();
        const version = stored.version.cancelled(now);
        const cancelled = { ...stored, version };
        await this.save(cancelled);
        const snapshot = this.snapshotOf(cancelled);
        return succeed(snapshot);
    }

    /**
     * A customer's membership with every month due by now charged, saved when anything changed.
     * Undefined when they never joined.
     */
    private async renewed(customerId: CustomerId): Promise<IStoredMembership | undefined> {
        const record = await this.store.get(customerId);
        if (record === undefined) {
            return undefined;
        }
        const stored = fromPersistedMembership(record);
        const renewed = await this.withMonthsCharged(stored);
        if (renewed.version !== stored.version) {
            await this.save(renewed);
        }
        return renewed;
    }

    /**
     * A membership with every month due by now charged, in order, until the card refuses one,
     * which stays unpaid to be retried at the next read, for 3 days from its start (FND-100).
     */
    private async withMonthsCharged(stored: IStoredMembership): Promise<IStoredMembership> {
        const now = this.clock.now();
        const due = monthsDue(stored.membership, stored.version, now);
        let { version } = stored;
        for (const startsAt of due) {
            version = await this.chargeMonth(stored.membership, version, startsAt);
            if (version.unpaidMonthAt !== null) {
                break;
            }
        }
        return { ...stored, version };
    }

    /**
     * The version with a month paid, or unpaid when the card would not pay for it. A month's key
     * stays the same across retries: the card is charged again only while no charge was made.
     */
    private async chargeMonth(
        membership: Membership,
        version: MembershipVersion,
        startsAt: Instant,
    ): Promise<MembershipVersion> {
        const index = version.paidMonths.size;
        const idempotencyKey = toIdempotencyKey(`${membership.id}.${index}`);
        const charged = await this.payments.chargeCustomer(membership.customerId, {
            cardId: membership.cardId,
            amount: MEMBERSHIP_MONTHLY_PRICE,
            purpose: PaymentPurpose.Membership,
            idempotencyKey,
        });
        if (!charged.isOk) {
            return version.withUnpaidMonth(startsAt);
        }
        return version.withPaidMonth({ startsAt, paymentId: charged.value.id });
    }

    private isOver({ membership, version }: IStoredMembership): boolean {
        const now = this.clock.now();
        return isOverAt(membership, version, now);
    }

    private snapshotOf({ membership, version }: IStoredMembership): IMembershipSnapshot {
        const now = this.clock.now();
        return membershipSnapshotAt(membership, version, now);
    }

    private async save(stored: IStoredMembership): Promise<void> {
        const record = toPersistedMembership(stored);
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
