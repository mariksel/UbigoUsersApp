import { describe, expect, it } from 'vitest';

import type { PlaceCheckoutFailure } from '../../application-core/orders/checkout-api';
import type { IPlaceCheckoutRequest } from '../../application-core/orders/checkout-request';
import type {
    IDeliveryPartRequest,
    IPlaceDeliveryRequest,
} from '../../application-core/orders/delivery-request';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { PartFailure } from '../../domain/orders/parts/part-failure';
import { PartStatus } from '../../domain/orders/parts/part-status';
import { PickupFailure } from '../../domain/orders/pickup-failure';
import type { PaymentChoice } from '../../domain/orders/pricing/payment-choice';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { toCardId } from '../../domain/payments/card-id';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { WarehouseId } from '../../domain/restaurants/warehouse-id';
import { toWarehouseId } from '../../domain/restaurants/warehouse-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { Count } from '../../domain/system/math/math';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { UBIGO_STORE_ID } from '../restaurants/ubigo-store';
import { PICKUP } from './arrangements.testing';
import type { ITestCheckout } from './checkout.testing';
import { testCheckout } from './checkout.testing';
import { BYREK, QOFTE, signIn } from './orders.testing';
import { DEMO_HOME_ADDRESS } from './sample-orders';

const lek = toMoney;
const WEST = toWarehouseId('ubigo-tirana-west');
const EAST = toWarehouseId('ubigo-tirana-east');
const WATER = toMenuItemId('ubigo-water-0-5l');
const CASH: PaymentChoice = { method: PaymentMethod.Cash, payWith: null };
const REFUSED_CARD = toCardId('card-refused');
const AFTER_ANSWER = Duration.ofSeconds(46);
const SETTLING_TURNS = 30;

/** Lets every queued step of the fakes, and the storage under them, finish. */
async function settle(): Promise<void> {
    for (let turn = 0; turn < SETTLING_TURNS; turn += 1) {
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
    }
}

