import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Circle, Eye, Flame, Loader2 } from "lucide-react";
import { useNavigate } from "react-router";
import { Header } from "../../components/layout/Header";
import { ROUTES } from "../../app/config";
import { getLiveBattles, type LiveBattle } from "../../services/api";

function HeatBar({ value }: { value: number }) {
  return (
    <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden mt-3">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="h-full rounded-full"
        style={{
          background: `linear-gradient(to right, #f97316, #ef4444)`,
          boxShadow: "0 0 8px rgba(249,115,22,0.6)",
        }}
      />
    </div>
  );
}

/** Derive a pseudo heat score from spectator count (0-100). */
function heatFromSpectators(spectators: number): number {
  return Math.min(100, Math.round((spectators / 300) * 100));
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
    // Refresh every 10 s
    const interval = setInterval(load, 10_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <main className="pt-28 pb-16 px-6">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 mb-2"
          >
            <Circle className="w-4 h-4 fill-red-500 text-red-500 animate-pulse" />
            <h1 className="text-3xl font-bold">Live Battles</h1>
          </motion.div>

          {loading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
            </div>
          ) : error ? (
            <div className="text-center py-12 text-white/40">
              <p>Could not load live battles.</p>
              <p className="text-xs mt-1 text-white/25">{error}</p>
            </div>
          ) : (
            <>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="text-white/40 mb-8"
              >
                {battles.length > 0
                  ? `${battles.length} battle${battles.length !== 1 ? "s" : ""} happening right now — click any to spectate`
                  : "No battles right now — start one!"}
              </motion.p>

              <div className="grid md:grid-cols-2 gap-4">
                {battles.map((battle, i) => {
                  const heat = heatFromSpectators(battle.spectators);
                  return (
                    <motion.div
                      key={battle.battle_id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.08 }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() =>
                        navigate(`${ROUTES.BATTLE}?battle_id=${battle.battle_id}&spectate=true`)
                      }
                      className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-orange-500/40 hover:bg-white/8 transition-all cursor-pointer group"
                    >
                      {/* Top row */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 text-xs bg-red-500/20 border border-red-500/30 rounded-full px-3 py-1">
                          <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                          <span className="text-red-400 font-medium">LIVE</span>
                        </div>
                        <div className="flex items-center gap-1 text-white/40 text-xs">
                          <Eye className="w-3 h-3" />
                          <span>{battle.spectators.toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Players */}
                      <div className="flex items-center justify-between">
                        <span className="text-white font-semibold">{battle.fighter1}</span>
                        <span className="text-white/20 text-sm font-bold px-3">VS</span>
                        <span className="text-white font-semibold">{battle.fighter2}</span>
                      </div>

                      {/* Heat bar */}
                      <HeatBar value={heat} />
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="text-white/25 text-xs">heat level</span>
                        <div className="flex items-center gap-1 text-orange-400 text-xs font-medium">
                          <Flame className="w-3 h-3" />
                          {heat}%
                        </div>
                      </div>

                      {/* Hover CTA */}
                      <div className="mt-3 text-xs text-orange-400/0 group-hover:text-orange-400/80 transition-colors font-medium tracking-wide">
                        → Click to spectate
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
