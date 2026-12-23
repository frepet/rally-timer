/**
 * A CSS colour as `rgba(…)`. A canvas needs concrete colours, while the theme's
 * variables can hold any notation, such as oklch.
 */
export function toCanvasColor(cssColor: string): string {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 1;
	const context = canvas.getContext('2d', { willReadFrequently: true });
	if (!context) return cssColor;
	context.fillStyle = '#000';
	context.fillStyle = cssColor;
	context.fillRect(0, 0, 1, 1);
	const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
	return `rgba(${r}, ${g}, ${b}, ${a / 255})`;
}
