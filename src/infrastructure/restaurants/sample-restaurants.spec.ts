import { describe, expect, it } from 'vitest';

import { FOOD_CATEGORIES } from '../../domain/restaurants/cuisine';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import { Illustration } from '../../domain/restaurants/illustration';
import { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toOptionId } from '../../domain/restaurants/option-id';
import { PublicRating } from '../../domain/restaurants/public-rating';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { Instant } from '../../domain/system/time/instant';
import { DEMO_PLACE, DURRES_PLACE, tiranaPlace } from './demo-place.testing';
import { deliveryQuote } from './delivery-rules';
import type { ISampleRestaurant } from './sample-restaurants';
import {
    SAMPLE_RESTAURANTS,
    SAMPLE_SHOPS,
    sampleRestaurant,
    SampleRestaurantId,
    SampleShopId,
} from './sample-restaurants';
import { BYREKTORE_LULJA } from './sample-data/byrektore-lulja';
import { sampleRestaurantOf } from './sample-restaurants';

/** The centre of the synthetic map of Tirana, where its two main roads cross. */
const MAP_CENTRE = GeoPoint.at(41.3265, 19.8125);

const ILLUSTRATIONS: readonly string[] = Object.values(Illustration);

/** A sample restaurant by name, which must exist. */
function named(name: string): ISampleRestaurant {
    const sample = SAMPLE_RESTAURANTS.find((candidate) => candidate.restaurant.name === name);
    if (sample === undefined) {
        throw new Error(`No sample restaurant is named ${name}.`);
    }
    return sample;
}

/** A December 2026 moment in Tirane, an hour ahead of UTC. */
function tiraneAt(hour: number, minute: number): Instant {
    const epochMilliseconds = Date.UTC(2026, 11, 3, hour - 1, minute);
    return Instant.ofEpochMilliseconds(epochMilliseconds);
}

/** A time of day in minutes as a 24-hour clock shows it, such as 06:00. */
function clockTime(minutes: number): string {
    const wholeHours = Math.floor(minutes / 60);
    const hours = String(wholeHours);
    const rest = String(minutes % 60);
    return `${hours.padStart(2, '0')}:${rest.padStart(2, '0')}`;
}

/** An item's sizes, with what each adds, as one line of text. */
function sizesOf(item: MenuItem): string {
    const size = item.optionGroups.find((group) => group.name === 'Size');
    const options = size?.options.map((option) => `${option.name} +${option.extraPrice}`);
    return options?.join(', ') ?? 'no sizes';
}

const NAMES = SAMPLE_RESTAURANTS.map((sample) => sample.restaurant.name);

