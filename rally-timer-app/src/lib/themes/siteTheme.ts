/** Site-wide look, toggled by an admin. 'default' is the original theme. */
export const SITE_THEMES = ['default', 'christmas'] as const;
export type SiteTheme = (typeof SITE_THEMES)[number];
export const DEFAULT_THEME: SiteTheme = 'default';
