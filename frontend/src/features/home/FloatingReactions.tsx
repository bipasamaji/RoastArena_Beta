import { motion } from "motion/react";

const reactions = [
  { emoji: "🔥", x: "10%", delay: 0 },
  { emoji: "😂", x: "25%", delay: 0.5 },
  { emoji: "💀", x: "15%", delay: 1 },
  { emoji: "🎯", x: "30%", delay: 1.5 },
  { emoji: "⚡", x: "20%", delay: 2 },
];

export function FloatingReactions() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {reactions.map((reaction, index) => (
        <motion.div
          key={index}
          initial={{ y: "100vh", opacity: 0 }}
          animate={{ y: "-20vh", opacity: [0, 1, 1, 0] }}
          transition={{
            duration: 4,
            delay: reaction.delay,
            repeat: Infinity,
            repeatDelay: 3,
          }}
          className="absolute text-3xl"
          style={{ left: reaction.x }}
        >
          {reaction.emoji}
        </motion.div>
      ))}
    </div>
  );
}
