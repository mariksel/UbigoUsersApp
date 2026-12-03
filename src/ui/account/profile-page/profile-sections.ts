import { InjectionToken } from '@angular/core';
import type { Type } from '@angular/core';

/** Loads one of the profile's sections from another module, when the profile opens. */
export type ProfileSectionLoader = () => Promise<Type<unknown>>;

/**
 * The sections other modules add to the profile, in order: the saved addresses (Addresses) and
 * the notification settings (Notifications). Account uses no other module (the module map), so
 * the route gives them to the profile rather than the profile importing them; each loads only
 * when the profile opens.
 */
export const PROFILE_SECTIONS = new InjectionToken<readonly ProfileSectionLoader[]>(
    'PROFILE_SECTIONS',
    { factory: (): readonly ProfileSectionLoader[] => [] },
);
