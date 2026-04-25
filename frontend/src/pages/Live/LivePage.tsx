import { motion } from "motion/react";
import { Circle, Eye, Flame } from "lucide-react";
import { useNavigate } from "react-router";
import { Header } from "../../components/layout/Header";
import { ROUTES } from "../../app/config";

const liveBattles = [
  { id: 1, p1: "@roastmaster", p2: "@wordslinger", viewers: 2847, round: "3/5", heat: 94 },
  { id: 2, p1: "@burnking",    p2: "@flamequeen",  viewers: 1203, round: "1/5", heat: 61 },
  { id: 3, p1: "@ashmaker",    p2: "@cinderella",  viewers: 892,  round: "5/5", heat: 88 },
  { id: 4, p1: "@snapmaster",  p2: "@coldburn",    viewers: 540,  round: "2/5", heat: 47 },
  { id: 5, p1: "@neonslayer",  p2: "@flameking",   viewers: 321,  round: "4/5", heat: 76 },
];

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

export default function LivePage() {
  const navigate = useNavigate();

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

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-white/40 mb-8"
          >
            {liveBattles.length} battles happening right now — click any to spectate
          </motion.p>

          <div className="grid md:grid-cols-2 gap-4">
            {liveBattles.map((battle, i) => (
              <motion.div
                key={battle.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(ROUTES.BATTLE)}
                className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-orange-500/40 hover:bg-white/8 transition-all cursor-pointer group"
              >
                {/* Top row */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-xs bg-red-500/20 border border-red-500/30 rounded-full px-3 py-1">
                    <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-red-400 font-medium">LIVE · Round {battle.round}</span>
                  </div>
                  <div className="flex items-center gap-1 text-white/40 text-xs">
                    <Eye className="w-3 h-3" />
                    <span>{battle.viewers.toLocaleString()}</span>
                  </div>
                </div>

                {/* Players */}
                <div className="flex items-center justify-between">
                  <span className="text-white font-semibold">{battle.p1}</span>
                  <span className="text-white/20 text-sm font-bold px-3">VS</span>
                  <span className="text-white font-semibold">{battle.p2}</span>
                </div>

                {/* Heat bar */}
                <HeatBar value={battle.heat} />
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-white/25 text-xs">heat level</span>
                  <div className="flex items-center gap-1 text-orange-400 text-xs font-medium">
                    <Flame className="w-3 h-3" />
                    {battle.heat}%
                  </div>
                </div>

                {/* Hover CTA */}
                <div className="mt-3 text-xs text-orange-400/0 group-hover:text-orange-400/80 transition-colors font-medium tracking-wide">
                  → Click to spectate
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
