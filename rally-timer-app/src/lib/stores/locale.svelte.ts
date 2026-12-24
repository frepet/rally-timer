import { en, sv } from '$lib/i18n';

export type Locale = 'sv' | 'en';

const texts = { sv, en };

const LS_KEY = 'rally:locale';

function loadLocale(): Locale {
	if (typeof localStorage === 'undefined') return 'sv';
	const stored = localStorage.getItem(LS_KEY);
	return stored === 'en' ? 'en' : 'sv';
}

let locale = $state<Locale>('sv');

/** Also tells the browser, for screen readers and offers to translate. */
function show(l: Locale): void {
	locale = l;
	document.documentElement.lang = l;
}

export function initLocale(): void {
	show(loadLocale());
}

export function setLocale(l: Locale): void {
	show(l);
	localStorage.setItem(LS_KEY, l);
}

export function getLocale(): Locale {
	return locale;
}

const LANGUAGE_TAGS: Record<Locale, string> = { sv: 'sv-SE', en: 'en-GB' };

/** The language tag for date formatting and speech. */
export function languageTag(): string {
	return LANGUAGE_TAGS[locale];
}

/** The texts from `$lib/i18n` in the current language. */
export const t = new Proxy({} as typeof sv, {
	get(_, key: string) {
		return texts[locale][key as keyof typeof sv];
	}
});
