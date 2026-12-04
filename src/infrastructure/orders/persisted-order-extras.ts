import { List } from 'immutable';

import { OrderArrangements } from '../../domain/orders/order-arrangements';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import { SoldOutPrompt } from '../../domain/orders/sold-out-prompt';
import { toSoldOutPromptId } from '../../domain/orders/sold-out-prompt-id';
import { isSlotStart, TimeSlot } from '../../domain/orders/time-slot';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { Instant } from '../../domain/system/time/instant';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { Duration } from '../../domain/system/time/duration';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';
import { fromIsoTime, isIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IHandoverPlan } from './handover-plan';
import { NO_ID_CHECK } from './handover-plan';

/** The schema version of the `order-extras` store's records. */
export const ORDER_EXTRAS_SCHEMA_VERSION = 3;

/**
 * What the Orders fake keeps with an order besides what was placed and its timeline: the
 * customer's arrangements at checkout, the restaurant's sold-out prompts, and its handover.
 */
export interface IStoredOrderExtras {
    /** Delivery or pickup, the slot, leave at the door and the confirmation of age. */
    readonly arrangements: OrderArrangements;
    /** The restaurant's sold-out prompts on the order, oldest first (FND-77). */
    readonly soldOutPrompts: List<SoldOutPrompt>;
    /** Whether it holds 18+ items, and whether Demo made their ID check fail (FND-87). */
    readonly handover: IHandoverPlan;
    /**
     * How much later than its latest estimate Demo made the delivery arrive, so it can be
     * reported as very late (FND-100); nothing for none.
     */
    readonly deliveryDelay: Duration;
}

/** An order's arrangements as stored, its slot's start as ISO-8601 UTC. */
export interface IPersistedArrangements {
    /** Delivery or pickup. */
    readonly fulfilment: string;
    /** When its slot starts, or null for as soon as possible. */
    readonly slotStart: string | null;
    /** Whether the driver leaves it at the door. */
    readonly isLeftAtDoor: boolean;
    /** Whether the customer confirmed being 18 or over. */
    readonly isAgeConfirmed: boolean;
}

/** A sold-out prompt as stored, its times as ISO-8601 UTC. */
export interface IPersistedSoldOutPrompt {
    /** Its ID. */
    readonly id: string;
    /** The sold-out line's place in the order, from 0. */
    readonly lineIndex: number;
    /** The suggested item's menu ID. */
    readonly substituteItemId: string;
    /** The suggested item's name. */
    readonly substituteName: string;
    /** The suggested item's menu price when the prompt was raised, in lek. */
    readonly substitutePriceLek: number;
    /** Whether the suggested item is marked 18+ (FND-87, U228). */
    readonly isSubstituteAgeRestricted: boolean;
    /** When it was raised. */
    readonly raisedAt: string;
    /** The customer's answer, or null. */
    readonly answer: string | null;
    /** When the customer answered, or null. */
    readonly answeredAt: string | null;
}

/** An order's handover as stored. */
export interface IPersistedHandover {
    /** The places, from 0, of its 18+ lines. */
    readonly ageRestrictedLines: readonly number[];
    /** Whether its ID check fails. */
    readonly isIdCheckFailing: boolean;
}

/**
 * An order's extras as the `order-extras` store keeps them, keyed by the order's ID. An order
 * with no record, such as one placed before the store existed, has {@link NO_EXTRAS}.
 */
export interface IPersistedOrderExtras extends IPersistedRecord {
    /** The order's ID, the store's key. */
    readonly orderId: string;
    /** The customer's arrangements at checkout. */
    readonly arrangements: IPersistedArrangements;
    /** The restaurant's sold-out prompts, oldest first. */
    readonly soldOutPrompts: readonly IPersistedSoldOutPrompt[];
    /** Its handover. */
    readonly handover: IPersistedHandover;
    /** How much later than its latest estimate its delivery arrives; added at version 2. */
    readonly deliveryDelayMs: number;
}

