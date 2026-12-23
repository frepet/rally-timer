/** Prometheus text exposition — no deps. Counters are per process; Prometheus sums replicas. */
type Labels = Record<string, string>;
type Sample = { labels?: Labels; value: number };

const escapeLabel = (v: string) =>
	v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');

function formatLabels(labels?: Labels): string {
	const entries = Object.entries(labels ?? {});
	if (entries.length === 0) return '';
	return `{${entries.map(([k, v]) => `${k}="${escapeLabel(v)}"`).join(',')}}`;
}

export function family(
	name: string,
	type: 'gauge' | 'counter',
	help: string,
	samples: Sample[]
): string {
	const lines = samples.map((s) => `${name}${formatLabels(s.labels)} ${s.value}\n`);
	return `# HELP ${name} ${help}\n# TYPE ${name} ${type}\n${lines.join('')}`;
}

interface Counter {
	inc(labels?: Labels, by?: number): void;
}

const registry = new Map<string, { help: string; series: Map<string, Sample> }>();

export function counter(name: string, help: string): Counter {
	const series = new Map<string, Sample>();
	registry.set(name, { help, series });
	return {
		inc(labels = {}, by = 1) {
			const key = formatLabels(labels);
			const existing = series.get(key);
			if (existing) existing.value += by;
			else series.set(key, { labels, value: by });
		}
	};
}

interface Histogram {
	observe(labels: Labels, value: number): void;
}

interface HistogramSeries {
	labels: Labels;
	counts: number[]; // per finite bucket, non-cumulative; the last slot is +Inf
	sum: number;
}

const histograms = new Map<
	string,
	{ help: string; buckets: number[]; series: Map<string, HistogramSeries> }
>();

export function histogram(name: string, help: string, buckets: number[]): Histogram {
	const series = new Map<string, HistogramSeries>();
	histograms.set(name, { help, buckets, series });
	return {
		observe(labels, value) {
			const key = formatLabels(labels);
			let s = series.get(key);
			if (!s) {
				s = { labels, counts: new Array(buckets.length + 1).fill(0), sum: 0 };
				series.set(key, s);
			}
			const i = buckets.findIndex((upper) => value <= upper);
			s.counts[i === -1 ? buckets.length : i]++;
			s.sum += value;
		}
	};
}

export function renderHistograms(): string {
	return [...histograms.entries()]
		.map(([name, { help, buckets, series }]) => {
			const lines: string[] = [];
			for (const s of series.values()) {
				let cumulative = 0;
				[...buckets, Infinity].forEach((upper, i) => {
					cumulative += s.counts[i];
					const le = upper === Infinity ? '+Inf' : String(upper);
					lines.push(`${name}_bucket${formatLabels({ ...s.labels, le })} ${cumulative}\n`);
				});
				lines.push(`${name}_sum${formatLabels(s.labels)} ${s.sum}\n`);
				lines.push(`${name}_count${formatLabels(s.labels)} ${cumulative}\n`);
			}
			return `# HELP ${name} ${help}\n# TYPE ${name} histogram\n${lines.join('')}`;
		})
		.join('');
}

export function renderCounters(): string {
	return [...registry.entries()]
		.map(([name, { help, series }]) => family(name, 'counter', help, [...series.values()]))
		.join('');
}

/** Test helper. */
export function resetMetrics(): void {
	for (const { series } of registry.values()) series.clear();
	for (const { series } of histograms.values()) series.clear();
}
