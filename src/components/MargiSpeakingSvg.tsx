"use client";

export type MargiPose =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "encouragement"
  | "celebration";

interface MargiSpeakingSvgProps {
  pose: MargiPose;
  isPlaying: boolean;
  caption: string;
  className?: string;
}

/**
 * Reusable layered SVG for Margi with consistent silhouette, paws, eyes,
 * folded right ear, green pencil, and mouth that animates only during playback.
 */
export function MargiSpeakingSvg({
  pose,
  isPlaying,
  caption,
  className = "h-auto w-36",
}: MargiSpeakingSvgProps) {
  const mouthOpen = isPlaying && pose === "speaking";
  const headTilt =
    pose === "thinking"
      ? "rotate(-4 100 60)"
      : pose === "listening"
        ? "rotate(3 100 60)"
        : undefined;

  return (
    <svg
      viewBox="0 0 200 150"
      fill="none"
      role="img"
      aria-label={caption}
      className={className}
    >
      {/* Tail */}
      <path
        d={
          pose === "celebration"
            ? "M145 124C172 118 186 92 178 68"
            : "M145 126C168 124 182 112 184 96"
        }
        stroke="var(--pencil-line)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      {/* Body */}
      <path
        d="M54 134C54 98 74 82 100 82C126 82 146 98 146 134H54Z"
        fill="#D9783B"
      />

      <g transform={headTilt}>
        {/* Left upright ear */}
        <path d="M68 54L62 22L86 40Z" fill="#D9783B" />
        <path d="M70 47L67 29L81 40Z" fill="#F2C8A9" />

        {/* Right folded ear */}
        <path d="M116 39L142 28L135 53Z" fill="#C4642B" />
        <path d="M123 40L138 33L132 47Z" fill="#E59866" />

        {/* Green pencil tucked behind ear */}
        <g transform="rotate(-22 78 36)">
          <rect
            x="52"
            y="31"
            width="42"
            height="5"
            rx="2"
            fill="var(--accent-forest)"
          />
          <polygon points="94,31 101,33.5 94,36" fill="#F4DFC0" />
          <polygon points="98.5,32.6 101,33.5 98.5,34.4" fill="#172B25" />
          <rect x="48" y="31" width="5" height="5" rx="1.5" fill="#F4B740" />
        </g>

        {/* Head */}
        <ellipse cx="100" cy="64" rx="34" ry="27" fill="#E08143" />

        {/* Forehead tabby mark */}
        <path
          d="M94 43L100 49L106 43M100 41V50"
          stroke="#B85B24"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Cream muzzle */}
        <ellipse cx="100" cy="72" rx="17" ry="11.5" fill="#FAF4E6" />
        {/* Nose */}
        <path d="M96.5 67.5H103.5L100 71.5Z" fill="#C85B52" />

        {/* Eyes */}
        {pose === "celebration" ? (
          <>
            <path
              d="M81 60C83 56.5 87 56.5 89 60"
              stroke="#172B25"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M111 60C113 56.5 117 56.5 119 60"
              stroke="#172B25"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <circle
              cx="85"
              cy={pose === "thinking" ? 57.5 : 59.5}
              r="3.4"
              fill="#172B25"
            />
            <circle cx="86.1" cy="58.3" r="1.1" fill="#FFFFFF" />
            <circle
              cx="115"
              cy={pose === "thinking" ? 57.5 : 59.5}
              r="3.4"
              fill="#172B25"
            />
            <circle cx="116.1" cy="58.3" r="1.1" fill="#FFFFFF" />
          </>
        )}

        {/* Mouth — animates only while audio/speech is actively playing */}
        {mouthOpen ? (
          <ellipse
            cx="100"
            cy="76.5"
            rx="4.8"
            ry="3.6"
            fill="#8D3B32"
            className="margie-mouth-talk"
          />
        ) : (
          <path
            d="M94 74.5C96 76.5 98.5 76 100 73.8C101.5 76 104 76.5 106 74.5"
            stroke="#172B25"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}
      </g>

      {/* Paws */}
      <ellipse
        cx="75"
        cy="132"
        rx="11"
        ry="7"
        fill="#FAF4E6"
        stroke="#D9783B"
        strokeWidth="2"
      />
      <ellipse
        cx="125"
        cy="132"
        rx="11"
        ry="7"
        fill="#FAF4E6"
        stroke="#D9783B"
        strokeWidth="2"
      />
    </svg>
  );
}
