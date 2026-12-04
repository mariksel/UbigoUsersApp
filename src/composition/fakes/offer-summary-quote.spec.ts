import { afterEach, describe, expect, it } from 'vitest';

import type { ICheckoutQuoteRequest } from '../../application-core/orders/checkout-request';
import type { IOrderItemRequest } from '../../application-core/orders/order-item-request';
import type { IRestaurantListing } from '../../application-core/restaurants/restaurant-listing';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import type { CustomerId } from '../../domain/account/customer-id';
import { toCustomerId } from '../../domain/account/customer-id';
import type { CheckoutQuote } from '../../domain/orders/pricing/checkout-quote';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toMoney } from '../../domain/system/money/numbers';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import { DEMO_CUSTOMER_ID } from '../../infrastructure/account/persisted-account';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { StubSignedIn } from '../../infrastructure/credits/signed-in.testing';
import type { ITestCheckoutOf } from '../../infrastructure/orders/checkout.testing';
import { checkoutOver } from '../../infrastructure/orders/checkout.testing';
import { testDeliveries } from '../../infrastructure/orders/delivery-parts.testing';
import { BYREK, PEPPERONI, signIn } from '../../infrastructure/orders/orders.testing';
import { PromotionsOrderPromotions } from '../../infrastructure/orders/promotions-order-promotions';
import { DEMO_HOME_ADDRESS } from '../../infrastructure/orders/sample-orders';
import { FakeOfferFeed } from '../../infrastructure/promotions/fake-offer-feed';
import { FakePromotionsApi } from '../../infrastructure/promotions/fake-promotions-api';
import { SAMPLE_PROMOTIONS } from '../../infrastructure/promotions/sample-promotions';
import { DEMO_PLACE } from '../../infrastructure/restaurants/demo-place.testing';
import { FakeOfferSummaries } from '../../infrastructure/restaurants/fake-offer-summaries';
import { FakeRatingTallies } from '../../infrastructure/restaurants/fake-rating-tallies';
import { FakeRestaurantsApi } from '../../infrastructure/restaurants/fake-restaurants-api';
import { FakeReviews } from '../../infrastructure/restaurants/fake-reviews';
import { MemberCheck } from '../../infrastructure/restaurants/member-check';
import {
    SAMPLE_RESTAURANTS,
    SampleRestaurantId,
} from '../../infrastructure/restaurants/sample-restaurants';
import { OrdersNewCustomerCheck } from './restaurants.providers';

/** A customer who is not a member, as the Checkout test's membership says too. */
class NotMember extends MemberCheck {
    isSignedInMember(): Promise<boolean> {
        return Promise.resolve(false);
    }
}

/** The Checkout fake over the Promotions fake, and the restaurants list over its offers. */
interface ITestOffers {
    readonly test: ITestCheckoutOf<PromotionsOrderPromotions>;
    readonly restaurants: FakeRestaurantsApi;
}

const OPENED: ITestOffers[] = [];

afterEach(async () => {
    const closing = OPENED.splice(0).map((fixture) => fixture.test.backend.close());
    await Promise.all(closing);
});

/** The fakes on one storage, a customer signed in and the sample promotions' offers fed. */
async function signedInAs(customerId: CustomerId): Promise<ITestOffers> {
    const deliveries = testDeliveries();
    const { backend, clock, scheduler } = deliveries;
    const granted = succeed(null as never);
    const promotions = new FakePromotionsApi({
        backend,
        signedIn: new StubSignedIn(),
        clock,
        random: new FixedRandomSource([0.5]),
        grants: { grant: (): Promise<typeof granted> => Promise.resolve(granted) },
        promotions: SAMPLE_PROMOTIONS,
    });
    const seam = new PromotionsOrderPromotions(promotions);
    const test = checkoutOver(deliveries, seam);
    const offers = new FakeOfferSummaries(backend);
    const places = SAMPLE_RESTAURANTS.map(({ restaurant }) => restaurant);
    const feed = new FakeOfferFeed({
        backend,
        offers,
        promotions: SAMPLE_PROMOTIONS,
        places,
        clock,
        scheduler,
    });
    const signedIn = new FakeSignedInCustomer(backend, test.sessions);
    const tallies = new FakeRatingTallies(backend);
    const random = new FixedRandomSource([0.5]);
    const reviews = new FakeReviews(backend, clock, random);
    const members = new NotMember();
    const newCustomers = new OrdersNewCustomerCheck(backend, signedIn);
    const restaurants = new FakeRestaurantsApi(
        backend,
        clock,
        tallies,
        offers,
        reviews,
        members,
        newCustomers,
        test.warehouses,
    );
    const fixture = { test, restaurants };
    OPENED.push(fixture);
    await signIn(test, customerId);
    await feed.start();
    return fixture;
}

