import type { HeatPassLog } from '$lib/contracts/rallycross';
import { requireId } from '$lib/server/http/params';
import { fetchHeatPassLog } from '$lib/server/rallycross/heatPassLog';

export function load({ params }: { params: { id: string } }): Promise<HeatPassLog> {
	return fetchHeatPassLog(requireId(params.id, 'Invalid heat id'));
}
