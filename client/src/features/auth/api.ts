import {
  meDto,
  neutralMessageDto,
  userDto,
  type EmailResendInput,
  type LoginInput,
  type SignupInput,
  type UserDto,
} from '@inv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { apiClient } from '@/lib/api-client';
import { authKeys } from '@/lib/query-keys';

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
