// Roast Arena design tokens — shared across Home, Clash, Leaderboard,
// Matchmaking and Winner so the palette/type system stays in one place
// instead of being repeated as raw oklch(...) strings in every component.

import type { CSSProperties } from "react";

export const RA_COLORS = {
  bg: "oklch(0.15 0.025 290)",
  bgDark: "oklch(0.09 0.015 290)",
  bgCard: "oklch(0.2 0.03 290)",
  bgCardAlt: "oklch(0.22 0.03 290)",
  bgChip: "oklch(0.3 0.03 290)",

  cream: "oklch(0.97 0.015 90)",
  creamDim: "oklch(0.78 0.02 90)",
  creamFaint: "oklch(0.65 0.02 90)",
  creamFainter: "oklch(0.55 0.02 90)",

  lime: "oklch(0.78 0.2 130)",
  pink: "oklch(0.72 0.23 350)",
  purple: "oklch(0.68 0.24 290)",
} as const;

// oklch(...) doesn't support the CSS Color 4 alpha slash unless it's written
// inside the function call — this appends it correctly, e.g.
// withAlpha(RA_COLORS.pink, 0.35) -> "oklch(0.72 0.23 350 / 0.35)"
export function withAlpha(oklchColor: string, alpha: number): string {
  return oklchColor.replace(/\)$/, ` / ${alpha})`);
}

export const RA_FONTS = {
  display: "'Bungee', sans-serif",
  body: "'Space Grotesk', sans-serif",
  mono: "'Space Mono', monospace",
} as const;

// Shared halftone/dot-grid background layer used on every Roast Arena page.
export const RA_DOT_BG: CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  opacity: 0.6,
  backgroundImage: `radial-gradient(oklch(1 0 0 / 0.05) 1.6px, transparent 1.6px)`,
  backgroundSize: "14px 14px",
};
