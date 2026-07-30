import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Eye, Flame, Loader2 } from "lucide-react";
import { useNavigate } from "react-router";
import { Header } from "../../components/layout/Header";
import { ROUTES } from "../../app/config";
import { getLiveBattles, type LiveBattle } from "../../services/api";
import { RA_COLORS, RA_FONTS, RA_DOT_BG, withAlpha } from "../../app/theme";

const ACCENTS = [RA_COLORS.pink, RA_COLORS.lime, RA_COLORS.purple];

/** Small deterministic hash so each battle card gets a stable (not random-per-render) accent/rotation. */
function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

/** Derive a pseudo heat score from spectator count (0-100) — an honest, if rough, real-data-derived metric. */
function heatFromSpectators(spectators: number): number {
  return Math.min(100, Math.round((spectators / 300) * 100));
}

function HeatBar({ value }: { value: number }) {
  return (
    <div className="w-full rounded-full overflow-hidden" style={{ height: 8, background: RA_COLORS.bg, border: `2px solid ${withAlpha(RA_COLORS.cream, 0.3)}` }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="h-full rounded-full"
        style={{ background: `linear-gradient(90deg, ${RA_COLORS.lime}, ${RA_COLORS.pink})` }}
      />
    </div>
  );
}

function FighterRow({ name, side }: { name: string; side: "left" | "right" }) {
  const color = side === "left" ? RA_COLORS.lime : RA_COLORS.pink;
  const fg = side === "left" ? RA_COLORS.bg : RA_COLORS.cream;
  return (
    <div className="flex items-center gap-3">
      <div
        className="flex items-center justify-center shrink-0"
        style={{
          width: 36, height: 36, borderRadius: "50%", background: color, color: fg,
          border: `3px solid ${RA_COLORS.cream}`, fontFamily: RA_FONTS.display, fontSize: 13,
        }}
      >
        {initial(name)}
      </div>
      <span className="truncate" style={{ fontWeight: 700, fontSize: 13.5, color: RA_COLORS.cream }}>{name}</span>
    </div>
  );
}

export default function LivePage() {
  const navigate = useNavigate();
  const [battles, setBattles] = useState<LiveBattle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => {
      getLiveBattles()
        .then((res) => setBattles(res.battles ?? []))
        .catch((e) => setError((e as Error).message))
        .finally(() => setLoading(false));
    };
    load();
    const interval = setInterval(load, 10_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen relative" style={{ background: RA_COLORS.bg, fontFamily: RA_FONTS.body, overflow: "hidden" }}>
      <div style={RA_DOT_BG} />
      <div style={{ position: "absolute", top: "-12%", right: "-8%", width: 520, height: 520, borderRadius: "50%", background: `radial-gradient(circle, ${withAlpha(RA_COLORS.pink, 0.25)}, transparent 70%)`, pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "-15%", left: "-10%", width: 600, height: 600, borderRadius: "50%", background: `radial-gradient(circle, ${withAlpha(RA_COLORS.purple, 0.22)}, transparent 70%)`, pointerEvents: "none" }} />

      <Header />

      <main className="relative pt-28 pb-16 px-6" style={{ zIndex: 2 }}>
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center gap-3 mb-2"
          >
            <span style={{ width: 14, height: 14, borderRadius: "50%", background: RA_COLORS.pink, display: "inline-block", animation: "live-blink-dot 1.3s infinite" }} />
            <h1 style={{ fontFamily: RA_FONTS.display, fontSize: "clamp(28px, 4vw, 42px)", color: RA_COLORS.cream, transform: "rotate(-1deg)" }}>
              LIVE BATTLES
            </h1>
          </motion.div>

          {loading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 animate-spin" style={{ color: RA_COLORS.pink }} />
            </div>
          ) : error ? (
            <div className="text-center py-12" style={{ color: RA_COLORS.creamFainter }}>
              <p>Could not load live battles.</p>
              <p className="text-xs mt-1" style={{ color: RA_COLORS.creamFaint }}>{error}</p>
            </div>
          ) : (
            <>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="text-center mb-10"
                style={{ color: RA_COLORS.creamFaint, fontSize: 15 }}
              >
                {battles.length > 0
                  ? `${battles.length} battle${battles.length !== 1 ? "s" : ""} cooking right now — click any to spectate`
                  : "No battles right now — start one!"}
              </motion.p>

              <div className="grid md:grid-cols-2 gap-6">
                {battles.map((battle, i) => {
                  const heat = heatFromSpectators(battle.spectators);
                  const accent = ACCENTS[hashId(battle.battle_id) % ACCENTS.length];
                  const rotation = ((hashId(battle.battle_id) % 5) - 2) * 0.6;
                  const name1 = battle.fighter1_alias || battle.fighter1;
                  const name2 = battle.fighter2_alias || battle.fighter2;

                  return (
                    <motion.div
                      key={battle.battle_id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0, rotate: rotation }}
                      transition={{ delay: i * 0.08 }}
                      whileHover={{ y: -6, rotate: 0, transition: { duration: 0.18 } }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => navigate(`${ROUTES.BATTLE}?battle_id=${battle.battle_id}&spectate=true`)}
                      className="cursor-pointer overflow-hidden"
                      style={{
                        borderRadius: 18, border: `4px solid ${RA_COLORS.cream}`,
                        background: RA_COLORS.bgCard, boxShadow: `7px 7px 0 ${withAlpha(accent, 0.7)}`,
                      }}
                    >
                      <div
                        className="flex items-center justify-between px-4 py-2.5"
                        style={{ background: RA_COLORS.bgDark, borderBottom: `3px solid ${withAlpha(RA_COLORS.cream, 0.3)}` }}
                      >
                        <div className="flex items-center gap-1.5" style={{ padding: "4px 10px", borderRadius: 999, background: withAlpha(RA_COLORS.pink, 0.2), border: `2px solid ${withAlpha(RA_COLORS.cream, 0.4)}` }}>
                          <span style={{ width: 6, height: 6, borderRadius: "50%", background: RA_COLORS.pink, display: "inline-block", animation: "live-blink-dot 1.1s infinite" }} />
                          <span style={{ fontFamily: RA_FONTS.display, fontSize: 10, color: RA_COLORS.cream }}>LIVE</span>
                        </div>
                        <div className="flex items-center gap-1.5" style={{ fontFamily: RA_FONTS.mono, fontSize: 12, fontWeight: 700, color: RA_COLORS.creamFaint }}>
                          <Eye size={13} /> {battle.spectators.toLocaleString()}
                        </div>
                      </div>

                      <div className="px-5 py-4 flex flex-col gap-3">
                        <FighterRow name={name1} side="left" />
                        <div className="text-center">
                          <span
                            className="inline-block"
                            style={{
                              width: 26, height: 26, lineHeight: "22px", borderRadius: "50%",
                              border: `2.5px solid ${RA_COLORS.cream}`, background: RA_COLORS.bg,
                              fontFamily: RA_FONTS.display, fontSize: 9, color: RA_COLORS.creamFainter, transform: "rotate(-6deg)",
                            }}
                          >
                            VS
                          </span>
                        </div>
                        <FighterRow name={name2} side="right" />

                        <div className="flex items-center justify-between mt-1">
                          <span style={{ color: RA_COLORS.creamFainter, fontSize: 11 }}>heat level</span>
                          <div className="flex items-center gap-1" style={{ color: RA_COLORS.lime, fontSize: 11, fontWeight: 700 }}>
                            <Flame size={12} /> {heat}%
                          </div>
                        </div>
                        <HeatBar value={heat} />

                        <div
                          className="text-center mt-1"
                          style={{
                            padding: 11, borderRadius: 10, border: `3px solid ${RA_COLORS.cream}`,
                            fontFamily: RA_FONTS.display, fontSize: 12, color: RA_COLORS.cream, background: accent,
                          }}
                        >
                          SPECTATE →
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>

      <style>{`
        @keyframes live-blink-dot { 0%,100%{opacity:1} 50%{opacity:.25} }
      `}</style>
    </div>
  );
}
