import type { Provider } from '@angular/core';

import { AddressesApi } from '../../application-core/addresses/addresses-api';
import { CurrentAddressStore } from '../../application-core/addresses/current-address-store';
import { DeviceLocation } from '../../application-core/addresses/device-location';
import { MapProvider } from '../../application-core/maps/map-provider';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import type { AddressOwner } from '../../infrastructure/addresses/address-owner';
import { toAddressOwner } from '../../infrastructure/addresses/address-owner';
import { AddressesCaller } from '../../infrastructure/addresses/addresses-caller';
import { FakeAddressesApi } from '../../infrastructure/addresses/fake-addresses-api';
import { FakeDeviceLocation } from '../../infrastructure/addresses/fake-device-location';
import { IndexedDbCurrentAddressStore } from '../../infrastructure/addresses/indexed-db-current-address-store';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';

/**
 * The caller of the Addresses fake: the customer the Account fake knows from the device's session.
 * Addresses does not use Account, so the composition root joins them here.
 */
class SignedInAddressesCaller extends AddressesCaller {
    constructor(private readonly customer: FakeSignedInCustomer) {
        super();
    }

    async owner(): Promise<AddressOwner | undefined> {
        const customerId = await this.customer.customerId();
        return customerId === undefined ? undefined : toAddressOwner(customerId);
    }
}

/** Deleting an account removes the customer's saved addresses; addresses never stop it. */
class AddressesDeletionHook implements IAccountDeletionHook {
    constructor(private readonly addresses: FakeAddressesApi) {}

    hasActiveOrder(): Promise<boolean> {
        return Promise.resolve(false);
    }

    async eraseCustomer(customerId: CustomerId): Promise<void> {
        const owner = toAddressOwner(customerId);
        await this.addresses.eraseOwner(owner);
    }
}

/**
 * Binds Addresses' ports to their fakes (docs/design/modules/addresses.md): the saved addresses at
 * the fake backend, the current address and those added before sign-in in the device database,
 * and the fake device location. Adds Addresses' account deletion hook. Needs System's fake
 * backend, Clock and RandomSource, Maps' MapProvider, and the Account providers.
 */
export const ADDRESSES_PROVIDERS: readonly Provider[] = [
    {
        provide: AddressesCaller,
        useFactory: (customer: FakeSignedInCustomer): AddressesCaller =>
            new SignedInAddressesCaller(customer),
        deps: [FakeSignedInCustomer],
    },
    {
        provide: FakeAddressesApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            caller: AddressesCaller,
            maps: MapProvider,
            clock: Clock,
            random: RandomSource,
        ): FakeAddressesApi => new FakeAddressesApi(backend, caller, maps, clock, random),
        deps: [IndexedDbFakeBackendData, AddressesCaller, MapProvider, Clock, RandomSource],
    },
    { provide: AddressesApi, useExisting: FakeAddressesApi },
    {
        provide: CurrentAddressStore,
        useFactory: (backend: IndexedDbFakeBackendData): CurrentAddressStore =>
            new IndexedDbCurrentAddressStore(backend),
        deps: [IndexedDbFakeBackendData],
    },
    {
        provide: DeviceLocation,
        useFactory: (addresses: CurrentAddressStore): DeviceLocation =>
            new FakeDeviceLocation(addresses),
        deps: [CurrentAddressStore],
    },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (addresses: FakeAddressesApi): IAccountDeletionHook =>
            new AddressesDeletionHook(addresses),
        deps: [FakeAddressesApi],
        multi: true,
    },
];
