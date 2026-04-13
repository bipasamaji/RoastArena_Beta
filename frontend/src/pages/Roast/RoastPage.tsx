import { motion } from "motion/react";
import { Flame, Send } from "lucide-react";
import { useState } from "react";
import { Header } from "../../components/layout/Header";

export default function RoastPage() {
  const [message, setMessage] = useState("");

  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <main className="pt-28 pb-16 px-6">
        <div className="max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 mb-8"
          >
            <Flame className="w-7 h-7 text-orange-500" />
            <h1 className="text-3xl font-bold">Start a Roast</h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/5 border border-white/10 rounded-2xl p-6"
          >
            <label className="block text-white/60 text-sm mb-2">Challenge opponent</label>
            <input
              type="text"
              placeholder="@username"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-orange-500/50 transition-colors mb-4"
            />

            <label className="block text-white/60 text-sm mb-2">Opening roast</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Drop your best line..."
              rows={4}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-orange-500/50 transition-colors resize-none mb-4"
            />

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-gradient-to-r from-red-500 via-orange-500 to-red-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-orange-500/30 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              Send Challenge
            </motion.button>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
