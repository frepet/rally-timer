/** The list with one item moved a step up (-1) or down (1); unchanged at the ends. */
export function moveItem<T>(items: T[], index: number, step: -1 | 1): T[] {
	const target = index + step;
	if (target < 0 || target >= items.length) return items;
	return items.with(index, items[target]).with(target, items[index]);
}

export function sameMembers<T>(a: Iterable<T>, b: Iterable<T>): boolean {
	return new Set(a).symmetricDifference(new Set(b)).size === 0;
}
