import type { ThemeId } from '../saved';

import { arcade } from './arcade.ts';
import { harvest } from './harvest.ts';
import type { PieceSet } from './shape.ts';
import { workbench } from './workbench.ts';

export const pieceSets: Readonly<Record<ThemeId, PieceSet>> = { arcade, harvest, workbench };
