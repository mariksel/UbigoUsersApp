import { parseCity } from '../../domain/system/albania/city';
import { Address } from '../../domain/addresses/address';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { required } from '../../domain/system/validation/required';
import { isStoredObject } from '../system/fake-backend/stored-object';

/** An order's delivery address as the `orders` store keeps it. */
export interface IPersistedOrderAddress {
    /** Degrees north. */
    readonly latitude: number;
    /** Degrees east. */
    readonly longitude: number;
    /** The city, as the backend names it. */
    readonly city: string;
    /** The street. */
    readonly street: string;
    /** The building or house number. */
    readonly houseNumber: string;
    /** The floor, or null. */
    readonly floor: string | null;
    /** The apartment, or null. */
    readonly apartment: string | null;
    /** The instructions for the driver, or null. */
    readonly instructions: string | null;
    /** The customer's name for it, or null. */
    readonly label: string | null;
}

const isText = (value: unknown): value is string => typeof value === 'string';
const isTextOrNull = (value: unknown): boolean => value === null || isText(value);
const isFilled = (value: unknown): boolean => isText(value) && value.trim() !== '';

/** Whether a stored value is an order's delivery address. */
export function isPersistedOrderAddress(value: unknown): value is IPersistedOrderAddress {
    if (!isStoredObject(value)) {
        return false;
    }
    const { city } = value;
    return (
        Number.isFinite(value['latitude']) &&
        Number.isFinite(value['longitude']) &&
        isText(city) &&
        parseCity(city).isOk &&
        isFilled(value['street']) &&
        isFilled(value['houseNumber']) &&
        ['floor', 'apartment', 'instructions', 'label'].every((key) => isTextOrNull(value[key]))
    );
}

/** An order's delivery address as stored. */
export function persistedOrderAddress(address: Address): IPersistedOrderAddress {
    return {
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

/** A stored delivery address as the order keeps it. */
export function addressOfPersisted(persisted: IPersistedOrderAddress): Address {
    const city = parseCity(persisted.city);
    return Address.create({
        position: GeoPoint.at(persisted.latitude, persisted.longitude),
        city: required(city.isOk ? city.value : undefined, `the city ${persisted.city}`),
        street: persisted.street,
        houseNumber: persisted.houseNumber,
        floor: persisted.floor,
        apartment: persisted.apartment,
        instructions: persisted.instructions,
        label: persisted.label,
    });
}
