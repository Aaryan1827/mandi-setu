/**
 * Decorative, zero-JS inline botanical & agricultural engraving sketch SVG backdrop.
 * Flat white 1.25px strokes at 14% opacity, anchored to the bottom edge,
 * with a dark-green left-to-right gradient overlay so header text stays crisp.
 */
export function HeaderSketchBg() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 1440 200"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-full w-full text-surface opacity-[0.14]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Horizon & rolling farm field furrows */}
        <path d="M0 146c220-26 440-18 680 8s480 14 760-14" />
        <path d="M0 162c260-20 500-8 740 12s440 10 700-16" />
        <path d="M0 178c280-14 540-2 800 12s400 8 640-10" />
        <path d="M110 192c210-10 420-4 640 6" />
        <path d="M840 190c180-12 360-10 560 4" />

        {/* Farmer working in the field (right-center) */}
        <g>
          <circle cx="885" cy="96" r="6" />
          <path d="M871 95c9-5 19-5 28 0" />
          <path d="M885 102l-4 26m4-20l14 8m-14-6l-12 10m9 8l-9 20m11-20l8 20" />
          {/* Hoe / tool */}
          <path d="M902 104l-14 42m-3-42l9-3" />
        </g>

        {/* Tractor along bottom edge */}
        <g>
          <rect x="985" y="122" width="40" height="20" rx="2" />
          <path d="M1006 122v-15h19v15M989 122v-10m-4 0h8" />
          <circle cx="993" cy="147" r="8" />
          <circle cx="993" cy="147" r="3" />
          <circle cx="1024" cy="143" r="12" />
          <circle cx="1024" cy="143" r="5" />
          {/* Furrow trail behind tractor */}
          <path d="M956 156h26m-32 5h22" />
        </g>

        {/* Onion with root wisps & shoots */}
        <g>
          <path d="M165 180c-12 0-16-14-8-24 4-6 8-13 8-19 0 6 4 13 8 19 8 10 4 24-8 24z" />
          <path d="M165 137l-4-11m4 11l3-13m-3 13l6-10" />
          <path d="M161 180l-3 7m4-7v8m4-8l3 7" />
        </g>

        {/* Tomato with vine stem */}
        <g>
          <circle cx="290" cy="172" r="13" />
          <path d="M284 159l6 4 6-4m-6-5v5m-3 2l3 2 3-2" />
        </g>

        {/* Wheat stalks with delicate grains & awns */}
        <g>
          <path d="M410 192c2-24 6-44 12-62" />
          <path d="M416 164l-6-7m8 0l-6-7m8 0l-6-7m4 19l7-6m-5-1l7-6m-5-1l7-6" />
          <path d="M432 192c1-20 4-36 9-52" />
          <path d="M436 168l-5-6m6 0l-5-6m5 11l6-5m-4-1l6-5" />
        </g>

        {/* Corn cob with husk leaves */}
        <g>
          <path d="M545 144c6 0 10 14 8 30-2 6-14 6-16 0-2-16 2-30 8-30z" />
          <path d="M539 156h12m-13 7h14m-13 7h12" />
          <path d="M537 166c-7 4-9 12-4 18m20-18c7 4 9 12 4 18" />
        </g>

        {/* Leafy greens */}
        <g>
          <path d="M675 186c-8-14-4-28 6-34 4 10 2 22-6 34z" />
          <path d="M675 186c8-12 16-22 12-34-10 4-16 18-12 34z" />
          <path d="M675 186c-12-8-22-10-26-2 6 8 16 10 26 2z" />
        </g>

        {/* Cotton boll */}
        <g>
          <path d="M792 170c-8 0-12-8-6-13 2-6 10-6 12 0 6 5 2 13-6 13z" />
          <path d="M786 170l6 8 6-8m-6 8v10" />
        </g>

        {/* Second cluster on far right for wide desktop framing */}
        <g>
          <path d="M1155 182c-9-14-4-28 6-34 4 10 2 22-6 34z" />
          <path d="M1155 182c9-12 16-22 12-34-10 4-16 18-12 34z" />
          <path d="M1265 184c2-22 5-40 10-56" />
          <path d="M1270 158l-5-6m6 0l-5-6m4 12l6-5m-4-1l6-5" />
          <circle cx="1360" cy="174" r="12" />
          <path d="M1355 162l5 3 5-3m-5-4v4" />
        </g>
      </svg>

      {/* Left-to-right dark-green gradient behind logo/text area for crisp AA readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-header via-header/75 to-transparent" />
    </div>
  );
}
