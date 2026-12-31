import type { ThemeId } from '@/saved';

/** The font families of each theme, all of them on every iPhone already. */
export const fonts: Readonly<Record<ThemeId, string>> = {
  arcade: 'ui-monospace',
  harvest: 'ui-rounded',
  workbench: 'Avenir Next Condensed',
};
