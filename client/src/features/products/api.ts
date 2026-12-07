import { nextSkuDto, productDto, productsListDto, type ProductsQuery } from '@inv/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { categoryKeys, dashboardKeys, movementKeys, productKeys, supplierKeys } from '@/lib/query-keys';

export function useProducts(params: ProductsQuery) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => apiClient.get('/products', { query: params, schema: productsListDto }),
    placeholderData: keepPreviousData,
  });
}

/** One product by id, archived ones included. Idle without an id. */
export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: productKeys.detail(id ?? ''),
    queryFn: () => apiClient.get(`/products/${id}`, { schema: productDto }),
    enabled: Boolean(id),
  });
}

/**
 * Create (no id) or edit (id) a product. The body is multipart/form-data: the fields and an
 * optional `image`; an edit sends only the fields that changed.
 */
export function useSaveProduct(id: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: FormData) =>
      id
        ? apiClient.patch(`/products/${id}`, body, { schema: productDto })
        : apiClient.post('/products', body, { schema: productDto }),
    // Category and supplier cards show how many active products they hold.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
        queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
        queryClient.invalidateQueries({ queryKey: supplierKeys.all }),
        // A create with an initial quantity records a movement.
        queryClient.invalidateQueries({ queryKey: movementKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]),
  });
}

/** «Generate» in the SKU field: the next free `PRD-NNNNNN`. */
export function useNextSku() {
  return useMutation({
    mutationFn: () => apiClient.get('/products/next-sku', { schema: nextSkuDto }),
  });
}

export function useRemoveProductImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/products/${id}/image`, { schema: productDto }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: productKeys.all }),
  });
}
