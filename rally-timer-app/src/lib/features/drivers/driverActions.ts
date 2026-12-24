import { api } from '$lib/api/apiClient';
import type { Driver, SavedDriver } from '$lib/contracts/drivers';

export type DriverFields = Pick<SavedDriver, 'name' | 'class_id' | 'tag'>;

export function fetchDrivers(): Promise<Driver[]> {
	return api.get('/api/driver');
}

export function createDriver(driver: DriverFields): Promise<SavedDriver> {
	return api.post('/api/driver', driver);
}

export function updateDriver(id: number, driver: DriverFields): Promise<SavedDriver> {
	return api.patch(`/api/driver/${id}`, driver);
}

export function deleteDriver(id: number): Promise<void> {
	return api.delete(`/api/driver/${id}`);
}
