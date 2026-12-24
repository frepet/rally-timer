/** Whether the visitor has asked their device for less animation. Browser only. */
export function prefersReducedMotion(): boolean {
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