/** The extras of an order placed with no choices: a delivery as soon as possible. */
export const NO_EXTRAS: IStoredOrderExtras = Object.freeze({
    arrangements: OrderArrangements.standard,
    soldOutPrompts: List<SoldOutPrompt>(),
    handover: NO_ID_CHECK,
    deliveryDelay: Duration.ofMilliseconds(0),
});

const FULFILMENTS: readonly string[] = Object.values(Fulfilment);
const ANSWERS: readonly string[] = Object.values(SoldOutAnswer);

const isText = (value: unknown): value is string => typeof value === 'string';
const isFilled = (value: unknown): boolean => isText(value) && value.trim() !== '';
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';

/** Whether a stored slot start is null, or a quarter hour as ISO-8601 UTC. */
function isSlotStartText(value: unknown): boolean {
    if (value === null) {
        return true;
    }
    if (!isIsoTime(value)) {
        return false;
    }
    const start = fromIsoTime(value);
    return isSlotStart(start);
}

function isPersistedArrangements(value: unknown): value is IPersistedArrangements {
    if (!isStoredObject(value)) {
        return false;
    }
    const { fulfilment } = value;
    return (
        isText(fulfilment) &&
        FULFILMENTS.includes(fulfilment) &&
        isSlotStartText(value['slotStart']) &&
        isBoolean(value['isLeftAtDoor']) &&
        isBoolean(value['isAgeConfirmed'])
    );
}

/** Whether a stored prompt's answer and its time are both given, or both not. */
function hasPersistedAnswer(value: StoredObject): boolean {
    const { answer, answeredAt } = value;
    if (answer === null || answeredAt === null) {
        return answer === null && answeredAt === null;
    }
    return isText(answer) && ANSWERS.includes(answer) && isIsoTime(answeredAt);
}

function isPersistedSoldOutPrompt(value: unknown): value is IPersistedSoldOutPrompt {
    return (
        isStoredObject(value) &&
        isText(value['id']) &&
        isWholeFrom(value['lineIndex'], 0) &&
        isText(value['substituteItemId']) &&
        isFilled(value['substituteName']) &&
        isWholeFrom(value['substitutePriceLek'], 0) &&
        typeof value['isSubstituteAgeRestricted'] === 'boolean' &&
        isIsoTime(value['raisedAt']) &&
        hasPersistedAnswer(value)
    );
}

const isLinePlaceList = (value: unknown): boolean =>
    Array.isArray(value) && value.every((place: unknown) => isWholeFrom(place, 0));

function isPersistedHandover(value: unknown): value is IPersistedHandover {
    return (
        isStoredObject(value) &&
        isLinePlaceList(value['ageRestrictedLines']) &&
        isBoolean(value['isIdCheckFailing'])
    );
}

const isPromptList = (value: unknown): boolean =>
    Array.isArray(value) && value.every(isPersistedSoldOutPrompt);

/** Whether a stored value is an order's extras at this release's schema version. */
export function isPersistedOrderExtras(value: unknown): value is IPersistedOrderExtras {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === ORDER_EXTRAS_SCHEMA_VERSION &&
        isText(value['orderId']) &&
        isPersistedArrangements(value['arrangements']) &&
        isPromptList(value['soldOutPrompts']) &&
        isPersistedHandover(value['handover']) &&
        isWholeFrom(value['deliveryDelayMs'], 0)
    );
}

const isoOrNull = (moment: Instant | null): string | null =>
    moment === null ? null : toIsoTime(moment);

function persistedArrangements(arrangements: OrderArrangements): IPersistedArrangements {
    const { slot } = arrangements;
    return {
        fulfilment: arrangements.fulfilment,
        slotStart: slot === null ? null : toIsoTime(slot.start),
        isLeftAtDoor: arrangements.isLeftAtDoor,
        isAgeConfirmed: arrangements.isAgeConfirmed,
    };
}

