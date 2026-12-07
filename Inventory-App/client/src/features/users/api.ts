import { userDto, usersListDto, type UserActionInput, type UsersQuery } from '@inv/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { userKeys } from '@/lib/query-keys';

const PENDING_REFETCH_MS = 60_000;

function usersQuery(params: UsersQuery) {
  return {
    queryKey: userKeys.list(params),
    queryFn: () => apiClient.get('/users', { query: params, schema: usersListDto }),
  };
}

export function useUsers(params: UsersQuery) {
  return useQuery({ ...usersQuery(params), placeholderData: keepPreviousData });
}

/** Sign-ups waiting for an Admin, for the sidebar badge. Admin only. */
export function usePendingCount(): number {
  const query = useQuery({
    ...usersQuery({ status: 'pending', page: 1, limit: 10, sort: 'createdAt', order: 'desc' }),
    // New sign-ups arrive without anything happening in this tab.
    refetchInterval: PENDING_REFETCH_MS,
  });
  return query.data?.total ?? 0;
}

export function useUserAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, ...input }: UserActionInput & { userId: string }) =>
      apiClient.patch(`/users/${userId}`, input, { schema: userDto }),
    // Also after a refusal: it usually means the row on screen is out of date.
    onSettled: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  });
}
