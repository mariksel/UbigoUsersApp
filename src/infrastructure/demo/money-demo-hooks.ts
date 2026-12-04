import { AccountFailure } from '../../application-core/account/account-failure';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { toDemoOutcome } from '../../application-core/demo/demo-outcome';
import type { IMembershipSnapshot } from '../../application-core/membership/membership-snapshot';
import { membershipSnapshotAt } from '../../application-core/membership/membership-snapshot';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import type { CreditGrant } from '../../domain/credits/credit-grant';
import type { CreditGrantId } from '../../domain/credits/credit-grant-id';
import { Membership } from '../../domain/membership/membership';
import { MembershipFailure } from '../../domain/membership/membership-failure';
import { isOverAt } from '../../domain/membership/membership-periods';
import { MembershipVersion } from '../../domain/membership/membership-version';
import type { CardId } from '../../domain/payments/card-id';
import type { CardRefund } from '../../domain/payments/card-refund';
import type { RefundId } from '../../domain/payments/refund-id';
import { toCardId } from '../../domain/payments/card-id';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import { toCount } from '../../domain/system/math/math';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import { CREDITS_STORE, fromPersistedCreditLedger } from '../credits/credits-store';
import type { FakeCreditsApi } from '../credits/fake-credits-api';
import type { FakeMembershipApi } from '../membership/fake-membership-api';
import type { IStoredMembership } from '../membership/memberships-store';
import {
    fromPersistedMembership,
    MEMBERSHIPS_STORE,
    toPersistedMembership,
} from '../membership/memberships-store';
import { CARD_REFUNDS_STORE, fromPersistedCardRefund } from '../payments/card-refunds-store';
import type { FakeCardPaymentsApi } from '../payments/fake-card-payments-api';
import { SAVED_CARDS_STORE } from '../payments/saved-cards-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';

/** The refund made first comes first. */
const byOldest = (first: CardRefund, second: CardRefund): number =>
    first.refundedAt.epochMilliseconds - second.refundedAt.epochMilliseconds;

/** The most times the join date is moved back to bring the next month's start to now. */
const MOST_SHIFTS = 4;

/** What the money fakes need of the demo controls. */
export interface IMoneyFakes {
    /** System's fake backend, for the memberships, saved cards and credits stores. */
    readonly backend: IndexedDbFakeBackendData;
    /** The customer the controls act for. */
    readonly signedIn: FakeSignedInCustomer;
    /** Payments' fake, which refuses the next charge. */
    readonly payments: FakeCardPaymentsApi;
    /** Credits' fake, which expires a grant. */
    readonly credits: FakeCreditsApi;
    /** Membership's fake, which joins, and charges the months due when a membership is read. */
    readonly membership: FakeMembershipApi;
    /** The time. */
    readonly clock: Clock;
    /** Keys for a membership the controls start. */
    readonly random: RandomSource;
}

/**
 * A membership whose next month starts by a moment: its join date moved back until it does, so
 * the trial or the paid month in progress ends then. Calendar months differ in length, so it is
 * moved a few times at most, each by how far the start still is after the moment.
 */
function withNextMonthBy(stored: IStoredMembership, moment: Instant): IStoredMembership {
    const index = toCount(stored.version.paidMonths.size);
    let { membership } = stored;
    for (let shift = 0; shift < MOST_SHIFTS; shift += 1) {
        const startsAt = membership.monthStartsAt(index);
        if (!startsAt.isAfter(moment)) {
            break;
        }
        const gap = startsAt.since(moment);
        const joinedAt = membership.joinedAt.minus(gap);
        const { id, customerId, cardId, hasTrial } = membership;
        membership = Membership.create({ id, customerId, cardId, joinedAt, hasTrial });
    }
    return { ...stored, membership };
}

/**
 * The demo controls' hooks on the money fakes (I02-E08-025): Payments refuses the next charge
 * and makes a refund to a card arrive now (U216);
 * Credits lists and expires the signed-in customer's grants; Membership's controls start a
 * membership, end it now, or bring its renewal to now. The backend's API has no such calls, so
 * they work on the fakes' stores with the modules' own rules, and none of them asks the "fail the
 * next call" switch, which stays for the screens.
 */
export class MoneyDemoHooks {
    constructor(private readonly fakes: IMoneyFakes) {}

    /** The next charge to a card is refused, whatever it pays for. */
    refuseNextCharge(): Promise<DemoOutcome> {
        this.fakes.payments.refuseNextCharge();
        const done = succeed(undefined);
        return Promise.resolve(done);
    }

    /** The signed-in customer's membership as it stands now, or undefined for none. */
    async membership(): Promise<IMembershipSnapshot | undefined> {
        const customerId = await this.fakes.signedIn.customerId();
        if (customerId === undefined) {
            return undefined;
        }
        const stored = await this.renewed(customerId);
        const now = this.fakes.clock.now();
        return stored === undefined
            ? undefined
            : membershipSnapshotAt(stored.membership, stored.version, now);
    }

