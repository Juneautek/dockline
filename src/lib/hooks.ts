import { useCallback, useEffect, useRef, useState } from 'react';

// Loads data from the server, and again every `intervalMs` while the tab is visible (this is what
// keeps the feed and unread counts fresh now that there are no live database listeners).
// `reload()` refetches immediately, e.g. after the user posts something.
export function usePolling<T>(load: () => Promise<T>, intervalMs: number | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load);
  loadRef.current = load;

  const reload = useCallback(async () => {
    try {
      setData(await loadRef.current());
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    reload();
    if (!intervalMs) return;
    const timer = setInterval(() => {
      if (!cancelled && document.visibilityState === 'visible') reload();
    }, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs, reload, ...deps]);

  return { data, error, loading, reload, setData };
}
