import { motion } from "motion/react";
import { Trophy } from "lucide-react";
import { Header } from "../../components/layout/Header";

const mockPlayers = [
  { rank: 1, name: "@roastmaster", wins: 142, score: 9850 },
  { rank: 2, name: "@wordslinger", wins: 118, score: 8420 },
  { rank: 3, name: "@burnking", wins: 97, score: 7310 },
  { rank: 4, name: "@flamequeen", wins: 85, score: 6780 },
  { rank: 5, name: "@ashmaker", wins: 74, score: 5930 },
];

export default function LeaderboardPage() {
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

          <div className="space-y-3">
            {mockPlayers.map((player, i) => (
              <motion.div
                key={player.rank}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-5 py-4"
              >
                <div className="flex items-center gap-4">
                  <span className={`text-lg font-bold w-6 ${player.rank <= 3 ? "text-orange-400" : "text-white/30"}`}>
                    {player.rank}
                  </span>
                  <span className="text-white font-medium">{player.name}</span>
                </div>
                <div className="flex items-center gap-6 text-sm text-white/60">
                  <span>{player.wins} wins</span>
                  <span className="text-orange-400 font-bold">{player.score.toLocaleString()} pts</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
