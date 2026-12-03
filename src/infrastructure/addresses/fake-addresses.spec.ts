import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { AddressesFailure } from '../../application-core/addresses/addresses-failure';
import { LocationPermission } from '../../application-core/addresses/location-permission';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import type { IAddressInput } from '../../domain/addresses/address';
import { Address } from '../../domain/addresses/address';
import { toAddressId } from '../../domain/addresses/address-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { SavedAddress } from '../../domain/addresses/saved-address';
import { City } from '../../domain/system/albania/city';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { SyntheticMapProvider } from '../maps/synthetic-map-provider';
import type { AddressOwner } from './address-owner';
import { toAddressOwner } from './address-owner';
import { AddressesCaller } from './addresses-caller';
import { FakeAddressesApi } from './fake-addresses-api';
import { CENTRAL_TIRANA, FakeDeviceLocation } from './fake-device-location';
import { IndexedDbCurrentAddressStore } from './indexed-db-current-address-store';

const DEMO = toAddressOwner('demo-customer');
const OTHER = toAddressOwner('other-customer');
const KEY = toIdempotencyKey('key-1');
const HOME_ID = toAddressId('demo-home');

/** A caller the test signs in and out. */
class TestCaller extends AddressesCaller {
    signedIn: AddressOwner | undefined = DEMO;

    owner(): Promise<AddressOwner | undefined> {
        return Promise.resolve(this.signedIn);
    }
}

interface ITestAddresses {
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: IDBFactory;
    readonly caller: TestCaller;
    readonly api: FakeAddressesApi;
    readonly device: IndexedDbCurrentAddressStore;
    readonly location: FakeDeviceLocation;
}

function testAddresses(factory?: IDBFactory): ITestAddresses {
    const fake = testFakeBackend(factory);
    const caller = new TestCaller();
    const random = new FixedRandomSource([0.1, 0.5, 0.9, 0.3, 0.7]);
    const maps = new SyntheticMapProvider();
    const clock = new ManualClock();
    const api = new FakeAddressesApi(fake.backend, caller, maps, clock, random);
    const device = new IndexedDbCurrentAddressStore(fake.backend);
    const location = new FakeDeviceLocation(device);
    return { backend: fake.backend, factory: fake.factory, caller, api, device, location };
}

const OFFICE: IAddressInput = {
    position: GeoPoint.at(41.3255, 19.8205),
    city: City.Tirana,
    street: 'Rruga e Kavajës',
    houseNumber: '10',
    floor: '',
    apartment: '',
    instructions: 'Ring the bell',
    label: 'Work',
};

function addressOf(change: Partial<IAddressInput> = {}): Address {
    const input = { ...OFFICE, ...change };
    const result = Address.parse(input);
    if (!result.isOk) {
        throw new Error(`Expected an address, not ${result.code}.`);
    }
    return result.value;
}

const HOME_AGAIN = addressOf({
    street: 'rruga myslym shyri',
    houseNumber: '24',
    floor: '2nd floor',
    apartment: '5',
    label: 'Mine',
});
const OUTSIDE = addressOf({ position: GeoPoint.at(45, 10) });

/** The streets of a list of saved addresses, in order. */
const streetsOf = (addresses: List<SavedAddress>): readonly string[] =>
    addresses.map((saved) => saved.address.street).toArray();

