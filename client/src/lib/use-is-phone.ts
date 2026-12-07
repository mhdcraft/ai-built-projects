import { useSyncExternalStore } from 'react';

// Tailwind's `sm` breakpoint: below it, lists are cards instead of tables.
const query = () => window.matchMedia('(width < 40rem)');

const subscribe = (listener: () => void) => {
  const media = query();
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
};

/** For choosing which layout to render at all, so menus and popovers are never in the page twice. */
export function useIsPhone(): boolean {
  return useSyncExternalStore(subscribe, () => query().matches);
}
