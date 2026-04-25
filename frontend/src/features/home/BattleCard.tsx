import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Flame, Users, Clock, Eye } from "lucide-react";

export function BattleCard() {
  const [timeLeft, setTimeLeft] = useState(45);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 60));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, rotateX: 15 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className="relative w-full max-w-[420px]"


      style={{ perspective: "1000px" }}
    >
      {/* Glow effect */}
      <div className="absolute inset-0 bg-gradient-to-br from-red-500/20 via-orange-500/20 to-purple-500/20 blur-3xl rounded-3xl"></div>

      {/* Main card */}
      <div className="relative bg-gradient-to-br from-black/60 to-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            <span className="text-sm text-white/60">Battle #8472</span>
          </div>
          <div className="flex items-center gap-2 bg-red-500/20 border border-red-500/30 rounded-full px-3 py-1">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-xs text-red-400">LIVE NOW</span>
          </div>
        </div>

        {/* Battle interface */}
        <div className="space-y-4 mb-6">
          {/* Player 1 */}
          <motion.div
            animate={{ scale: [1, 1.02, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="bg-gradient-to-r from-red-500/10 to-transparent border border-red-500/20 rounded-xl p-4"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-white font-medium">@roastmaster</span>
              <span className="text-red-400">68%</span>
            </div>
            <div className="h-2 bg-black/40 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "68%" }}
                transition={{ duration: 0.8 }}
                className="h-full bg-gradient-to-r from-red-500 to-orange-500"
              ></motion.div>
            </div>
          </motion.div>

          {/* VS Divider */}
          <div className="flex items-center justify-center">
            <div className="text-2xl font-bold text-white/20">VS</div>
          </div>

          {/* Player 2 */}
          <motion.div
            animate={{ scale: [1, 1.02, 1] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
            className="bg-gradient-to-r from-purple-500/10 to-transparent border border-purple-500/20 rounded-xl p-4"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-white font-medium">@wordslinger</span>
              <span className="text-purple-400">32%</span>
            </div>
            <div className="h-2 bg-black/40 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "32%" }}
                transition={{ duration: 0.8 }}
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
              ></motion.div>
            </div>
          </motion.div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Users className="w-4 h-4 text-orange-500" />
              <span className="text-xs text-white/60">Spectators</span>
            </div>
            <div className="text-lg font-bold text-white">2,847</div>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Clock className="w-4 h-4 text-orange-500" />
              <span className="text-xs text-white/60">Round</span>
            </div>
            <div className="text-lg font-bold text-white">3/5</div>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Eye className="w-4 h-4 text-orange-500" />
              <span className="text-xs text-white/60">Views</span>
            </div>
            <div className="text-lg font-bold text-white">45.2K</div>
          </div>
        </div>

        {/* Timer */}
        <div className="bg-black/40 border border-orange-500/30 rounded-xl p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-white/60">Next Round In</span>
            <span className="text-2xl font-bold text-orange-500">{timeLeft}s</span>
          </div>
          <div className="h-1 bg-black/40 rounded-full overflow-hidden">
            <motion.div
              animate={{ width: `${(timeLeft / 60) * 100}%` }}
              className="h-full bg-gradient-to-r from-orange-500 to-red-500"
            ></motion.div>
          </div>
        </div>

        {/* CTA */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full bg-gradient-to-r from-red-500 via-orange-500 to-red-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-orange-500/50 hover:shadow-orange-500/70 transition-shadow"
        >
          Join Battle
        </motion.button>
      </div>

      {/* Floating particles */}
      <motion.div
        animate={{ y: [-20, 20], opacity: [0.3, 0.7, 0.3] }}
        transition={{ duration: 3, repeat: Infinity }}
        className="absolute -top-10 -right-10 w-20 h-20 bg-orange-500/20 rounded-full blur-xl"
      ></motion.div>
      <motion.div
        animate={{ y: [20, -20], opacity: [0.7, 0.3, 0.7] }}
        transition={{ duration: 4, repeat: Infinity }}
        className="absolute -bottom-10 -left-10 w-24 h-24 bg-purple-500/20 rounded-full blur-xl"
      ></motion.div>
    </motion.div>
  );
}
