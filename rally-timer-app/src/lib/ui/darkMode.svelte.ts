import { createSubscriber } from 'svelte/reactivity';

const DARK_CLASS = 'dark';

const subscribe = createSubscriber((update) => {
	const observer = new MutationObserver(update);
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
	return () => observer.disconnect();
});

/** Whether the page is dark, for what CSS can't colour. Reactive; browser only. */
export function isDarkMode(): boolean {
	subscribe();
	return document.documentElement.classList.contains(DARK_CLASS);
}
