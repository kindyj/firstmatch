import type { ThemeId } from '@/saved';

/** On the website: the nearest font the visitor's device has. */
export const fonts: Readonly<Record<ThemeId, string>> = {
  arcade: 'ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace',
  harvest: 'ui-rounded, "Arial Rounded MT Bold", Nunito, "Trebuchet MS", sans-serif',
  workbench: '"Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", sans-serif',
};
