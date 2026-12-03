import Link from "next/link";
import React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  ShieldAlert,
  Zap,
} from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { SiteFooter } from "@/components/SiteFooter";

export default function HowToPlayPage() {
  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col relative overflow-x-hidden">
      <AmbientBackground />

      <header className="relative z-10 border-b border-neutral-800/80 bg-neutral-950/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>How to Play</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-display font-bold text-xs transition-colors"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>Play Now</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-3xl mx-auto w-full px-4 py-10 space-y-10">
        <div className="text-center">
          <h1 className="font-display font-extrabold text-3xl md:text-4xl text-white">
            How to Play IPL Auction Game
          </h1>
          <p className="text-sm text-neutral-400 mt-2.5 max-w-xl mx-auto">
            Complete guide to hosting your own IPL auction with friends. Learn the rules, category bid limits, strategies, and tips to build the ultimate team.
          </p>
        </div>

        {/* Quick Start Guide */}
        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <span>Quick Start Guide</span>
          </h2>

          {[
            {
              step: 1,
              title: "Create Your Room",
              desc: "Enter your name and pick your favorite IPL team. Click 'Create Room' to configure visibility and category bid limits.",
            },
            {
              step: 2,
              title: "Optional Category Bid Limits",
              desc: "As host/admin, decide whether category bid caps are needed. If required, manually enter custom caps for Batters, Bowlers, All-Rounders, or Wicket-Keepers.",
            },
            {
              step: 3,
              title: "Invite Your Friends",
              desc: "Share the room code or direct link with friends. Up to 10 franchises can join and bid simultaneously.",
            },
            {
              step: 4,
              title: "Choose Auction Mode",
              desc: "Select 'IPL 2026 Mock Auction' for the official player list and retentions, or 'Mega Auction' / 'Legends' for a fresh ₹120 Cr draft.",
            },
            {
              step: 5,
              title: "Bid & Respect Category Caps",
              desc: "Place bids before the countdown hits zero. Once a player's bid hits their category limit, bidding locks and the highest bidder takes them automatically.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 flex items-start gap-3.5"
            >
              <div className="w-8 h-8 rounded-full bg-orange-500 text-black font-impact text-sm flex items-center justify-center shrink-0">
                {item.step}
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-white">
                  {item.title}
                </h3>
                <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </section>

        {/* Category Bid Limits Explained */}
        <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-amber-400 font-display font-bold text-base">
            <ShieldAlert className="w-5 h-5" />
            <span>Category Bid Limit Rule</span>
          </div>
          <p className="text-xs text-neutral-300 leading-relaxed">
            Every player belongs to one of four categories: <strong>Batter</strong>, <strong>Bowler</strong>, <strong>All-Rounder</strong>, or <strong>Wicket-Keeper</strong>. There are no default limits—when creating the room (or in Lobby Settings before Start), the host chooses whether limits are required and manually enters a cap for any category.
          </p>
          <ul className="space-y-1.5 text-xs text-neutral-300 pt-1">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>If the next standard increment would exceed the cap, the bid clamps cleanly to the cap.</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>As soon as the cap is reached, no further bids can be placed or raised.</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>The franchise holding that cap bid wins the player automatically!</span>
            </li>
          </ul>
        </section>

        {/* Pro Tips & Common Mistakes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-400 font-display font-bold text-sm">
              <Lightbulb className="w-4 h-4" />
              <span>Pro Tips</span>
            </div>
            <ul className="space-y-2 text-xs text-neutral-400">
              <li>• Watch the category cap when bidding on marquee stars—be the first to hit the cap if you want an instant lock!</li>
              <li>• Check Upcoming sets in Auction Stats before blowing your purse on early sets.</li>
              <li>• Keep track of overseas slots and remaining purse in the Squad tab.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-red-400 font-display font-bold text-sm">
              <AlertTriangle className="w-4 h-4" />
              <span>Common Mistakes</span>
            </div>
            <ul className="space-y-2 text-xs text-neutral-400">
              <li>• Overspending early in Mini 2026 when your retained squad leaves a tight purse.</li>
              <li>• Waiting too long near a category cap—if a rival hits the cap first, they take the player immediately.</li>
              <li>• Ignoring uncapped gems in later sets that deliver huge value at 30 L.</li>
            </ul>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
