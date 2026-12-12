"use client";

interface CursiveMargamLogoProps {
  strokeColor?: string;
  className?: string;
}

/**
 * Hand-drawn continuous cursive "Margam" stroke ("Margam" = the way/path)
 * ending with a gold medal (#F4B740) placed as the fullstop.
 * Respects prefers-reduced-motion via CSS.
 */
export function CursiveMargamLogo({
  strokeColor = "var(--accent-forest)",
  className = "h-auto w-[240px] sm:w-[300px]",
}: CursiveMargamLogoProps) {
  return (
    <div className="inline-flex flex-col items-start">
      <svg
        viewBox="0 0 370 84"
        fill="none"
        role="img"
        aria-label="Margam — the way"
        className={className}
      >
        {/* Crisp connected cursive "Margam" */}
        <path
          d="M16 62 C20 34, 24 16, 30 16 C35 16, 36 52, 42 52 C48 52, 53 16, 60 16 C65 16, 62 58, 70 58 C76 58, 82 40, 92 40 C99 40, 101 56, 93 58 C85 60, 80 50, 88 42 C95 36, 102 44, 104 56 C106 60, 114 40, 120 40 C125 40, 125 56, 132 56 C138 56, 144 40, 154 40 C162 40, 164 52, 156 56 C149 60, 143 50, 150 42 C157 36, 165 44, 163 62 C161 76, 144 78, 142 68 C140 58, 164 56, 178 44 C186 38, 194 42, 194 52 C194 58, 184 60, 179 54 C174 48, 183 38, 192 41 C198 43, 197 56, 205 56 C212 56, 218 40, 224 40 C230 40, 229 56, 235 56 C241 56, 247 40, 253 40 C259 40, 258 56, 265 56 C271 56, 277 40, 283 40 C289 40, 288 57, 298 57 C306 57, 314 54, 322 54"
          stroke={strokeColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="margam-cursive-stroke"
        />

        {/* Gold Medal placed as the fullstop at the end of Margam. */}
        <g className="margam-medal-dot">
          <path
            d="M336 33 L342 44 L348 33"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="342"
            cy="54"
            r="12"
            fill="var(--accent-marigold)"
            stroke="#B67E12"
            strokeWidth="1.8"
          />
          <circle
            cx="342"
            cy="54"
            r="8.2"
            fill="none"
            stroke="#FFF4D2"
            strokeWidth="1.2"
          />
          <path
            d="M342 48.5 L343.6 52 L347.3 52.5 L344.6 55 L345.3 58.6 L342 56.8 L338.7 58.6 L339.4 55 L336.7 52.5 L340.4 52 Z"
            fill="#0F172A"
          />
        </g>
      </svg>
    </div>
  );
}
