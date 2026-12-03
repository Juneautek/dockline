// NOAA's United States Coast Pilot: free, official sailing directions for US waters. The links go to NOAA's own copy,
// which NOAA refreshes every week, so what you download is always the current edition. Dockline does not keep copies
// (an old copy of a navigation book is worse than none). Volume titles and file addresses were read from NOAA's files
// on 2026-10-28; `npm run check:data` re-checks that the links still answer.

export interface CoastPilot {
  volume: number;
  title: string;
  url: string;
  megabytes: number; // rounded, from the file size on 2026-10-28; it changes a little each week
}

const file = (n: number) => `https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp${n}/CPB${n}_WEB.pdf`;

export const COAST_PILOT_INDEX = 'https://nauticalcharts.noaa.gov/publications/coast-pilot/index.html';

export const coastPilots: CoastPilot[] = [
  { volume: 8, title: 'Alaska: Dixon Entrance to Cape Spencer', url: file(8), megabytes: 8 },
  { volume: 9, title: 'Alaska: Cape Spencer to Beaufort Sea', url: file(9), megabytes: 10 },
  { volume: 10, title: 'Oregon, Washington, Hawaii and Pacific Islands', url: file(10), megabytes: 6 },
  { volume: 7, title: 'Pacific Coast: California', url: file(7), megabytes: 5 },
  { volume: 1, title: 'Atlantic Coast: Eastport, Maine to Cape Cod, Massachusetts', url: file(1), megabytes: 7 },
  { volume: 2, title: 'Atlantic Coast: Cape Cod, Massachusetts to Sandy Hook, New Jersey', url: file(2), megabytes: 8 },
  { volume: 3, title: 'Atlantic Coast: Sandy Hook, New Jersey to Cape Henry, Virginia', url: file(3), megabytes: 7 },
  { volume: 4, title: 'Atlantic Coast: Cape Henry, Virginia to Key West, Florida', url: file(4), megabytes: 7 },
  { volume: 5, title: 'Gulf Coast, Puerto Rico and Virgin Islands', url: file(5), megabytes: 8 },
  { volume: 6, title: 'Great Lakes, connecting waters, and the St. Lawrence River', url: file(6), megabytes: 8 },
];
