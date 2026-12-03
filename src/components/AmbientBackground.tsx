"use client";

import React from "react";

const PARTICLES = [
  { top: "8%", left: "12%", dur: "6.5s", delay: "0s" },
  { top: "14%", left: "84%", dur: "7.2s", delay: "0.8s" },
  { top: "24%", left: "22%", dur: "5.8s", delay: "1.4s" },
  { top: "32%", left: "91%", dur: "8.1s", delay: "0.3s" },
  { top: "41%", left: "7%", dur: "6.9s", delay: "2.1s" },
  { top: "53%", left: "76%", dur: "7.5s", delay: "1.1s" },
  { top: "64%", left: "18%", dur: "6.1s", delay: "0.6s" },
  { top: "71%", left: "88%", dur: "7.8s", delay: "1.9s" },
  { top: "82%", left: "34%", dur: "6.4s", delay: "0.4s" },
  { top: "89%", left: "66%", dur: "7.1s", delay: "1.5s" },
  { top: "19%", left: "58%", dur: "8.4s", delay: "2.4s" },
  { top: "47%", left: "46%", dur: "6.7s", delay: "0.9s" },
];

export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-amber-500/10 blur-[100px] md:blur-[130px]" />
      <div className="absolute top-1/3 -right-24 h-80 w-80 rounded-full bg-orange-500/10 blur-[100px] md:blur-[130px]" />
      <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-amber-600/5 blur-[120px]" />

      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          style={
            {
              top: p.top,
              left: p.left,
              "--duration": p.dur,
              "--delay": p.delay,
            } as React.CSSProperties
          }
          className="animate-particle absolute h-1 w-1 rounded-full bg-amber-500/35"
        />
      ))}
    </div>
  );
}
