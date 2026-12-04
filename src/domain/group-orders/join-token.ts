import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/**
 * What a group order's share link carries, so a friend who opens it can join (FND-75): a random
 * code of two groups of four letters and digits, such as `7K2M-QX9P`, in the app link
 * `/group/7K2M-QX9P` (FND-100, U207). It is apart from the group order's ID, and only the backend
 * makes one. It leaves out the letters I and O and the digits 0 and 1, which are easily misread.
 */
export type JoinToken = BrandedId<'JoinToken'>;

/** The letters and digits a join code is made of. */
export const JOIN_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** How many letters and digits each group of a join code has. */
export const JOIN_CODE_GROUP_LENGTH = 4;
/** How many groups a join code has. */
export const JOIN_CODE_GROUPS = 2;
/** Where an invite link's path starts, before its code. */
export const JOIN_LINK_PREFIX = '/group/';

const CHARACTER = `[${JOIN_CODE_ALPHABET}]`;
const GROUP = `${CHARACTER}{${JOIN_CODE_GROUP_LENGTH}}`;
const WELL_FORMED = new RegExp(`^${GROUP}(-${GROUP}){${JOIN_CODE_GROUPS - 1}}$`);
/** An invite link's path, or a code alone, with whatever comes before the path. */
const LINK_OR_CODE = /^(?:.*\/group\/)?([^/?#]+)\/?$/i;

/** Whether text is a join code as it is shown: its groups of capitals and digits, with a dash. */
export const isJoinToken = (value: string): boolean => WELL_FORMED.test(value);

/** Marks text as a join code, which must be well formed; a malformed one is a bug. */
export function toJoinToken(value: string): JoinToken {
    if (!isJoinToken(value)) {
        throw new RangeError(`A group order's join code must be like 7K2M-QX9P, not "${value}".`);
    }
    return toBrandedId('JoinToken', value);
}

/** The app link's path that shares a group order: `/group/` and its code (FND-100, U207). */
export const joinLinkPath = (token: JoinToken): string => `${JOIN_LINK_PREFIX}${token}`;

/**
 * The join code an invite link or a typed code carries, in capitals or not, such as
 * `https://…/group/7k2m-qx9p` or `7K2M-QX9P`; undefined when it carries none.
 */
export function readJoinToken(text: string): JoinToken | undefined {
    const trimmed = text.trim();
    const found = LINK_OR_CODE.exec(trimmed);
    const code = found?.[1]?.toUpperCase();
    return code !== undefined && isJoinToken(code) ? toJoinToken(code) : undefined;
}
