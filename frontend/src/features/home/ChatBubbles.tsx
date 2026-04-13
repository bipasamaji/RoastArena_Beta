import { motion } from "motion/react";

const messages = [
  { text: "This is fire! 🔥", delay: 0 },
  { text: "Absolutely destroyed", delay: 1 },
  { text: "No way they recover from that", delay: 2 },
];

export function ChatBubbles() {
  return (
    <div className="absolute left-0 top-1/3 space-y-3 pointer-events-none">
      {messages.map((msg, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: [0, 1, 1, 0], x: 0 }}
          transition={{
            duration: 4,
            delay: msg.delay,
            repeat: Infinity,
            repeatDelay: 6,
          }}
          className="bg-black/60 backdrop-blur-md border border-white/10 rounded-lg px-4 py-2 text-sm text-white/80 max-w-xs"
        >
          {msg.text}
        </motion.div>
      ))}
    </div>
  );
}
