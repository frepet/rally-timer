import { describe, expect, it } from 'vitest';

import { renderProcessMetrics, snapshotProcess } from './processMetrics';

describe('renderProcessMetrics', () => {
	const text = renderProcessMetrics({
		startTimeSeconds: 1700000000,
		residentMemoryBytes: 1234,
		heapUsedBytes: 99,
		cpuSecondsTotal: 1.5
	});

	it('exposes the up gauge and process metrics in exposition format', () => {
		expect(text).toContain('# TYPE rally_timer_up gauge\nrally_timer_up 1\n');
		expect(text).toContain('process_start_time_seconds 1700000000\n');
		expect(text).toContain('process_resident_memory_bytes 1234\n');
		expect(text).toContain(
			'# TYPE process_cpu_seconds_total counter\nprocess_cpu_seconds_total 1.5\n'
		);
	});

	it('emits one HELP and TYPE line per metric and ends with a newline', () => {
		const lines = text.trimEnd().split('\n');
		expect(lines.filter((l) => l.startsWith('# HELP')).length).toBe(5);
		expect(lines.filter((l) => l.startsWith('# TYPE')).length).toBe(5);
		expect(text.endsWith('\n')).toBe(true);
	});
});

describe('snapshotProcess', () => {
	it('returns finite, positive values', () => {
		const s = snapshotProcess();
		for (const v of Object.values(s)) expect(Number.isFinite(v)).toBe(true);
		expect(s.residentMemoryBytes).toBeGreaterThan(0);
	});
});
