import { List, OrderedMap } from 'immutable';
import { describe, expect, it } from 'vitest';

import { City } from '../system/albania/city';
import { toRestaurantId } from '../system/ids/restaurant-id';
import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';
import { GeoPoint } from '../system/places/geo-point';
import { Duration } from '../system/time/duration';
import { Instant } from '../system/time/instant';
import { DietaryTag } from './dietary-tag';
import { MenuItem } from './menu-item';
import type { MenuItemId } from './menu-item-id';
import { toMenuItemId } from './menu-item-id';
import { PEPPERONI, testItemFields, testRestaurant, testRestaurantFields } from './menu.testing';
import { toPriceLevel, toStars } from './numbers';
import { OfferSummary } from './offer-summary';
import { Restaurant } from './restaurant';
import { RestaurantKind } from './restaurant-kind';
import { RestrictedGoods } from './restricted-goods';
import { Review } from './review';
import { toReviewId } from './review-id';
import { ReviewReply } from './review-reply';
import { ReviewerName } from './reviewer-name';
import { Warehouse } from './warehouse';
import { toWarehouseId } from './warehouse-id';
import { WarehouseStock } from './warehouse-stock';

const POSTED_AT = Instant.ofEpochMilliseconds(1_000);
const BEER_FIELDS = testItemFields('lager-beer', 250);

describe('a price level', () => {
    it.each([1, 2, 3])('is made from %s', (level) => {
        const priceLevel = toPriceLevel(level);

        expect(priceLevel).toBe(level);
    });

    it.each([0, 4, 1.5, -1, Number.NaN])('is refused from %s', (level) => {
        const making = (): number => toPriceLevel(level);

        expect(making).toThrow(RangeError);
    });
});

/** A shop of a kind, made from the test restaurant, with no cuisines and no price level. */
function shopOf(kind: RestaurantKind): Restaurant {
    const fields = testRestaurantFields('market-fiku', 'Market Fiku');
    return Restaurant.create({ ...fields, kind, cuisines: List(), priceLevel: null });
}

const grocery = (): Restaurant => shopOf(RestaurantKind.Grocery);
const ubigoStore = (): Restaurant => shopOf(RestaurantKind.Ubigo);

describe('a shop', () => {
    it('is a restaurant of a shop kind, which needs no cuisine or price level', () => {
        const shop = grocery();

        const isShop = shop.isShop();
        const category = shop.foodCategory();

        expect(shop.kind).toBe(RestaurantKind.Grocery);
        expect(isShop).toBe(true);
        expect(category).toBeUndefined();
    });

    it('is not what a restaurant of the restaurant kind is', () => {
        const restaurant = testRestaurant();

        const isShop = restaurant.isShop();

        expect(restaurant.priceLevel).toBe(2);
        expect(isShop).toBe(false);
    });

    it.each([
        ['a restaurant', testRestaurant(), true],
        ['a grocery', grocery(), true],
        ["Ubigo's store", ubigoStore(), false],
    ])('offers pickup as %s: %s (U220)', (_name, place, isOffered) => {
        const isPickupOffered = place.offersPickup();

        expect(isPickupOffered).toBe(isOffered);
    });
});

describe("an item's marks", () => {
    it('has no dietary tags and no 18+ mark unless given', () => {
        const isAgeRestricted = PEPPERONI.isAgeRestricted();

        expect(PEPPERONI.dietaryTags.size).toBe(0);
        expect(isAgeRestricted).toBe(false);
    });

    it.each([RestrictedGoods.Alcohol, RestrictedGoods.Tobacco])('marks %s as 18+', (goods) => {
        const item = MenuItem.create({ ...BEER_FIELDS, restrictedGoods: goods });

        const isAgeRestricted = item.isAgeRestricted();

        expect(isAgeRestricted).toBe(true);
    });

    it('keeps its dietary tags in order', () => {
        const dietaryTags = List([DietaryTag.Vegan, DietaryTag.GlutenFree, DietaryTag.Spicy]);

        const item = MenuItem.create({ ...BEER_FIELDS, dietaryTags });

        const tags = item.dietaryTags.toArray();
        expect(tags).toEqual(['vegan', 'gluten-free', 'spicy']);
    });

    it('refuses a dietary tag given twice', () => {
        const dietaryTags = List([DietaryTag.Halal, DietaryTag.Halal]);

        const making = (): MenuItem => MenuItem.create({ ...BEER_FIELDS, dietaryTags });

        expect(making).toThrow(RangeError);
    });
});

describe('an offer summary', () => {
    it('is none at first, and keeps what it is made from', () => {
        const summary = OfferSummary.create({
            hasOffers: true,
            hasFreeDelivery: false,
            hasMemberDeals: true,
        });

        const isFrozen = Object.isFrozen(summary);
        expect(OfferSummary.none).toMatchObject({
            hasOffers: false,
            hasFreeDelivery: false,
            hasMemberDeals: false,
        });
        expect(summary).toMatchObject({ hasOffers: true, hasFreeDelivery: false });
        expect(isFrozen).toBe(true);
    });
});

describe("a reviewer's name", () => {
    it.each<[string, string, string, string]>([
        ['Demo', 'Customer', 'Demo', 'C'],
        [' Arta ', ' Çela ', 'Arta', 'Ç'],
    ])('from %j %j is %s and the initial %s', (first, last, firstName, lastInitial) => {
        const name = ReviewerName.of(first, last);

        expect(name).toMatchObject({ firstName, lastInitial });
    });

    it.each([
        ['', 'Customer'],
        ['Demo', '  '],
    ])('is none from %j %j', (first, last) => {
        const name = ReviewerName.of(first, last);

        expect(name).toBeUndefined();
    });

    it.each([
        ['an untrimmed first name', ' Demo', 'C'],
        ['no first name', '', 'C'],
        ['an initial of two letters', 'Demo', 'Cu'],
        ['a blank initial', 'Demo', ' '],
    ])('refuses %s', (_case, firstName, lastInitial) => {
        const making = (): ReviewerName => ReviewerName.create({ firstName, lastInitial });

        expect(making).toThrow(RangeError);
    });
});

