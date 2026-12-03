import { useEffect, useState } from 'react';
import { api } from './api';

export interface Operator { name: string; email: string; location: string | null }
export interface SiteInfo { operator: Operator | null }

// Who runs this copy of Dockline, from the server's settings. Fetched once per page load and shared.
let cached: Promise<SiteInfo> | null = null;
const load = () => (cached ??= api.get<SiteInfo>('/api/site').catch((e) => { cached = null; throw e; }));

// undefined while loading (or if the server could not be reached), then the answer.
export function useSiteInfo(): SiteInfo | undefined {
  const [info, setInfo] = useState<SiteInfo>();
  useEffect(() => {
    let live = true;
    load().then((d) => { if (live) setInfo(d); }).catch(() => {});
    return () => { live = false; };
  }, []);
  return info;
}
