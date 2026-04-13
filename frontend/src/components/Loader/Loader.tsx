import { motion } from "motion/react";

export function Loader() {
  return (
    <div className="flex items-center justify-center w-full h-full min-h-[200px]">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        className="w-10 h-10 border-4 border-orange-500/30 border-t-orange-500 rounded-full"
      />
    </div>
  );
}
