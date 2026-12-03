import { List } from 'immutable';

import { OrderLine } from '../../domain/orders/order-line';
import { OrderQuote } from '../../domain/orders/order-quote';
import { PriceBreakdown } from '../../domain/orders/price-breakdown';
import { deepFrozen } from '../../domain/system/classes/deep-freeze.testing';
import { toCount } from '../../domain/system/math/math';
import { Duration } from '../../domain/system/time/duration';
import { PIZZA, SALAD, SAMPLE_FEE, VESA } from '../cart/sample-cart.testing';

const EARLIEST_MINUTES = 25;
const LATEST_MINUTES = 35;

/** The backend's quote for the sample cart: its lines, a 150 ALL fee and 25–35 min. */
export function sampleQuote(): OrderQuote {
    const two = toCount(2);
    const one = toCount(1);
    const pizza = OrderLine.ofChoice(PIZZA, two);
    const salad = OrderLine.ofChoice(SALAD, one);
    const lines = List([pizza, salad]);
    const linePrices = lines.map((line) => line.linePrice());
    const prices = PriceBreakdown.of(linePrices, SAMPLE_FEE);
    const quote = OrderQuote.create({
        restaurantId: VESA.id,
        restaurantName: VESA.name,
        lines,
        prices,
        earliestDelivery: Duration.ofMinutes(EARLIEST_MINUTES),
        latestDelivery: Duration.ofMinutes(LATEST_MINUTES),
    });
    return deepFrozen(quote);
}
