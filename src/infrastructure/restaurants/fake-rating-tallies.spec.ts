import { afterEach, describe, expect, it } from 'vitest';

import { toStars } from '../../domain/restaurants/numbers';
import { RatingTally } from '../../domain/restaurants/rating-tally';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { FakeRatingTallies } from './fake-rating-tallies';
import { isPersistedRatingTally } from './persisted-rating-tally';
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

        expect(vesa).toBe(RatingTally.none);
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
        expect(afterTwo).toMatchObject({ ratingCount: 2, starSum: 7 });
        expect(vesa).toMatchObject({ ratingCount: 2, starSum: 7 });
        const lulja = all.get(LULJA);
        expect(lulja).toMatchObject({ ratingCount: 1, starSum: 4 });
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

        expect(kept).toMatchObject({ ratingCount: 1, starSum: 5 });
        expect(afterReset).toBe(RatingTally.none);
    });

    it.each<[string, unknown, boolean]>([
        [
            'a tally',
            { schemaVersion: 1, restaurantId: 'kafe-drita', ratingCount: 2, starSum: 9 },
            true,
        ],
        [
            'a later version',
            { schemaVersion: 2, restaurantId: 'kafe-drita', ratingCount: 2, starSum: 9 },
            false,
        ],
        ['no restaurant', { schemaVersion: 1, ratingCount: 2, starSum: 9 }, false],
        [
            'a negative count',
            { schemaVersion: 1, restaurantId: 'kafe-drita', ratingCount: -1, starSum: 9 },
            false,
        ],
        [
            'a fractional sum',
            { schemaVersion: 1, restaurantId: 'kafe-drita', ratingCount: 2, starSum: 8.5 },
            false,
        ],
        ['no object', 'kafe-drita', false],
    ])('read %s as a stored tally: %s', (_case, value, isExpected) => {
        const isTally = isPersistedRatingTally(value);

        expect(isTally).toBe(isExpected);
    });
});