    /**
     * Starts a membership for the signed-in customer on their first saved card, through
     * Membership's own join: with the free trial if they never had one, else charging the first
     * month at once, and starting nothing if the card refuses it (FND-78, FND-100). Joining asks
     * the "fail the next call" switch, so while that switch is set the control refuses at once
     * instead, and the failure stays for the screens.
     */
    startMembership(): Promise<DemoOutcome> {
        return this.forCustomer(async (customerId) => {
            if (this.fakes.backend.isNextCallFailing()) {
                return fail(NetworkFailure.Unavailable);
            }
            const cardId = await this.firstCardOf(customerId);
            if (cardId === undefined) {
                return fail(PaymentFailure.CardNotFound);
            }
            const idempotencyKey = this.fakes.random.newId('IdempotencyKey');
            const joined = await this.fakes.membership.join({ cardId, idempotencyKey });
            return toDemoOutcome(joined);
        });
    }

    /** Ends the signed-in customer's membership now, benefits and all, with no charge. */
    endMembership(): Promise<DemoOutcome> {
        return this.forCurrent((stored) => {
            const now = this.fakes.clock.now();
            const ending = withNextMonthBy(stored, now);
            const index = toCount(ending.version.paidMonths.size);
            const endsAt = ending.membership.monthStartsAt(index);
            const { paidMonths, unpaidMonthAt } = ending.version;
            const version = MembershipVersion.create({
                paidMonths,
                unpaidMonthAt,
                cancelledAt: endsAt,
            });
            return { ...ending, version };
        });
    }

    /**
     * Ends the trial or the paid month in progress now, so the next month is charged at once, or,
     * for a cancelled membership, its benefits end now (FND-78, FND-100).
     */
    renewMembershipNow(): Promise<DemoOutcome> {
        return this.forCurrent((stored) => {
            const now = this.fakes.clock.now();
            return withNextMonthBy(stored, now);
        });
    }

    /** The signed-in customer's refunds to a card still on their way, the oldest first (U216). */
    async refundsOnTheWay(): Promise<readonly CardRefund[]> {
        const customerId = await this.fakes.signedIn.customerId();
        if (customerId === undefined) {
            return [];
        }
        const records = await this.fakes.backend.store(CARD_REFUNDS_STORE).getAll();
        return records
            .filter((record) => record.customerId === customerId)
            .map(fromPersistedCardRefund)
            .filter((refund) => !refund.hasArrived())
            .toSorted(byOldest);
    }

    /** A refund to a card arrives now, through Payments' own hook, without waiting (U216). */
    async arriveRefundNow(refundId: RefundId): Promise<DemoOutcome> {
        const arrived = await this.fakes.payments.arriveRefundNow(refundId);
        return toDemoOutcome(arrived);
    }

    /** The signed-in customer's credit grants, in the order they were added. */
    async creditGrants(): Promise<readonly CreditGrant[]> {
        const customerId = await this.fakes.signedIn.customerId();
        if (customerId === undefined) {
            return [];
        }
        const record = await this.fakes.backend.store(CREDITS_STORE).get(customerId);
        if (record === undefined) {
            return [];
        }
        const ledger = fromPersistedCreditLedger(record);
        return ledger.grants.valueSeq().toArray();
    }

    /** A credit grant expires now. */
    async expireCreditGrant(grantId: CreditGrantId): Promise<DemoOutcome> {
        const expired = await this.fakes.credits.expireGrant(grantId);
        return toDemoOutcome(expired);
    }

    /** Changes the signed-in customer's membership, which must not be over, and reads it again. */
    private forCurrent(
        change: (stored: IStoredMembership) => IStoredMembership,
    ): Promise<DemoOutcome> {
        return this.forCustomer(async (customerId) => {
            const stored = await this.renewed(customerId);
            const now = this.fakes.clock.now();
            if (stored === undefined || isOverAt(stored.membership, stored.version, now)) {
                return fail(MembershipFailure.NotMember);
            }
            const changed = change(stored);
            await this.save(changed);
            await this.renewed(customerId);
            return succeed(undefined);
        });
    }

    /** Runs a control for the signed-in customer; `session.ended` when no one is signed in. */
    private async forCustomer(
        control: (customerId: CustomerId) => Promise<Result<undefined, FailureCode>>,
    ): Promise<DemoOutcome> {
        const customerId = await this.fakes.signedIn.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        return control(customerId);
    }

    /**
     * A customer's membership with the months due by now charged, as Membership's fake charges
     * them whenever it is read.
     */
    private async renewed(customerId: CustomerId): Promise<IStoredMembership | undefined> {
        const now = this.fakes.clock.now();
        await this.fakes.membership.isCustomerMemberAt(customerId, now);
        return this.storedOf(customerId);
    }

    private async storedOf(customerId: CustomerId): Promise<IStoredMembership | undefined> {
        const record = await this.fakes.backend.store(MEMBERSHIPS_STORE).get(customerId);
        return record === undefined ? undefined : fromPersistedMembership(record);
    }

    private async save(stored: IStoredMembership): Promise<void> {
        const record = toPersistedMembership(stored);
        await this.fakes.backend.store(MEMBERSHIPS_STORE).put(record);
    }

    /** The ID of the first card a customer saved, or undefined when they saved none. */
    private async firstCardOf(customerId: CustomerId): Promise<CardId | undefined> {
        const all = await this.fakes.backend.store(SAVED_CARDS_STORE).getAll();
        const first = all.find((record) => record.customerId === customerId);
        return first === undefined ? undefined : toCardId(first.cardId);
    }
}
