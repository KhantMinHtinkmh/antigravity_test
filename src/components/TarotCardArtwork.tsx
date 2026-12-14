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
    case "wand":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <line x1="50" y1="18" x2="50" y2="84" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M50 32C40 28 36 22 36 16C44 18 48 24 50 32Z" />
          <path d="M50 46C60 42 65 36 66 30C58 32 53 38 50 46Z" />
          <path d="M50 62C41 59 37 54 36 48C43 50 47 55 50 62Z" strokeOpacity="0.7" />
          <circle cx="50" cy="14" r="3" fill="currentColor" />
        </svg>
      );
    case "pentacle":
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="50" cy="50" r="32" />
          <circle cx="50" cy="50" r="27" strokeOpacity="0.45" />
          <path
            d="M50 22L57.5 44L80 44L61.5 57.5L68.5 79L50 65.5L31.5 79L38.5 57.5L20 44L42.5 44L50 22Z"
            strokeLinejoin="round"
          />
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

export function GoldCoinIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="coinGrad" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFF6C8" />
          <stop offset="48%" stopColor="#F0C65A" />
          <stop offset="100%" stopColor="#BA7F20" />
        </radialGradient>
        <linearGradient id="coinRim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFEFA8" />
          <stop offset="100%" stopColor="#9C6514" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="14.5" fill="url(#coinGrad)" stroke="url(#coinRim)" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="10.8" stroke="#FFF4BE" strokeOpacity="0.65" strokeWidth="1" />
      {/* Crescent moon & star inside coin */}
      <path
        d="M17.8 10.6a5.4 5.4 0 1 0 3.2 9.4 4.3 4.3 0 1 1-3.2-9.4Z"
        fill="#FFF7D6"
        fillOpacity="0.92"
      />
      <path
        d="M20.6 12.2l.65 1.5 1.5.65-1.5.65-.65 1.5-.65-1.5-1.5-.65 1.5-.65.65-1.5Z"
        fill="#FFF7D6"
      />
    </svg>
  );
}

