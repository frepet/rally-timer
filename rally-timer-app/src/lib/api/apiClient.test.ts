import { beforeEach, describe, expect, it, vi } from 'vitest';

import { api, eventApi } from './apiClient';

const { kcFetch } = vi.hoisted(() => ({ kcFetch: vi.fn() }));
vi.mock('./kcFetch', () => ({ kcFetch }));

beforeEach(() => kcFetch.mockReset());

describe('api client', () => {
	it('sends and reads JSON', async () => {
		kcFetch.mockResolvedValue(Response.json({ id: 1 }, { status: 201 }));
		expect(await api.post('/api/driver', { name: 'Alice' })).toEqual({ id: 1 });
		expect(kcFetch).toHaveBeenCalledWith('/api/driver', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: '{"name":"Alice"}'
		});
	});

	it('sends no body or content type without one', async () => {
		kcFetch.mockResolvedValue(Response.json([]));
		await api.get('/api/gate');
		expect(kcFetch).toHaveBeenCalledWith('/api/gate', { method: 'GET' });
	});

	it('accepts an empty answer', async () => {
		kcFetch.mockResolvedValue(new Response(null, { status: 204 }));
		expect(await api.delete('/api/driver/1')).toBeUndefined();
	});

	it('selects the event', async () => {
		kcFetch.mockResolvedValue(Response.json({}));
		await eventApi(7).get('/api/bundle');
		expect(kcFetch.mock.calls[0][0]).toBe('/api/bundle?event_id=7');
	});

	it('throws the explanation of the server', async () => {
		kcFetch.mockResolvedValue(Response.json({ message: 'Event is locked' }, { status: 409 }));
		await expect(api.get('/x')).rejects.toMatchObject({ message: 'Event is locked', status: 409 });
	});

	it('falls back to the text or the status', async () => {
		kcFetch.mockResolvedValueOnce(new Response('Bad gateway', { status: 502 }));
		await expect(api.get('/x')).rejects.toThrow('Bad gateway');
		kcFetch.mockResolvedValueOnce(new Response(null, { status: 502, statusText: 'Bad Gateway' }));
		await expect(api.get('/x')).rejects.toThrow('502 Bad Gateway');
	});
});
