import { GroupOrderStatus } from '../../domain/group-orders/group-order-status';
import { isJoinToken } from '../../domain/group-orders/join-token';
import { Illustration } from '../../domain/restaurants/illustration';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';
import { joinTokenFromOld } from './join-codes';

/**
 * The schema version this release writes group orders at: 2, since join tokens became codes such
 * as `7K2M-QX9P` (U207).
 */
export const GROUP_ORDER_SCHEMA_VERSION = 2;

/** A member of a group order, as it is stored. */
export interface IPersistedGroupMember {
    /** Their account's ID. */
    readonly customerId: string;
    /** Their first name when they joined; null, with the last name, when they had none. */
    readonly firstName: string | null;
    /** Their last name when they joined; null, with the first name, when they had none. */
    readonly lastName: string | null;
    /** When they started or joined it, as ISO-8601 UTC. */
    readonly joinedAt: string;
}

/** A restaurant a group order holds items from, as it is stored. */
export interface IPersistedGroupRestaurant {
    /** Its ID. */
    readonly restaurantId: string;
    /** Its name. */
    readonly name: string;
    /** Where it is: its latitude, in degrees. */
    readonly latitude: number;
    /** Where it is: its longitude, in degrees. */
    readonly longitude: number;
}

/** A chosen option of a line, as it is stored. */
export interface IPersistedGroupOption {
    /** The option's ID. */
    readonly optionId: string;
    /** Its name, as the menu showed it. */
    readonly name: string;
    /** What it added to the price, in whole lek. */
    readonly extraPriceLek: number;
}

/** A line of the shared cart, as it is stored. */
export interface IPersistedGroupLine {
    /** The member whose line it is. */
    readonly memberId: string;
    /** The restaurant the item is from. */
    readonly restaurantId: string;
    /** The menu item's ID. */
    readonly menuItemId: string;
    /** Its name, as the menu showed it. */
    readonly name: string;
    /** Its placeholder picture's key, or `null` for none. */
    readonly illustration: string | null;
    /** Its price before options, in whole lek. */
    readonly priceLek: number;
    /** The options chosen. */
    readonly options: readonly IPersistedGroupOption[];
    /** How many, from 1. */
    readonly quantity: number;
}

/**
 * A group order as the fake backend stores it, in the `group-orders` store, keyed by its ID
 * (docs/design/modules/group-orders.md), with the keys of the requests it has applied, so a
 * repeated request changes nothing (O-3).
 */
export interface IPersistedGroupOrder extends IPersistedRecord {
    /** Its ID, which is the record's key. */
    readonly groupOrderId: string;
    /** What its share link carries: a code such as `7K2M-QX9P`. */
    readonly joinToken: string;
    /** The host's account ID. */
    readonly hostId: string;
    /** The key the host started it with. */
    readonly startKey: string;
    /** When the host started it, as ISO-8601 UTC. */
    readonly startedAt: string;
    /** The host, then each friend, in the order they joined. */
    readonly members: readonly IPersistedGroupMember[];
    /** The restaurants it holds items from, the first restaurant first. */
    readonly restaurants: readonly IPersistedGroupRestaurant[];
    /** The shared cart's lines, in the order they were added. */
    readonly lines: readonly IPersistedGroupLine[];
    /** The keys of the item requests it has applied. */
    readonly appliedKeys: readonly string[];
    /** `open`, `placed` or `cancelled`. */
    readonly status: string;
    /** The order the host placed it as; null until then. */
    readonly orderId: string | null;
}

const ILLUSTRATIONS: readonly unknown[] = Object.values(Illustration);
const STATUSES: readonly unknown[] = Object.values(GroupOrderStatus);

const isId = (value: unknown): value is string =>
    typeof value === 'string' && isWellFormedId(value);

const isText = (value: unknown): value is string =>
    typeof value === 'string' && value.trim() !== '';

const isNameOrNull = (value: unknown): boolean => value === null || isText(value);

const isFiniteNumber = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);

/** Whether a stored value is a list of which every item passes a check. */
function isListOf(value: unknown, isItem: (item: unknown) => boolean): boolean {
    if (!Array.isArray(value)) {
        return false;
    }
    const items: readonly unknown[] = value;
    return items.every(isItem);
}

function isMember(value: unknown): boolean {
    return (
        isStoredObject(value) &&
        isId(value['customerId']) &&
        isNameOrNull(value['firstName']) &&
        isNameOrNull(value['lastName']) &&
        (value['firstName'] === null) === (value['lastName'] === null) &&
        isIsoTime(value['joinedAt'])
    );
}

function isRestaurant(value: unknown): boolean {
    return (
        isStoredObject(value) &&
        isId(value['restaurantId']) &&
        isText(value['name']) &&
        isFiniteNumber(value['latitude']) &&
        isFiniteNumber(value['longitude'])
    );
}

function isOption(value: unknown): boolean {
    return (
        isStoredObject(value) &&
        isId(value['optionId']) &&
        isText(value['name']) &&
        isWholeFrom(value['extraPriceLek'], 0)
    );
}

const isIllustration = (value: unknown): boolean =>
    value === null || ILLUSTRATIONS.includes(value);

function isLine(value: unknown): boolean {
    return (
        isStoredObject(value) &&
        isId(value['memberId']) &&
        isId(value['restaurantId']) &&
        isId(value['menuItemId']) &&
        isText(value['name']) &&
        isIllustration(value['illustration']) &&
        isWholeFrom(value['priceLek'], 0) &&
        isListOf(value['options'], isOption) &&
        isWholeFrom(value['quantity'], 1)
    );
}

function hasGroupOrderFields(value: StoredObject): boolean {
    return (
        isId(value['groupOrderId']) &&
        typeof value['joinToken'] === 'string' &&
        isJoinToken(value['joinToken']) &&
        isId(value['hostId']) &&
        isId(value['startKey']) &&
        isIsoTime(value['startedAt']) &&
        isListOf(value['members'], isMember) &&
        isListOf(value['restaurants'], isRestaurant) &&
        isListOf(value['lines'], isLine) &&
        isListOf(value['appliedKeys'], isId)
    );
}

function hasStatusFields(value: StoredObject): boolean {
    const orderId = value['orderId'];
    return STATUSES.includes(value['status']) && (orderId === null || isId(orderId));
}

/** Whether a stored value is a group order of this release's schema version. */
export function isPersistedGroupOrder(value: unknown): value is IPersistedGroupOrder {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === GROUP_ORDER_SCHEMA_VERSION &&
        hasGroupOrderFields(value) &&
        hasStatusFields(value)
    );
}

/** A group order of version 1, whose join token was a UUID, with a code worked out from it. */
function withJoinCode(record: StoredObject): StoredObject | undefined {
    const token = record['joinToken'];
    if (typeof token !== 'string') {
        return undefined;
    }
    return { ...record, joinToken: joinTokenFromOld(token) };
}

/** The `group-orders` store's migration chain, from version 1. */
export const GROUP_ORDER_MIGRATIONS: readonly IStoreMigration[] = [
    { fromVersion: 1, migrate: withJoinCode },
];
