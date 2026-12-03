import { harbors } from '../src/data';
import type { Harbor } from '../src/data';

// What a harbor can list. The first four match the Services card's built-in lists, so a community note sits in the same row.
export const FACILITY_KINDS = [
  { id: 'fuel', label: 'Fuel' },
  { id: 'ice', label: 'Ice' },
  { id: 'repair', label: 'Repair' },
  { id: 'haulOut', label: 'Haul-out' },
  { id: 'showers', label: 'Showers' },
  { id: 'moorage', label: 'Moorage' },
  { id: 'water', label: 'Water' },
  { id: 'other', label: 'Other' },
] as const;
export type FacilityKind = typeof FACILITY_KINDS[number]['id'];
export const FACILITY_KIND_IDS = FACILITY_KINDS.map((k) => k.id) as readonly FacilityKind[];

export const MAX_PENDING_PER_USER = 10;

// Keys name the thing being confirmed: s:<kind>:<text> for a built-in listing, c:<id> for a community entry.
export const staticKey = (kind: string, text: string) => `s:${kind}:${text}`;
export const communityKey = (id: string) => `c:${id}`;

export function builtInItems(harbor: Harbor | undefined, kind: string): string[] {
  const list = (harbor?.facilities as Record<string, string[] | undefined> | undefined)?.[kind];
  return Array.isArray(list) ? list : [];
}

export const findHarbor = (id: string) => harbors.find((h) => h.id === id);

// Descriptions are words only. Links in a note about a harbor are an easy way to spam a site.
export const hasLink = (text: string) => /https?:|www\.|\.(com|net|org|io|biz|ru)\b/i.test(text);
