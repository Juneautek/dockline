
export default function BathymetryBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none" aria-hidden="true">
      {/* Deep Ocean Gradient Base */}
      <div className="absolute inset-0 bg-radial-[at_50%_20%] from-[#04192f] via-[#020b17] to-[#01050a]" />

      {/* Bathymetric Contours SVG Overlay */}
      <svg
        className="absolute inset-0 w-full h-full object-cover opacity-70"
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="bathy-glow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
            <stop offset="50%" stopColor="#0ea5e9" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#0369a1" stopOpacity="0.15" />
          </linearGradient>

          <linearGradient id="bathy-deep" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#075985" stopOpacity="0.1" />
          </linearGradient>

          <pattern id="nautical-grid" width="160" height="160" patternUnits="userSpaceOnUse">
            <path d="M 160 0 L 0 0 0 160" fill="none" stroke="#0ea5e9" strokeWidth="0.5" strokeOpacity="0.05" />
            <circle cx="0" cy="0" r="1.5" fill="#38bdf8" fillOpacity="0.2" />
            <path d="M 80 75 L 80 85 M 75 80 L 85 80" fill="none" stroke="#0ea5e9" strokeWidth="0.5" strokeOpacity="0.08" />
          </pattern>
        </defs>

        {/* Faint Nautical Coordinate Grid */}
        <rect width="100%" height="100%" fill="url(#nautical-grid)" />

        {/* ============================================================ */}
        {/* SHELF CONTOURS (Upper Left to Lower Right Continental Slope) */}
        {/* ============================================================ */}
        
        {/* 10 Fathoms / 20m Contour */}
        <path
          d="M -100 80 C 200 60, 450 180, 700 120 C 950 60, 1200 240, 1500 180 C 1750 130, 1950 280, 2100 250"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.2"
          strokeOpacity="0.35"
        />

        {/* 20 Fathoms / 40m Contour */}
        <path
          d="M -100 140 C 220 120, 460 230, 720 180 C 980 130, 1220 300, 1520 240 C 1780 190, 1970 340, 2100 310"
          fill="none"
          stroke="#0ea5e9"
          strokeWidth="1"
          strokeOpacity="0.3"
        />

        {/* 50 Fathoms / 100m Contour (Shelf Break - dashed) */}
        <path
          d="M -100 210 C 240 180, 480 300, 740 240 C 1000 180, 1250 370, 1540 310 C 1800 260, 1990 410, 2100 380"
          fill="none"
          stroke="#0ea5e9"
          strokeWidth="1"
          strokeOpacity="0.35"
          strokeDasharray="12 6"
        />

        {/* 100 Fathoms / 200m Slope Line */}
        <path
          d="M -100 280 C 260 250, 500 370, 770 310 C 1030 250, 1280 440, 1570 380 C 1830 330, 2020 480, 2100 450"
          fill="none"
          stroke="#0284c7"
          strokeWidth="1.2"
          strokeOpacity="0.4"
        />

        {/* 200 Fathoms Slope Line */}
        <path
          d="M -100 350 C 280 320, 520 440, 800 380 C 1060 320, 1310 510, 1600 450 C 1860 400, 2040 550, 2100 520"
          fill="none"
          stroke="#0284c7"
          strokeWidth="0.8"
          strokeOpacity="0.28"
        />

        {/* 300 Fathoms Slope Line */}
        <path
          d="M -100 420 C 300 390, 540 510, 830 450 C 1090 390, 1340 580, 1630 520 C 1890 470, 2070 620, 2100 590"
          fill="none"
          stroke="#0369a1"
          strokeWidth="0.75"
          strokeOpacity="0.25"
        />

        {/* 500 Fathoms Deep Contour */}
        <path
          d="M -100 500 C 320 470, 570 590, 860 530 C 1130 470, 1380 660, 1670 600 C 1930 550, 2100 700, 2100 680"
          fill="none"
          stroke="#075985"
          strokeWidth="1.2"
          strokeOpacity="0.3"
        />

        {/* 750 Fathoms Deep Contour */}
        <path
          d="M -100 590 C 350 560, 610 680, 900 620 C 1170 560, 1430 750, 1720 690 C 1980 640, 2100 800, 2100 770"
          fill="none"
          stroke="#075985"
          strokeWidth="0.7"
          strokeOpacity="0.22"
        />

        {/* 1000 Fathoms Abyssal Line */}
        <path
          d="M -100 690 C 380 660, 650 780, 950 720 C 1220 660, 1480 850, 1780 790 C 2030 740, 2100 900, 2100 870"
          fill="none"
          stroke="#0c4a6e"
          strokeWidth="1.5"
          strokeOpacity="0.35"
        />

        {/* ============================================================ */}
        {/* SUBMARINE BANK / SEAMOUNT CONCENTRIC RINGS (Left Flank)     */}
        {/* ============================================================ */}
        <ellipse cx="280" cy="720" rx="220" ry="140" fill="none" stroke="#0284c7" strokeWidth="0.8" strokeOpacity="0.25" strokeDasharray="8 4" />
        <ellipse cx="270" cy="715" rx="170" ry="105" fill="none" stroke="#0ea5e9" strokeWidth="1" strokeOpacity="0.3" />
        <ellipse cx="260" cy="710" rx="120" ry="75" fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.35" />
        <ellipse cx="255" cy="708" rx="70" ry="45" fill="none" stroke="#7dd3fc" strokeWidth="1.5" strokeOpacity="0.45" />
        <ellipse cx="252" cy="706" rx="25" ry="16" fill="none" stroke="#bae6fd" strokeWidth="1.8" strokeOpacity="0.6" />
        <circle cx="252" cy="706" r="2" fill="#38bdf8" fillOpacity="0.8" />

        {/* ============================================================ */}
        {/* DEEP TRENCH / CANYON (Right Flank)                          */}
        {/* ============================================================ */}
        <path
          d="M 1400 -50 C 1350 200, 1480 400, 1380 650 C 1300 850, 1420 1000, 1370 1150"
          fill="none"
          stroke="#0284c7"
          strokeWidth="1.2"
          strokeOpacity="0.3"
        />
        <path
          d="M 1450 -50 C 1400 200, 1530 400, 1430 650 C 1350 850, 1470 1000, 1420 1150"
          fill="none"
          stroke="#0ea5e9"
          strokeWidth="0.8"
          strokeOpacity="0.25"
          strokeDasharray="6 4"
        />
        <path
          d="M 1500 -50 C 1450 200, 1580 400, 1480 650 C 1400 850, 1520 1000, 1470 1150"
          fill="none"
          stroke="#0369a1"
          strokeWidth="1"
          strokeOpacity="0.28"
        />
        <path
          d="M 1560 -50 C 1510 200, 1640 400, 1540 650 C 1460 850, 1580 1000, 1530 1150"
          fill="none"
          stroke="#075985"
          strokeWidth="1.4"
          strokeOpacity="0.32"
        />

        {/* ============================================================ */}
        {/* MID-OCEAN RIDGE UNDULATIONS (Bottom Center)                  */}
        {/* ============================================================ */}
        <path
          d="M 400 1100 Q 650 900, 900 980 T 1400 920 T 1900 1020"
          fill="none"
          stroke="#0ea5e9"
          strokeWidth="1"
          strokeOpacity="0.25"
        />
        <path
          d="M 450 1100 Q 700 940, 950 1020 T 1450 960 T 1950 1060"
          fill="none"
          stroke="#0284c7"
          strokeWidth="0.8"
          strokeOpacity="0.2"
          strokeDasharray="10 5"
        />

        {/* ============================================================ */}
        {/* DEPTH SOUNDING LABELS & NAUTICAL ANNOTATIONS (Fathoms / m)   */}
        {/* ============================================================ */}
        <g fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#38bdf8" fillOpacity="0.45" letterSpacing="0.1em">
          {/* Soundings */}
          <text x="180" y="70" transform="rotate(-6 180 70)">14 FM</text>
          <text x="490" y="195" transform="rotate(10 490 195)">28 FM</text>
          <text x="730" y="165" transform="rotate(-12 730 165)">45 FM</text>
          <text x="1050" y="150" transform="rotate(15 1050 150)">72 FM</text>
          <text x="1350" y="270" transform="rotate(-8 1350 270)">110 FM</text>
          <text x="1680" y="215" transform="rotate(12 1680 215)">185 FM</text>

          {/* Deeper Soundings */}
          <text x="320" y="340" fill="#0ea5e9" fillOpacity="0.4" transform="rotate(-8 320 340)">240 FM</text>
          <text x="820" y="360" fill="#0ea5e9" fillOpacity="0.4" transform="rotate(14 820 360)">380 FM</text>
          <text x="1220" y="470" fill="#0284c7" fillOpacity="0.4" transform="rotate(-6 1220 470)">520 FM</text>
          <text x="1750" y="430" fill="#0284c7" fillOpacity="0.4" transform="rotate(8 1750 430)">750 FM</text>

          {/* Trench & Bank Soundings */}
          <text x="258" y="700" fill="#7dd3fc" fillOpacity="0.75" fontSize="10">▲ 8 FM BANK</text>
          <text x="1410" y="550" fill="#0284c7" fillOpacity="0.4" transform="rotate(65 1410 550)">1,420 FM TRENCH</text>
          <text x="960" y="705" fill="#0369a1" fillOpacity="0.35" transform="rotate(-12 960 705)">1,180 FM</text>
          <text x="640" y="870" fill="#0369a1" fillOpacity="0.35">2,240 FM ABYSSAL</text>

          {/* Coordinates & Chart Headers */}
          <text x="60" y="40" fill="#38bdf8" fillOpacity="0.25" fontSize="9">NOAA BATHYMETRIC HYDROGRAPHIC SURVEY • CONTOURS IN FATHOMS</text>
          <text x="1720" y="40" fill="#38bdf8" fillOpacity="0.25" fontSize="9">58°22&apos;N 135°18&apos;W</text>
          <text x="60" y="1040" fill="#0ea5e9" fillOpacity="0.25" fontSize="9">DATUM: WGS84 • SOUNDINGS IN FATHOMS AT MLLW</text>
          <text x="1720" y="1040" fill="#0ea5e9" fillOpacity="0.25" fontSize="9">54°05&apos;N 166°30&apos;W</text>
        </g>

        {/* Nautical Chart Crosshair Marks */}
        <g stroke="#38bdf8" strokeWidth="0.8" strokeOpacity="0.35">
          {/* Top Right Navigation Fix */}
          <path d="M 1650 120 L 1670 120 M 1660 110 L 1660 130" />
          <circle cx="1660" cy="120" r="14" fill="none" stroke="#38bdf8" strokeWidth="0.5" strokeOpacity="0.25" strokeDasharray="3 3" />
          
          {/* Bottom Left Navigation Fix */}
          <path d="M 120 890 L 140 890 M 130 880 L 130 900" />
          <circle cx="130" cy="890" r="18" fill="none" stroke="#38bdf8" strokeWidth="0.5" strokeOpacity="0.2" strokeDasharray="4 4" />

          {/* Center Navigation Fix */}
          <path d="M 980 480 L 996 480 M 988 472 L 988 488" />
        </g>
      </svg>

      {/* Subtle Vignette Shading at Edges */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#020914]/40 via-transparent to-[#01050a]/70 pointer-events-none" />
    </div>
  );
}
