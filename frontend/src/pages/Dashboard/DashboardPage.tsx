import React, { useState, useEffect } from "react";
import { ProfileHeader } from "./components/ProfileHeader";
import { StatCard } from "./components/StatCard";

// Matches backend User.go properties
interface UserProfile {
  id: string;
  alias: string;
  elo: number;
  wins: number;
  losses: number;
  totalBattles: number;
  winStreak: number;
  title: string;
  verified: boolean;
  createdAt: string;
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // In a real app, you would fetch this from your backend (e.g., /api/user/me)
    // using your api.ts service
    // api.getProfile().then(res => setProfile(res.data)).finally(() => setLoading(false));
    
    // Mocking the backend data based on model.go
    setTimeout(() => {
      setProfile({
        id: "d9b2d63d-a233-4123-8478-3a1ec2eeebbb",
        alias: "RoastMaster99",
        elo: 1450,
        wins: 42,
        losses: 15,
        totalBattles: 57,
        winStreak: 4,
        title: "Savage Roaster",
        verified: true,
        createdAt: "2023-11-20T10:00:00Z"
      });
      setLoading(false);
    }, 500);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black">
        <div className="text-white text-xl animate-pulse">Loading profile...</div>
      </div>
    );
  }

  if (!profile) return null;

  const winRate = profile.totalBattles > 0 
    ? ((profile.wins / profile.totalBattles) * 100).toFixed(1) 
    : "0.0";

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-6 md:p-12">
      <div className="max-w-5xl mx-auto space-y-8">
        
        <ProfileHeader 
          alias={profile.alias} 
          title={profile.title} 
          verified={profile.verified} 
          joinDate={profile.createdAt} 
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard label="Current ELO" value={profile.elo} highlight />
          <StatCard label="Win Streak" value={`🔥 ${profile.winStreak}`} />
          <StatCard label="Win Rate" value={`${winRate}%`} />
          <StatCard label="Total Battles" value={profile.totalBattles} />
        </div>

        <div className="bg-gray-900/60 p-8 rounded-3xl border border-gray-800 shadow-lg mt-8">
          <h2 className="text-2xl font-bold mb-6 text-gray-200 border-b border-gray-800 pb-4">Battle History Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="flex flex-col gap-2 p-6 bg-green-900/10 border border-green-900/30 rounded-2xl">
              <span className="text-green-400 font-semibold uppercase tracking-wider text-sm">Total Wins</span>
              <span className="text-5xl font-black text-green-500">{profile.wins}</span>
            </div>
            <div className="flex flex-col gap-2 p-6 bg-red-900/10 border border-red-900/30 rounded-2xl">
              <span className="text-red-400 font-semibold uppercase tracking-wider text-sm">Total Losses</span>
              <span className="text-5xl font-black text-red-500">{profile.losses}</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}