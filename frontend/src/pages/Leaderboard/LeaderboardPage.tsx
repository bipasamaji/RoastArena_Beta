import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Trophy, Loader2 } from "lucide-react";
import { Header } from "../../components/layout/Header";
import { getLeaderboard, type LeaderboardEntry } from "../../services/api";

const RANK_COLORS: Record<number, string> = { 1: "#FFD700", 2: "#C0C0C0", 3: "#CD7F32" };

export default function LeaderboardPage() {
  const [players, setPlayers] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getLeaderboard(50)
      .then((res) => setPlayers(res.leaderboard ?? []))
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <main className="pt-28 pb-16 px-6">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 mb-8"
          >
            <Trophy className="w-7 h-7 text-orange-500" />
            <h1 className="text-3xl font-bold">Leaderboard</h1>
          </motion.div>

          {loading && (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
            </div>
          )}

          {error && (
            <div className="text-center py-12 text-white/40">
              <p>Failed to load leaderboard.</p>
              <p className="text-xs mt-1 text-white/25">{error}</p>
            </div>
          )}

          {!loading && !error && players.length === 0 && (
            <div className="text-center py-12 text-white/40">No players yet — be the first!</div>
          )}

          <div className="space-y-3">
            {players.map((player, i) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-5 py-4 hover:bg-white/8 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <span
                    className="text-lg font-bold w-7 text-center"
                    style={{ color: RANK_COLORS[player.rank] ?? "rgba(255,255,255,0.25)" }}
                  >
                    {player.rank <= 3 ? ["🥇", "🥈", "🥉"][player.rank - 1] : player.rank}
                  </span>
                  <div>
                    <span className="text-white font-medium">{player.alias}</span>
                    <span className="ml-2 text-xs text-orange-400/60">{player.title}</span>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-sm text-white/60">
                  <span>{player.wins}W · {player.losses}L</span>
                  <span className="text-orange-400 font-bold text-base">
                    {player.elo.toLocaleString()} ELO
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
