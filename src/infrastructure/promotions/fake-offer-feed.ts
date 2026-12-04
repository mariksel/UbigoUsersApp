import type { List } from 'immutable';

import type { Clock } from '../../application-core/system/time/clock';
import type { Scheduler } from '../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../application-core/system/time/wake-up';
import { placeOffersOf } from '../../domain/promotions/offer-summary';
import type { Promotion } from '../../domain/promotions/promotion';
import { PromotionKind } from '../../domain/promotions/promotion-kind';
import { promotionPlaceOf } from '../../domain/promotions/promotion-place';
import type { Restaurant } from '../../domain/restaurants/restaurant';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import type { FakeOfferSummaries } from '../restaurants/fake-offer-summaries';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';

/** What the feed needs: where it writes, the promotions and places it reads, and the time. */
export interface IOfferFeedDependencies {
    /** The fake backend, whose reset empties the summaries. */
    readonly backend: Pick<IndexedDbFakeBackendData, 'afterReset'>;
    /** Restaurants' store of offers, which it fills. */
    readonly offers: Pick<FakeOfferSummaries, 'setOffers'>;
    /** The promotions Ubigo offers. */
    readonly promotions: List<Promotion>;
    /** Every restaurant and shop the fake backend lists. */
    readonly places: readonly Restaurant[];
    readonly clock: Clock;
    readonly scheduler: Scheduler;
}

/**
 * Feeds each restaurant's offers from the promotions running at it into Restaurants'
 * `offer-summaries` store (FND-72, FND-83), with who gets each, so the listing sums them up for
 * each customer for its badges and filters (I02-E08-003): Promotions
 * feeds it, which the module graph allows (Promotions uses Restaurants). It works the summaries
 * out when started and again after a reset, and keeps them in step by having the Scheduler wake
 * it at the next moment any promotion starts, ends, or opens or closes its hours. A shop has no
 * main cuisine, so a deal limited to certain categories never shows at a shop (FND-100, U190).
 * Promo codes and stamp cards never show: the customer types a code, and a stamp card rewards
 * orders rather than pricing one. It goes away with the fakes: the real backend returns the
 * customer's summary with the restaurant.
 */
export class FakeOfferFeed {
    private readonly offers: Pick<FakeOfferSummaries, 'setOffers'>;
    private readonly promotions: List<Promotion>;
    private readonly places: readonly Restaurant[];
    private readonly clock: Clock;
    private readonly scheduler: Scheduler;
    private wakeUp: IWakeUp | undefined = undefined;
    private work: Promise<void> = Promise.resolve();

    constructor(dependencies: IOfferFeedDependencies) {
        this.offers = dependencies.offers;
        this.promotions = dependencies.promotions.filter(
            (promotion) => promotion.kind !== PromotionKind.PromoCode,
        );
        this.places = dependencies.places;
        this.clock = dependencies.clock;
        this.scheduler = dependencies.scheduler;
        dependencies.backend.afterReset(() => {
            void this.queueRefresh();
        });
    }

    /** Works out every place's offers now, and has the Scheduler wake it when they may change. */
    start(): Promise<void> {
        return this.queueRefresh();
    }

    /** Refreshes after any work already queued, so two refreshes never write at once. */
    private queueRefresh(): Promise<void> {
        const next = this.work.then(() => this.refresh());
        this.work = next;
        return next;
    }

    /** Writes each place's offers as of now, then waits for the next change. */
    private async refresh(): Promise<void> {
        this.wakeUp?.cancel();
        const now = this.clock.now();
        const writes = this.places.map((restaurant) => {
            const place = promotionPlaceOf(restaurant);
            const offers = placeOffersOf(this.promotions, place, now);
            return this.offers.setOffers(restaurant.id, offers);
        });
        await Promise.all(writes);
        const next = this.nextChangeAfter(now);
        this.wakeUp =
            next === undefined
                ? undefined
                : this.scheduler.wakeAt(next, () => {
                      void this.queueRefresh();
                  });
    }

    /** The first moment after now at which any promotion may start or stop running. */
    private nextChangeAfter(now: Instant): Instant | undefined {
        return this.promotions
            .map((promotion) => promotion.nextChangeAfter(now))
            .filter((at): at is Instant => at !== undefined)
            .reduce<Instant | undefined>(
                (soonest, at) => (soonest === undefined ? at : earlierOf(soonest, at)),
                undefined,
            );
    }
}
