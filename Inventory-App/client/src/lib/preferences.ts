import { useSyncExternalStore } from 'react';

/**
 * Look-and-feel choices kept on this device: theme, table density, collapsed sidebar. Nothing about
 * the account or its data belongs here.
 */
function createPreference<T extends string>(key: string, values: readonly T[], fallback: () => T) {
  const listeners = new Set<() => void>();

  const read = (): T => {
    // Storage can be blocked (private windows); the choice then lasts as long as the page.
    try {
      const stored = localStorage.getItem(key);
      return values.find((value) => value === stored) ?? current ?? fallback();
    } catch {
      return current ?? fallback();
    }
  };
  let current: T | undefined;

  const set = (next: T) => {
    current = next;
    try {
      localStorage.setItem(key, next);
    } catch {
      // See above.
    }
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  return function usePreference() {
    return [useSyncExternalStore(subscribe, read), set] as const;
  };
}

// index.html applies the theme before the first paint with the same key and rule.
export const useTheme = createPreference('ui.theme', ['light', 'dark'] as const, () =>
  window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
);

export const useDensity = createPreference(
  'ui.density',
  ['comfortable', 'compact'] as const,
  () => 'comfortable',
);

export const useSidebarState = createPreference(
  'ui.sidebar',
  ['expanded', 'collapsed'] as const,
  () => 'expanded',
);
