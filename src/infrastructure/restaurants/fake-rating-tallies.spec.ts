import { afterEach, describe, expect, it } from 'vitest';

import { toStars } from '../../domain/restaurants/numbers';
import { RatingChanges } from '../../domain/restaurants/rating-changes';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { FakeRatingTallies, RATING_TALLIES_STORE } from './fake-rating-tallies';
import { isPersistedRatingTally } from './persisted-rating-tally';
import { upgradedRecord } from '../system/fake-backend/record-upgrade';
import { SampleRestaurantId } from './sample-restaurants';

const VESA = SampleRestaurantId.PizzeriaVesa;
const LULJA = SampleRestaurantId.ByrektoreLulja;

let opened: ITestFakeBackend[] = [];

/** A fake backend over fresh storage, or the storage given, closed after the test. */
function backendFor(factory?: IDBFactory): ITestFakeBackend {
    const test = testFakeBackend(factory);
    opened = [...opened, test];
    return test;
}

afterEach(async () => {
    const closing = opened.map(({ backend }) => backend.close());
    opened = [];
    await Promise.all(closing);
});

describe('the rating tallies', () => {
    it('start with no new scores for any restaurant', async () => {
        const { backend } = backendFor();
        const tallies = new FakeRatingTallies(backend);

        const vesa = await tallies.tallyOf(VESA);
        const all = await tallies.allTallies();

        expect(vesa).toBe(RatingChanges.none);
        expect(all.size).toBe(0);
    });

    it('add each food score to its restaurant’s tally', async () => {
        const { backend } = backendFor();
        const tallies = new FakeRatingTallies(backend);
        const five = toStars(5);
        const two = toStars(2);
        const four = toStars(4);

        await tallies.addFoodScore(VESA, five);
        const afterTwo = await tallies.addFoodScore(VESA, two);
        await tallies.addFoodScore(LULJA, four);

        const vesa = await tallies.tallyOf(VESA);
        const all = await tallies.allTallies();
        expect(afterTwo.added).toMatchObject({ ratingCount: 2, starSum: 7 });
        expect(vesa.added).toMatchObject({ ratingCount: 2, starSum: 7 });
        const lulja = all.get(LULJA);
        expect(lulja?.added).toMatchObject({ ratingCount: 1, starSum: 4 });
    });

    it('survive reloading the app, and go on a reset', async () => {
        const first = backendFor();
        const tallies = new FakeRatingTallies(first.backend);
        const five = toStars(5);
        await tallies.addFoodScore(VESA, five);
        await first.backend.close();
        const second = backendFor(first.factory);
        const reloaded = new FakeRatingTallies(second.backend);

        const kept = await reloaded.tallyOf(VESA);
        await second.backend.reset();
        const afterReset = await reloaded.tallyOf(VESA);

        expect(kept.added).toMatchObject({ ratingCount: 1, starSum: 5 });
        expect(afterReset).toBe(RatingChanges.none);
    });

    it('take back an old score and add a new one, as a review changes its stars (U221)', async () => {
        const { backend } = backendFor();
        const tallies = new FakeRatingTallies(backend);
        const five = toStars(5);
        const two = toStars(2);
        await tallies.addFoodScore(VESA, five);

        const changed = await tallies.changeFoodScore(VESA, five, two);
        const withdrawn = await tallies.withdrawFoodScore(VESA, two);

        expect(changed.added).toMatchObject({ ratingCount: 2, starSum: 7 });
        expect(changed.withdrawn).toMatchObject({ ratingCount: 1, starSum: 5 });
        expect(withdrawn.withdrawn).toMatchObject({ ratingCount: 2, starSum: 7 });
    });
});

/** A stored tally, with any fields changed. */
const stored = (changes: Readonly<Record<string, unknown>>): Record<string, unknown> => ({
    schemaVersion: 2,
    restaurantId: 'kafe-drita',
    ratingCount: 2,
    starSum: 9,
    withdrawnCount: 1,
    withdrawnStarSum: 4,
    ...changes,
});

describe('a stored tally', () => {
    it('reads a version 1 tally as one with no scores taken back (U221)', () => {
        const versionOne = {
            schemaVersion: 1,
            restaurantId: 'kafe-drita',
            ratingCount: 2,
            starSum: 9,
        };

        const upgraded = upgradedRecord(versionOne, RATING_TALLIES_STORE);

        const expected = stored({ withdrawnCount: 0, withdrawnStarSum: 0 });
        expect(upgraded).toEqual({ record: expected, wasMigrated: true });
    });

    it.each<[string, unknown, boolean]>([
        ['a tally', stored({}), true],
        ['an earlier version', stored({ schemaVersion: 1 }), false],
        ['a later version', stored({ schemaVersion: 3 }), false],
        ['no restaurant', stored({ restaurantId: undefined }), false],
        ['a negative count', stored({ ratingCount: -1 }), false],
        ['a fractional sum', stored({ starSum: 8.5 }), false],
        ['no scores taken back', stored({ withdrawnCount: undefined }), false],
        ['a negative sum taken back', stored({ withdrawnStarSum: -4 }), false],
        ['no object', 'kafe-drita', false],
    ])('read %s as a stored tally: %s', (_case, value, isExpected) => {
        const isTally = isPersistedRatingTally(value);

        expect(isTally).toBe(isExpected);
    });
});
