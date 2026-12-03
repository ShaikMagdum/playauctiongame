import type { Metadata } from "next";
import { Anton, Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Play IPL Auction with Friends | Multiplayer Cricket Auction Game",
  description:
    "Host real-time multiplayer IPL cricket auctions with friends. Supports IPL 2026 Mock Auction, Mega Auction, Legends modes, and per-category bidding caps.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${bricolage.variable} ${geistSans.variable} ${geistMono.variable} dark`}
    >
      <body className="min-h-screen bg-neutral-950 text-white antialiased selection:bg-amber-500/30 selection:text-amber-200">
        {children}
      </body>
    </html>
  );
}
