import { setupServer } from 'msw/node';
import { handlers } from './handlers';

/** MSW server for tests only; development always runs against the real API. */
export const server = setupServer(...handlers);
