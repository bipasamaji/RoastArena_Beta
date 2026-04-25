import { motion } from "motion/react";
import { Flame, Swords, Zap } from "lucide-react";
import { useNavigate } from "react-router";
import { Header } from "../../components/layout/Header";
import { ROUTES } from "../../app/config";

const ROAST_MODES = [
  {
    title: "Quick Match",
    description: "Jump straight into a random matchup against a live opponent.",
    icon: Zap,
    color: "from-cyan-500 to-blue-500",
    glow: "shadow-cyan-500/30",
    border: "border-cyan-500/20",
    action: ROUTES.MATCHMAKING,
  },
  {
    title: "Ranked Battle",
    description: "Compete for rating points and climb the leaderboard.",
    icon: Swords,
    color: "from-red-500 via-orange-500 to-red-500",
    glow: "shadow-orange-500/30",
    border: "border-orange-500/20",
    action: ROUTES.MATCHMAKING,
  },
  {
    title: "Spectate Live",
    description: "Watch the hottest ongoing battles and vote on the best roasts.",
    icon: Flame,
    color: "from-purple-500 to-pink-500",
    glow: "shadow-purple-500/30",
    border: "border-purple-500/20",
    action: ROUTES.LIVE,
  },
];

export default function RoastPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <main className="pt-28 pb-16 px-6">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 mb-4"
          >
            <Flame className="w-7 h-7 text-orange-500" />
            <h1 className="text-3xl font-bold">Start a Roast</h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-white/50 mb-10 text-lg"
          >
            Choose your battle mode and enter the arena.
          </motion.p>

          <div className="grid gap-5 sm:grid-cols-1 md:grid-cols-3">
            {ROAST_MODES.map((mode, i) => {
              const Icon = mode.icon;
              return (
                <motion.button
                  key={mode.title}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.12 }}
                  whileHover={{ scale: 1.03, y: -4 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(mode.action)}
                  className={`group relative text-left rounded-2xl p-6 bg-white/5 border ${mode.border} hover:bg-white/8 transition-all shadow-xl ${mode.glow} hover:shadow-2xl`}
                >
                  {/* Icon */}
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-gradient-to-br ${mode.color} shadow-lg`}
                  >
                    <Icon className="w-6 h-6 text-white" />
                  </div>

                  {/* Text */}
                  <h2 className="text-lg font-bold mb-2">{mode.title}</h2>
                  <p className="text-white/50 text-sm leading-relaxed">{mode.description}</p>

                  {/* Arrow indicator */}
                  <div
                    className={`mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest bg-gradient-to-r ${mode.color} bg-clip-text text-transparent opacity-0 group-hover:opacity-100 transition-opacity`}
                  >
                    Enter <span>→</span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
