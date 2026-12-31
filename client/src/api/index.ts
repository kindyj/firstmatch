import { SITE } from '@firstmatch/shared';
import { Platform } from 'react-native';

import { createApi } from './request';

export { ApiError, RefusedError, UnreachableError } from './errors';
export type { Api } from './request';

/** The website calls the server it was loaded from. The iPhone app was loaded from none. */
export const api = createApi({ base_url: Platform.OS === 'web' ? '' : SITE.url });
