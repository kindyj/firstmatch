import { createContext, use, type PropsWithChildren } from 'react';

import type { Lighting, ThemeId } from '@/saved';

import { fonts } from './fonts';
import { themes, type FieldColors, type Palette, type ThemeShape } from './themes';

export type Look = {
  readonly themeId: ThemeId;
  readonly lighting: Lighting;
  readonly colors: Palette;
  readonly shape: ThemeShape;
  readonly field: FieldColors;
  readonly font: string;
};

function lookOf(themeId: ThemeId, lighting: Lighting): Look {
  const { palettes, shape, field } = themes[themeId];
  return { themeId, lighting, colors: palettes[lighting], shape, field, font: fonts[themeId] };
}

const LookContext = createContext<Look>(lookOf('arcade', 'dark'));

type Props = PropsWithChildren<{ themeId: ThemeId; lighting: Lighting }>;

export function LookProvider({ themeId, lighting, children }: Props) {
  return <LookContext value={lookOf(themeId, lighting)}>{children}</LookContext>;
}

export function useLook(): Look {
  return use(LookContext);
}
