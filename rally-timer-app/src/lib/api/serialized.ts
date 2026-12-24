/**
 * Never runs `work` twice at the same time, so an older answer can't replace a
 * newer one. Asking while it runs gives one more run afterwards, however often
 * it was asked for.
 */
export function serialized(work: () => Promise<unknown>): () => Promise<void> {
	let running = false;
	let again = false;

	return async () => {
		if (running) {
			again = true;
			return;
		}
		running = true;
		try {
			do {
				again = false;
				await work();
			} while (again);
		} finally {
			running = false;
		}
	};
}
