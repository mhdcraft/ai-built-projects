import {
  archivedProductsListDto,
  archivedSuppliersListDto,
  productDto,
  supplierDto,
  type ArchivedProductsQuery,
  type ArchivedSuppliersQuery,
} from '@inv/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import {
  archivedKeys,
  categoryKeys,
  dashboardKeys,
  movementKeys,
  productKeys,
  supplierKeys,
} from '@/lib/query-keys';

export function useArchivedProducts(params: ArchivedProductsQuery) {
  return useQuery({
    queryKey: archivedKeys.list({ resource: 'products', ...params }),
    queryFn: () => apiClient.get('/products/archived', { query: params, schema: archivedProductsListDto }),
    placeholderData: keepPreviousData,
  });
}

export function useArchivedSuppliers(params: ArchivedSuppliersQuery) {
  return useQuery({
    queryKey: archivedKeys.list({ resource: 'suppliers', ...params }),
    queryFn: () => apiClient.get('/suppliers/archived', { query: params, schema: archivedSuppliersListDto }),
    placeholderData: keepPreviousData,
  });
}

export interface ArchiveRequest {
  resource: 'products' | 'suppliers';
  action: 'archive' | 'restore';
  id: string;
}

/** Archive or restore a product or a supplier. */
export function useArchiveAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ resource, action, id }: ArchiveRequest) =>
      apiClient.post(`/${resource}/${id}/${action}`, undefined, {
        schema: resource === 'products' ? productDto : supplierDto,
      }),
    // Lists, counts, selects and the «Archived» tags on movements all change. Also after a failure,
    // which usually means the row on screen is out of date.
    onSettled: () =>
      Promise.all(
        [productKeys, supplierKeys, categoryKeys, movementKeys, archivedKeys, dashboardKeys].map((keys) =>
          queryClient.invalidateQueries({ queryKey: keys.all }),
        ),
      ),
  });
}
