import { motion } from "motion/react";
import { useNavigate } from "react-router";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-6 text-center">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="text-8xl font-bold bg-gradient-to-r from-red-500 via-orange-500 to-red-500 bg-clip-text text-transparent mb-4">
          404
        </div>
        <p className="text-white/50 text-lg mb-8">This page got roasted into oblivion.</p>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate("/")}
          className="px-8 py-3 bg-gradient-to-r from-red-500 via-orange-500 to-red-500 rounded-xl font-bold shadow-lg shadow-orange-500/30"
        >
          Back to Arena
        </motion.button>
      </motion.div>
    </div>
  );
}
