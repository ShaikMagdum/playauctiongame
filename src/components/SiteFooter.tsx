import Link from "next/link";
import React from "react";

export function SiteFooter() {
  return (
    <footer className="relative z-10 w-full border-t border-neutral-800/70 bg-neutral-950/90 backdrop-blur-md py-3.5 px-4">
      <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-neutral-400">
        <span className="font-medium text-neutral-300">
          IPL Auction Game
        </span>
        <span className="text-neutral-700">•</span>
        <Link href="/" className="hover:text-amber-400 transition-colors">
          Create Room
        </Link>
        <span className="text-neutral-700">•</span>
        <Link href="/browse" className="hover:text-amber-400 transition-colors">
          Live Rooms
        </Link>
        <span className="text-neutral-700">•</span>
        <Link
          href="/how-to-play"
          className="hover:text-amber-400 transition-colors"
        >
          How to Play
        </Link>
      </div>
    </footer>
  );
}
