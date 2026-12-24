import { env } from '$env/dynamic/public';

/** Driver ratings are an optional part of the site. */
export const RATINGS_ENABLED = env.PUBLIC_FEATURE_DRIVER_RATINGS === 'true';
