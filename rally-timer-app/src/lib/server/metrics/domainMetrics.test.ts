import { describe, expect, it } from 'vitest';

import { renderDomainMetrics } from './domainMetrics';

describe('renderDomainMetrics', () => {
	it('renders gate last-seen in seconds and event counts by state', () => {
		const text = renderDomainMetrics({
			gates: [
				{ id: 'g1', name: 'Start', lastSeenMs: 1700000000500 },
				{ id: 'g2', name: null, lastSeenMs: 1700000001000 }
			],
			events: [
				{ type: 'rally', locked: true, count: 4 },
				{ type: 'training', locked: false, count: 1 }
			]
		});
		expect(text).toContain(
			'rally_timer_gate_last_seen_timestamp_seconds{gate_id="g1",name="Start"} 1700000000.5\n'
		);
		expect(text).toContain(
			'rally_timer_gate_last_seen_timestamp_seconds{gate_id="g2",name=""} 1700000001\n'
		);
		expect(text).toContain('rally_timer_events{type="rally",state="locked"} 4\n');
		expect(text).toContain('rally_timer_events{type="training",state="open"} 1\n');
	});
});
