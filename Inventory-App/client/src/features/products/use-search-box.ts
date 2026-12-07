import { useEffect, useState } from 'react';

const SEARCH_DEBOUNCE_MS = 300;

/**
 * A search box whose text is debounced into the URL. The URL also changes from outside (Back, a
 * link), so the box follows it, or the debounce would write the old text back.
 */
export function useSearchBox(search: string | undefined, setSearch: (value: string) => void) {
  const [text, setText] = useState(search ?? '');

  const [urlSearch, setUrlSearch] = useState(search);
  if (search !== urlSearch) {
    setUrlSearch(search);
    if ((search ?? '') !== text.trim()) setText(search ?? '');
  }

  useEffect(() => {
    const next = text.trim();
    if (next === (search ?? '')) return;
    const timer = setTimeout(() => setSearch(next), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, search, setSearch]);

  return [text, setText] as const;
}
