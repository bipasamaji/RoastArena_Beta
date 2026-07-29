import { RA_COLORS, RA_FONTS } from "../../app/theme";

interface RoastLogoProps {
  size?: number;
  showWordmark?: boolean;
  wordmarkSize?: number;
}

// The skull-in-a-ring mark used in the header of every Roast Arena page.
export function RoastLogo({ size = 44, showWordmark = true, wordmarkSize = 19 }: RoastLogoProps) {
  const iconSize = Math.round(size * 0.55);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: RA_COLORS.pink,
          border: `3px solid ${RA_COLORS.cream}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: "rotate(-8deg)",
          boxShadow: `3px 3px 0 ${RA_COLORS.lime}`,
          flexShrink: 0,
        }}
      >
        <svg width={iconSize} height={iconSize} viewBox="0 0 26 26" fill="none">
          <circle cx="13" cy="10.5" r="4.6" fill={RA_COLORS.cream} />
          <circle cx="11.1" cy="9.8" r="1" fill={RA_COLORS.bg} />
          <circle cx="14.9" cy="9.8" r="1" fill={RA_COLORS.bg} />
          <rect x="11.6" y="12.5" width="0.9" height="1.6" fill={RA_COLORS.bg} />
          <rect x="13.5" y="12.5" width="0.9" height="1.6" fill={RA_COLORS.bg} />
          <g stroke={RA_COLORS.cream} strokeWidth="1.8" strokeLinecap="round">
            <line x1="3" y1="21" x2="12.2" y2="15.5" />
            <line x1="9.6" y1="16.9" x2="12.2" y2="15.5" />
            <line x1="10.5" y1="18.6" x2="12.2" y2="15.5" />
            <line x1="23" y1="21" x2="13.8" y2="15.5" />
            <line x1="16.4" y1="16.9" x2="13.8" y2="15.5" />
            <line x1="15.5" y1="18.6" x2="13.8" y2="15.5" />
          </g>
        </svg>
      </div>
      {showWordmark && (
        <div
          style={{
            fontFamily: RA_FONTS.display,
            fontSize: wordmarkSize,
            letterSpacing: "0.5px",
            lineHeight: 1,
            color: RA_COLORS.cream,
            whiteSpace: "nowrap",
          }}
        >
          ROAST<span style={{ color: RA_COLORS.pink }}>ARENA</span>
        </div>
      )}
    </div>
  );
}
