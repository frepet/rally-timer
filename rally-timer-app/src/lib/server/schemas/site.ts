import { z } from 'zod';

import { SITE_THEMES } from '$lib/themes/siteTheme';

import { databaseId } from './common';

const MAX_PAGE_LENGTH = 100_000;

export const pageSchema = z.object({ content: z.string().min(1).max(MAX_PAGE_LENGTH) });

export const settingsSchema = z.object({
	/** The event shown on the homepage; null picks one automatically. */
	pinned_event_id: databaseId.nullable()
});

export const themeSchema = z.object({ theme: z.enum(SITE_THEMES) });