describe('the sample restaurants', () => {
    it('are the mockups’ eight, in the mockups’ order', () => {
        expect(NAMES).toEqual([
            'Pizzeria Vesa',
            'Byrektore Lulja',
            'Zgara e Agimit',
            'Kodra Burger Co.',
            'Hana Sushi Bar',
            'Bowl & Leaf',
            'Kafe Drita',
            'Mira Sweets',
        ]);
    });

    it('can be found by ID, and an unknown ID finds none', () => {
        const unknown = toRestaurantId('pizzeria-nowhere');

        const vesa = sampleRestaurant(SampleRestaurantId.PizzeriaVesa);
        const none = sampleRestaurant(unknown);

        expect(vesa?.restaurant.name).toBe('Pizzeria Vesa');
        expect(none).toBeUndefined();
    });

    it('have their IDs by name', () => {
        const ids = Object.values(SampleRestaurantId);

        const sampleIds = SAMPLE_RESTAURANTS.map((sample) => sample.restaurant.id);

        expect(ids).toEqual(sampleIds);
    });

    it('cover every food category', () => {
        const offered = SAMPLE_RESTAURANTS.map((sample) => sample.restaurant.foodCategory());
        const categories = new Set(offered);

        const missing = FOOD_CATEGORIES.filter((category) => !categories.has(category));

        expect(missing).toEqual([]);
    });

    it.each<[string, string, string, number, number, number, number]>([
        ['Pizzeria Vesa', 'Pizza · Italian', '11:00–23:00', 20, 150, 4.7, 320],
        ['Byrektore Lulja', 'Byrek · Bakery', '06:00–22:00', 10, 100, 4.8, 510],
        ['Zgara e Agimit', 'Grill · Albanian', '11:00–23:00', 25, 200, 4.6, 280],
        ['Kodra Burger Co.', 'Burgers', '10:00–02:00', 15, 150, 4.5, 190],
        ['Hana Sushi Bar', 'Sushi · Asian', '12:00–23:30', 30, 250, 4.4, 140],
        ['Bowl & Leaf', 'Healthy · Salads', '09:00–21:00', 15, 150, 4.6, 90],
        ['Kafe Drita', 'Coffee · Breakfast', '07:00–22:00', 10, 100, 4.7, 230],
        ['Mira Sweets', 'Desserts', '08:00–18:00', 15, 150, 4.9, 410],
    ])(
        'give %s the table’s cuisines, hours, preparation, fee and seeded rating',
        (name, cuisines, hours, preparationMinutes, fee, average, ratingCount) => {
            const sample = named(name);

            const { restaurant } = sample;
            const { opensAt, closesAt } = restaurant.openingHours;
            const shownHours = `${clockTime(opensAt)}–${clockTime(closesAt)}`;
            const rating = PublicRating.of(sample.seededRating);
            const shownCuisines = restaurant.cuisines.join(' · ');
            expect(shownCuisines).toBe(cuisines);
            expect(shownHours).toBe(hours);
            expect(sample.preparationTime.milliseconds).toBe(preparationMinutes * 60_000);
            expect(sample.baseDeliveryFee).toBe(fee);
            expect(rating).toMatchObject({ average, ratingCount });
        },
    );

    it('have only Zgara e Agimit decline every order', () => {
        const declining = SAMPLE_RESTAURANTS.filter((sample) => sample.isAlwaysDeclining);

        const names = declining.map((sample) => sample.restaurant.name);

        expect(names).toEqual(['Zgara e Agimit']);
    });

    it.each<[number, number, readonly string[]]>([
        [7, 30, ['Byrektore Lulja', 'Kafe Drita']],
        [
            11,
            30,
            [
                'Pizzeria Vesa',
                'Byrektore Lulja',
                'Zgara e Agimit',
                'Kodra Burger Co.',
                'Bowl & Leaf',
                'Kafe Drita',
                'Mira Sweets',
            ],
        ],
        [
            19,
            12,
            [
                'Pizzeria Vesa',
                'Byrektore Lulja',
                'Zgara e Agimit',
                'Kodra Burger Co.',
                'Hana Sushi Bar',
                'Bowl & Leaf',
                'Kafe Drita',
            ],
        ],
        [22, 30, ['Pizzeria Vesa', 'Zgara e Agimit', 'Kodra Burger Co.', 'Hana Sushi Bar']],
        [1, 0, ['Kodra Burger Co.']],
        [3, 0, []],
    ])('are open at %s:%s by their differing hours: %j', (hour, minute, expected) => {
        const moment = tiraneAt(hour, minute);

        const open = SAMPLE_RESTAURANTS.filter((sample) =>
            sample.restaurant.openingHours.isOpenAt(moment),
        );

        const names = open.map((sample) => sample.restaurant.name);
        expect(names).toEqual(expected);
    });

    it.each(NAMES)('give %s a menu of two to five categories and six to twelve items', (name) => {
        const { menu } = named(name);

        const categories = menu.categories.size;
        const items = menu.allItems().size;

        expect(categories).toBeGreaterThanOrEqual(2);
        expect(categories).toBeLessThanOrEqual(5);
        expect(items).toBeGreaterThanOrEqual(6);
        expect(items).toBeLessThanOrEqual(12);
    });

    it.each(NAMES)('give %s and its dishes placeholder pictures bundled with the app', (name) => {
        const { restaurant, menu } = named(name);

        const pictures = [
            restaurant.illustration,
            ...menu.allItems().map((item) => item.illustration),
        ];

        const unknown = pictures.filter(
            (picture) => picture === null || !ILLUSTRATIONS.includes(picture),
        );
        expect(unknown).toEqual([]);
    });

    it.each(NAMES)('place %s on the synthetic map of Tirana, near its centre', (name) => {
        const { restaurant } = named(name);

        const fromCentre = restaurant.position.straightLineMetresTo(MAP_CENTRE);

        expect(fromCentre).toBeLessThan(2000);
        expect(restaurant.city).toBe('Tirana');
    });

    it.each<[string, number, number, number]>([
        ['Pizzeria Vesa', 150, 25, 35],
        ['Byrektore Lulja', 100, 15, 25],
        ['Zgara e Agimit', 200, 30, 40],
        ['Kodra Burger Co.', 150, 20, 30],
        ['Hana Sushi Bar', 250, 35, 45],
        ['Bowl & Leaf', 150, 20, 30],
        ['Kafe Drita', 100, 15, 25],
        ['Mira Sweets', 150, 20, 30],
    ])(
        'deliver from %s to the demo address for the mockups’ %s ALL in %s–%s min',
        (name, fee, earliest, latest) => {
            const sample = named(name);

            const quote = deliveryQuote(sample, DEMO_PLACE);

            expect(quote?.fee).toBe(fee);
            expect(quote?.earliest.milliseconds).toBe(earliest * 60_000);
            expect(quote?.latest.milliseconds).toBe(latest * 60_000);
        },
    );

    it.each<[number, number]>([
        [41.3265, 19.8125],
        [41.3245, 19.8125],
        [41.3262, 19.8152],
        [41.3205, 19.8125],
    ])(
        'keep the mockups’ fees anywhere along Rruga Myslym Shyri, such as %s, %s',
        (latitude, longitude) => {
            const place = tiranaPlace(latitude, longitude);

            const fees = SAMPLE_RESTAURANTS.map((sample) => deliveryQuote(sample, place)?.fee);

            const baseFees = SAMPLE_RESTAURANTS.map((sample) => sample.baseDeliveryFee);
            expect(fees).toEqual(baseFees);
        },
    );

    it('deliver nowhere in Durrës', () => {
        const quotes = SAMPLE_RESTAURANTS.map((sample) => deliveryQuote(sample, DURRES_PLACE));

        const delivering = quotes.filter((quote) => quote !== undefined);

        expect(delivering).toEqual([]);
    });

    it('price the mockups’ sample order as the mockups do', () => {
        const { menu } = named('Pizzeria Vesa');
        const pepperoniId = toMenuItemId('vesa-pepperoni-pizza');
        const saladId = toMenuItemId('vesa-caesar-salad');
        const pepperoni = menu.item(pepperoniId)!;
        const salad = menu.item(saladId)!;
        const optionIds = ['size-medium', 'extra-mozzarella'].map(toOptionId);

        const pizza = ItemChoice.choose(pepperoni, optionIds);
        const plain = ItemChoice.choose(salad, []);

        expect(pizza.isOk && pizza.value.unitPrice()).toBe(1300);
        expect(plain.isOk && plain.value.unitPrice()).toBe(650);
    });

    it('give every Pizzeria Vesa pizza the mockups’ three sizes', () => {
        const { menu } = named('Pizzeria Vesa');
        const pizzas = menu.allItems().filter((item) => item.illustration === Illustration.Pizza);

        const sizes = pizzas.map(sizesOf).toSet();

        const sizeLines = sizes.toArray();
        expect(pizzas.size).toBe(4);
        expect(sizeLines).toEqual(['Small · 26 cm +0, Medium · 30 cm +200, Large · 36 cm +400']);
    });

    it('show an item the restaurant marked unavailable', () => {
        const { menu } = named('Byrektore Lulja');

        const unavailable = menu.allItems().filter((item) => !item.isAvailable);

        const names = unavailable.map((item) => item.name).toArray();
        expect(names).toEqual(['Byrek with leeks']);
    });

    it('refuse a time of day that is not HH:MM', () => {
        const broken = { ...BYREKTORE_LULJA, opensAt: '6am' };

        const making = (): ISampleRestaurant => sampleRestaurantOf(broken);

        expect(making).toThrow(RangeError);
    });
});

