import { describe, expect, it } from 'vitest';

import { BASE_RATING, expectedScore, K_FACTOR, RatingBook } from './elo';

describe('expectedScore', () => {
	it('is even for equal ratings and ten to one at a 400 point lead', () => {
		expect(expectedScore(1500, 1500)).toBe(0.5);
		expect(expectedScore(1900, 1500)).toBeCloseTo(10 / 11);
		expect(expectedScore(1500, 1900) + expectedScore(1900, 1500)).toBeCloseTo(1);
	});
});

describe('RatingBook', () => {
	it('starts unknown drivers at the base rating and known ones at theirs', () => {
		const book = new RatingBook(new Map([['a', 1600]]));
		book.enter('a');
		book.enter('b');
		expect(book.finalRatings()).toEqual(
			new Map([
				['a', 1600],
				['b', BASE_RATING]
			])
		);
	});

	it('moves half of K between equally rated drivers', () => {
		const book = new RatingBook();
		book.recordWin('a', 'b', K_FACTOR);
		expect(book.closeRound(['a', 'b'])).toEqual(
			new Map([
				['a', 16],
				['b', -16]
			])
		);
		expect(book.finalRatings().get('a')).toBe(BASE_RATING + 16);
	});

	it('judges every pairing in a round on the ratings from before it', () => {
		const book = new RatingBook();
		book.recordWin('a', 'b', K_FACTOR);
		book.recordWin('a', 'c', K_FACTOR);
		expect(book.closeRound(['a']).get('a')).toBe(32);
	});

	it('starts each round from the previous one and reports 0 for unpaired drivers', () => {
		const book = new RatingBook();
		book.recordWin('a', 'b', K_FACTOR);
		book.closeRound(['a', 'b']);
		book.recordWin('b', 'a', K_FACTOR);
		const second = book.closeRound(['a', 'b', 'c']);
		expect(second.get('b')).toBeGreaterThan(16);
		expect(second.get('c')).toBe(0);
	});
});
