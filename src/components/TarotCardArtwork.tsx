"use client";

import React from "react";
import type { DrawnCardRecord } from "@/lib/supabase";

export function MotifGlyph({ motif, className = "w-20 h-20" }: { motif: string; className?: string }) {
  switch (motif) {
    case "sun":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="50" cy="50" r="18" />
          <circle cx="50" cy="50" r="10" strokeOpacity="0.6" />
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const x1 = 50 + Math.cos(angle) * 24;
            const y1 = 50 + Math.sin(angle) * 24;
            const x2 = 50 + Math.cos(angle) * (i % 2 === 0 ? 40 : 33);
            const y2 = 50 + Math.sin(angle) * (i % 2 === 0 ? 40 : 33);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeLinecap="round" />;
          })}
        </svg>
      );
    case "moon":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M62 22a28 28 0 1 0 14 48 22 22 0 1 1-14-48Z" />
          <circle cx="67" cy="34" r="2.2" fill="currentColor" />
          <path d="M74 48l2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" strokeWidth="1.2" />
          <circle cx="32" cy="76" r="1.5" fill="currentColor" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M50 12L57 43L88 50L57 57L50 88L43 57L12 50L43 43L50 12Z" />
          <path d="M50 26L54 46L74 50L54 54L50 74L46 54L26 50L46 46L50 26Z" strokeOpacity="0.5" />
          <circle cx="50" cy="50" r="3" fill="currentColor" />
        </svg>
      );
    case "crown":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M20 68L26 36L42 50L50 28L58 50L74 36L80 68H20Z" strokeLinejoin="round" />
          <line x1="22" y1="75" x2="78" y2="75" strokeLinecap="round" />
          <circle cx="50" cy="22" r="2.5" fill="currentColor" />
          <circle cx="26" cy="30" r="2" fill="currentColor" />
          <circle cx="74" cy="30" r="2" fill="currentColor" />
        </svg>
      );
    case "scales":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <line x1="50" y1="18" x2="50" y2="80" />
          <line x1="34" y1="80" x2="66" y2="80" strokeLinecap="round" />
          <line x1="22" y1="34" x2="78" y2="34" strokeLinecap="round" />
          <path d="M22 34L14 56H30L22 34Z" />
          <path d="M78 34L70 56H86L78 34Z" />
          <path d="M14 56a8 6 0 0 0 16 0" />
          <path d="M70 56a8 6 0 0 0 16 0" />
        </svg>
      );
    case "flame":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M50 16C62 34 74 44 74 60a24 24 0 1 1-48 0c0-14 10-24 16-34 2 8 6 12 8 12 4-8 0-16 0-22Z" />
          <path d="M50 48c7 8 10 14 10 20a10 10 0 1 1-20 0c0-6 3-12 10-20Z" strokeOpacity="0.65" />
        </svg>
      );
    case "chalice":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M28 24H72C72 44 62 56 50 56C38 56 28 44 28 24Z" />
          <line x1="50" y1="56" x2="50" y2="78" />
          <path d="M34 80H66" strokeLinecap="round" />
          <path d="M38 34Q50 40 62 34" strokeOpacity="0.6" />
        </svg>
      );
    case "wheel":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="50" cy="50" r="32" />
          <circle cx="50" cy="50" r="22" strokeOpacity="0.55" />
          <circle cx="50" cy="50" r="6" />
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (i * 45 * Math.PI) / 180;
            return (
              <line
                key={i}
                x1={50 + Math.cos(angle) * 6}
                y1={50 + Math.sin(angle) * 6}
                x2={50 + Math.cos(angle) * 32}
                y2={50 + Math.sin(angle) * 32}
              />
            );
          })}
        </svg>
      );
    case "sword":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M50 14L55 62H45L50 14Z" />
          <line x1="32" y1="62" x2="68" y2="62" strokeLinecap="round" />
          <line x1="50" y1="62" x2="50" y2="82" />
          <circle cx="50" cy="84" r="3.5" />
        </svg>
      );
    case "eye":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M14 50C24 32 38 26 50 26C62 26 76 32 86 50C76 68 62 74 50 74C38 74 24 68 14 50Z" />
          <circle cx="50" cy="50" r="12" />
          <circle cx="50" cy="50" r="4" fill="currentColor" />
        </svg>
      );
    case "lotus":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M50 22C58 36 58 54 50 68C42 54 42 36 50 22Z" />
          <path d="M50 68C36 60 28 46 28 32C40 38 48 52 50 68Z" />
          <path d="M50 68C64 60 72 46 72 32C60 38 52 52 50 68Z" />
          <path d="M50 68C30 68 18 60 16 48C28 48 40 56 50 68Z" strokeOpacity="0.65" />
          <path d="M50 68C70 68 82 60 84 48C72 48 60 56 50 68Z" strokeOpacity="0.65" />
          <line x1="26" y1="76" x2="74" y2="76" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="50" cy="50" r="30" />
          <path d="M50 16L56 44L84 50L56 56L50 84L44 56L16 50L44 44L50 16Z" />
          <circle cx="50" cy="50" r="4" fill="currentColor" />
        </svg>
      );
  }
}