export function OrnateMandalaCard({ className = "w-24 h-36" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 220"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mandalaCardBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#653896" />
          <stop offset="50%" stopColor="#4A2473" />
          <stop offset="100%" stopColor="#351858" />
        </linearGradient>
        <radialGradient id="mandalaGlow" cx="50%" cy="50%" r="52%">
          <stop offset="0%" stopColor="#D6B4FF" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#4A2473" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Crisp white/lavender card border */}
      <rect x="2" y="2" width="136" height="216" rx="11" fill="#F4ECFF" />
      <rect x="7" y="7" width="126" height="206" rx="7" fill="url(#mandalaCardBg)" />
      <rect x="7" y="7" width="126" height="206" rx="7" fill="url(#mandalaGlow)" />
      {/* Inner decorative frames */}
      <rect x="12" y="12" width="116" height="196" rx="4" stroke="#E9DAFF" strokeOpacity="0.82" strokeWidth="1.2" />
      <rect x="16" y="16" width="108" height="188" rx="3" stroke="#D5B8FF" strokeOpacity="0.45" strokeWidth="0.8" />

      {/* Top medallion (sun/moon orb) */}
      <circle cx="70" cy="40" r="14" stroke="#F1E5FF" strokeOpacity="0.85" strokeWidth="1" />
      <circle cx="70" cy="40" r="9.5" stroke="#E2CAFF" strokeOpacity="0.55" strokeWidth="0.8" strokeDasharray="2 2" />
      <path d="M72.5 34.5a5.8 5.8 0 1 0 2.5 10 4.6 4.6 0 1 1-2.5-10Z" fill="#F4ECFF" fillOpacity="0.88" />
      <circle cx="38" cy="34" r="2.2" fill="#E9DAFF" fillOpacity="0.8" />
      <circle cx="102" cy="34" r="2.2" fill="#E9DAFF" fillOpacity="0.8" />

      {/* Bottom medallion */}
      <circle cx="70" cy="180" r="14" stroke="#F1E5FF" strokeOpacity="0.85" strokeWidth="1" />
      <circle cx="70" cy="180" r="9.5" stroke="#E2CAFF" strokeOpacity="0.55" strokeWidth="0.8" strokeDasharray="2 2" />
      <path d="M70 172l2.1 5.9 5.9 2.1-5.9 2.1-2.1 5.9-2.1-5.9-5.9-2.1 5.9-2.1 2.1-5.9Z" fill="#F4ECFF" fillOpacity="0.9" />
      <circle cx="38" cy="186" r="2.2" fill="#E9DAFF" fillOpacity="0.8" />
      <circle cx="102" cy="186" r="2.2" fill="#E9DAFF" fillOpacity="0.8" />

      {/* Central intricate mandala rosette */}
      <circle cx="70" cy="110" r="44" stroke="#F4ECFF" strokeOpacity="0.88" strokeWidth="1.2" />
      <circle cx="70" cy="110" r="38" stroke="#D9BEFF" strokeOpacity="0.6" strokeWidth="0.8" strokeDasharray="3 2.5" />
      <circle cx="70" cy="110" r="28" stroke="#F4ECFF" strokeOpacity="0.78" strokeWidth="1" />
      <circle cx="70" cy="110" r="16" stroke="#E9DAFF" strokeOpacity="0.8" strokeWidth="0.9" />
      <circle cx="70" cy="110" r="5" fill="#F4ECFF" fillOpacity="0.92" />

      {/* 8-point star petals */}
      <path
        d="M70 68L77 103L112 110L77 117L70 152L63 117L28 110L63 103L70 68Z"
        stroke="#F4ECFF"
        strokeOpacity="0.9"
        strokeWidth="1"
        fill="#D6B4FF"
        fillOpacity="0.14"
      />
      <path
        d="M40 80L66 104L100 80L76 110L100 140L70 116L40 140L64 110L40 80Z"
        stroke="#E9DAFF"
        strokeOpacity="0.65"
        strokeWidth="0.85"
      />

      {/* Side sparkle accents */}
      <circle cx="24" cy="110" r="1.8" fill="#F4ECFF" />
      <circle cx="116" cy="110" r="1.8" fill="#F4ECFF" />
      <circle cx="26" cy="64" r="1.3" fill="#D9BEFF" />
      <circle cx="114" cy="64" r="1.3" fill="#D9BEFF" />
      <circle cx="26" cy="156" r="1.3" fill="#D9BEFF" />
      <circle cx="114" cy="156" r="1.3" fill="#D9BEFF" />
    </svg>
  );
}

