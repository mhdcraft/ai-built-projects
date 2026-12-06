import type { SortingState } from '@tanstack/react-table';
import type { SortOrder } from '@inv/shared';

/** `sort=quantity&order=desc` ⇄ `[{ id: 'quantity', desc: true }]` */
export function sortToState(sort: string | undefined, order: SortOrder | undefined): SortingState {
  if (!sort) return [];
  return [{ id: sort, desc: order !== 'asc' }];
}

export function stateToSort(state: SortingState): { sort: string; order: SortOrder } | undefined {
  const first = state[0];
  if (!first) return undefined;
  return { sort: first.id, order: first.desc ? 'desc' : 'asc' };
}
