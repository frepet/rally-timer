/**
 * A loader that never shows an answer older than one it has already shown.
 * Pages load the same thing at an interval, on every pass and after every
 * change, and the answers can arrive out of order. Awaiting the loader means
 * that what it shows is at least as new as the moment it was called.
 */
export function latestAnswer<Answer>(
	load: () => Promise<Answer>,
	show: (answer: Answer) => void
): () => Promise<void> {
	let asked = 0;
	let shown = 0;
	return async () => {
		const question = ++asked;
		const answer = await load();
		if (question < shown) return;
		shown = question;
		show(answer);
	};
}
