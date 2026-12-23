/** Scopes an API url to one event. */
export function eventApiUrl(url: string, eventId: number): string {
	return `${url}${url.includes('?') ? '&' : '?'}event_id=${eventId}`;
}
