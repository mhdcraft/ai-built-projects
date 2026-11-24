import type { RequestHandler } from 'msw';

// Each feature task adds its handlers here (e.g. `...productHandlers`), returning data that
// passes the shared DTO schemas.
export const handlers: RequestHandler[] = [];
