import { SECOND_MS } from '$lib/domain/common/duration';

import { family } from './prometheus';

const MICROSECONDS_PER_SECOND = 1e6;

export interface ProcessSnapshot {
	startTimeSeconds: number;
	residentMemoryBytes: number;
	heapUsedBytes: number;
	cpuSecondsTotal: number;
}

export function snapshotProcess(): ProcessSnapshot {
	const cpu = process.cpuUsage();
	return {
		startTimeSeconds: Math.floor(Date.now() / SECOND_MS - process.uptime()),
		residentMemoryBytes: process.memoryUsage().rss,
		heapUsedBytes: process.memoryUsage().heapUsed,
		cpuSecondsTotal: (cpu.user + cpu.system) / MICROSECONDS_PER_SECOND
	};
}

export function renderProcessMetrics(s: ProcessSnapshot): string {
	const one = (name: string, type: 'gauge' | 'counter', help: string, value: number) =>
		family(name, type, help, [{ value }]);
	return (
		one('rally_timer_up', 'gauge', 'The app is serving requests.', 1) +
		one(
			'process_start_time_seconds',
			'gauge',
			'Start time of the process since the unix epoch.',
			s.startTimeSeconds
		) +
		one(
			'process_resident_memory_bytes',
			'gauge',
			'Resident memory size in bytes.',
			s.residentMemoryBytes
		) +
		one('nodejs_heap_used_bytes', 'gauge', 'V8 heap used in bytes.', s.heapUsedBytes) +
		one(
			'process_cpu_seconds_total',
			'counter',
			'Total user and system CPU time spent in seconds.',
			s.cpuSecondsTotal
		)
	);
}
