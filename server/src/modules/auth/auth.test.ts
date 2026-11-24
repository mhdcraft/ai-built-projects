import { errorResponse, userDto } from '@inv/shared';
import express from 'express';
import request from 'supertest';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app.js';
import { createRateLimiter } from '../../middleware/rate-limit.js';
import { requireAuth } from '../../middleware/require-auth.js';
import { requireRole } from '../../middleware/require-role.js';
import { makeUser, TEST_PASSWORD } from '../../../test/factories.js';
import { User } from '../users/user.model.js';

const app = createApp();

beforeAll(async () => {
  // Build the unique indexes before the first test relies on them.
  await User.init();
});

function cookiesOf(res: request.Response): string[] {
  const header = res.headers['set-cookie'] as unknown;
  return Array.isArray(header) ? (header as string[]) : [];
}

function cookieNamed(res: request.Response, name: string): string {
  const found = cookiesOf(res).find((c) => c.startsWith(`${name}=`));
  if (!found) throw new Error(`No ${name} cookie in response`);
  return found;
}

function valueOf(cookie: string): string {
  return cookie.split(';')[0]!.split('=')[1]!;
}

async function loginAs(email: string, password = TEST_PASSWORD) {
  return request(app).post('/api/auth/login').send({ email, password });
}

describe('POST /api/auth/signup', () => {
  it('creates a pending Staff user, sets no cookies and returns no hashes', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'علی رضایی', email: 'Ali@Example.test', password: 'secret-pass-1' });

    expect(res.status).toBe(201);
    const dto = userDto.parse(res.body);
    expect(dto).toMatchObject({
      email: 'ali@example.test',
      role: 'staff',
      status: 'pending',
      emailVerified: false,
    });
    expect(cookiesOf(res)).toHaveLength(0);
    expect(JSON.stringify(res.body)).not.toMatch(/hash|secret-pass-1/i);

    const stored = await User.findOne({ email: 'ali@example.test' });
    expect(stored?.passwordHash).toBeTruthy();
    expect(stored?.passwordHash).not.toBe('secret-pass-1');
  });

  it('refuses a registered email in any letter case with DUPLICATE_EMAIL', async () => {
    await makeUser({ email: 'taken@example.test' });
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'کاربر', email: 'TAKEN@example.test', password: 'secret-pass-1' });

    expect(res.status).toBe(409);
    const body = errorResponse.parse(res.body);
    expect(body.error.code).toBe('DUPLICATE_EMAIL');
    expect(body.error.fields?.email).toBeTruthy();
  });

  it('returns field errors for a short password', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'کاربر', email: 'new@example.test', password: 'short' });

    expect(res.status).toBe(400);
    const body = errorResponse.parse(res.body);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.fields?.password).toBeTruthy();
  });
});

describe('POST /api/auth/login', () => {
  it('sets httpOnly cookies with the right flags and keeps tokens out of the body', async () => {
    const user = await makeUser();
    const res = await loginAs(user.email);

    expect(res.status).toBe(200);
    expect(userDto.parse(res.body).email).toBe(user.email);

    const access = cookieNamed(res, 'access_token');
    const refresh = cookieNamed(res, 'refresh_token');
    for (const cookie of [access, refresh]) {
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Strict/i);
      expect(cookie).not.toMatch(/;\s*Secure/i); // only in production, see below
    }
    expect(access).toMatch(/Path=\/(;|$)/);
    expect(access).toMatch(/Max-Age=3600/);
    expect(refresh).toMatch(/Path=\/api\/auth\/refresh/);
    expect(refresh).toMatch(/Max-Age=2592000/);

    const body = JSON.stringify(res.body);
    expect(body).not.toContain(valueOf(access));
    expect(body).not.toContain(valueOf(refresh));
  });

  it('answers a wrong password and an unknown email with the same 401', async () => {
    const user = await makeUser();
    const wrongPassword = await loginAs(user.email, 'not-the-password');
    const unknownEmail = await loginAs('nobody@example.test');

    for (const res of [wrongPassword, unknownEmail]) {
      expect(res.status).toBe(401);
      expect(cookiesOf(res)).toHaveLength(0);
    }
    expect(wrongPassword.body).toEqual(unknownEmail.body);
    expect(errorResponse.parse(wrongPassword.body).error.code).toBe('UNAUTHORIZED');
  });

  it('refuses a pending user with ACCOUNT_PENDING and a rejected user with ACCOUNT_REJECTED', async () => {
    const pending = await makeUser({ status: 'pending' });
    const rejected = await makeUser({ status: 'rejected' });

    const pendingRes = await loginAs(pending.email);
    expect(pendingRes.status).toBe(403);
    expect(errorResponse.parse(pendingRes.body).error.code).toBe('ACCOUNT_PENDING');

    const rejectedRes = await loginAs(rejected.email);
    expect(rejectedRes.status).toBe(403);
    expect(errorResponse.parse(rejectedRes.body).error.code).toBe('ACCOUNT_REJECTED');
    expect(cookiesOf(pendingRes)).toHaveLength(0);
    expect(cookiesOf(rejectedRes)).toHaveLength(0);
  });

  it('does not reveal the account status when the password is wrong', async () => {
    const pending = await makeUser({ status: 'pending' });
    const res = await loginAs(pending.email, 'wrong-password');
    expect(errorResponse.parse(res.body).error.code).toBe('UNAUTHORIZED');
  });

  it('cannot log in a Telegram-only user (no password) with any password', async () => {
    const user = await makeUser({
      password: undefined,
      telegram: { userId: '777', chatId: '777' },
    });
    const res = await loginAs(user.email, 'anything-at-all');
    expect(res.status).toBe(401);
  });
});

