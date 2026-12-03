import L from 'leaflet';

// A small maritime beacon in place of Leaflet's stock pin: a filled core with a soft ring, drawn in CSS (see .harbor-pin).
const beacon = (className: string, size: number) =>
  L.divIcon({
    className,
    html: '<span></span>',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });

export const harborIcon = beacon('harbor-pin', 22);
export const harborIconSelected = beacon('harbor-pin harbor-pin-selected', 30);
export const harborIconHome = beacon('harbor-pin harbor-pin-home', 26);

// A harbor with open jobs wears a small count, so the hiring ports stand out on the map.
const withJobs = new Map<string, L.DivIcon>();
export function harborIconWithJobs(count: number, state: 'normal' | 'selected' | 'home') {
  const key = `${state}:${count}`;
  let icon = withJobs.get(key);
  if (!icon) {
    const size = state === 'selected' ? 30 : state === 'home' ? 26 : 22;
    icon = L.divIcon({
      className: `harbor-pin harbor-pin-jobs${state === 'selected' ? ' harbor-pin-selected' : state === 'home' ? ' harbor-pin-home' : ''}`,
      html: `<span></span><b aria-label="${count} open ${count === 1 ? 'job' : 'jobs'}">${count > 9 ? '9+' : count}</b>`,
      iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2],
    });
    withJobs.set(key, icon);
  }
  return icon;
}
