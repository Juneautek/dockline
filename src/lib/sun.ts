// Sunrise, sunset and the moon, worked out on the device from date and position. Nothing is fetched.
// The sun follows the standard "sunrise equation" (good to a minute or two). The moon uses the mean lunar month, so its phase is
// good to about half a day: enough for "fishing under a full moon", not for an almanac.

const RAD = Math.PI / 180;
const J2000 = 2451545.0;
const toJulian = (ms: number) => ms / 86400_000 + 2440587.5;
const fromJulian = (j: number) => new Date((j - 2440587.5) * 86400_000);

export interface SunTimes {
  polar: 'day' | 'night' | null;
  firstLight: Date | null;   // civil twilight begins
  sunrise: Date | null;
  solarNoon: Date;
  sunset: Date | null;
  lastLight: Date | null;    // civil twilight ends
  dayLengthHours: number | null;
}

// `localDate` is the calendar day wanted, as year, month (1-12) and day at the place in question.
export function sunTimes(localDate: { year: number; month: number; day: number }, lat: number, lon: number): SunTimes {
  const noon = Date.UTC(localDate.year, localDate.month - 1, localDate.day, 12);
  const n = Math.ceil(toJulian(noon) - J2000 + 0.0008);
  const jStar = n - lon / 360;
  const M = (357.5291 + 0.98560028 * jStar) % 360;
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const lambda = (M + C + 180 + 102.9372) % 360;
  const transit = J2000 + jStar + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lambda * RAD);
  const sinDec = Math.sin(lambda * RAD) * Math.sin(23.4397 * RAD);
  const cosDec = Math.sqrt(1 - sinDec * sinDec);
  const hourAngle = (altitudeDeg: number) => {
    const c = (Math.sin(altitudeDeg * RAD) - Math.sin(lat * RAD) * sinDec) / (Math.cos(lat * RAD) * cosDec);
    return c < -1 || c > 1 ? null : Math.acos(c) / RAD;
  };
  const sun = hourAngle(-0.833);
  const civil = hourAngle(-6);
  const at = (j: number) => fromJulian(j);
  const polar = sun === null ? ((Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sinDec) / (Math.cos(lat * RAD) * cosDec) < -1 ? 'day' : 'night') : null;
  return {
    polar,
    firstLight: civil === null ? null : at(transit - civil / 360),
    sunrise: sun === null ? null : at(transit - sun / 360),
    solarNoon: at(transit),
    sunset: sun === null ? null : at(transit + sun / 360),
    lastLight: civil === null ? null : at(transit + civil / 360),
    dayLengthHours: sun === null ? (polar === 'day' ? 24 : 0) : (2 * sun) / 15,
  };
}

const SYNODIC = 29.530588853;
const NEW_MOON_JD = 2451550.1; // 6 January 2000, 18:14 UTC

export interface MoonInfo { ageDays: number; illumination: number; phase: string; nextFull: Date; nextNew: Date }

export function moon(at: Date): MoonInfo {
  const jd = toJulian(at.getTime());
  const age = (((jd - NEW_MOON_JD) % SYNODIC) + SYNODIC) % SYNODIC;
  const illumination = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
  const f = age / SYNODIC;
  const phase = f < 0.03 || f > 0.97 ? 'New moon' : f < 0.22 ? 'Waxing crescent' : f < 0.28 ? 'First quarter' : f < 0.47 ? 'Waxing gibbous'
    : f < 0.53 ? 'Full moon' : f < 0.72 ? 'Waning gibbous' : f < 0.78 ? 'Last quarter' : 'Waning crescent';
  const until = (target: number) => ((target - age + SYNODIC) % SYNODIC) || SYNODIC;
  return { ageDays: age, illumination, phase, nextFull: new Date(at.getTime() + until(SYNODIC / 2) * 86400_000), nextNew: new Date(at.getTime() + until(0) * 86400_000) };
}

// The calendar day at a place, from an instant and an IANA time zone.
export function localDay(at: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}
