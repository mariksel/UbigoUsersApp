import { Address } from '../../domain/addresses/address';
import { toAddressId } from '../../domain/addresses/address-id';
import { SavedAddress } from '../../domain/addresses/saved-address';
import type { City } from '../../domain/system/albania/city';
import { CITIES } from '../../domain/system/albania/city';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { required } from '../../domain/system/validation/required';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject } from '../system/fake-backend/stored-object';

/** A saved address's ID and details, as both the fake backend and the device keep them. */
export interface IPersistedSavedAddress {
    /** The address's ID. */
    readonly addressId: string;
    /** Its latitude, in degrees. */
    readonly latitude: number;
    /** Its longitude, in degrees. */
    readonly longitude: number;
    /** Its city, as the backend names it. */
    readonly city: string;
    /** The street. */
    readonly street: string;
    /** The building or house number. */
    readonly houseNumber: string;
    /** The floor, or null. */
    readonly floor: string | null;
    /** The apartment, or null. */
    readonly apartment: string | null;
    /** Instructions for the driver, or null. */
    readonly instructions: string | null;
    /** A label such as Home, or null. */
    readonly label: string | null;
}

const isText = (value: unknown): value is string => typeof value === 'string';
const isTextOrNull = (value: unknown): value is string | null => value === null || isText(value);
const isCity = (value: unknown): value is City => CITIES.some((city) => city === value);

/** Whether checked details make an address, as the app checks them. */
function makesAddress(persisted: IPersistedSavedAddress): boolean {
    try {
        fromPersistedSavedAddress(persisted);
        return true;
    } catch {
        return false;
    }
}

/** How each field of a kept saved address is checked. */
const FIELD_CHECKS: Readonly<Record<keyof IPersistedSavedAddress, (value: unknown) => boolean>> = {
    addressId: (value) => isText(value) && isWellFormedId(value),
    latitude: (value) => typeof value === 'number',
    longitude: (value) => typeof value === 'number',
    city: isCity,
    street: isText,
    houseNumber: isText,
    floor: isTextOrNull,
    apartment: isTextOrNull,
    instructions: isTextOrNull,
    label: isTextOrNull,
};

/** Whether a stored object has a saved address's fields, each of its type. */
function hasFields(value: StoredObject): value is StoredObject & IPersistedSavedAddress {
    return Object.entries(FIELD_CHECKS).every(([field, check]) => check(value[field]));
}

/** Whether a stored value holds a saved address's ID and details. */
export function isPersistedSavedAddress(value: unknown): value is IPersistedSavedAddress {
    return isStoredObject(value) && hasFields(value) && makesAddress(value);
}

/** A saved address as it is kept. */
export function toPersistedSavedAddress(saved: SavedAddress): IPersistedSavedAddress {
    const { address } = saved;
    return {
        addressId: saved.id,
        latitude: address.position.latitude,
        longitude: address.position.longitude,
        city: address.city,
        street: address.street,
        houseNumber: address.houseNumber,
        floor: address.floor,
        apartment: address.apartment,
        instructions: address.instructions,
        label: address.label,
    };
}

/** A kept saved address, as the app uses it. */
export function fromPersistedSavedAddress(persisted: IPersistedSavedAddress): SavedAddress {
    const named = CITIES.find((candidate) => candidate === persisted.city);
    const city = required(named, `a city named ${persisted.city}`);
    const address = Address.create({
        position: GeoPoint.at(persisted.latitude, persisted.longitude),
        city,
        street: persisted.street,
        houseNumber: persisted.houseNumber,
        floor: persisted.floor,
        apartment: persisted.apartment,
        instructions: persisted.instructions,
        label: persisted.label,
    });
    const id = toAddressId(persisted.addressId);
    return SavedAddress.create({ id, address });
}
