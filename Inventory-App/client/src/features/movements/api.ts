import {
  movementCreatorsDto,
  movementResultDto,
  movementsListDto,
  stockStatusOf,
  type MovementCreateInput,
  type MovementsQuery,
  type ProductDto,
  type ProductMovementsQuery,
  type ProductsListDto,
} from '@inv/shared';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { toastError } from '@/features/auth/form-errors';
import { useSettings } from '@/features/settings/api';
import { apiClient } from '@/lib/api-client';
import { dashboardKeys, movementKeys, productKeys } from '@/lib/query-keys';

const postMovement = (productId: string, input: MovementCreateInput) =>
  apiClient.post(`/products/${productId}/movements`, input, { schema: movementResultDto });

const invalidateStock = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: productKeys.all }),
    queryClient.invalidateQueries({ queryKey: movementKeys.all }),
    queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
  ]);

/** Receive and Ship. Also refreshed after a refusal, so the form shows the stock as it is now. */
export function useRecordMovement(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: MovementCreateInput) => postMovement(productId, input),
    // Not awaited: the modal closes first, so it never judges the input against the stock after it.
    onSettled: () => void invalidateStock(queryClient),
  });
}

/**
 * The inline +/− adjustment: the row changes at once and goes back if the server refuses. Toasts live
 * here so they show even when the row has left the page by then.
 */
export function useAdjustStock(product: ProductDto) {
  const queryClient = useQueryClient();
  const threshold = useSettings().data?.lowStockThreshold;

  const replaceRow = (next: ProductDto) =>
    queryClient.setQueriesData<ProductsListDto>({ queryKey: productKeys.lists() }, (list) =>
      list ? { ...list, items: list.items.map((p) => (p._id === next._id ? next : p)) } : list,
    );

  return useMutation({
    mutationFn: ({ change, description }: { change: number; description: string }) =>
      postMovement(product._id, { type: 'adjustment', change, description }),
    onMutate: async ({ change }) => {
      // A refetch already on its way would overwrite the optimistic value.
      await queryClient.cancelQueries({ queryKey: productKeys.lists() });
      const quantity = Number((product.quantity + change).toFixed(2));
      replaceRow({
        ...product,
        quantity,
        stockStatus: threshold === undefined ? product.stockStatus : stockStatusOf(quantity, threshold),
      });
      return { previous: product };
    },
    onSuccess: () => toast.success('موجودی اصلاح شد'),
    onError: (error, _input, context) => {
      if (context) replaceRow(context.previous);
      toastError(error);
    },
    onSettled: () => invalidateStock(queryClient),
  });
}

export function useProductMovements(productId: string, params: ProductMovementsQuery) {
  return useQuery({
    queryKey: movementKeys.list({ productId, ...params }),
    queryFn: () =>
      apiClient.get(`/products/${productId}/movements`, { query: params, schema: movementsListDto }),
    placeholderData: keepPreviousData,
  });
}

export function useMovements(params: MovementsQuery) {
  return useQuery({
    queryKey: movementKeys.list(params),
    queryFn: () => apiClient.get('/movements', { query: params, schema: movementsListDto }),
    placeholderData: keepPreviousData,
  });
}

export function useMovementCreators() {
  return useQuery({
    queryKey: movementKeys.creators(),
    queryFn: () => apiClient.get('/movements/creators', { schema: movementCreatorsDto }),
  });
}
