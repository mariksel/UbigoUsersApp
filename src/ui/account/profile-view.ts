import type { ProfileFailure } from '../../application-core/account/profile-api';
import { AccountFailure } from '../../application-core/account/account-failure';
import type { Profile } from '../../domain/account/profile';
import type { Result } from '../../domain/system/results/result';
import { TEXT } from '../system/text/text';

/** What the profile shows of the customer: still loading, signed out, failed, or the customer. */
export const ProfileState = {
    Loading: 'loading',
    SignedOut: 'signedOut',
    Failed: 'failed',
    Ready: 'ready',
} as const;

/** One of the profile's states. */
export type ProfileState = (typeof ProfileState)[keyof typeof ProfileState];

/** What the profile shows of the customer. */
export interface IProfileView {
    /** Which state it is in. */
    readonly state: ProfileState;
    /** The customer's full name, or that there is none yet; empty unless ready. */
    readonly name: string;
    /** The phone number as the app shows it: `+355 6x xxx xxxx`; empty unless ready. */
    readonly phoneNumber: string;
    /** Whether the account's actions, sign out and delete, are shown: only when signed in. */
    readonly isSignedIn: boolean;
}

const view = (state: ProfileState, name = '', phoneNumber = ''): IProfileView => ({
    state,
    name,
    phoneNumber,
    isSignedIn: state === ProfileState.Ready,
});

/** What the profile shows for the profile read, or undefined while it is read. */
export function profileView(read: Result<Profile, ProfileFailure> | undefined): IProfileView {
    if (read === undefined) {
        return view(ProfileState.Loading);
    }
    if (!read.isOk) {
        const isSignedOut = read.code === AccountFailure.SessionEnded;
        return view(isSignedOut ? ProfileState.SignedOut : ProfileState.Failed);
    }
    const profile = read.value;
    const name = profile.name?.full() ?? TEXT.account.profile.noName;
    const phoneNumber = profile.phoneNumber.format();
    return view(ProfileState.Ready, name, phoneNumber);
}
