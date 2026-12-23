import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const primitives = readFileSync(new URL('./primitives.css', import.meta.url), 'utf8');

/** Text on its own on the page, which is unreadable in dark mode in its light colour. */
const TEXT_CLASSES = ['empty', 'hint', 'field-label', 'stat-label', 'status-text', 'alert-error'];

it.each(TEXT_CLASSES)('.%s has a text colour for dark mode', (name) => {
	const rule = primitives.match(new RegExp(`\\.${name} \\{[^}]*\\}`))?.[0];
	expect(rule).toMatch(/dark:text-/);
});
