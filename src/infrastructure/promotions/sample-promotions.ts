import { List, Set } from 'immutable';

import type { CustomerId } from '../../domain/account/customer-id';
import { Cuisine } from '../../domain/restaurants/cuisine';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toMinuteOfDay } from '../../domain/restaurants/numbers';
import { CodeAudience } from '../../domain/promotions/promo-code-terms';
import type { IPromoCodeTerms } from '../../domain/promotions/promo-code-terms';
import { Promotion } from '../../domain/promotions/promotion';
import type { PromotionBenefit } from '../../domain/promotions/promotion-benefit';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import type { PromotionId } from '../../domain/promotions/promotion-id';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionKind } from '../../domain/promotions/promotion-kind';
import { PromotionScope } from '../../domain/promotions/promotion-scope';
import { PromotionTarget } from '../../domain/promotions/promotion-target';
import { toPromoCodeText, toPromotionPercent } from '../../domain/promotions/numbers';
import { TimeOfDayWindow } from '../../domain/promotions/time-of-day-window';
import { City } from '../../domain/system/albania/city';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { Instant } from '../../domain/system/time/instant';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { fromIsoTime } from '../system/time/iso-time';
import type { IPersistedSavedCode } from './persisted-saved-code';
import { SAVED_CODE_SCHEMA_VERSION } from './persisted-saved-code';
import type { IPersistedStampCard } from './persisted-stamp-card';
import { STAMP_CARD_SCHEMA_VERSION } from './persisted-stamp-card';

/**
 * The sample promotions (I02-E08-026, docs/design/integrations/fake-backend.md#sample-data): one
 * or more of every kind FND-65 approves, promo codes with each condition of FND-71, and
 * member-only deals (FND-78). None applies on its own to Pizzeria Vesa, the mockups' restaurant,
 * so the mockups' cart, checkout and sample order keep their prices (FND-44); a new customer's
 * first-order offer is the one automatic promotion that applies everywhere. Every code is an
 * obviously dummy word (FND-94).
 */

/** The sample promotions' IDs, by name, for Demo's controls, the other sample data and tests. */
export const SamplePromotionId = {
    HanaRollsDeal: toPromotionId('promo-hana-rolls-20'),
    KodraBurgerCombo: toPromotionId('promo-kodra-burger-combo'),
    LuljaFreeDelivery: toPromotionId('promo-lulja-free-delivery'),
    DritaCheaperDelivery: toPromotionId('promo-drita-cheaper-delivery'),
    FirstOrderOffer: toPromotionId('promo-first-order-20'),
    MiraSpendAndSave: toPromotionId('promo-mira-spend-2000-save-300'),
    BreakfastCampaign: toPromotionId('promo-breakfast-campaign'),
    LeafCashback: toPromotionId('promo-leaf-cashback-10'),
    KodraStampCard: toPromotionId('promo-kodra-stamps'),
    LuljaStampCard: toPromotionId('promo-lulja-stamps'),
    HanaMemberDeal: toPromotionId('promo-hana-member-15'),
    MemberDeliveryCampaign: toPromotionId('promo-member-sushi-delivery'),
    CodeDemo10: toPromotionId('promo-code-demo10'),
    CodeDemoBig: toPromotionId('promo-code-demobig'),
    CodeDemoOnce: toPromotionId('promo-code-demoonce'),
    CodeDemoFirst: toPromotionId('promo-code-demofirst'),
    CodeDemoGift: toPromotionId('promo-code-demogift'),
    CodeDemoSushi: toPromotionId('promo-code-demosushi'),
    CodeDemoGrill: toPromotionId('promo-code-demogrill'),
    CodeDemoDurres: toPromotionId('promo-code-demodurres'),
    CodeDemoOld: toPromotionId('promo-code-demoold'),
    CodeDemoSoon: toPromotionId('promo-code-demosoon'),
    CodeDemoFree: toPromotionId('promo-code-demofree'),
    CodeDemoTen: toPromotionId('promo-code-demoten'),
} as const;

/** The day an expired sample code ended: 2026-11-01 00:00 in Tirana. */
const EXPIRED_ON = fromIsoTime('2026-10-31T23:00:00.000Z');
/** The day a sample code not started yet starts: 2030-01-01 00:00 in Tirana. */
const STARTS_ON = fromIsoTime('2029-12-31T23:00:00.000Z');

const MINUTES_PER_HOUR = 60;
const BREAKFAST_FROM_HOUR = 7;
const BREAKFAST_UNTIL_HOUR = 11;

/** A scope of some sample restaurants only. */
const atRestaurants = (...restaurants: readonly RestaurantId[]): PromotionScope =>
    PromotionScope.create({ restaurants: Set(restaurants), categories: null, cities: null });

