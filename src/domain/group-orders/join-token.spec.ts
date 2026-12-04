import { describe, expect, it } from 'vitest';

import { isJoinToken, joinLinkPath, readJoinToken, toJoinToken } from './join-token';

describe("a group order's join code", () => {
    it.each(['7K2M-QX9P', 'ABCD-2345'])('is well formed as %s', (code) => {
        const isWellFormed = isJoinToken(code);

        expect(isWellFormed).toBe(true);
    });

    it.each([
        ['in small letters', '7k2m-qx9p'],
        ['with no dash', '7K2MQX9P'],
        ['with an easily misread letter', '7K2M-QXOP'],
        ['with an easily misread digit', '7K2M-QX1P'],
        ['of three groups', '7K2M-QX9P-ABCD'],
        ['too short', '7K2-QX9P'],
    ])('is malformed %s', (_case, code) => {
        const isWellFormed = isJoinToken(code);
        const making = (): unknown => toJoinToken(code);

        expect(isWellFormed).toBe(false);
        expect(making).toThrow(RangeError);
    });

    it('is shared as the app link /group/ and the code', () => {
        const token = toJoinToken('7K2M-QX9P');

        const path = joinLinkPath(token);

        expect(path).toBe('/group/7K2M-QX9P');
    });

    it.each([
        ['the code alone', '7K2M-QX9P'],
        ['the code in small letters, with spaces', '  7k2m-qx9p '],
        ['the link path', '/group/7K2M-QX9P'],
        ['a full link', 'http://localhost/group/7k2m-qx9p/'],
    ])('is read from %s', (_case, text) => {
        const token = readJoinToken(text);

        expect(token).toBe('7K2M-QX9P');
    });

    it.each([
        ['another path', '/orders/7K2M-QX9P/x'],
        ['a malformed code', '/group/7K2M'],
        ['nothing', ''],
    ])('is not read from %s', (_case, text) => {
        const token = readJoinToken(text);

        expect(token).toBeUndefined();
    });
});
