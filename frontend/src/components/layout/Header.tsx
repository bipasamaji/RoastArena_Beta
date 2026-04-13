import { Circle } from "lucide-react";

export function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="text-2xl font-bold tracking-wider bg-gradient-to-r from-red-500 via-orange-500 to-red-500 bg-clip-text text-transparent">
            ROAST ARENA
          </div>
        </div>

        {/* Live Status */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-red-500/30 rounded-full px-4 py-2">
            <Circle className="w-2 h-2 fill-red-500 text-red-500 animate-pulse" />
            <span className="text-sm text-red-500 font-medium">LIVE</span>
            <div className="w-px h-4 bg-red-500/30 mx-2"></div>
            <span className="text-sm text-white/80">12,847 watching</span>
          </div>
        </div>
      </div>
    </header>
  );
}
