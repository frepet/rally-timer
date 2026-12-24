import { api } from '$lib/api/apiClient';
import type { DriverClass } from '$lib/contracts/classes';

type ClassFields = Omit<DriverClass, 'id'>;

export function fetchClasses(): Promise<DriverClass[]> {
	return api.get('/api/class');
}

export function createClass(driverClass: ClassFields): Promise<DriverClass> {
	return api.post('/api/class', driverClass);
}

export function updateClass(id: number, driverClass: ClassFields): Promise<DriverClass> {
	return api.patch(`/api/class/${id}`, driverClass);
}

export function deleteClass(id: number): Promise<void> {
	return api.delete(`/api/class/${id}`);
}
