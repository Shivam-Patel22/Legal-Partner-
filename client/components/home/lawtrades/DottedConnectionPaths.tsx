'use client';

/**
 * Custom curved dotted SVG connecting paths with circular anchor nodes.
 * Positioned behind portraits and floating cards inside the hero composition.
 */
export function DottedConnectionPaths() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 560"
      fill="none"
      className="pointer-events-none absolute inset-0 w-full h-full z-0"
      preserveAspectRatio="xMidYMid meet"
    >
      <style>{`
        @keyframes ltDashFlow {
          from { stroke-dashoffset: 32; }
          to { stroke-dashoffset: 0; }
        }
        .lt-dotted-path {
          stroke-dasharray: 4 6;
          animation: ltDashFlow 2.6s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .lt-dotted-path {
            animation: none;
          }
        }
      `}</style>

      {/* Upper-left curve connecting Portrait 1 to upper-right card */}
      <path
        d="M 48 160 C 20 60, 210 18, 370 72"
        stroke="#414141"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="lt-dotted-path"
      />
      {/* Lower curve connecting Portrait 1 & Portrait 2 */}
      <path
        d="M 110 420 C 170 520, 410 535, 515 430"
        stroke="#414141"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="lt-dotted-path"
      />
      {/* Right arc connecting cards */}
      <path
        d="M 475 110 C 565 185, 565 300, 495 365"
        stroke="#438E91"
        strokeOpacity="0.55"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="lt-dotted-path"
      />

      {/* Anchor nodes */}
      <circle cx="48" cy="160" r="4" fill="#080808" />
      <circle cx="370" cy="72" r="4" fill="#438E91" />
      <circle cx="110" cy="420" r="4" fill="#438E91" />
      <circle cx="515" cy="430" r="4" fill="#080808" />
      <circle cx="475" cy="110" r="3.5" fill="#080808" />
    </svg>
  );
}
