import { productsListDto, type ProductsQuery } from '@inv/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { productKeys } from '@/lib/query-keys';

export function useProducts(params: ProductsQuery) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => apiClient.get('/products', { query: params, schema: productsListDto }),
    placeholderData: keepPreviousData,
  });
}
