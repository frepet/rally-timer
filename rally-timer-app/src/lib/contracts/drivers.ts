/** `POST /api/driver` and `PATCH /api/driver/[id]` */
export type SavedDriver = {
	id: number;
	name: string;
	class_id: number;
	tag: string;
	active: boolean;
};

/** `GET /api/driver` */
export type Driver = SavedDriver & { rating: number; class_name: string | null };
