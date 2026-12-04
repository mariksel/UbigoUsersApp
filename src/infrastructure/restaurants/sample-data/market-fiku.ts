import { Illustration } from '../../../domain/restaurants/illustration';
import { RestaurantKind } from '../../../domain/restaurants/restaurant-kind';
import { RestrictedGoods } from '../../../domain/restaurants/restricted-goods';
import { plainItem } from './sample-items';
import type { ISampleRestaurantData } from './sample-restaurant-data';

/**
 * Market Fiku, a sample grocery (FND-86): its products are its menu. Fruit and vegetables, sold
 * by weight in a shop, are fixed packs at a fixed price (FND-88); its beer and wine are marked 18+
 * (FND-87). A shop has no cuisines and, until that is decided, no price level.
 */
export const MARKET_FIKU: ISampleRestaurantData = {
    id: 'market-fiku',
    name: 'Market Fiku',
    kind: RestaurantKind.Grocery,
    cuisines: [],
    illustration: Illustration.Salad,
    neighbourhood: 'Rruga e Elbasanit',
    latitude: 41.3245,
    longitude: 19.816,
    opensAt: '07:00',
    closesAt: '23:00',
    preparationMinutes: 10,
    baseDeliveryFeeLek: 150,
    priceLevel: null,
    seededAverage: 4.5,
    seededRatingCount: 60,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'fruit-and-vegetables',
            name: 'Fruit and vegetables',
            items: [
                plainItem({
                    id: 'fiku-apples-1kg',
                    name: 'Apples, 1 kg bag',
                    description: 'Red apples from Korçë, in a 1 kg bag.',
                    priceLek: 150,
                    illustration: null,
                }),
                plainItem({
                    id: 'fiku-tomatoes-1kg',
                    name: 'Tomatoes, 1 kg bag',
                    description: 'Ripe salad tomatoes, in a 1 kg bag.',
                    priceLek: 180,
                    illustration: Illustration.Salad,
                }),
            ],
        },
        {
            id: 'drinks',
            name: 'Drinks',
            items: [
                plainItem({
                    id: 'fiku-water-1-5l',
                    name: 'Still water, 1.5 L',
                    description: 'A 1.5 L bottle of still mineral water.',
                    priceLek: 70,
                    illustration: Illustration.Drink,
                }),
                plainItem({
                    id: 'fiku-beer-0-5l',
                    name: 'Lager beer, 0.5 L',
                    description: 'A 0.5 L can of lager. For customers aged 18 or over.',
                    priceLek: 150,
                    illustration: Illustration.Drink,
                    restrictedGoods: RestrictedGoods.Alcohol,
                }),
                plainItem({
                    id: 'fiku-red-wine-0-75l',
                    name: 'Red wine, 0.75 L',
                    description: 'A bottle of dry red wine. For customers aged 18 or over.',
                    priceLek: 900,
                    illustration: Illustration.Drink,
                    restrictedGoods: RestrictedGoods.Alcohol,
                }),
            ],
        },
    ],
};
