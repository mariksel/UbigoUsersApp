import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import { Profile } from '../../domain/account/profile';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { fail, succeed } from '../../domain/system/results/result';
import { DEMO_PROFILE } from './account.testing';
import { profileView, ProfileState } from './profile-view';
import { DummyMobile, dummyShown } from '../../domain/system/albania/dummy-phone-numbers';

describe('the profile view', () => {
    it('is loading before the profile is read', () => {
        const view = profileView(undefined);

        expect(view.state).toBe(ProfileState.Loading);
        expect(view.isSignedIn).toBe(false);
    });

    it('is signed out when no one is signed in', () => {
        const read = fail(AccountFailure.SessionEnded);

        const view = profileView(read);

        expect(view.state).toBe(ProfileState.SignedOut);
        expect(view.isSignedIn).toBe(false);
    });

    it('has failed when the backend could not be reached', () => {
        const read = fail(NetworkFailure.Unavailable);

        const view = profileView(read);

        expect(view.state).toBe(ProfileState.Failed);
    });

    it('shows the customer', () => {
        const read = succeed(DEMO_PROFILE);

        const view = profileView(read);

        expect(view).toEqual({
            state: ProfileState.Ready,
            name: 'Arta Hoxha',
            phoneNumber: dummyShown(DummyMobile.DemoCustomer),
            isSignedIn: true,
        });
    });

    it('says when a new customer has no name yet', () => {
        const unnamed = Profile.create({
            customerId: DEMO_PROFILE.customerId,
            phoneNumber: DEMO_PROFILE.phoneNumber,
            name: null,
        });
        const read = succeed(unnamed);

        const view = profileView(read);

        expect(view.name).toBe('No name yet');
    });
});