function valueOf<T>(result: Result<T, FailureCode>): T {
    if (!result.isOk) {
        throw new Error(`Expected a success, not ${result.code}.`);
    }
    return result.value;
}

/** A restaurant's listing at the demo home, as the signed-in customer sees it. */
async function listingOf(
    fixture: ITestOffers,
    restaurantId: RestaurantId,
): Promise<IRestaurantListing> {
    const result = await fixture.restaurants.discover(DEMO_PLACE, null);
    const found = valueOf(result).restaurants.find(
        (listing) => listing.restaurant.id === restaurantId,
    );
    return found!;
}

/** The checkout quote for one restaurant's items to the demo home. */
async function quoteOf(
    fixture: ITestOffers,
    restaurantId: RestaurantId,
    item: IOrderItemRequest,
): Promise<CheckoutQuote> {
    const request: ICheckoutQuoteRequest = {
        parts: [{ restaurantId, items: [item] }],
        deliveryAddress: DEMO_HOME_ADDRESS,
        promoCode: null,
        tip: { kind: TipKind.None },
        creditsToUse: toMoney(0),
    };
    const result = await fixture.test.checkout.quote(request);
    return valueOf(result);
}

/** The names of a quote's discounts. */
const discountsOf = (quote: CheckoutQuote): readonly string[] =>
    quote.priceParts.discounts.map((discount) => discount.name).toArray();

describe("a listing's offer summary beside the checkout quote (I02-E08-003)", () => {
    it('shows no offer at Pizzeria Vesa to a returning customer, whose quote has none', async () => {
        const fixture = await signedInAs(DEMO_CUSTOMER_ID);

        const listing = await listingOf(fixture, SampleRestaurantId.PizzeriaVesa);
        const quote = await quoteOf(fixture, SampleRestaurantId.PizzeriaVesa, PEPPERONI);

        const discounts = discountsOf(quote);
        expect(listing.offers.hasOffers).toBe(false);
        expect(discounts).toEqual([]);
    });

    it('shows the first-order offer to a new customer, whose quote takes it off', async () => {
        const newCustomer = toCustomerId('customer-new');
        const fixture = await signedInAs(newCustomer);

        const listing = await listingOf(fixture, SampleRestaurantId.PizzeriaVesa);
        const quote = await quoteOf(fixture, SampleRestaurantId.PizzeriaVesa, PEPPERONI);

        const discounts = discountsOf(quote);
        expect(listing.offers.hasOffers).toBe(true);
        expect(discounts).toEqual(['20% off your first order']);
    });

    it('shows free delivery at Byrektore Lulja, whose quote takes the base fee off', async () => {
        const fixture = await signedInAs(DEMO_CUSTOMER_ID);

        const listing = await listingOf(fixture, SampleRestaurantId.ByrektoreLulja);
        const quote = await quoteOf(fixture, SampleRestaurantId.ByrektoreLulja, BYREK);

        const delivery = quote.priceParts.discounts.find(
            (discount) => discount.name === 'Free delivery',
        );
        const baseFee = quote.priceParts.deliveryFee.baseCharged();
        expect(listing.offers.hasFreeDelivery).toBe(true);
        expect(delivery?.amount).toBe(baseFee);
    });
});
