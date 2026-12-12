import type { SVGProps } from "react";

/**
 * Original Margam path-and-cat brand mark.
 */
export function MargamMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      {/* Notebook page outline */}
      <rect
        x="3"
        y="3"
        width="30"
        height="30"
        rx="8"
        fill="var(--bg-surface)"
        stroke="var(--border-strong)"
        strokeWidth="1.5"
      />
      {/* Hand-drawn green path leading into cat silhouette */}
      <path
        d="M8 26C12 26 13.5 21 17 20.5C20 20 21.5 23 24.5 22.5"
        stroke="var(--pencil-line)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Cat head with one folded ear */}
      <path
        d="M13 17.5V11L16.2 13.8C17.1 13.5 18.2 13.5 19.2 13.8L22.5 11.8L23 17.5C23 20.3 20.8 22 18 22C15.2 22 13 20.3 13 17.5Z"
        fill="#D9783B"
      />
      {/* Cream muzzle */}
      <ellipse cx="18" cy="19.3" rx="2.7" ry="1.8" fill="#FAF4E6" />
      <circle cx="16.5" cy="17.3" r="0.8" fill="#172B25" />
      <circle cx="19.5" cy="17.3" r="0.8" fill="#172B25" />
    </svg>
  );
}

interface MargiHeroCatProps {
  tailActive: boolean;
  caption: string;
}

/**
 * Original ginger cat Margi with cream muzzle, one folded ear,
 * green pencil tucked behind ear, leaning over the notebook exercise.
 */
export function MargiHeroCat({ tailActive, caption }: MargiHeroCatProps) {
  return (
    <svg
      viewBox="0 0 240 132"
      fill="none"
      role="img"
      aria-label={caption}
      className="h-auto w-[210px] sm:w-[235px]"
    >
      {/* Continuous green pencil tail that flicks once on interaction */}
      <g className={tailActive ? "margi-tail-active" : undefined}>
        <path
          d="M174 106C198 106 218 96 226 78C231 66 222 56 212 61"
          stroke="var(--pencil-line)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </g>

      {/* Cat body & shoulders leaning onto notebook */}
      <path
        d="M66 116C66 84 90 66 122 66C154 66 176 84 176 116H66Z"
        fill="#D9783B"
      />
      {/* Ginger stripe accents */}
      <path
        d="M110 71C114 78 118 82 122 82C126 82 130 78 134 71"
        stroke="#B85B24"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Left upright ear */}
      <path d="M84 44L78 16L102 31Z" fill="#D9783B" />
      <path d="M86 38L83 23L97 32Z" fill="#F2C8A9" />

      {/* Right folded ear */}
      <path d="M138 30L164 20L156 44Z" fill="#C4642B" />
      <path d="M146 31L162 24L154 38Z" fill="#E59866" />

      {/* Green pencil tucked behind the upright ear */}
      <g transform="rotate(-24 94 28)">
        <rect
          x="64"
          y="23"
          width="46"
          height="5.5"
          rx="2.2"
          fill="var(--accent-forest)"
        />
        <polygon points="110,23 118,25.75 110,28.5" fill="#F4DFC0" />
        <polygon points="115,24.8 118,25.75 115,26.7" fill="#172B25" />
        <rect x="60" y="23" width="5" height="5.5" rx="1.5" fill="#F4B740" />
      </g>

      {/* Cat head */}
      <ellipse cx="121" cy="52" rx="34" ry="27" fill="#E08143" />

      {/* Forehead tabby mark */}
      <path
        d="M115 31L121 37L127 31M121 29V38"
        stroke="#B85B24"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Cream muzzle */}
      <ellipse cx="121" cy="60" rx="17" ry="11.5" fill="#FAF4E6" />
      {/* Nose */}
      <path d="M117.5 55.5H124.5L121 59.5Z" fill="#C85B52" />
      {/* Calm smile */}
      <path
        d="M115 62.5C117 64.5 119.5 64 121 61.8C122.5 64 125 64.5 127 62.5"
        stroke="#172B25"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Eyes */}
      <circle cx="106" cy="48.5" r="3.4" fill="#172B25" />
      <circle cx="107.1" cy="47.3" r="1.1" fill="#FFFFFF" />
      <circle cx="136" cy="48.5" r="3.4" fill="#172B25" />
      <circle cx="137.1" cy="47.3" r="1.1" fill="#FFFFFF" />

      {/* Whiskers */}
      <path
        d="M96 57L78 54M96 62L79 64M146 57L164 54M146 62L163 64"
        stroke="#172B25"
        strokeOpacity="0.45"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Paws resting on notebook edge */}
      <ellipse
        cx="93"
        cy="115"
        rx="12"
        ry="7.5"
        fill="#FAF4E6"
        stroke="#D9783B"
        strokeWidth="2"
      />
      <ellipse
        cx="149"
        cy="115"
        rx="12"
        ry="7.5"
        fill="#FAF4E6"
        stroke="#D9783B"
        strokeWidth="2"
      />
    </svg>
  );
}

/**
 * Margi asleep on a stack of study books for the closing section.
 */
export function MargiSleepingCat({ alt }: { alt: string }) {
  return (
    <svg
      viewBox="0 0 240 140"
      fill="none"
      role="img"
      aria-label={alt}
      className="h-auto w-[210px]"
    >
      {/* Bottom book */}
      <rect
        x="24"
        y="102"
        width="192"
        height="24"
        rx="5"
        fill="var(--accent-forest)"
      />
      <rect x="34" y="106" width="166" height="16" rx="2" fill="#FAF4E6" />
      {/* Middle book */}
      <rect
        x="38"
        y="80"
        width="164"
        height="22"
        rx="5"
        fill="#F4B740"
      />
      <rect x="46" y="84" width="144" height="14" rx="2" fill="#FFFDF7" />
      {/* Sleeping ginger cat curled on top */}
      <ellipse cx="122" cy="64" rx="46" ry="20" fill="#E08143" />
      {/* Curled tail */}
      <path
        d="M164 68C180 68 186 78 176 82C165 86 146 82 138 80"
        stroke="var(--pencil-line)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Head resting on paws */}
      <circle cx="96" cy="61" r="18" fill="#E08143" />
      <path d="M84 48L80 35L94 43Z" fill="#D9783B" />
      <path d="M104 44L116 39L112 52Z" fill="#C4642B" />
      {/* Cream muzzle */}
      <ellipse cx="94" cy="67" rx="10" ry="6.5" fill="#FAF4E6" />
      {/* Closed peaceful eyes */}
      <path
        d="M84 59C86 61.5 89 61.5 91 59M99 59C101 61.5 104 61.5 106 59"
        stroke="#172B25"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Front paw */}
      <ellipse cx="82" cy="77" rx="9" ry="5" fill="#FAF4E6" />
    </svg>
  );
}
