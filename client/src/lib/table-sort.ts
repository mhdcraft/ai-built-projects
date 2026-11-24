import type { SortingState } from '@tanstack/react-table';

/** `-quantity` ⇄ `[{ id: 'quantity', desc: true }]` */
export function sortToState(sort: string | undefined): SortingState {
  if (!sort) return [];
  return sort.startsWith('-') ? [{ id: sort.slice(1), desc: true }] : [{ id: sort, desc: false }];
}

export function stateToSort(state: SortingState): string | undefined {
  const first = state[0];
  if (!first) return undefined;
  return first.desc ? `-${first.id}` : first.id;
}