/** The sample restaurant or shop with an ID, which must exist. */
function sampleOf(restaurantId: string): ISampleRestaurant {
    const id = toRestaurantId(restaurantId);
    const found = sampleRestaurant(id);
    if (found === undefined) {
        throw new Error(`No sample place has the ID ${restaurantId}.`);
    }
    return found;
}

/** The straight-line distance between two sample places, in whole metres. */
function metresBetween(from: string, to: string): number {
    const first = sampleOf(from).restaurant.position;
    const second = sampleOf(to).restaurant.position;
    const metres = first.straightLineMetresTo(second);
    return Math.round(metres);
}

describe('the sample shops', () => {
    it('are of each kind of shop FND-86 names, with no cuisine and no price level', () => {
        const kinds = SAMPLE_SHOPS.map((sample) => sample.restaurant.kind);
        const unpriced = SAMPLE_SHOPS.filter(
            (sample) =>
                sample.restaurant.cuisines.isEmpty() && sample.restaurant.priceLevel === null,
        );

        expect(kinds).toEqual([
            RestaurantKind.Grocery,
            RestaurantKind.Pharmacy,
            RestaurantKind.Florist,
            RestaurantKind.Electronics,
        ]);
        expect(unpriced).toHaveLength(SAMPLE_SHOPS.length);
    });

    it('lie on real Tirana streets, on the synthetic map of Tirana', () => {
        const streets = SAMPLE_SHOPS.map((sample) => sample.restaurant.neighbourhood);
        const fromCentre = SAMPLE_SHOPS.map((sample) =>
            sample.restaurant.position.straightLineMetresTo(MAP_CENTRE),
        );

        expect(streets).toEqual([
            'Rruga e Elbasanit',
            'Rruga Sami Frashëri',
            'Rruga Ismail Qemali',
            'Rruga e Dibrës',
        ]);
        const farthest = Math.max(...fromCentre);
        expect(farthest).toBeLessThan(2000);
    });

    it('put the florist within 2 km of every mockup restaurant, for a combined delivery', () => {
        const distances = SAMPLE_RESTAURANTS.map((sample) =>
            metresBetween(SampleShopId.LuletorjaZambak, sample.restaurant.id),
        );

        const farthest = Math.max(...distances);

        expect(farthest).toBeLessThan(2000);
    });

    it('put the electronics shop more than 2 km from some places and within it of others', () => {
        const shop = SampleShopId.ElektroShkendija;

        const fromVesa = metresBetween(shop, SampleRestaurantId.PizzeriaVesa);
        const fromHana = metresBetween(shop, SampleRestaurantId.HanaSushiBar);
        const fromLulja = metresBetween(shop, SampleRestaurantId.ByrektoreLulja);

        expect(fromVesa).toBeGreaterThan(2000);
        expect(fromHana).toBeGreaterThan(2000);
        expect(fromLulja).toBeLessThan(2000);
    });

    it('deliver the electronics shop to the demo address past 2 km, at one started km more', () => {
        const shop = sampleOf(SampleShopId.ElektroShkendija);

        const quote = deliveryQuote(shop, DEMO_PLACE);
        const metres = shop.restaurant.position.straightLineMetresTo(DEMO_PLACE.position);

        expect(metres).toBeGreaterThan(2000);
        expect(quote?.fee).toBe(250);
    });

    it.each([SampleShopId.LuletorjaZambak, SampleShopId.ElektroShkendija])(
        'give %s a menu of available products at fixed prices',
        (shopId) => {
            const { menu } = sampleOf(shopId);

            const items = menu.allItems();
            const unavailable = items.filter((item) => !item.isAvailable);
            const optioned = items.filter((item) => item.optionGroups.size > 0);

            expect(items.size).toBeGreaterThanOrEqual(5);
            expect(unavailable.size).toBe(0);
            expect(optioned.size).toBe(0);
        },
    );
});