describe('the saved addresses', () => {
    it("start with the demo customer's Home", async () => {
        const { api } = testAddresses();

        const result = await api.listAddresses();

        const [home] = result.isOk ? result.value.toArray() : [];
        expect(home?.address).toMatchObject({
            city: City.Tirana,
            street: 'Rruga Myslym Shyri',
            houseNumber: '24',
            floor: '2nd floor',
            apartment: '5',
            label: 'Home',
        });
    });

    it('are refused to a customer who is not signed in', async () => {
        const { api, caller } = testAddresses();
        caller.signedIn = undefined;

        const result = await api.listAddresses();

        expect(result).toEqual({ isOk: false, code: AddressesFailure.SignInRequired });
    });

    it('are refused when Demo makes the next call fail', async () => {
        const { api, backend } = testAddresses();
        backend.failNextCall();

        const result = await api.listAddresses();

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('take a new address, which survives a restart', async () => {
        const first = testAddresses();
        const office = addressOf();
        await first.api.addAddress(office, KEY);
        await first.backend.close();

        const restarted = testAddresses(first.factory);
        const result = await restarted.api.listAddresses();

        const streets = result.isOk ? streetsOf(result.value) : [];
        expect(streets).toEqual(['Rruga Myslym Shyri', 'Rruga e Kavajës']);
    });

    it('save an address once for one idempotency key', async () => {
        const { api } = testAddresses();
        const office = addressOf();
        const first = await api.addAddress(office, KEY);

        const again = await api.addAddress(office, KEY);

        const listed = await api.listAddresses();
        const count = listed.isOk ? listed.value.size : 0;
        expect(again).toEqual(first);
        expect(count).toBe(2);
    });

    it('take no address from a customer who is not signed in', async () => {
        const { api, caller } = testAddresses();
        caller.signedIn = undefined;
        const office = addressOf();

        const result = await api.addAddress(office, KEY);

        expect(result).toEqual({ isOk: false, code: AddressesFailure.SignInRequired });
    });

    it('refuse a place outside the 16 cities', async () => {
        const { api } = testAddresses();

        const result = await api.addAddress(OUTSIDE, KEY);

        expect(result).toEqual({ isOk: false, code: AddressesFailure.OutsideCities });
    });

    it('take a place in another of the 16 cities', async () => {
        const { api } = testAddresses();
        const durres = addressOf({ position: GeoPoint.at(41.3233, 19.4547), city: City.Durres });

        const result = await api.addAddress(durres, KEY);

        expect(result.isOk).toBe(true);
    });

    it('are kept apart for each customer', async () => {
        const { api, caller } = testAddresses();
        caller.signedIn = OTHER;

        const result = await api.listAddresses();

        const count = result.isOk ? result.value.size : -1;
        expect(count).toBe(0);
    });
});

describe('editing and removing a saved address', () => {
    it('changes its details, keeping its ID', async () => {
        const { api } = testAddresses();
        const moved = addressOf({ label: 'Home' });

        const result = await api.updateAddress(HOME_ID, moved);

        const listed = await api.listAddresses();
        const streets = listed.isOk ? streetsOf(listed.value) : [];
        expect(result).toMatchObject({ isOk: true, value: { id: HOME_ID } });
        expect(streets).toEqual(['Rruga e Kavajës']);
    });

    it('refuses to move it outside the 16 cities', async () => {
        const { api } = testAddresses();

        const result = await api.updateAddress(HOME_ID, OUTSIDE);

        expect(result).toEqual({ isOk: false, code: AddressesFailure.OutsideCities });
    });

    it('removes it', async () => {
        const { api } = testAddresses();

        const result = await api.removeAddress(HOME_ID);

        const listed = await api.listAddresses();
        const count = listed.isOk ? listed.value.size : -1;
        expect(result).toEqual({ isOk: true, value: null });
        expect(count).toBe(0);
    });

    it.each([
        ['an unknown address', 'nowhere', DEMO],
        ["another customer's address", 'demo-home', OTHER],
    ])('cannot touch %s', async (_case, id, owner) => {
        const { api, caller } = testAddresses();
        caller.signedIn = owner;
        const addressId = toAddressId(id);

        const result = await api.removeAddress(addressId);

        expect(result).toEqual({ isOk: false, code: AddressesFailure.NotFound });
    });

    it('needs a signed-in customer', async () => {
        const { api, caller } = testAddresses();
        caller.signedIn = undefined;
        const office = addressOf();

        const result = await api.updateAddress(HOME_ID, office);

        expect(result).toEqual({ isOk: false, code: AddressesFailure.SignInRequired });
    });
});

describe('joining the addresses added before sign-in', () => {
    it('adds those not saved yet, each place once, and leaves out any outside the cities', async () => {
        const { api } = testAddresses();
        const office = addressOf();
        const officeAgain = addressOf({ label: 'Office' });
        const joining = List.of(HOME_AGAIN, office, officeAgain, OUTSIDE);

        const result = await api.joinAddresses(joining);

        const streets = result.isOk ? streetsOf(result.value) : [];
        expect(streets).toEqual(['Rruga Myslym Shyri', 'Rruga e Kavajës']);
    });

    it('needs a signed-in customer', async () => {
        const { api, caller } = testAddresses();
        caller.signedIn = undefined;
        const joining = List.of(HOME_AGAIN);

        const result = await api.joinAddresses(joining);

        expect(result).toEqual({ isOk: false, code: AddressesFailure.SignInRequired });
    });
});

describe('deleting an account', () => {
    it("erases the customer's saved addresses", async () => {
        const { api } = testAddresses();

        await api.eraseOwner(DEMO);

        const result = await api.listAddresses();
        const count = result.isOk ? result.value.size : -1;
        expect(count).toBe(0);
    });
});

describe('the addresses on the device', () => {
    const home = SavedAddress.create({ id: toAddressId('device-1'), address: HOME_AGAIN });
    const office = SavedAddress.create({ id: toAddressId('device-2'), address: addressOf() });

    it('start with none', async () => {
        const { device } = testAddresses();

        const kept = await device.readDeviceAddresses();

        expect(kept.current).toBeNull();
        expect(kept.addedBeforeSignIn.size).toBe(0);
    });

    it('keep the current address across a restart', async () => {
        const first = testAddresses();
        await first.device.setCurrent(home);
        await first.backend.close();

        const restarted = testAddresses(first.factory);
        const kept = await restarted.device.readDeviceAddresses();

        expect(kept.current).toEqual(home);
    });

    it('keep the addresses added before sign-in, and their new details', async () => {
        const { device } = testAddresses();
        const edited = home.withAddress(OUTSIDE);
        await device.keepBeforeSignIn(home);
        await device.keepBeforeSignIn(office);

        await device.keepBeforeSignIn(edited);

        const kept = await device.readDeviceAddresses();
        const before = kept.addedBeforeSignIn.toArray();
        expect(before).toEqual([edited, office]);
    });

    it('forget one added before sign-in', async () => {
        const { device } = testAddresses();
        await device.keepBeforeSignIn(home);
        await device.keepBeforeSignIn(office);

        await device.forgetBeforeSignIn(home.id);

        const kept = await device.readDeviceAddresses();
        const before = kept.addedBeforeSignIn.toArray();
        expect(before).toEqual([office]);
    });

    it('forget all added before sign-in once they have joined, keeping the current one', async () => {
        const { device } = testAddresses();
        await device.keepBeforeSignIn(home);
        await device.setCurrent(home);

        await device.forgetAllBeforeSignIn();

        const kept = await device.readDeviceAddresses();
        expect(kept.addedBeforeSignIn.size).toBe(0);
        expect(kept.current).toEqual(home);
    });

    it('are emptied by a reset', async () => {
        const { backend, device } = testAddresses();
        await device.setCurrent(home);

        await backend.reset();

        const kept = await device.readDeviceAddresses();
        expect(kept.current).toBeNull();
    });
});

describe('the fake device location', () => {
    it('grants permission', async () => {
        const { location } = testAddresses();

        const permission = await location.requestPermission();

        expect(permission).toBe(LocationPermission.Granted);
    });

    it('is central Tirana at first', async () => {
        const { location } = testAddresses();

        const result = await location.currentPosition();

        expect(result).toEqual({ isOk: true, value: CENTRAL_TIRANA });
    });

    it('is the position last picked on the map, as the current address', async () => {
        const { device, location } = testAddresses();
        const office = addressOf();
        const saved = SavedAddress.create({ id: toAddressId('device-1'), address: office });
        await device.setCurrent(saved);

        const result = await location.currentPosition();

        expect(result).toEqual({ isOk: true, value: office.position });
    });
});
