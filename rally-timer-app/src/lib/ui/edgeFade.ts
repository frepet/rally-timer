// Svelte action: fades out the edges of a scrolling element that have more
// content behind them, since these elements hide their scrollbar. The looks are
// in `styles/primitives.css` (.edge-fade); its --fade sets how far the fade reaches.

/** Browsers round scroll positions, so an element at its end can be a pixel short of it. */
const TOLERANCE_PX = 1;

export function edgeFade(node: HTMLElement, axis: 'x' | 'y'): { destroy: () => void } {
	node.classList.add('edge-fade', `edge-fade--${axis}`);

	function update(): void {
		const [position, visible, total] =
			axis === 'x'
				? [node.scrollLeft, node.clientWidth, node.scrollWidth]
				: [node.scrollTop, node.clientHeight, node.scrollHeight];
		node.toggleAttribute('data-fade-start', position > TOLERANCE_PX);
		node.toggleAttribute('data-fade-end', position + visible < total - TOLERANCE_PX);
	}

	const resizes = new ResizeObserver(update);
	resizes.observe(node);
	const contentChanges = new MutationObserver(update);
	contentChanges.observe(node, { childList: true });
	node.addEventListener('scroll', update, { passive: true });

	return {
		destroy(): void {
			resizes.disconnect();
			contentChanges.disconnect();
			node.removeEventListener('scroll', update);
		}
	};
}