/** A scope of some food categories only. */
const inCategories = (...categories: readonly Cuisine[]): PromotionScope =>
    PromotionScope.create({ restaurants: null, categories: Set(categories), cities: null });

/** An amount in whole lek, as a sample benefit states it. */
interface ISampleAmount {
    readonly lek: number;
}

/** A percentage, as a sample benefit states it. */
interface ISamplePercent {
    readonly percent: number;
}

/** A percentage off some dishes, by their menu item IDs, as a sample benefit states it. */
interface ISampleDishesPercent extends ISamplePercent {
    readonly dishes: readonly string[];
}

/** A fixed amount off the food. */
const amountOffFood = ({ lek }: ISampleAmount): PromotionBenefit => ({
    kind: BenefitKind.AmountOff,
    target: PromotionTarget.Food,
    amount: toMoney(lek),
});

/** A fixed amount off the delivery fee. */
const amountOffDelivery = ({ lek }: ISampleAmount): PromotionBenefit => ({
    kind: BenefitKind.AmountOff,
    target: PromotionTarget.DeliveryFee,
    amount: toMoney(lek),
});

/** A percentage off the food. */
const percentOffFood = ({ percent }: ISamplePercent): PromotionBenefit => ({
    kind: BenefitKind.PercentOffFood,
    percent: toPromotionPercent(percent),
});

/** A percentage off some dishes. */
function percentOffDishes({ percent, dishes }: ISampleDishesPercent): PromotionBenefit {
    const menuItemIds = dishes.map(toMenuItemId);
    return {
        kind: BenefitKind.PercentOffDishes,
        menuItemIds: Set(menuItemIds),
        percent: toPromotionPercent(percent),
    };
}

/** A percentage of the food back as credits. */
const cashback = ({ percent }: ISamplePercent): PromotionBenefit => ({
    kind: BenefitKind.Cashback,
    percent: toPromotionPercent(percent),
});

/** A fixed amount in credits. */
const creditsReward = ({ lek }: ISampleAmount): PromotionBenefit => ({
    kind: BenefitKind.CreditsReward,
    amount: toMoney(lek),
});

const FREE_DELIVERY: PromotionBenefit = { kind: BenefitKind.FreeDelivery };

/** What a sample promotion sets; everything left out has no limit. */
interface ISamplePromotion {
    readonly id: PromotionId;
    readonly kind: PromotionKind;
    readonly title: string;
    readonly benefit: PromotionBenefit;
    readonly scope?: PromotionScope;
    readonly startsAt?: Instant;
    readonly endsAt?: Instant;
    readonly timeOfDay?: TimeOfDayWindow;
    readonly isMemberOnly?: boolean;
    readonly minimumFoodLek?: number;
    readonly code?: IPromoCodeTerms;
    readonly stampsNeeded?: number;
}

function promotionOf(sample: ISamplePromotion): Promotion {
    return Promotion.create({
        id: sample.id,
        kind: sample.kind,
        title: sample.title,
        startsAt: sample.startsAt ?? null,
        endsAt: sample.endsAt ?? null,
        timeOfDay: sample.timeOfDay ?? null,
        scope: sample.scope ?? PromotionScope.everywhere,
        isMemberOnly: sample.isMemberOnly ?? false,
        minimumFoodTotal:
            sample.minimumFoodLek === undefined ? null : toMoney(sample.minimumFoodLek),
        benefit: sample.benefit,
        code: sample.code ?? null,
        stampsNeeded: sample.stampsNeeded === undefined ? null : toCount(sample.stampsNeeded),
    });
}

/** What a sample code's terms set: its text; everything left out has no limit. */
interface ISampleCodeTerms {
    readonly text: string;
    readonly totalUses?: number;
    readonly usesPerCustomer?: number;
    readonly audience?: CodeAudience;
    readonly sentTo?: readonly CustomerId[];
}

/** A code's terms: its text, and any limit on uses or who may use it. */
function codeTerms(terms: ISampleCodeTerms): IPromoCodeTerms {
    return {
        text: toPromoCodeText(terms.text),
        totalUses: terms.totalUses === undefined ? null : toCount(terms.totalUses),
        usesPerCustomer:
            terms.usesPerCustomer === undefined ? null : toCount(terms.usesPerCustomer),
        audience: terms.audience ?? CodeAudience.Everyone,
        sentTo: Set(terms.sentTo ?? []),
    };
}

