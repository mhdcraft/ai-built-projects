import {
  meDto,
  neutralMessageDto,
  telegramStartDto,
  telegramStatusSchema,
  userDto,
  type EmailResendInput,
  type ForgotPasswordInput,
  type LoginInput,
  type ProfileUpdateInput,
  type ResetPasswordInput,
  type SignupInput,
  type TelegramStartInput,
  type TelegramVerifyInput,
  type UserDto,
} from '@inv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { apiClient } from '@/lib/api-client';
import { authKeys, telegramKeys, userKeys } from '@/lib/query-keys';

export const meKey = [...authKeys.all, 'me'] as const;

/** The current user: the source of truth for who is logged in and their role. */
export function useMe() {
  const query = useQuery({
    queryKey: meKey,
    queryFn: () => apiClient.get('/auth/me', { schema: meDto }),
    // A 401 means "not logged in"; the client already tried one refresh before it got here.
    retry: false,
  });
  return { ...query, user: query.data ?? null, isAdmin: query.data?.role === 'admin' };
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => apiClient.post('/auth/login', input, { schema: userDto }),
    onSuccess: (user: UserDto) => {
      queryClient.setQueryData(meKey, user);
    },
  });
}

/** Creates a pending user; nobody is logged in by signing up. */
export function useSignup() {
  return useMutation({
    mutationFn: (input: SignupInput) => apiClient.post('/auth/signup', input, { schema: userDto }),
  });
}

/**
 * Verifies the token from an email link. A query rather than a mutation so it runs once per token:
 * the token is single use, and a second call (StrictMode, refocus, remount) would report it invalid.
 */
export function useVerifyEmail(token: string) {
  return useQuery({
    queryKey: [...authKeys.all, 'verify-email', token],
    queryFn: async () => {
      await apiClient.post('/auth/email/verify', { token });
      return true;
    },
    retry: false,
    retryOnMount: false,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: (input: EmailResendInput) =>
      apiClient.post('/auth/email/resend', input, { schema: neutralMessageDto }),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) =>
      apiClient.post('/auth/password/forgot', input, { schema: neutralMessageDto }),
  });
}

export function useResetPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ResetPasswordInput) => {
      await apiClient.post('/auth/password/reset', input);
    },
    // The server cleared this browser's session: forget who was logged in and their data. `me` is
    // set rather than removed, or a later guard would stay on its skeleton.
    onSuccess: () => {
      queryClient.removeQueries({ predicate: (query) => query.queryHash !== JSON.stringify(meKey) });
      queryClient.setQueryData(meKey, null);
    },
  });
}

/** Creates the Telegram request and returns its deep link. */
export function useTelegramStart() {
  return useMutation({
    mutationFn: (input: TelegramStartInput) =>
      apiClient.post('/auth/telegram/start', input, { schema: telegramStartDto }),
  });
}

/** Polls every 2 s until the request is over (`expired` or `locked`). */
export function useTelegramStatus(requestId: string, { enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: telegramKeys.detail(requestId),
    queryFn: ({ signal }) =>
      apiClient.get(`/auth/telegram/${requestId}`, { schema: telegramStatusSchema, signal }),
    enabled,
    staleTime: 0,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'expired' || status === 'locked' ? false : 2000;
    },
  });
}

export function useTelegramResend(requestId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiClient.post(`/auth/telegram/${requestId}/resend`, undefined, { schema: telegramStatusSchema }),
    onSuccess: (status) => {
      queryClient.setQueryData(telegramKeys.detail(requestId), status);
    },
  });
}

/**
 * Logs in or links (the user comes back active) or creates a pending user, who is not logged in.
 * `onVerified` still runs when the new `me` has already replaced the component that submitted.
 */
export function useTelegramVerify({ onVerified }: { onVerified?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TelegramVerifyInput) =>
      apiClient.post('/auth/telegram/verify', input, { schema: userDto }),
    // A poll already on its way could land after the request is consumed and report it expired.
    onMutate: ({ requestId }) => queryClient.cancelQueries({ queryKey: telegramKeys.detail(requestId) }),
    onSuccess: (user: UserDto) => {
      if (user.status === 'active') queryClient.setQueryData(meKey, user);
      onVerified?.();
    },
  });
}

function useProfileUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProfileUpdateInput) => apiClient.patch('/profile', input, { schema: userDto }),
    onSuccess: (user: UserDto) => {
      queryClient.setQueryData(meKey, user);
      // The Users page shows names too.
      void queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useTelegramUnlink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.delete('/profile/telegram', { schema: userDto }),
    onSuccess: (user: UserDto) => {
      queryClient.setQueryData(meKey, user);
      void queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useUpdateName() {
  return useProfileUpdate();
}

/** The response carries new session cookies: the server signs every other device out. */
export function useChangePassword() {
  return useProfileUpdate();
}

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () => apiClient.post('/auth/logout'),
    // Even if the request fails, the person asked to leave: drop everything cached for them.
    onSettled: () => {
      queryClient.clear();
      void navigate('/login', { replace: true });
    },
  });
}
