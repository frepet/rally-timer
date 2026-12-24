/**
 * Never runs `work` twice at the same time, so an older answer can't replace a
 * newer one. Asking while it runs gives one more run afterwards, however often
 * it was asked for. A failure is only reported if no other run follows it.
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
				try {
					await work();
				} catch (e) {
					if (!again) throw e;
				}
			} while (again);
		} finally {
			running = false;
		}
	};
}
