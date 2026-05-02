import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Flame, Play } from "lucide-react";
import { Header } from "../../components/layout/Header";
import { BattleCard, GridBackground, FloatingReactions } from "../../features/home";
import AuthPage from "../Auth/AuthPage";
import { persistAccessToken, getStoredAccessToken } from "../../store";
import { getArenaStats, type ArenaStats } from "../../services/api";
import { useNavigate } from "react-router";

export default function HomePage() {
  const navigate = useNavigate();
  const [showAuth, setShowAuth] = useState(false);
  const [arenaStats, setArenaStats] = useState<ArenaStats | null>(null);

  useEffect(() => {
    getArenaStats()
      .then(setArenaStats)
      .catch(() => {/* fall through to null — shows placeholders */});
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);

    // backend can return either accessToken or token in query
    const tokenFromQuery = url.searchParams.get("accessToken") ?? url.searchParams.get("token");
    const authError = url.searchParams.get("error");
    const authProvider = url.searchParams.get("auth_provider");

    if (tokenFromQuery) {
      persistAccessToken(tokenFromQuery);
      url.searchParams.delete("accessToken");
      url.searchParams.delete("token");
      url.searchParams.delete("auth_provider");
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
      return;
    }

    if (authError && authProvider === "google") {
      // optional: show toast/modal error here
      url.searchParams.delete("error");
      url.searchParams.delete("auth_provider");
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      {/* Auth Modal */}
      <AuthPage isOpen={showAuth} onClose={() => setShowAuth(false)} />
      {/* Background */}
      <GridBackground />

      {/* Header */}
      <Header />

      {/* Floating effects */}
      <FloatingReactions />

      {/* Main content */}
      <main className="relative z-10 pt-32 pb-16 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left side - Hero text */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="space-y-8"
            >
              {/* Headline */}
              <div className="space-y-4">
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                  className="text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight"
                >
                  <span className="block bg-gradient-to-r from-white via-white to-white/80 bg-clip-text text-transparent">
                    ENTER THE
                  </span>
                  <span className="block bg-gradient-to-r from-red-500 via-orange-500 to-red-500 bg-clip-text text-transparent">
                    ARENA
                  </span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.4 }}
                  className="text-2xl text-white/60 font-light tracking-wide"
                >
                  Words only. No consequences.
                </motion.p>
              </div>

              {/* CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.6 }}
                className="flex flex-col sm:flex-row gap-4"
              >
                {/* Primary button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    if (getStoredAccessToken()) {
                      navigate("/matchmaking");
                    } else {
                      setShowAuth(true);
                    }
                  }}
                  className="group relative px-8 py-4 bg-gradient-to-r from-red-500 via-orange-500 to-red-500 rounded-xl font-bold shadow-2xl shadow-orange-500/50 hover:shadow-orange-500/70 transition-shadow"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Flame className="w-5 h-5" />
                    Start a Roast
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-red-500 via-orange-500 to-red-500 rounded-xl blur-xl opacity-50 group-hover:opacity-75 transition-opacity -z-10"></div>
                </motion.button>

                {/* Secondary button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => navigate("/live")}
                  className="group relative px-8 py-4 bg-black/60 backdrop-blur-md border border-white/20 rounded-xl font-medium hover:border-white/40 transition-colors"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Play className="w-5 h-5" />
                    Watch Live Battles
                  </span>
                </motion.button>
              </motion.div>

              {/* Stats */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.8 }}
                className="flex gap-8 pt-8"
              >
                <div>
                  <div className="text-3xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
                    {arenaStats ? arenaStats.live_battles : "—"}
                  </div>
                  <div className="text-sm text-white/50">Battles happening now</div>
                </div>
                <div>
                  <div className="text-3xl font-bold bg-gradient-to-r from-orange-500 to-red-500 bg-clip-text text-transparent">
                    {arenaStats ? arenaStats.online_users.toLocaleString() : "—"}
                  </div>
                  <div className="text-sm text-white/50">Players online</div>
                </div>
                <div>
                  <div className="text-3xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
                    {arenaStats ? arenaStats.total_spectators.toLocaleString() : "—"}
                  </div>
                  <div className="text-sm text-white/50">Live spectators</div>
                </div>
              </motion.div>

            </motion.div>

            {/* Right side - Battle card */}
            <div className="flex items-center justify-center">
              <BattleCard />
            </div>
          </div>
        </div>
      </main>

      {/* Bottom gradient */}
      <div className="fixed bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent pointer-events-none"></div>
    </div>
  );
}
