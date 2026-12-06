import {
  supplierDto,
  supplierOptionsDto,
  suppliersListDto,
  type SupplierCreateInput,
  type SuppliersQuery,
  type SupplierUpdateInput,
} from '@inv/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { supplierKeys } from '@/lib/query-keys';

export function useSuppliers(params: SuppliersQuery) {
  return useQuery({
    queryKey: supplierKeys.list(params),
    queryFn: () => apiClient.get('/suppliers', { query: params, schema: suppliersListDto }),
    placeholderData: keepPreviousData,
  });
}

/** Active suppliers for searchable selects (Products, Receive). */
export function useSupplierOptions() {
  return useQuery({
    queryKey: [...supplierKeys.all, 'options'] as const,
    queryFn: () => apiClient.get('/suppliers/options', { schema: supplierOptionsDto }),
  });
}

export function useSaveSupplier(id: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SupplierCreateInput & SupplierUpdateInput) =>
      id
        ? apiClient.patch(`/suppliers/${id}`, input, { schema: supplierDto })
        : apiClient.post('/suppliers', input, { schema: supplierDto }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: supplierKeys.all }),
  });
}