/** A promo code: what it gives, and its own terms and conditions. */
function promoCode(
    sample: Omit<ISamplePromotion, 'kind' | 'title' | 'code'>,
    terms: ISampleCodeTerms,
): ISamplePromotion {
    const code = codeTerms(terms);
    return {
        ...sample,
        kind: PromotionKind.PromoCode,
        title: code.text,
        code,
    };
}

/** The automatic promotions: a deal, a combo, delivery, first order, spend X, campaigns. */
const AUTOMATIC: readonly ISamplePromotion[] = [
    {
        id: SamplePromotionId.HanaRollsDeal,
        kind: PromotionKind.RestaurantDeal,
        title: '20% off salmon and California rolls',
        scope: atRestaurants(SampleRestaurantId.HanaSushiBar),
        benefit: percentOffDishes({
            percent: 20,
            dishes: ['hana-salmon-avocado-roll', 'hana-california-roll'],
        }),
    },
    {
        id: SamplePromotionId.KodraBurgerCombo,
        kind: PromotionKind.Combo,
        title: 'Burger, fries and a drink: 200 ALL off from 1,200 ALL',
        scope: atRestaurants(SampleRestaurantId.KodraBurgerCo),
        minimumFoodLek: 1200,
        benefit: amountOffFood({ lek: 200 }),
    },
    {
        id: SamplePromotionId.LuljaFreeDelivery,
        kind: PromotionKind.Delivery,
        title: 'Free delivery',
        scope: atRestaurants(SampleRestaurantId.ByrektoreLulja),
        benefit: FREE_DELIVERY,
    },
    {
        id: SamplePromotionId.DritaCheaperDelivery,
        kind: PromotionKind.Delivery,
        title: '100 ALL off delivery',
        scope: atRestaurants(SampleRestaurantId.KafeDrita),
        benefit: amountOffDelivery({ lek: 100 }),
    },
    {
        id: SamplePromotionId.FirstOrderOffer,
        kind: PromotionKind.FirstOrder,
        title: '20% off your first order',
        benefit: percentOffFood({ percent: 20 }),
    },
    {
        id: SamplePromotionId.MiraSpendAndSave,
        kind: PromotionKind.SpendAndSave,
        title: 'Spend 2,000 ALL, save 300 ALL',
        scope: atRestaurants(SampleRestaurantId.MiraSweets),
        minimumFoodLek: 2000,
        benefit: amountOffFood({ lek: 300 }),
    },
    {
        id: SamplePromotionId.BreakfastCampaign,
        kind: PromotionKind.Campaign,
        title: 'Breakfast hours: 10% off coffee',
        scope: inCategories(Cuisine.Coffee),
        timeOfDay: TimeOfDayWindow.create({
            from: toMinuteOfDay(BREAKFAST_FROM_HOUR * MINUTES_PER_HOUR),
            until: toMinuteOfDay(BREAKFAST_UNTIL_HOUR * MINUTES_PER_HOUR),
        }),
        benefit: percentOffFood({ percent: 10 }),
    },
    {
        id: SamplePromotionId.LeafCashback,
        kind: PromotionKind.Campaign,
        title: '10% back as credits',
        scope: atRestaurants(SampleRestaurantId.BowlAndLeaf),
        benefit: cashback({ percent: 10 }),
    },
    {
        id: SamplePromotionId.HanaMemberDeal,
        kind: PromotionKind.RestaurantDeal,
        title: 'Members: 15% off',
        scope: atRestaurants(SampleRestaurantId.HanaSushiBar),
        isMemberOnly: true,
        benefit: percentOffFood({ percent: 15 }),
    },
    {
        id: SamplePromotionId.MemberDeliveryCampaign,
        kind: PromotionKind.Delivery,
        title: 'Members: free delivery on sushi',
        scope: inCategories(Cuisine.Sushi),
        isMemberOnly: true,
        benefit: FREE_DELIVERY,
    },
];

/** The loyalty stamp cards: a free dish, and credits (FND-100). */
const STAMP_CARDS: readonly ISamplePromotion[] = [
    {
        id: SamplePromotionId.KodraStampCard,
        kind: PromotionKind.LoyaltyStamps,
        title: 'Every 5th order: a free classic burger',
        scope: atRestaurants(SampleRestaurantId.KodraBurgerCo),
        stampsNeeded: 5,
        benefit: { kind: BenefitKind.FreeDish, menuItemId: toMenuItemId('kodra-classic-burger') },
    },
    {
        id: SamplePromotionId.LuljaStampCard,
        kind: PromotionKind.LoyaltyStamps,
        title: 'Every 4th order: 200 ALL in credits',
        scope: atRestaurants(SampleRestaurantId.ByrektoreLulja),
        stampsNeeded: 4,
        benefit: creditsReward({ lek: 200 }),
    },
];

