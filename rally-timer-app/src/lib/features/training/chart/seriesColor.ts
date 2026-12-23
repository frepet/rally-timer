/** How many series colours `styles/theme.css` has; more drivers than that share them. */
const COLOR_COUNT = 8;

/** The CSS variable with the colour of the driver at `index`. */
export function seriesColorVariable(index: number): string {
	return `--chart-series-${(index % COLOR_COUNT) + 1}`;
}
