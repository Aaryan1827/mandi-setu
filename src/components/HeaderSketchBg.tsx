/**
 * Decorative, zero-JS inline line-art SVG header backdrop.
 * Depicts sun/horizon, rolling fields with furrows, tractor, farmer, and Maharashtra crops
 * (onion, tomato, corn, cotton boll, soybean pods, brinjal, cauliflower).
 */
export function HeaderSketchBg() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 1200 180"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full text-surface opacity-15 md:opacity-20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Soft sun & horizon arc */}
        <path d="M980 95a55 55 0 0 1 110 0" />
        <path d="M1035 22v10M965 55l8 6M1105 55l-8 6M995 30l5 9M1075 30l-5 9" />

        {/* Rolling fields & furrow lines */}
        <path d="M0 128c190-24 380-16 580 6s400 14 620-12" />
        <path d="M0 148c230-16 440-4 640 12s380 8 560-14" />
        <path d="M60 166c180-12 360-2 540 10" className="hidden md:inline" />

        {/* Farmer silhouette (right-center) */}
        <g className="hidden md:inline">
          <circle cx="760" cy="84" r="7" />
          <path d="M744 82c10-6 22-6 32 0" />
          <path d="M760 91v24m-10-16l10 6 12-4m-12 14l-7 16m7-16l8 16" />
        </g>

        {/* Small tractor (desktop panorama) */}
        <g className="hidden md:inline">
          <rect x="855" y="96" width="34" height="18" rx="3" />
          <path d="M874 96v-12h16v12M858 96v-8" />
          <circle cx="862" cy="118" r="7" />
          <circle cx="888" cy="115" r="11" />
        </g>

        {/* Scattered bottom-edge crops: Onion, Tomato, Corn, Cotton boll, Soybean, Brinjal, Cauliflower */}
        {/* Onion */}
        <path d="M120 156c-12 0-16-14-8-24 4-5 8-12 8-16 0 4 4 11 8 16 8 10 4 24-8 24z" />
        <path d="M120 116l-3-8m3 8l4-7" />

        {/* Tomato */}
        <circle cx="240" cy="148" r="12" />
        <path d="M235 136l5 3 5-3m-5-3v4" />

        {/* Corn */}
        <path d="M360 124c6 0 10 14 8 28-2 6-14 6-16 0-2-14 2-28 8-28z" />
        <path d="M352 144c-6 4-8 10-4 14m20-14c6 4 8 10 4 14" />

        {/* Cotton boll (desktop + mobile) */}
        <path d="M510 146c-8 0-12-8-6-13 2-6 10-6 12 0 6 5 2 13-6 13z" />
        <path d="M504 146l6 7 6-7" />

        {/* Soybean pods (desktop) */}
        <g className="hidden md:inline">
          <path d="M645 142c10-8 24-8 32 0-8 8-22 8-32 0z" />
          <circle cx="655" cy="142" r="2.5" />
          <circle cx="667" cy="142" r="2.5" />
        </g>

        {/* Brinjal (desktop) */}
        <g className="hidden md:inline">
          <path d="M970 138c6 0 11 10 9 20-2 8-16 8-18 0-2-10 3-20 9-20z" />
          <path d="M966 138l4-6 4 6" />
        </g>

        {/* Cauliflower (desktop) */}
        <g className="hidden md:inline">
          <path d="M1105 152c-10 0-14-10-8-16 2-8 14-8 16 0 6 6 2 16-8 16z" />
          <path d="M1094 150c-4 4-2 8 4 8m18-8c4 4 2 8-4 8" />
        </g>
      </svg>

      {/* Left-to-right soft gradient overlay for AA text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-brand/75 via-brand/40 to-transparent" />
    </div>
  );
}
