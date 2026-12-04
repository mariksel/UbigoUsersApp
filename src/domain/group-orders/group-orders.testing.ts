import { List } from 'immutable';

import { toCustomerId } from '../account/customer-id';
import { PersonName } from '../account/person-name';
import { ItemChoice } from '../restaurants/item-choice';
import { CAESAR_SALAD } from '../restaurants/menu.testing';
import type { MenuOption } from '../restaurants/menu-option';
import { toRestaurantId } from '../system/ids/restaurant-id';
import { GeoPoint } from '../system/places/geo-point';
import { Instant } from '../system/time/instant';
import type { IGroupMember } from './group-member';
import { GroupOrder } from './group-order';
import { toGroupOrderId } from './group-order-id';
import type { IGroupRestaurant } from './group-restaurant';
import { toJoinToken } from './join-token';

/** Tirana's centre, where the first test restaurant is; 0.01 degrees north is about 1.1 km. */
const CENTRE = { latitude: 41.3275, longitude: 19.8187 };
const NEAR_DEGREES = 0.01;
const FAR_DEGREES = 0.03;
/** 2026-12-04 at 11:00 UTC. */
const START = 1_796_382_000_000;

/** A restaurant for group order tests, some degrees from the centre. */
function restaurantAt(id: string, northDegrees: number, eastDegrees = 0): IGroupRestaurant {
    const latitude = CENTRE.latitude + northDegrees;
    const longitude = CENTRE.longitude + eastDegrees;
    const position = GeoPoint.at(latitude, longitude);
    return { restaurantId: toRestaurantId(id), name: id, position };
}

/** The first restaurant, at the centre. */
export const FIRST = restaurantAt('first', 0);
/** A restaurant about 1.1 km north of the first. */
export const NORTH = restaurantAt('north', NEAR_DEGREES);
/** A restaurant about 1.1 km south of the first, and 2.2 km from the north one. */
export const SOUTH = restaurantAt('south', -NEAR_DEGREES);
/** A restaurant about 0.8 km east of the first. */
export const EAST = restaurantAt('east', 0, NEAR_DEGREES);
/** A restaurant about 3.3 km north of the first. */
export const FAR = restaurantAt('far', FAR_DEGREES);

/** When the test group order starts. */
export const STARTED_AT = Instant.ofEpochMilliseconds(START);

const ARTA_NAME = PersonName.create({ firstName: 'Arta', lastName: 'Hoxha' });

/** The host, Arta Hoxha. */
export const HOST: IGroupMember = {
    customerId: toCustomerId('host'),
    name: ARTA_NAME,
    joinedAt: STARTED_AT,
};

/** A friend who joined, with no name given. */
export const FRIEND: IGroupMember = {
    customerId: toCustomerId('friend'),
    name: null,
    joinedAt: STARTED_AT,
};

const NO_OPTIONS = List<MenuOption>();

/** A Caesar salad, with no options. */
export const SALAD = ItemChoice.create({ item: CAESAR_SALAD, options: NO_OPTIONS });

const ID = toGroupOrderId('group-1');
const TOKEN = toJoinToken('7K2M-QX9P');

/** The host's new group order, with no one else and no items yet. */
export const NEW_GROUP_ORDER = GroupOrder.createNew(ID, TOKEN, HOST);
