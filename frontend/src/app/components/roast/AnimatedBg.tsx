export function AnimatedBg() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" style={{ background: "#0d0b0a" }}>
      {/* Subtle left fire glow */}
      <div
        style={{
          position: "absolute",
          left: "-10%",
          bottom: "-5%",
          width: "45%",
          height: "60%",
          background: "radial-gradient(ellipse at center, rgba(234,88,12,0.12) 0%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />
      {/* Subtle right fire glow */}
      <div
        style={{
          position: "absolute",
          right: "-10%",
          bottom: "-5%",
          width: "45%",
          height: "60%",
          background: "radial-gradient(ellipse at center, rgba(220,38,38,0.10) 0%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />
      {/* Top center vignette */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: "50%",
          transform: "translateX(-50%)",
          width: "60%",
          height: "30%",
          background: "radial-gradient(ellipse at top center, rgba(245,158,11,0.04) 0%, transparent 70%)",
          filter: "blur(30px)",
        }}
      />
      {/* Subtle grid overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)
          `,
          backgroundSize: "80px 80px",
        }}
      />
    </div>
  );
}