export function SpreadBannerIllustration({ variant }: { variant: "one_card" | "three_card" }) {
  if (variant === "one_card") {
    return (
      <div className="relative w-full h-[116px] rounded-2xl overflow-hidden spread-banner-bg border border-[#9E75D0]/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="transform rotate-[44deg] translate-y-1 transition-transform duration-500 group-hover:rotate-[40deg] group-hover:scale-105 drop-shadow-[0_10px_24px_rgba(14,5,28,0.65)]">
            <OrnateMandalaCard className="w-[104px] h-[164px]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[116px] rounded-2xl overflow-hidden spread-banner-bg border border-[#9E75D0]/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
      <div className="absolute inset-0 flex items-end justify-center gap-0">
        <div className="transform -rotate-[22deg] translate-y-9 translate-x-3 transition-transform duration-500 group-hover:translate-y-7 drop-shadow-[0_10px_22px_rgba(14,5,28,0.65)]">
          <OrnateMandalaCard className="w-[82px] h-[130px]" />
        </div>
        <div className="transform -rotate-[22deg] translate-y-7 z-10 transition-transform duration-500 group-hover:translate-y-5 drop-shadow-[0_12px_26px_rgba(14,5,28,0.75)]">
          <OrnateMandalaCard className="w-[82px] h-[130px]" />
        </div>
        <div className="transform -rotate-[22deg] translate-y-9 -translate-x-3 transition-transform duration-500 group-hover:translate-y-7 drop-shadow-[0_10px_22px_rgba(14,5,28,0.65)]">
          <OrnateMandalaCard className="w-[82px] h-[130px]" />
        </div>
      </div>
    </div>
  );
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
      className={`group relative w-full h-full rounded-xl overflow-hidden border transition-all duration-300 text-left ${
        selected
          ? "border-[#f2cf66] shadow-[0_0_24px_rgba(242,207,102,0.45)] -translate-y-1.5 scale-[1.03]"
          : "border-[#b99cd6]/30 hover:border-[#e6d2ff]/70 hover:-translate-y-1"
      } bg-[#3d1f66]`}
    >
      <OrnateMandalaCard className="w-full h-full" />
      {!compact && (
        <span className="absolute bottom-2 inset-x-0 text-center text-[10px] tracking-[0.18em] text-[#f4ecff]/80 pointer-events-none">
          တားရော့
        </span>
      )}
      {badge && (
        <div className="absolute top-1.5 right-1.5 z-20 px-2 py-0.5 rounded-full bg-[#f2cf66] text-[#1b1124] text-[10px] font-bold shadow">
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
  const myanmarIndex = ["၁", "၂", "၃"][index] ?? String(index + 1);
  return (
    <div className="flex flex-col items-center">
      <div className="mb-2.5 flex items-center gap-2 text-center">
        <span className="text-xs font-semibold text-[#e6d2ff]">
          ကတ် ({myanmarIndex}) · {card.position}
        </span>
      </div>

      <div
        className="tarot-perspective w-full max-w-[230px] aspect-[2/3.15] cursor-pointer"
        onClick={onFlip}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onFlip();
          }
        }}
        aria-label={flipped ? `${card.name} ကတ်ဖွင့်ပြီး` : `${card.position} ကတ်လှန်ကြည့်ရန်`}
      >
        <div className={`tarot-card-inner ${flipped ? "is-flipped" : ""}`}>
          <div className="tarot-card-face">
            <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-[0_14px_34px_rgba(10,4,20,0.65)]">
              <OrnateMandalaCard className="w-full h-full" />
              <div className="absolute bottom-3 inset-x-0 flex justify-center">
                <span className="px-3 py-1 rounded-full bg-[#1b1124]/85 border border-[#e6d2ff]/35 text-[11px] font-medium text-[#f4ecff] backdrop-blur-sm">
                  လှန်ကြည့်ရန် နှိပ်ပါ
                </span>
              </div>
            </div>
          </div>

          <div className="tarot-card-face tarot-card-front">
            <div className="relative w-full h-full rounded-2xl border border-[#f2cf66]/60 bg-gradient-to-b from-[#3c2359] via-[#26153a] to-[#1a0e29] shadow-[0_18px_45px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col justify-between p-4">
              <div className="absolute inset-2 rounded-xl border border-[#e6d2ff]/25 pointer-events-none" />

              <div className="relative z-10 flex items-center justify-between text-[11px] text-[#f2cf66]">
                <span className="font-mono font-semibold">{card.numeral}</span>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/[0.08] border border-white/15 text-[#f4ecff]">
                  {card.arcana === "minor" ? "မိုင်နာ" : "မေဂျာ"}
                </span>
                <span>{card.element}</span>
              </div>

              <div
                className={`relative z-10 flex flex-col items-center justify-center my-auto transition-transform ${
                  card.upright ? "" : "rotate-180"
                }`}
              >
                <div className="p-3.5 rounded-full bg-[#6d459e]/30 border border-[#e6d2ff]/30 text-[#fae59c] shadow-[0_0_32px_rgba(185,156,214,0.28)]">
                  <MotifGlyph motif={card.motif} className="w-16 h-16" />
                </div>
              </div>

              <div className="relative z-10 text-center">
                <span
                  className={`inline-block mb-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                    card.upright
                      ? "bg-[#f2cf66]/15 text-[#fae59c] border border-[#f2cf66]/35"
                      : "bg-rose-400/15 text-rose-200 border border-rose-300/35"
                  }`}
                >
                  {card.upright ? "အတည့်" : "အပြောင်းပြန်"}
                </span>
                <h3 className="font-serif text-base font-semibold text-[#f8f5fc] leading-snug">
                  {card.name}
                </h3>
                <p className="text-[11px] text-[#cbb6e3] mt-0.5 leading-snug">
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
