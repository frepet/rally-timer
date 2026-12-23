import { beforeEach, describe, expect, it } from 'vitest';

import {
	gateHeartbeats,
	gatePasses,
	gatePassRssi,
	renderAppMetrics,
	submissions
} from './appMetrics';
import { resetMetrics } from './prometheus';

describe('counters', () => {
	beforeEach(resetMetrics);

	it('accumulates per label set', () => {
		gatePasses.inc({ gate_id: 'g1', result: 'stored' });
		gatePasses.inc({ gate_id: 'g1', result: 'stored' });
		gatePasses.inc({ gate_id: 'g1', result: 'duplicate' });
		gateHeartbeats.inc({ gate_id: 'g1' }, 3);
		const text = renderAppMetrics();
		expect(text).toContain('rally_timer_gate_passes_total{gate_id="g1",result="stored"} 2\n');
		expect(text).toContain('rally_timer_gate_passes_total{gate_id="g1",result="duplicate"} 1\n');
		expect(text).toContain('rally_timer_gate_heartbeats_total{gate_id="g1"} 3\n');
	});

	it('lists every counter family even before any increment', () => {
		const text = renderAppMetrics();
		expect(text).toContain('# TYPE rally_timer_gate_passes_total counter\n');
		expect(text).toContain('# TYPE rally_timer_submissions_total counter\n');
		expect(text).not.toMatch(/^rally_timer_\w+(\{.*\})? \d/m);
	});

	it('counts submissions by type', () => {
		submissions.inc({ type: 'rallycross' });
		expect(renderAppMetrics()).toContain('rally_timer_submissions_total{type="rallycross"} 1\n');
	});
});

describe('rssi histogram', () => {
	beforeEach(resetMetrics);

	it('declares the family even before any observation', () => {
		expect(renderAppMetrics()).toContain('# TYPE rally_timer_gate_pass_rssi_dbm histogram\n');
		expect(renderAppMetrics()).not.toContain('_bucket');
	});

	it('buckets negative dBm values cumulatively with sum and count', () => {
		gatePassRssi.observe({ gate_id: 'g1' }, -72); // le -70
		gatePassRssi.observe({ gate_id: 'g1' }, -50); // le -50 (boundary is inclusive)
		gatePassRssi.observe({ gate_id: 'g1' }, -95); // le -90
		gatePassRssi.observe({ gate_id: 'g1' }, -10); // +Inf only
		const text = renderAppMetrics();
		const bucket = (le: string) =>
			text.match(
				new RegExp(`_bucket\\{gate_id="g1",le="${le.replace('+', '\\+')}"\\} (\\d+)`)
			)?.[1];
		expect(bucket('-90')).toBe('1');
		expect(bucket('-75')).toBe('1');
		expect(bucket('-70')).toBe('2');
		expect(bucket('-55')).toBe('2');
		expect(bucket('-50')).toBe('3');
		expect(bucket('-30')).toBe('3');
		expect(bucket('+Inf')).toBe('4');
		expect(text).toContain('rally_timer_gate_pass_rssi_dbm_sum{gate_id="g1"} -227\n');
		expect(text).toContain('rally_timer_gate_pass_rssi_dbm_count{gate_id="g1"} 4\n');
	});

	it('keeps gates separate', () => {
		gatePassRssi.observe({ gate_id: 'a' }, -60);
		gatePassRssi.observe({ gate_id: 'b' }, -60);
		const text = renderAppMetrics();
		expect(text).toContain('rally_timer_gate_pass_rssi_dbm_count{gate_id="a"} 1\n');
		expect(text).toContain('rally_timer_gate_pass_rssi_dbm_count{gate_id="b"} 1\n');
	});
});
