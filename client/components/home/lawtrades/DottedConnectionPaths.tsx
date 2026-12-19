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
        @keyframes ltPathDraw {
          from { stroke-dashoffset: 520; opacity: 0; }
          to { stroke-dashoffset: 0; opacity: 1; }
        }
        @keyframes ltNodePop {
          from { transform: scale(0); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .lt-dotted-path {
          stroke-dasharray: 4 6;
          animation: ltPathDraw 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .lt-anchor-node {
          transform-box: fill-box;
          transform-origin: center;
          animation: ltNodePop 0.35s cubic-bezier(0.22, 1, 0.36, 1) backwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .lt-dotted-path,
          .lt-anchor-node {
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
        style={{ animationDelay: '0.18s' }}
      />
      {/* Lower curve connecting Portrait 1 & Portrait 2 */}
      <path
        d="M 110 420 C 170 520, 410 535, 515 430"
        stroke="#414141"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="lt-dotted-path"
        style={{ animationDelay: '0.3s' }}
      />
      {/* Right arc connecting cards */}
      <path
        d="M 475 110 C 565 185, 565 300, 495 365"
        stroke="#438E91"
        strokeOpacity="0.55"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="lt-dotted-path"
        style={{ animationDelay: '0.42s' }}
      />

      {/* Anchor nodes */}
      <circle cx="48" cy="160" r="4" fill="#080808" className="lt-anchor-node" style={{ animationDelay: '0.28s' }} />
      <circle cx="370" cy="72" r="4" fill="#438E91" className="lt-anchor-node" style={{ animationDelay: '0.44s' }} />
      <circle cx="110" cy="420" r="4" fill="#438E91" className="lt-anchor-node" style={{ animationDelay: '0.52s' }} />
      <circle cx="515" cy="430" r="4" fill="#080808" className="lt-anchor-node" style={{ animationDelay: '0.62s' }} />
      <circle cx="475" cy="110" r="3.5" fill="#080808" className="lt-anchor-node" style={{ animationDelay: '0.7s' }} />
    </svg>
  );
}