/** The promo codes: each condition of FND-71, one or more to a code. */
const CODES: readonly ISamplePromotion[] = [
    promoCode(
        { id: SamplePromotionId.CodeDemo10, benefit: amountOffFood({ lek: 100 }) },
        { text: 'DEMO10' },
    ),
    promoCode(
        {
            id: SamplePromotionId.CodeDemoBig,
            minimumFoodLek: 2500,
            benefit: amountOffFood({ lek: 400 }),
        },
        { text: 'DEMOBIG' },
    ),
    promoCode(
        { id: SamplePromotionId.CodeDemoOnce, benefit: percentOffFood({ percent: 15 }) },
        { text: 'DEMOONCE', usesPerCustomer: 1 },
    ),
    promoCode(
        { id: SamplePromotionId.CodeDemoTen, benefit: amountOffFood({ lek: 150 }) },
        { text: 'DEMOTEN', totalUses: 10 },
    ),
    promoCode(
        { id: SamplePromotionId.CodeDemoFirst, benefit: amountOffFood({ lek: 300 }) },
        { text: 'DEMOFIRST', audience: CodeAudience.NewCustomers },
    ),
    promoCode(
        { id: SamplePromotionId.CodeDemoGift, benefit: amountOffFood({ lek: 250 }) },
        { text: 'DEMOGIFT', audience: CodeAudience.SentTo, sentTo: [DEMO_CUSTOMER_ID] },
    ),
    promoCode(
        {
            id: SamplePromotionId.CodeDemoSushi,
            scope: atRestaurants(SampleRestaurantId.HanaSushiBar),
            benefit: percentOffFood({ percent: 10 }),
        },
        { text: 'DEMOSUSHI' },
    ),
    promoCode(
        {
            id: SamplePromotionId.CodeDemoGrill,
            scope: inCategories(Cuisine.Grill),
            benefit: amountOffFood({ lek: 200 }),
        },
        { text: 'DEMOGRILL' },
    ),
    promoCode(
        {
            id: SamplePromotionId.CodeDemoDurres,
            scope: PromotionScope.create({
                restaurants: null,
                categories: null,
                cities: Set([City.Durres]),
            }),
            benefit: amountOffFood({ lek: 200 }),
        },
        { text: 'DEMODURRES' },
    ),
    promoCode(
        {
            id: SamplePromotionId.CodeDemoOld,
            endsAt: EXPIRED_ON,
            benefit: amountOffFood({ lek: 200 }),
        },
        { text: 'DEMOOLD' },
    ),
    promoCode(
        {
            id: SamplePromotionId.CodeDemoSoon,
            startsAt: STARTS_ON,
            benefit: amountOffFood({ lek: 200 }),
        },
        { text: 'DEMOSOON' },
    ),
    promoCode(
        { id: SamplePromotionId.CodeDemoFree, benefit: FREE_DELIVERY },
        { text: 'DEMOFREE' },
    ),
];

const ALL = [...AUTOMATIC, ...STAMP_CARDS, ...CODES].map(promotionOf);

/** The promotions the fake backend offers, kept in the code as the sample restaurants are. */
export const SAMPLE_PROMOTIONS: List<Promotion> = List(ALL);

/**
 * The stamps the `stamp-cards` store starts with, and a reset restores: the demo customer has 4
 * of Kodra Burger Co.'s 5 stamps, from its past orders, so the next delivered order earns the
 * free burger. Raise the store's seed version when they change.
 */
export const sampleStampCards = (): readonly IPersistedStampCard[] => [
    {
        schemaVersion: STAMP_CARD_SCHEMA_VERSION,
        customerId: DEMO_CUSTOMER_ID,
        promotionId: SamplePromotionId.KodraStampCard,
        stamps: 4,
        freeDishesEarned: 0,
        stampedOrderIds: [],
    },
];

/** When the sample saved code reached the demo customer's wallet. */
const SAVED_AT = '2026-11-20T10:00:00.000Z';

/**
 * The codes the `saved-codes` store starts with, and a reset restores: DEMOGIFT, which Ubigo sent
 * to the demo customer, and DEMO10, which the customer typed in the wallet. Raise the store's
 * seed version when they change.
 */
export const sampleSavedCodes = (): readonly IPersistedSavedCode[] =>
    [SamplePromotionId.CodeDemoGift, SamplePromotionId.CodeDemo10].map((promotionId) => ({
        schemaVersion: SAVED_CODE_SCHEMA_VERSION,
        customerId: DEMO_CUSTOMER_ID,
        promotionId,
        savedAt: SAVED_AT,
    }));