function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected a success, not ${result.code}.`);
    }
    return result.value;
}

/** Ubigo's still water, two bottles of it unless said. */
function water(quantity = 2): IDeliveryPartRequest {
    const count = toCount(quantity);
    const items = [{ menuItemId: WATER, optionIds: [], quantity: count }];
    return { restaurantId: UBIGO_STORE_ID, items };
}

const LULJA: IDeliveryPartRequest = {
    restaurantId: SampleRestaurantId.ByrektoreLulja,
    items: [BYREK],
};

const ZGARA: IDeliveryPartRequest = {
    restaurantId: SampleRestaurantId.ZgaraEAgimit,
    items: [QOFTE],
};

/** A checkout of some parts to the demo customer's home, paid in cash unless said. */
function checkingOut(
    parts: readonly IDeliveryPartRequest[],
    payment: PaymentChoice = CASH,
    key = 'key-1',
): IPlaceCheckoutRequest {
    return {
        parts,
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        idempotencyKey: toIdempotencyKey(key),
        promoCode: null,
        tip: { kind: TipKind.None },
        creditsToUse: lek(0),
        payment,
    };
}

async function signedIn(): Promise<ITestCheckout> {
    const test = testCheckout();
    await signIn(test);
    return test;
}

function place(
    test: ITestCheckout,
    parts: readonly IDeliveryPartRequest[],
    payment: PaymentChoice = CASH,
): Promise<Result<IOrderReceipt, PlaceCheckoutFailure>> {
    const request = checkingOut(parts, payment);
    return test.checkout.placeOrder(request);
}

async function waterAt(test: ITestCheckout, warehouseId: WarehouseId): Promise<Count | undefined> {
    const stock = await test.warehouses.stockOf(warehouseId);
    return stock?.quantityOf(WATER);
}

describe('Ubigo products alone at checkout (FND-97, U204)', () => {
    it('are quoted at the flat fee from the nearest warehouse', async () => {
        const test = await signedIn();
        const request = checkingOut([water()]);

        const result = await test.checkout.quote(request);

        const quote = valueOf(result);
        const fee = quote.priceParts.deliveryFee.charged();
        expect(fee).toBe(100);
        expect(quote.restaurantId).toBe(UBIGO_STORE_ID);
    });

    it('are confirmed at once, and reserved from the nearest warehouse', async () => {
        const test = await signedIn();

        const result = await place(test, [water()]);

        const receipt = valueOf(result);
        const status = receipt.snapshot.version.status();
        const left = await waterAt(test, WEST);
        expect(status).toBe(OrderStatus.Preparing);
        expect(left).toBe(118);
    });

    it('are refused for pickup, being delivered only (U220)', async () => {
        const test = await signedIn();
        const request = { ...checkingOut([water()]), arrangements: PICKUP };

        const quoted = await test.checkout.quote(request);
        const placed = await test.checkout.placeOrder(request);

        const left = await waterAt(test, WEST);
        expect(quoted).toEqual({ isOk: false, code: PickupFailure.NotOffered });
        expect(placed).toEqual({ isOk: false, code: PickupFailure.NotOffered });
        expect(left).toBe(120);
    });

    it('are refused as out of stock where no warehouse in range holds them', async () => {
        const test = await signedIn();

        const result = await place(test, [water(500)]);

        const left = await waterAt(test, WEST);
        expect(result).toEqual({ isOk: false, code: OrderFailure.OutOfStock });
        expect(left).toBe(120);
        expect(test.cards.events).toEqual([]);
    });

    it('reserve nothing more when placing is retried', async () => {
        const test = await signedIn();
        const request = checkingOut([water()]);
        await test.checkout.placeOrder(request);

        const again = await test.checkout.placeOrder(request);

        const left = await waterAt(test, WEST);
        expect(again.isOk).toBe(true);
        expect(left).toBe(118);
    });

    it('go back to the warehouse when the card is refused', async () => {
        const test = await signedIn();
        test.cards.refusedCards = [REFUSED_CARD];
        const card: PaymentChoice = { method: PaymentMethod.Card, cardId: REFUSED_CARD };

        const result = await place(test, [water()], card);

        const left = await waterAt(test, WEST);
        expect(result).toEqual({ isOk: false, code: PaymentFailure.CardRefused });
        expect(left).toBe(120);
    });
});

describe('Ubigo products with a restaurant at checkout (FND-97, U161, U197, U205)', () => {
    it('come from the warehouse nearest the route, a stop with no status of its own', async () => {
        const test = await signedIn();

        const result = await place(test, [LULJA, water()]);

        const receipt = valueOf(result);
        const parts = await test.deliveries.getDeliveryParts(receipt.bill.orderId);
        const statuses = valueOf(parts).parts.map(({ version }) => version?.status ?? null);
        const left = await waterAt(test, EAST);
        expect(statuses).toEqual([PartStatus.Waiting, null]);
        expect(left).toBe(58);
    });

    it('add no surcharge to the delivery fee', async () => {
        const test = await signedIn();
        const luljaAlone = checkingOut([LULJA]);
        const luljaWithWater = checkingOut([LULJA, water()]);
        const alone = await test.checkout.quote(luljaAlone);

        const withWater = await test.checkout.quote(luljaWithWater);

        const fees = [alone, withWater].map((result) =>
            valueOf(result).priceParts.deliveryFee.charged(),
        );
        expect(fees[1]).toBe(fees[0]);
    });

    it('are still delivered when the restaurant declines', async () => {
        const test = await signedIn();
        const placed = await place(test, [ZGARA, water()]);
        const receipt = valueOf(placed);

        test.clock.advanceBy(AFTER_ANSWER);
        await test.checkout.start();

        const order = await test.orders.getOrder(receipt.bill.orderId);
        const status = valueOf(order).version.status();
        const parts = await test.deliveries.getDeliveryParts(receipt.bill.orderId);
        const [zgara] = valueOf(parts).parts;
        const after = await test.checkout.receipt(receipt.bill.orderId);
        const fee = valueOf(after).priceParts.deliveryFee.charged();
        const left = await waterAt(test, EAST);
        expect(status).toBe(OrderStatus.Preparing);
        expect(fee).toBe(100);
        expect(zgara?.version!.status).toBe(PartStatus.Declined);
        expect(left).toBe(58);
    });

    it('go back to the warehouse when the customer cancels the order', async () => {
        const test = await signedIn();
        const placed = await place(test, [LULJA, water()]);
        const receipt = valueOf(placed);

        await test.orders.cancelOrder(receipt.bill.orderId);
        await settle();

        const left = await waterAt(test, EAST);
        expect(left).toBe(60);
    });
});

const GOOD_CARD = toCardId('card-1');
const LATER_ARRIVAL_ALLOWED = Duration.ofMinutes(600);

/**
 * Adds Ubigo's water to a placed order once its restaurant has accepted it, any later arrival
 * confirmed, and lets it settle.
 */
async function addWater(
    test: ITestCheckout,
    receipt: IOrderReceipt,
    quantity = 3,
): Promise<Result<unknown, `${string}.${string}`>> {
    test.clock.advanceBy(AFTER_ANSWER);
    const now = test.clock.now();
    const confirmedArrivalAt = now.plus(LATER_ARRIVAL_ALLOWED);
    const { items } = water(quantity);
    const request = {
        restaurantId: UBIGO_STORE_ID,
        items,
        confirmedArrivalAt,
        idempotencyKey: toIdempotencyKey('add-water'),
    };
    const added = await test.deliveries.addToDelivery(receipt.bill.orderId, request);
    await settle();
    return added;
}

describe('Ubigo products added to a placed order (FND-100, U161)', () => {
    it('are reserved from the warehouse nearest the route when it had none', async () => {
        const test = await signedIn();
        const placed = await place(test, [LULJA]);
        const receipt = valueOf(placed);

        const added = await addWater(test, receipt);

        const left = await waterAt(test, EAST);
        expect(added.isOk).toBe(true);
        expect(left).toBe(57);
    });

    it('go back with the order when support cancels it', async () => {
        const test = await signedIn();
        const placed = await place(test, [LULJA]);
        const receipt = valueOf(placed);
        await addWater(test, receipt);

        await test.orders.cancelAsSupport(receipt.bill.orderId);
        await test.checkout.start();

        const left = await waterAt(test, EAST);
        expect(left).toBe(60);
    });

    it('are refused, the order already having some', async () => {
        const test = await signedIn();
        const placed = await place(test, [LULJA, water()]);
        const receipt = valueOf(placed);

        const added = await addWater(test, receipt);

        const left = await waterAt(test, EAST);
        expect(added).toEqual({ isOk: false, code: PartFailure.RestaurantRepeated });
        expect(left).toBe(58);
    });

    it('go back, leaving the order no reservation, when the first ones are refused', async () => {
        const test = await signedIn();
        const card: PaymentChoice = { method: PaymentMethod.Card, cardId: GOOD_CARD };
        const placed = await place(test, [LULJA], card);
        const receipt = valueOf(placed);
        test.cards.refusedCards = [GOOD_CARD];

        await addWater(test, receipt);

        const left = await waterAt(test, EAST);
        expect(left).toBe(60);
    });

    it('are refused as out of stock where no warehouse in range holds them', async () => {
        const test = await signedIn();
        const placed = await place(test, [LULJA]);
        const receipt = valueOf(placed);

        const added = await addWater(test, receipt, 500);

        expect(added).toEqual({ isOk: false, code: OrderFailure.OutOfStock });
    });
});

/** A delivery of some parts placed through the Delivery Parts fake, not checkout. */
function placingParts(parts: readonly IDeliveryPartRequest[]): IPlaceDeliveryRequest {
    return {
        parts,
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        payWith: null,
        idempotencyKey: toIdempotencyKey('delivery-1'),
    };
}

describe("Ubigo products in a delivery's own prices (FND-97, U161, U205)", () => {
    it("add no surcharge, as checkout's bill charges, when placed directly", async () => {
        const test = await signedIn();
        const checkingOutBoth = checkingOut([LULJA, water()]);
        const quoted = await test.checkout.quote(checkingOutBoth);
        const billFee = valueOf(quoted).priceParts.deliveryFee.charged();

        const both = placingParts([LULJA, water()]);
        const placed = await test.deliveries.placeDelivery(both);

        const parts = valueOf(placed);
        const order = await test.orders.getOrder(parts.orderId);
        expect(parts.prices.deliveryFee).toBe(billFee);
        expect(valueOf(order).order.prices.deliveryFee).toBe(billFee);
    });

    it("agree with checkout's bill when placed through checkout", async () => {
        const test = await signedIn();

        const placed = await place(test, [LULJA, water()]);

        const receipt = valueOf(placed);
        const parts = await test.deliveries.getDeliveryParts(receipt.bill.orderId);
        const billFee = receipt.bill.priceParts.deliveryFee.charged();
        expect(valueOf(parts).prices.deliveryFee).toBe(billFee);
    });

    it('pay the flat fee alone when placed directly', async () => {
        const test = await signedIn();

        const productsOnly = placingParts([water()]);
        const placed = await test.deliveries.placeDelivery(productsOnly);

        const parts = valueOf(placed);
        expect(parts.prices.deliveryFee).toBe(100);
    });

    it('pay the flat fee once every restaurant part has dropped (U205)', async () => {
        const test = await signedIn();
        const declining = placingParts([ZGARA, water()]);
        const placed = await test.deliveries.placeDelivery(declining);
        const { orderId } = valueOf(placed);

        test.clock.advanceBy(AFTER_ANSWER);
        const parts = await test.deliveries.getDeliveryParts(orderId);

        expect(valueOf(parts).prices.deliveryFee).toBe(100);
    });

    it('are quoted as an addition with no surcharge', async () => {
        const test = await signedIn();
        const placed = await place(test, [LULJA]);
        const receipt = valueOf(placed);
        test.clock.advanceBy(AFTER_ANSWER);
        const before = await test.deliveries.getDeliveryParts(receipt.bill.orderId);
        const request = { restaurantId: UBIGO_STORE_ID, items: water(3).items };

        const quoted = await test.deliveries.quoteAddOn(receipt.bill.orderId, request);

        const fee = valueOf(quoted).prices.deliveryFee;
        expect(fee).toBe(valueOf(before).prices.deliveryFee);
    });
});

describe('Ubigo products added to a placed order, priced (FND-97, U161)', () => {
    it('leave the delivery fee unchanged on the delivery and its bill', async () => {
        const test = await signedIn();
        const placed = await place(test, [LULJA]);
        const receipt = valueOf(placed);
        const before = await test.deliveries.getDeliveryParts(receipt.bill.orderId);

        await addWater(test, receipt);

        const after = await test.deliveries.getDeliveryParts(receipt.bill.orderId);
        const billed = await test.checkout.receipt(receipt.bill.orderId);
        const fees = [before, after].map((parts) => valueOf(parts).prices.deliveryFee);
        const billFees = [receipt.bill, valueOf(billed)].map((bill) =>
            bill.priceParts.deliveryFee.charged(),
        );
        expect(fees[1]).toBe(fees[0]);
        expect(billFees[1]).toBe(billFees[0]);
    });
});

describe("Ubigo products' part of a delivery (U161, U217)", () => {
    it('has no status of its own, and cannot be cancelled on its own', async () => {
        const test = await signedIn();
        const both = placingParts([LULJA, water()]);
        const placed = await test.deliveries.placeDelivery(both);
        const { orderId } = valueOf(placed);

        const cancelled = await test.deliveries.cancelPart(orderId, UBIGO_STORE_ID);

        const [, products] = valueOf(placed).parts;
        expect(products?.version).toBeNull();
        expect(products?.part.lines.size).toBe(1);
        expect(cancelled).toEqual({ isOk: false, code: PartFailure.CannotCancelPart });
    });

    it('has no status of its own when added to a placed order, being confirmed at once', async () => {
        const test = await signedIn();
        const placed = await place(test, [LULJA]);
        const receipt = valueOf(placed);
        await addWater(test, receipt);

        const cancelled = await test.deliveries.cancelPart(receipt.bill.orderId, UBIGO_STORE_ID);

        const parts = await test.deliveries.getDeliveryParts(receipt.bill.orderId);
        const versions = valueOf(parts).parts.map(({ version }) => version?.status ?? null);
        expect(versions).toEqual([PartStatus.Preparing, null]);
        expect(cancelled).toEqual({ isOk: false, code: PartFailure.CannotCancelPart });
    });
});
