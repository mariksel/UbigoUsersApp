import type { List } from 'immutable';

import type { ListAddressesFailure } from '../../application-core/addresses/addresses-api';
import type { Address } from '../../domain/addresses/address';
import type { SavedAddress } from '../../domain/addresses/saved-address';
import type { Result } from '../../domain/system/results/result';
import { TEXT } from '../system/text/text';

/** A saved address as the profile lists it. */
export interface IProfileAddressRow {
    /** Which saved address it is. */
    readonly id: string;
    /** The street and number: `Rruga Myslym Shyri 24`. */
    readonly street: string;
    /** The city, then the label, apartment and floor: `Tirana · Home, Apartment 5, 2nd floor`. */
    readonly details: string;
}

/** What the profile's saved addresses show. */
export interface IProfileAddressesView {
    /** Whether the section shows: only for a signed-in customer whose addresses were read. */
    readonly isShown: boolean;
    /** The saved addresses, oldest first. */
    readonly rows: readonly IProfileAddressRow[];
}

const HIDDEN: IProfileAddressesView = { isShown: false, rows: [] };

/** The label, apartment and floor an address has, in that order; the floor as typed. */
function detailsOf(address: Address): string {
    const words = TEXT.account.profile;
    const apartment = address.apartment === null ? null : words.apartment(address.apartment);
    const parts = [address.label, apartment, address.floor].filter((part) => part !== null);
    return parts.join(', ');
}

/** A saved address's row. */
export function addressRow(saved: SavedAddress): IProfileAddressRow {
    const { address } = saved;
    const details = detailsOf(address);
    return {
        id: saved.id,
        street: TEXT.account.profile.streetLine(address.street, address.houseNumber),
        details: TEXT.account.profile.addressDetails(address.city, details),
    };
}

/**
 * What the profile's saved addresses show for the list read, or undefined while it is read. A
 * signed-out customer, or a failed read, shows no section.
 */
export function profileAddressesView(
    read: Result<List<SavedAddress>, ListAddressesFailure> | undefined,
): IProfileAddressesView {
    if (read === undefined || !read.isOk) {
        return HIDDEN;
    }
    const rows = read.value.map(addressRow).toArray();
    return { isShown: true, rows };
}