function persistedSoldOutPrompt(prompt: SoldOutPrompt): IPersistedSoldOutPrompt {
    return {
        id: prompt.id,
        lineIndex: prompt.lineIndex,
        substituteItemId: prompt.substituteItemId,
        substituteName: prompt.substituteName,
        substitutePriceLek: prompt.substitutePrice,
        isSubstituteAgeRestricted: prompt.isSubstituteAgeRestricted,
        raisedAt: toIsoTime(prompt.raisedAt),
        answer: prompt.answer,
        answeredAt: isoOrNull(prompt.answeredAt),
    };
}

/** An order's extras as stored. */
export function persistedOrderExtras(
    orderId: OrderId,
    extras: IStoredOrderExtras,
): IPersistedOrderExtras {
    const { ageRestrictedLines, isIdCheckFailing } = extras.handover;
    return {
        schemaVersion: ORDER_EXTRAS_SCHEMA_VERSION,
        orderId,
        arrangements: persistedArrangements(extras.arrangements),
        soldOutPrompts: extras.soldOutPrompts.map(persistedSoldOutPrompt).toArray(),
        handover: { ageRestrictedLines: [...ageRestrictedLines], isIdCheckFailing },
        deliveryDelayMs: extras.deliveryDelay.milliseconds,
    };
}

function arrangementsOf(persisted: IPersistedArrangements): OrderArrangements {
    const fulfilment = Object.values(Fulfilment).find(
        (candidate) => candidate === persisted.fulfilment,
    );
    const { slotStart } = persisted;
    const start = slotStart === null ? null : fromIsoTime(slotStart);
    return OrderArrangements.create({
        fulfilment: fulfilment ?? Fulfilment.Delivery,
        slot: start === null ? null : TimeSlot.create({ start }),
        isLeftAtDoor: persisted.isLeftAtDoor,
        isAgeConfirmed: persisted.isAgeConfirmed,
    });
}

function soldOutPromptOf(persisted: IPersistedSoldOutPrompt, orderId: OrderId): SoldOutPrompt {
    const answer = Object.values(SoldOutAnswer).find(
        (candidate) => candidate === persisted.answer,
    );
    const { answeredAt } = persisted;
    return SoldOutPrompt.create({
        id: toSoldOutPromptId(persisted.id),
        orderId,
        lineIndex: toCount(persisted.lineIndex),
        substituteItemId: toMenuItemId(persisted.substituteItemId),
        substituteName: persisted.substituteName,
        substitutePrice: toMoney(persisted.substitutePriceLek),
        isSubstituteAgeRestricted: persisted.isSubstituteAgeRestricted,
        raisedAt: fromIsoTime(persisted.raisedAt),
        answer: answer ?? null,
        answeredAt: answeredAt === null ? null : fromIsoTime(answeredAt),
    });
}

function handoverOf(persisted: IPersistedHandover): IHandoverPlan {
    const places = persisted.ageRestrictedLines.map(toCount);
    return Object.freeze({
        ageRestrictedLines: Object.freeze(places),
        isIdCheckFailing: persisted.isIdCheckFailing,
    });
}

/** An order's stored extras as the fake reads them; none stored reads as {@link NO_EXTRAS}. */
export function orderExtrasOf(persisted: IPersistedOrderExtras | undefined): IStoredOrderExtras {
    if (persisted === undefined) {
        return NO_EXTRAS;
    }
    const orderId = toOrderId(persisted.orderId);
    const prompts = persisted.soldOutPrompts.map((prompt) => soldOutPromptOf(prompt, orderId));
    const extras: IStoredOrderExtras = {
        arrangements: arrangementsOf(persisted.arrangements),
        soldOutPrompts: List(prompts),
        handover: handoverOf(persisted.handover),
        deliveryDelay: Duration.ofMilliseconds(persisted.deliveryDelayMs),
    };
    return Object.freeze(extras);
}