describe('Secure flag', () => {
  it('is set on both cookies in production', async () => {
    vi.resetModules();
    vi.stubEnv('NODE_ENV', 'production');
    try {
      const { setAuthCookies } = await import('../../lib/tokens.js');
      const cookies: string[] = [];
      const res = {
        cookie: (name: string, value: string, options: { secure?: boolean; httpOnly?: boolean }) => {
          cookies.push(`${name}:${String(options.secure)}:${String(options.httpOnly)}`);
        },
      };
      setAuthCookies(res as never, 'abc');
      expect(cookies).toEqual(['access_token:true:true', 'refresh_token:true:true']);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user for a logged-in session', async () => {
    const user = await makeUser();
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: user.email, password: TEST_PASSWORD }).expect(200);

    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(userDto.parse(res.body)._id).toBe(user._id.toString());
  });

  it('is UNAUTHORIZED without a cookie or with a garbage token', async () => {
    const anonymous = await request(app).get('/api/auth/me');
    expect(anonymous.status).toBe(401);

    const garbage = await request(app).get('/api/auth/me').set('Cookie', 'access_token=not-a-jwt');
    expect(garbage.status).toBe(401);
  });

  it('refuses a refresh token used as an access token', async () => {
    const user = await makeUser();
    const login = await loginAs(user.email);
    const refreshValue = valueOf(cookieNamed(login, 'refresh_token'));

    const res = await request(app).get('/api/auth/me').set('Cookie', `access_token=${refreshValue}`);
    expect(res.status).toBe(401);
  });

  it("refuses a blocked user's next request even with a valid token", async () => {
    const user = await makeUser();
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: user.email, password: TEST_PASSWORD }).expect(200);
    await agent.get('/api/auth/me').expect(200);

    await User.updateOne({ _id: user._id }, { status: 'rejected' });

    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(403);
    expect(errorResponse.parse(res.body).error.code).toBe('ACCOUNT_REJECTED');
  });
});

describe('POST /api/auth/refresh', () => {
  it('issues new cookies from the refresh cookie and returns no body', async () => {
    const user = await makeUser();
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: user.email, password: TEST_PASSWORD }).expect(200);

    const res = await agent.post('/api/auth/refresh');
    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect(cookieNamed(res, 'access_token')).toMatch(/HttpOnly/i);
    expect(cookieNamed(res, 'refresh_token')).toMatch(/Path=\/api\/auth\/refresh/);
    await agent.get('/api/auth/me').expect(200);
  });

  it('is UNAUTHORIZED without a refresh cookie or with an access token in its place', async () => {
    const user = await makeUser();
    const login = await loginAs(user.email);
    const accessValue = valueOf(cookieNamed(login, 'access_token'));

    expect((await request(app).post('/api/auth/refresh')).status).toBe(401);
    const swapped = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', `refresh_token=${accessValue}`);
    expect(swapped.status).toBe(401);
  });

  it('refuses a user who was blocked after logging in', async () => {
    const user = await makeUser();
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: user.email, password: TEST_PASSWORD }).expect(200);
    await User.updateOne({ _id: user._id }, { status: 'rejected' });

    const res = await agent.post('/api/auth/refresh');
    expect(res.status).toBe(403);
    expect(errorResponse.parse(res.body).error.code).toBe('ACCOUNT_REJECTED');
  });
});

describe('POST /api/auth/logout', () => {
  it('clears both cookies on their original paths', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(204);

    const access = cookieNamed(res, 'access_token');
    const refresh = cookieNamed(res, 'refresh_token');
    expect(access).toMatch(/Path=\/(;|$)/);
    expect(refresh).toMatch(/Path=\/api\/auth\/refresh/);
    for (const cookie of [access, refresh]) expect(cookie).toMatch(/Expires=Thu, 01 Jan 1970/);
  });
});

describe('requireRole', () => {
  function appWithAdminRoute() {
    const router = express.Router();
    router.get('/admin-only', requireAuth, requireRole('admin'), (_req, res) => {
      res.json({ ok: true });
    });
    return createApp({ routers: [router] });
  }

  it('lets an Admin in and sends Staff away with FORBIDDEN', async () => {
    const adminApp = appWithAdminRoute();
    const admin = await makeUser({ role: 'admin' });
    const staff = await makeUser({ role: 'staff' });

    const adminAgent = request.agent(adminApp);
    await adminAgent.post('/api/auth/login').send({ email: admin.email, password: TEST_PASSWORD });
    await adminAgent.get('/api/admin-only').expect(200);

    const staffAgent = request.agent(adminApp);
    await staffAgent.post('/api/auth/login').send({ email: staff.email, password: TEST_PASSWORD });
    const res = await staffAgent.get('/api/admin-only');
    expect(res.status).toBe(403);
    expect(errorResponse.parse(res.body).error.code).toBe('FORBIDDEN');
  });
});

describe('rate limiter', () => {
  it('answers RATE_LIMITED in the shared error shape once the limit is passed', async () => {
    const router = express.Router();
    router.post('/limited', createRateLimiter({ limit: 2, enabled: true }), (_req, res) => {
      res.json({ ok: true });
    });
    const limitedApp = createApp({ routers: [router] });

    await request(limitedApp).post('/api/limited').expect(200);
    await request(limitedApp).post('/api/limited').expect(200);
    const res = await request(limitedApp).post('/api/limited');
    expect(res.status).toBe(429);
    expect(errorResponse.parse(res.body).error.code).toBe('RATE_LIMITED');
  });
});
