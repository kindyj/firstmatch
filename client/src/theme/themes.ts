import type { Lighting, ThemeId } from '../saved';

/** Colours by what they are for. Words on `accent` and on `highlight` have a colour of their own. */
export type Palette = {
  readonly ground: string;
  readonly raised: string;
  readonly line: string;
  readonly text: string;
  readonly quiet: string;
  readonly accent: string;
  readonly on_accent: string;
  /** What is chosen, and the rule that fired. */
  readonly highlight: string;
  readonly on_highlight: string;
  /** The player's side of a match, and the rival's. */
  readonly mine: string;
  readonly rival: string;
  readonly danger: string;
};

export type ThemeShape = {
  readonly cornerRadius: number;
  readonly buttonRadius: number;
  readonly borderWidth: number;
  /** The depth of the edge under a main button. */
  readonly buttonDepth: number;
};

/** The field is a picture, the same in dark and in light. */
export type FieldColors = {
  readonly ground: string;
  /** Every second square, for a field that is checkered. */
  readonly other: string;
  readonly line: string;
  readonly frame: string;
  readonly mine: string;
  readonly rival: string;
  readonly shield: string;
};

export type Theme = {
  readonly name: string;
  readonly description: string;
  readonly palettes: Readonly<Record<Lighting, Palette>>;
  readonly shape: ThemeShape;
  readonly field: FieldColors;
};

export const themes: Readonly<Record<ThemeId, Theme>> = {
  arcade: {
    name: 'Arcade',
    description: 'Bright lines on black',
    palettes: {
      dark: {
        ground: '#05060d',
        raised: '#0d1030',
        line: '#7f88ff',
        text: '#f2f3ff',
        quiet: '#b9bdf5',
        accent: '#ffe94a',
        on_accent: '#05060d',
        highlight: '#4de8ff',
        on_highlight: '#05060d',
        mine: '#4de8ff',
        rival: '#ff7a4d',
        danger: '#ff9f92',
      },
      light: {
        ground: '#f6f7ff',
        raised: '#e4e7ff',
        line: '#4a52c8',
        text: '#0b0d2a',
        quiet: '#454a80',
        accent: '#2c35b8',
        on_accent: '#ffffff',
        highlight: '#4de8ff',
        on_highlight: '#05060d',
        mine: '#00647a',
        rival: '#a8330d',
        danger: '#a5231b',
      },
    },
    shape: { cornerRadius: 0, buttonRadius: 0, borderWidth: 2, buttonDepth: 0 },
    field: {
      ground: '#080a1c',
      other: '#080a1c',
      line: '#2c3277',
      frame: '#7f88ff',
      mine: '#4de8ff',
      rival: '#ff7a4d',
      shield: '#f2f3ff',
    },
  },
  harvest: {
    name: 'Night harvest',
    description: 'Robots in a turnip field at night',
    palettes: {
      dark: {
        ground: '#24152f',
        raised: '#3b2447',
        line: '#8b6a95',
        text: '#fbeef4',
        quiet: '#dcc3dc',
        accent: '#fbeef4',
        on_accent: '#2a1537',
        highlight: '#ffd34d',
        on_highlight: '#2a1537',
        mine: '#ffd34d',
        rival: '#ff9a8a',
        danger: '#ffa79c',
      },
      light: {
        ground: '#fdf3f6',
        raised: '#f3dfe8',
        line: '#9a6f96',
        text: '#2a1537',
        quiet: '#5f456a',
        accent: '#5a3062',
        on_accent: '#ffffff',
        highlight: '#ffd34d',
        on_highlight: '#2a1537',
        mine: '#6d4e00',
        rival: '#a32a26',
        danger: '#a5231b',
      },
    },
    shape: { cornerRadius: 20, buttonRadius: 30, borderWidth: 2, buttonDepth: 5 },
    field: {
      ground: '#5d4a75',
      other: '#54426b',
      line: '#46365a',
      frame: '#8b6a95',
      mine: '#ffd34d',
      rival: '#ff7a66',
      shield: '#fbeef4',
    },
  },
  workbench: {
    name: 'Workbench',
    description: 'Tin toys on a cutting mat',
    palettes: {
      dark: {
        ground: '#2b1a10',
        raised: '#234235',
        line: '#b98a3e',
        text: '#f3e8cf',
        quiet: '#dcc9a3',
        accent: '#f0dfb6',
        on_accent: '#25170d',
        highlight: '#e9c373',
        on_highlight: '#25170d',
        mine: '#8edade',
        rival: '#ffab95',
        danger: '#ffb5a6',
      },
      light: {
        ground: '#f6ecd6',
        raised: '#e6d6b0',
        line: '#8a6a35',
        text: '#25170d',
        quiet: '#54421f',
        accent: '#234235',
        on_accent: '#fbf0d2',
        highlight: '#e9c373',
        on_highlight: '#25170d',
        mine: '#1a5561',
        rival: '#8e2415',
        danger: '#8e2415',
      },
    },
    shape: { cornerRadius: 6, buttonRadius: 8, borderWidth: 1, buttonDepth: 4 },
    field: {
      ground: '#2f5646',
      other: '#2f5646',
      line: '#5a8a74',
      frame: '#12261d',
      mine: '#8edade',
      rival: '#ff8f74',
      shield: '#fff6de',
    },
  },
};

/** What is drawn before the saved theme is known, and on the page around the website. */
export const LAUNCH: Palette = themes.arcade.palettes.dark;
