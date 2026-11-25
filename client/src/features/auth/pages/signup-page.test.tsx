import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiErrorResponse } from '@/mocks/handlers/auth';
import { server } from '@/mocks/server';
import { renderRoutes } from '@/test/render-with-providers';
import { routes } from '@/app/router';

async function fillSignup(password: string, confirm: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('نام و نام خانوادگی'), 'علی رضایی');
  await user.type(screen.getByLabelText('ایمیل'), 'ali@example.test');
  await user.type(screen.getByLabelText('رمز عبور'), password);
  await user.type(screen.getByLabelText('تکرار رمز عبور'), confirm);
  await user.click(screen.getByRole('button', { name: 'ثبت‌نام' }));
}

const MISMATCH = 'تکرار رمز عبور با رمز عبور یکسان نیست';

describe('Sign up page', () => {
  it('blocks mismatching passwords on the client', async () => {
    renderRoutes(routes, '/signup');
    await fillSignup('Password123!', 'Different123!');
    expect(await screen.findByText('تکرار رمز عبور با رمز عبور یکسان نیست')).toBeInTheDocument();
  });

  it('checks the confirmation as soon as it is left, even with other fields empty', async () => {
    renderRoutes(routes, '/signup');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('رمز عبور'), 'Password123!');
    await user.type(screen.getByLabelText('تکرار رمز عبور'), 'Different123!');
    await user.tab();
    expect(await screen.findByText(MISMATCH)).toBeInTheDocument();
  });

  it('rechecks the confirmation while the password is being edited', async () => {
    renderRoutes(routes, '/signup');
    const user = userEvent.setup();
    const password = await screen.findByLabelText('رمز عبور');
    await user.type(password, 'Password123!');
    // Not confirmed yet: no complaint about the confirmation.
    expect(screen.queryByText('تکرار رمز عبور را وارد کنید')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('تکرار رمز عبور'), 'Password123!');
    await user.tab();

    await user.type(password, 'x');
    expect(await screen.findByText(MISMATCH)).toBeInTheDocument();
    await user.type(password, '{Backspace}');
    await waitFor(() => expect(screen.queryByText(MISMATCH)).not.toBeInTheDocument());
  });

  it('shows DUPLICATE_EMAIL on the email field', async () => {
    server.use(
      http.post('/api/auth/signup', () =>
        apiErrorResponse(409, 'DUPLICATE_EMAIL', 'این ایمیل قبلاً ثبت شده است', {
          email: 'این ایمیل قبلاً ثبت شده است',
        }),
      ),
    );
    renderRoutes(routes, '/signup');
    await fillSignup('Password123!', 'Password123!');
    expect(await screen.findByText('این ایمیل قبلاً ثبت شده است')).toBeInTheDocument();
  });

  it('shows the awaiting-approval screen after sign-up', async () => {
    renderRoutes(routes, '/signup');
    await fillSignup('Password123!', 'Password123!');
    expect(await screen.findByText('ثبت‌نام انجام شد')).toBeInTheDocument();
    expect(screen.getByText('حساب شما پس از بررسی و تأیید مدیر فعال می‌شود.')).toBeInTheDocument();
  });
});
