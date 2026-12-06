import { useSearchParams } from 'react-router';

const DEFAULT_PATH = '/dashboard';
const NEXT_PARAM = 'next';
const GUEST_PATHS = ['/login', '/signup'];

/**
 * Only same-origin app paths may be returned to. `//host` and `/\host` are protocol-relative
 * URLs the browser would treat as another site (open redirect), and guest pages would loop.
 */
function isSafePath(path: string | null): path is string {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) return false;
  const pathname = path.split(/[?#]/)[0] ?? '';
  return !GUEST_PATHS.includes(pathname);
}

/** `/login?next=%2Fproducts%3Fpage%3D2` for a page the person was sent away from. */
export function loginPathFor(pathname: string, search = ''): string {
  const target = `${pathname}${search}`;
  if (!isSafePath(target)) return '/login';
  return `/login?${new URLSearchParams({ [NEXT_PARAM]: target }).toString()}`;
}

/** Where RequireAuth (or an expired session) sent the person from, so Login can take them back. */
export function useReturnPath(): string {
  const [params] = useSearchParams();
  const next = params.get(NEXT_PARAM);
  return isSafePath(next) ? next : DEFAULT_PATH;
}
