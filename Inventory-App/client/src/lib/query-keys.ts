/**
 * One key factory per resource, so invalidation can target everything (`all`), every list
 * (`lists()`), one list (`list(params)`) or one item (`detail(id)`).
 */
export function createQueryKeys<const R extends string>(resource: R) {
  return {
    all: [resource] as const,
    lists: () => [resource, 'list'] as const,
    list: (params: object = {}) => [resource, 'list', params] as const,
    details: () => [resource, 'detail'] as const,
    detail: (id: string) => [resource, 'detail', id] as const,
  };
}

export const authKeys = createQueryKeys('auth');
/** `detail(requestId)` is the polled status of one Telegram request. */
export const telegramKeys = createQueryKeys('telegram');
export const userKeys = createQueryKeys('users');
export const categoryKeys = createQueryKeys('categories');
export const supplierKeys = {
  ...createQueryKeys('suppliers'),
  options: () => ['suppliers', 'options'] as const,
};
export const settingsKeys = createQueryKeys('settings');
export const productKeys = createQueryKeys('products');
export const movementKeys = {
  ...createQueryKeys('movements'),
  creators: () => ['movements', 'creators'] as const,
};
export const archivedKeys = createQueryKeys('archived');
export const dashboardKeys = createQueryKeys('dashboard');