export function TarotCardBack({
  selected = false,
  badge,
  onClick,
  compact = false,
}: {
  selected?: boolean;
  badge?: string;
  onClick?: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative w-full h-full rounded-2xl overflow-hidden border transition-all duration-300 text-left ${
        selected
          ? "border-[#e2c285] shadow-[0_0_28px_rgba(226,194,133,0.35)] -translate-y-2"
          : "border-[#e2c285]/25 hover:border-[#e2c285]/65 hover:-translate-y-1.5"
      } bg-gradient-to-b from-[#171a2d] via-[#0e101c] to-[#16192c]`}
    >
      {/* Inner double frame */}
      <div className="absolute inset-2 rounded-xl border border-[#e2c285]/25 pointer-events-none" />
      <div className="absolute inset-3.5 rounded-lg border border-[#e2c285]/12 pointer-events-none" />

      {/* Center geometric emblem */}
      <div className="relative z-10 flex flex-col items-center justify-center h-full px-2">
        <svg
          viewBox="0 0 120 180"
          className={`${compact ? "w-14 h-20" : "w-24 h-36"} text-[#e2c285]/70 group-hover:text-[#f3dfb6] transition-colors`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <circle cx="60" cy="90" r="34" strokeOpacity="0.45" />
          <circle cx="60" cy="90" r="22" strokeDasharray="3 3" strokeOpacity="0.6" />
          <path d="M60 32L68 82L104 90L68 98L60 148L52 98L16 90L52 82L60 32Z" />
          <circle cx="60" cy="20" r="2.5" fill="currentColor" />
          <circle cx="60" cy="160" r="2.5" fill="currentColor" />
        </svg>
        {!compact && (
          <span className="mt-2 text-[10px] tracking-[0.26em] uppercase text-[#e2c285]/70">
            Arcana
          </span>
        )}
      </div>

      {badge && (
        <div className="absolute top-2.5 right-2.5 z-20 px-2 py-0.5 rounded-full bg-[#e2c285] text-[#090a10] text-[10px] font-bold tracking-wider uppercase shadow">
          {badge}
        </div>
      )}
    </button>
  );
}

export function TarotFlipCard({
  card,
  flipped,
  onFlip,
  index,
}: {
  card: DrawnCardRecord;
  flipped: boolean;
  onFlip: () => void;
  index: number;
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#e2c285]/80">
          0{index + 1} · {card.position}
        </span>
      </div>

      <div
        className="tarot-perspective w-full max-w-[260px] aspect-[2/3.2] cursor-pointer"
        onClick={onFlip}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onFlip();
          }
        }}
        aria-label={flipped ? `${card.name} card revealed` : `Reveal ${card.position} card`}
      >
        <div className={`tarot-card-inner ${flipped ? "is-flipped" : ""}`}>
          {/* Back */}
          <div className="tarot-card-face">
            <div className="relative w-full h-full rounded-2xl border border-[#e2c285]/35 bg-gradient-to-b from-[#171a2d] via-[#0e101c] to-[#16192c] shadow-2xl overflow-hidden flex flex-col items-center justify-center p-4">
              <div className="absolute inset-2.5 rounded-xl border border-[#e2c285]/25" />
              <div className="absolute inset-4 rounded-lg border border-[#e2c285]/12" />
              <svg
                viewBox="0 0 120 180"
                className="w-28 h-40 text-[#e2c285]/80"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              >
                <circle cx="60" cy="90" r="36" strokeOpacity="0.45" />
                <circle cx="60" cy="90" r="22" strokeDasharray="3 3" strokeOpacity="0.6" />
                <path d="M60 28L68 82L106 90L68 98L60 152L52 98L14 90L52 82L60 28Z" />
              </svg>
              <span className="mt-3 text-[11px] tracking-[0.22em] uppercase text-[#e2c285]">
                Tap to Reveal
              </span>
            </div>
          </div>

          {/* Front */}
          <div className="tarot-card-face tarot-card-front">
            <div className="relative w-full h-full rounded-2xl border border-[#e2c285]/55 bg-gradient-to-b from-[#1d1f33] via-[#111322] to-[#0b0d17] shadow-[0_18px_50px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col justify-between p-5">
              <div className="absolute inset-2 rounded-xl border border-[#e2c285]/25 pointer-events-none" />

              <div className="relative z-10 flex items-center justify-between text-[11px] tracking-[0.2em] uppercase text-[#e2c285]/90">
                <span>{card.numeral}</span>
                <span>{card.element}</span>
              </div>

              <div
                className={`relative z-10 flex flex-col items-center justify-center my-auto transition-transform ${
                  card.upright ? "" : "rotate-180"
                }`}
              >
                <div className="p-4 rounded-full bg-[#e2c285]/[0.06] border border-[#e2c285]/25 text-[#f3dfb6] shadow-[0_0_35px_rgba(226,194,133,0.18)]">
                  <MotifGlyph motif={card.motif} className="w-20 h-20" />
                </div>
              </div>

              <div className="relative z-10 text-center">
                <span
                  className={`inline-block mb-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase ${
                    card.upright
                      ? "bg-[#e2c285]/15 text-[#f3dfb6] border border-[#e2c285]/30"
                      : "bg-amber-500/15 text-amber-200 border border-amber-400/30"
                  }`}
                >
                  {card.upright ? "Upright" : "Reversed"}
                </span>
                <h3 className="font-serif text-2xl font-semibold text-[#f7f3ea] leading-tight">
                  {card.name}
                </h3>
                <p className="text-[11px] text-[#e2c285]/75 tracking-wide mt-0.5">
                  {card.archetype}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
