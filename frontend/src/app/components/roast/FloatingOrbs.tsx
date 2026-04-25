import { useEffect, useState, useCallback } from "react";

interface Orb {
  id: string;
  emoji: string;
  x: number;
  y: number;
  size: number;
  duration: number;
}

interface FloatingOrbsProps {
  trigger: { emoji: string; x: number; y: number } | null;
}

export function FloatingOrbs({ trigger }: FloatingOrbsProps) {
  const [orbs, setOrbs] = useState<Orb[]>([]);

  const spawnOrbs = useCallback((emoji: string, x: number, y: number) => {
    const count = 4;
    const newOrbs: Orb[] = Array.from({ length: count }, (_, i) => ({
      id: `${Date.now()}-${i}`,
      emoji,
      x: x + (Math.random() - 0.5) * 60,
      y,
      size: Math.random() * 12 + 14,
      duration: Math.random() * 1 + 1.2,
    }));
    setOrbs((prev) => [...prev, ...newOrbs]);
    setTimeout(() => {
      setOrbs((prev) => prev.filter((o) => !newOrbs.find((no) => no.id === o.id)));
    }, 2500);
  }, []);

  useEffect(() => {
    if (trigger) spawnOrbs(trigger.emoji, trigger.x, trigger.y);
  }, [trigger, spawnOrbs]);

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {orbs.map((orb) => (
        <div
          key={orb.id}
          className="absolute select-none"
          style={{
            left: orb.x,
            top: orb.y,
            fontSize: orb.size,
            animation: `float-up-fade ${orb.duration}s ease-out forwards`,
          }}
        >
          {orb.emoji}
        </div>
      ))}
    </div>
  );
}

// Minimal ambient sparks
export function AmbientOrbs() {
  const [orbs, setOrbs] = useState<Orb[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      const orb: Orb = {
        id: Date.now().toString(),
        emoji: Math.random() > 0.5 ? "🔥" : "✨",
        x: Math.random() * window.innerWidth,
        y: window.innerHeight - 40,
        size: Math.random() * 8 + 8,
        duration: Math.random() * 2 + 2,
      };
      setOrbs((prev) => [...prev.slice(-10), orb]);
      setTimeout(() => setOrbs((prev) => prev.filter((o) => o.id !== orb.id)), 5000);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden">
      {orbs.map((orb) => (
        <div
          key={orb.id}
          className="absolute select-none"
          style={{
            left: orb.x,
            top: orb.y,
            fontSize: orb.size,
            opacity: 0.25,
            animation: `float-up-fade ${orb.duration}s ease-out forwards`,
          }}
        >
          {orb.emoji}
        </div>
      ))}
    </div>
  );
}
