/** Middle value of `values`, or the mean of the two middle values. Null when empty. */
export function median(values: number[]): number | null {
	if (values.length === 0) return null;
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Median rounded to a whole number, for millisecond values. */
export function roundedMedian(values: number[]): number | null {
	const value = median(values);
	return value === null ? null : Math.round(value);
}

export function sum(values: number[]): number {
	return values.reduce((total, value) => total + value, 0);
}

/** Smallest value; null when there is none. */
export function minOrNull(values: number[]): number | null {
	return values.length === 0 ? null : Math.min(...values);
}
