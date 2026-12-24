import { renderAppMetrics } from '$lib/server/metrics/appMetrics';
import { loadDomainState, renderDomainMetrics } from '$lib/server/metrics/domainMetrics';
import { renderProcessMetrics, snapshotProcess } from '$lib/server/metrics/processMetrics';
import { family } from '$lib/server/metrics/prometheus';

const DB_TIMEOUT_MS = 5000;

function databaseUp(up: boolean): string {
	return family('rally_timer_db_up', 'gauge', 'Postgres reachable.', [{ value: up ? 1 : 0 }]);
}

async function databaseMetrics(): Promise<string> {
	try {
		const state = await Promise.race([
			loadDomainState(),
			new Promise<never>((_, reject) =>
				setTimeout(() => reject(new Error('timeout')), DB_TIMEOUT_MS).unref()
			)
		]);
		return renderDomainMetrics(state) + databaseUp(true);
	} catch {
		return databaseUp(false);
	}
}

// Scraped by Prometheus (ServiceMonitor in fph-cluster). A database failure
// must not fail the scrape: `up` means the app and its mesh path work, and
// rally_timer_db_up reports Postgres separately.
export async function GET(): Promise<Response> {
	const body =
		renderProcessMetrics(snapshotProcess()) + renderAppMetrics() + (await databaseMetrics());
	return new Response(body, {
		headers: { 'content-type': 'text/plain; version=0.0.4; charset=utf-8' }
	});
}
