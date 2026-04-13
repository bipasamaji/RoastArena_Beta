import { motion } from "motion/react";
import { Circle, Eye } from "lucide-react";
import { Header } from "../../components/layout/Header";

const liveBattles = [
  { id: 1, p1: "@roastmaster", p2: "@wordslinger", viewers: 2847, round: "3/5" },
  { id: 2, p1: "@burnking", p2: "@flamequeen", viewers: 1203, round: "1/5" },
  { id: 3, p1: "@ashmaker", p2: "@cinderella", viewers: 892, round: "5/5" },
];

export default function LivePage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <main className="pt-28 pb-16 px-6">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 mb-8"
          >
            <Circle className="w-4 h-4 fill-red-500 text-red-500 animate-pulse" />
            <h1 className="text-3xl font-bold">Live Battles</h1>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-4">
            {liveBattles.map((battle, i) => (
              <motion.div
                key={battle.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-orange-500/30 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-xs bg-red-500/20 border border-red-500/30 rounded-full px-3 py-1">
                    <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-red-400">LIVE</span>
                  </div>
                  <div className="flex items-center gap-1 text-white/40 text-xs">
                    <Eye className="w-3 h-3" />
                    <span>{battle.viewers.toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white font-medium">{battle.p1}</span>
                  <span className="text-white/20 text-sm font-bold">VS</span>
                  <span className="text-white font-medium">{battle.p2}</span>
                </div>
                <div className="mt-3 text-xs text-white/40 text-center">Round {battle.round}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
