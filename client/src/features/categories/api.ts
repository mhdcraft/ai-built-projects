import {
  categoriesListDto,
  categoryDto,
  type CategoryCreateInput,
  type CategoryUpdateInput,
} from '@inv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { categoryKeys, dashboardKeys } from '@/lib/query-keys';

export function useCategories() {
  return useQuery({
    queryKey: categoryKeys.lists(),
    queryFn: () => apiClient.get('/categories', { schema: categoriesListDto }),
  });
}

export function useSaveCategory(id: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CategoryCreateInput & CategoryUpdateInput) =>
      id
        ? apiClient.patch(`/categories/${id}`, input, { schema: categoryDto })
        : apiClient.post('/categories', input, { schema: categoryDto }),
    // The Dashboard names categories in its stock value chart.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]),
  });
}
