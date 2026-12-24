import { createSubscriber } from 'svelte/reactivity';

// `app.html` applies the choice before the first paint, with the same class and key.
const DARK_CLASS = 'dark';
const STORAGE_KEY = 'THEME_PREFERENCE_KEY';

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

/** Also remembers the choice for the next visit. */
export function setDarkMode(dark: boolean): void {
	document.documentElement.classList.toggle(DARK_CLASS, dark);
	localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light');
}
