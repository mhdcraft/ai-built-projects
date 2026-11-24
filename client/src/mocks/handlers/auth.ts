import type { ErrorCode, UserDto } from '@inv/shared';
import { http, HttpResponse } from 'msw';

export function makeUserDto(overrides: Partial<UserDto> = {}): UserDto {
  return {
    _id: '65f000000000000000000001',
    name: 'علی رضایی',
    email: 'staff1@example.test',
    role: 'staff',
    status: 'active',
    emailVerified: true,
    telegramLinked: false,
    telegramUsername: null,
    hasPassword: true,
    approvedAt: '2026-01-01T08:00:00.000Z',
    createdAt: '2026-01-01T08:00:00.000Z',
    ...overrides,
  };
}

/** An error response in the shared `{ error: { code, message, fields? } }` shape. */
export function apiErrorResponse(
  status: number,
  code: ErrorCode,
  message: string,
  fields?: Record<string, string>,
) {
  return HttpResponse.json({ error: { code, message, ...(fields && { fields }) } }, { status });
}

/** Default: nobody is logged in. Tests override with `server.use(...)`. */
export const authHandlers = [
  http.get('/api/auth/me', () => apiErrorResponse(401, 'UNAUTHORIZED', 'لطفاً دوباره وارد شوید')),
  http.post('/api/auth/refresh', () => apiErrorResponse(401, 'UNAUTHORIZED', 'لطفاً دوباره وارد شوید')),
  http.post('/api/auth/logout', () => new HttpResponse(null, { status: 204 })),
  http.post('/api/auth/login', () => HttpResponse.json(makeUserDto())),
  http.post('/api/auth/signup', () =>
    HttpResponse.json(makeUserDto({ status: 'pending', emailVerified: false }), { status: 201 }),
  ),
];
