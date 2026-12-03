import { List } from 'immutable';

import type {
    EditAddressFailure,
    ListAddressesFailure,
    RemoveAddressFailure,
    SaveAddressFailure,
} from '../../application-core/addresses/addresses-api';
import { AddressesApi } from '../../application-core/addresses/addresses-api';
import { AddressesFailure } from '../../application-core/addresses/addresses-failure';
import type { MapProvider } from '../../application-core/maps/map-provider';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { Address } from '../../domain/addresses/address';
import type { AddressId } from '../../domain/addresses/address-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { SavedAddress } from '../../domain/addresses/saved-address';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { toIsoTime } from '../system/time/iso-time';
import type { AddressOwner } from './address-owner';
import { addressesToJoin } from './address-rules';
import type { AddressesCaller } from './addresses-caller';
import type { IPersistedAddress } from './persisted-address';
import { ADDRESS_SCHEMA_VERSION, ADDRESSES_STORE } from './persisted-address';
import { fromPersistedSavedAddress, toPersistedSavedAddress } from './persisted-saved-address';

/** Why a call could not be answered for anyone. */
type CallerFailure = typeof AddressesFailure.SignInRequired | NetworkFailure;

/** The order saved addresses are listed in: oldest first, then by ID. */
function bySavedAt(first: IPersistedAddress, second: IPersistedAddress): number {
    const byTime = first.savedAt.localeCompare(second.savedAt);
    return byTime === 0 ? first.addressId.localeCompare(second.addressId) : byTime;
}

/**
 * The backend's saved addresses while the fakes are bound, in the fake backend's `addresses`
 * store (FND-30), so they survive a restart. It answers for the signed-in customer the
 * `AddressesCaller` names, and refuses a position the map places outside the 16 cities
 * (REQ-ADDR-5).
 */
export class FakeAddressesApi extends AddressesApi {
    private readonly store: FakeStore<IPersistedAddress>;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly caller: AddressesCaller,
        private readonly maps: MapProvider,
        private readonly clock: Clock,
        private readonly random: RandomSource,
    ) {
        super();
        this.store = backend.store(ADDRESSES_STORE);
    }

    async listAddresses(): Promise<Result<List<SavedAddress>, ListAddressesFailure>> {
        const owner = await this.answeringFor();
        if (!owner.isOk) {
            return owner;
        }
        const addresses = await this.savedBy(owner.value);
        return succeed(addresses);
    }

    async addAddress(
        address: Address,
        idempotencyKey: IdempotencyKey,
    ): Promise<Result<SavedAddress, SaveAddressFailure>> {
        const owner = await this.answeringFor();
        if (!owner.isOk) {
            return owner;
        }
        const records = await this.recordsOf(owner.value);
        const saved = records.find((record) => record.idempotencyKey === idempotencyKey);
        if (saved !== undefined) {
            const already = fromPersistedSavedAddress(saved);
            return succeed(already);
        }
        const isInCities = await this.isInCities(address.position);
        if (!isInCities) {
            return fail(AddressesFailure.OutsideCities);
        }
        const added = await this.save(owner.value, address, idempotencyKey);
        return succeed(added);
    }

    async updateAddress(
        id: AddressId,
        address: Address,
    ): Promise<Result<SavedAddress, EditAddressFailure>> {
        const found = await this.ownRecord(id);
        if (!found.isOk) {
            return found;
        }
        const isInCities = await this.isInCities(address.position);
        if (!isInCities) {
            return fail(AddressesFailure.OutsideCities);
        }
        const edited = SavedAddress.create({ id, address });
        const details = toPersistedSavedAddress(edited);
        await this.store.put({ ...found.value, ...details });
        return succeed(edited);
    }

    async removeAddress(id: AddressId): Promise<Result<null, RemoveAddressFailure>> {
        const found = await this.ownRecord(id);
        if (!found.isOk) {
            return found;
        }
        await this.store.delete(id);
        return succeed(null);
    }

    async joinAddresses(
        addresses: List<Address>,
    ): Promise<Result<List<SavedAddress>, SaveAddressFailure>> {
        const owner = await this.answeringFor();
        if (!owner.isOk) {
            return owner;
        }
        const saved = await this.savedBy(owner.value);
        const joining = addressesToJoin(saved, addresses);
        const checks = joining.map((address) => this.isInCities(address.position));
        const areInCities = await Promise.all(checks);
        const inCities = joining.filter((_address, index) => areInCities[index] === true);
        const saves = inCities.map((address) => this.save(owner.value, address, null));
        await Promise.all(saves);
        const all = await this.savedBy(owner.value);
        return succeed(all);
    }

    /**
     * Removes every address an owner saved, as deleting their account does (REQ-PROF-7). The
     * composition root hands it to the Account fake.
     */
    async eraseOwner(owner: AddressOwner): Promise<void> {
        const records = await this.recordsOf(owner);
        const deletes = records.map((record) => this.store.deleting(record.addressId));
        await this.backend.write(deletes);
    }

    /** The signed-in customer the call is for, once the "fail the next call" switch is asked. */
    private async answeringFor(): Promise<Result<AddressOwner, CallerFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const owner = await this.caller.owner();
        return owner === undefined ? fail(AddressesFailure.SignInRequired) : succeed(owner);
    }

    /** The caller's saved address with an ID. */
    private async ownRecord(
        id: AddressId,
    ): Promise<Result<IPersistedAddress, RemoveAddressFailure>> {
        const owner = await this.answeringFor();
        if (!owner.isOk) {
            return owner;
        }
        const record = await this.store.get(id);
        if (record === undefined || record.owner !== owner.value) {
            return fail(AddressesFailure.NotFound);
        }
        return succeed(record);
    }

    private async recordsOf(owner: AddressOwner): Promise<readonly IPersistedAddress[]> {
        const records = await this.store.getAll();
        return records.filter((record) => record.owner === owner).toSorted(bySavedAt);
    }

    private async savedBy(owner: AddressOwner): Promise<List<SavedAddress>> {
        const records = await this.recordsOf(owner);
        return List(records).map(fromPersistedSavedAddress);
    }

    private async isInCities(position: GeoPoint): Promise<boolean> {
        const place = await this.maps.placeAt(position);
        return place.isOk;
    }

    private async save(
        owner: AddressOwner,
        address: Address,
        idempotencyKey: IdempotencyKey | null,
    ): Promise<SavedAddress> {
        const id = this.random.newId('AddressId');
        const saved = SavedAddress.create({ id, address });
        const details = toPersistedSavedAddress(saved);
        const now = this.clock.now();
        await this.store.put({
            ...details,
            schemaVersion: ADDRESS_SCHEMA_VERSION,
            owner,
            idempotencyKey,
            savedAt: toIsoTime(now),
        });
        return saved;
    }
}