describe('a public review', () => {
    const reviewer = ReviewerName.create({ firstName: 'Demo', lastInitial: 'C' });
    const fields = {
        id: toReviewId('review-1'),
        restaurantId: toRestaurantId('kodra-burger-co'),
        reviewer,
        stars: toStars(5),
        comment: 'Hot and quick',
        postedAt: POSTED_AT,
        editedAt: null,
        reply: null,
    };

    it('keeps its writer, stars, comment and date, and cannot change', () => {
        const review = Review.create(fields);

        const isFrozen = Object.isFrozen(review);
        expect(review).toMatchObject(fields);
        expect(isFrozen).toBe(true);
    });

    it('keeps when its customer edited it, marking it Edited (U221)', () => {
        const fiveMinutes = Duration.ofMinutes(5);
        const editedAt = POSTED_AT.plus(fiveMinutes);

        const review = Review.create({ ...fields, editedAt });

        expect(review.editedAt).toBe(editedAt);
    });

    it('refuses an edit before it was posted', () => {
        const aMinute = Duration.ofMinutes(1);
        const postedAt = POSTED_AT.plus(aMinute);

        const making = (): Review => Review.create({ ...fields, postedAt, editedAt: POSTED_AT });

        expect(making).toThrow(RangeError);
    });

    it.each(['', ' Hot '])('refuses the comment %j', (comment) => {
        const making = (): Review => Review.create({ ...fields, comment });

        expect(making).toThrow(RangeError);
    });

    it("keeps the restaurant's reply", () => {
        const reply = ReviewReply.create({ text: 'Thank you!', repliedAt: POSTED_AT });

        const review = Review.create({ ...fields, reply });

        expect(review.reply?.text).toBe('Thank you!');
    });

    it.each(['', ' Thanks '])('refuses the reply %j', (text) => {
        const making = (): ReviewReply => ReviewReply.create({ text, repliedAt: POSTED_AT });

        expect(making).toThrow(RangeError);
    });
});

describe('a warehouse and its stock', () => {
    const water = toMenuItemId('ubigo-water');
    const crisps = toMenuItemId('ubigo-crisps');
    const cola = toMenuItemId('ubigo-cola');
    const warehouseId = toWarehouseId('ubigo-tirana-west');
    const quantities = OrderedMap([
        [water, toCount(10)],
        [crisps, toCount(0)],
    ]);
    const stock = WarehouseStock.create({ warehouseId, quantities });

    it('is made from its fields, with a name and an area', () => {
        const position = GeoPoint.at(41.34, 19.79);
        const fields = {
            id: warehouseId,
            name: 'Ubigo',
            area: 'Laprakë',
            city: City.Tirana,
            position,
        };

        const warehouse = Warehouse.create(fields);

        expect(warehouse).toMatchObject(fields);
    });

    it.each([
        ['no name', ' ', 'Laprakë'],
        ['no area', 'Ubigo', ''],
    ])('refuses %s', (_case, name, area) => {
        const position = GeoPoint.at(41.34, 19.79);

        const making = (): Warehouse =>
            Warehouse.create({ id: warehouseId, name, area, city: City.Tirana, position });

        expect(making).toThrow(RangeError);
    });

    it('has none of a product it does not list', () => {
        const quantity = stock.quantityOf(cola);

        expect(quantity).toBe(0);
    });

    it.each<[string, [string, number][], boolean]>([
        ['what it has enough of', [['ubigo-water', 10]], true],
        ['nothing', [], true],
        ['more than it has', [['ubigo-water', 11]], false],
        ['a product it has none of', [['ubigo-crisps', 1]], false],
        ['a product it does not list', [['ubigo-cola', 1]], false],
    ])('holds %s: %s', (_case, wanted, isExpected) => {
        const entries = wanted.map(([id, count]): [MenuItemId, Count] => [
            toMenuItemId(id),
            toCount(count),
        ]);
        const order = OrderedMap(entries);

        const isHeld = stock.holds(order);

        expect(isHeld).toBe(isExpected);
    });

    it('takes out what an order reserves, keeping the rest', () => {
        const two = toCount(2);
        const wanted = OrderedMap([[water, two]]);

        const left = stock.less(wanted);

        const waterLeft = left.quantityOf(water);
        const crispsLeft = left.quantityOf(crisps);
        expect(waterLeft).toBe(8);
        expect(crispsLeft).toBe(0);
    });

    it('refuses to take out more than it holds', () => {
        const one = toCount(1);
        const wanted = OrderedMap([[cola, one]]);

        const taking = (): WarehouseStock => stock.less(wanted);

        expect(taking).toThrow(RangeError);
    });

    it('puts back what an order no longer needs, even a product it did not list', () => {
        const three = toCount(3);
        const one = toCount(1);
        const returned = OrderedMap([
            [water, three],
            [cola, one],
        ]);

        const restored = stock.plus(returned);

        const waterNow = restored.quantityOf(water);
        const colaNow = restored.quantityOf(cola);
        expect(waterNow).toBe(13);
        expect(colaNow).toBe(1);
    });

    it('sets a quantity, leaving the stock it came from as it was', () => {
        const none = toCount(0);

        const changed = stock.withQuantity(water, none);

        const before = stock.quantityOf(water);
        const after = changed.quantityOf(water);
        expect(before).toBe(10);
        expect(after).toBe(0);
    });
});
