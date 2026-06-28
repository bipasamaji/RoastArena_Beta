// Global TypeScript type definitions

export interface User {
  id: string;
  username: string;
  avatarUrl?: string;
  wins: number;
  losses: number;
  score: number;
}

export interface Character {
  name: string;
  description: string;
  roastTraits: string[];
}

export interface Battle {
  id: string;
  player1: User;
  player2: User;
  status: "pending" | "live" | "completed";
  currentRound: number;
  totalRounds: number;
  spectators: number;
  winner?: User;
}

export interface Message {
  id: string;
  author: User;
  content: string;
  timestamp: number;
  reactions: Record<string, number>;
}

export interface LeaderboardEntry {
  rank: number;
  user: User;
  totalScore: number;
}
