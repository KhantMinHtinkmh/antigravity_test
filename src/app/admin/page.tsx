"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coins,
  ExternalLink,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  supabase,
  type CoinTopupRecord,
  type PaymentStatus,
  type TarotReadingRecord,
} from "@/lib/supabase";
import { CATEGORY_META } from "@/lib/tarot-deck";

export default function AdminDashboardPage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const unlocked = Boolean(adminEmail);

  const [section, setSection] = useState<"topups" | "readings">("topups");
  const [topups, setTopups] = useState<CoinTopupRecord[]>([]);
  const [readings, setReadings] = useState<TarotReadingRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"all" | PaymentStatus>("all");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [{ data: topupData }, { data: readingData }] = await Promise.all([
      supabase.from("coin_topups").select("*").order("created_at", { ascending: false }),
      supabase.from("tarot_readings").select("*").order("created_at", { ascending: false }),
    ]);

    if (topupData) {
      setTopups(topupData as CoinTopupRecord[]);
    }
    if (readingData) {
      const typed = readingData as TarotReadingRecord[];
      setReadings(typed);
      const drafts: Record<string, string> = {};
      typed.forEach((r) => {
        drafts[r.id] = r.admin_note ?? "";
      });
      setNoteDrafts(drafts);
    }
    setLoading(false);
  }, []);

  const verifyAdminSession = useCallback(async () => {
    setAuthChecking(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) {
        setAdminEmail(null);
        return;
      }

      const { data: profile } = await supabase
        .from("tarot_profiles")
        .select("role, email")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.role === "admin") {
        setAdminEmail(profile.email || user.email || "Admin");
        setAuthError(null);
      } else {
        setAdminEmail(null);
      }
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    verifyAdminSession();
  }, [verifyAdminSession]);

  useEffect(() => {
    if (unlocked) {
      fetchAll();
    }
  }, [unlocked, fetchAll]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSigningIn(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailInput.trim(),
        password: passwordInput,
      });

      if (error || !data.user) {
        setAuthError("Admin အီးမေးလ် သို့မဟုတ် စကားဝှက် မှားယွင်းနေပါသည်။");
        return;
      }

      const { data: profile } = await supabase
        .from("tarot_profiles")
        .select("role, email")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.role !== "admin") {
        await supabase.auth.signOut();
        setAdminEmail(null);
        setAuthError("ဤအကောင့်တွင် Admin ခွင့်ပြုချက် မရှိပါ။");
        return;
      }

      setAdminEmail(profile.email || data.user.email || "Admin");
      setPasswordInput("");
    } finally {
      setSigningIn(false);
    }
  };

  const handleAdminSignOut = async () => {
    await supabase.auth.signOut();
    setAdminEmail(null);
  };

  const handleApproveTopup = async (topupId: string) => {
    setSavingId(topupId);
    const { error } = await supabase.rpc("approve_coin_topup", { p_topup_id: topupId });
    if (!error) {
      await fetchAll();
    }
    setSavingId(null);
  };

  const handleRejectTopup = async (topupId: string) => {
    setSavingId(topupId);
    const { error } = await supabase
      .from("coin_topups")
      .update({ status: "rejected", updated_at: new Date().toISOString() })
      .eq("id", topupId);
    if (!error) {
      await fetchAll();
    }
    setSavingId(null);
  };

  const updateReading = async (
    id: string,
    updates: { payment_status?: PaymentStatus; admin_note?: string }
  ) => {
    setSavingId(id);
    const { data, error } = await supabase
      .from("tarot_readings")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (!error && data) {
      setReadings((prev) =>
        prev.map((r) => (r.id === id ? (data as TarotReadingRecord) : r))
      );
    }
    setSavingId(null);
  };

  const stats = useMemo(() => {
    const pendingTopups = topups.filter((t) => t.status === "pending_verification").length;
    const approvedTopupMmk = topups
      .filter((t) => t.status === "approved")
      .reduce((sum, t) => sum + (t.amount_mmk || 0), 0);
    const totalReadings = readings.length;
    const directReadingMmk = readings
      .filter((r) => r.payment_status === "verified" && !r.transaction_ref?.startsWith("COINS-"))
      .reduce((sum, r) => sum + (r.amount_mmk || 0), 0);
    return {
      pendingTopups,
      totalTopups: topups.length,
      totalReadings,
      totalRevenueMmk: approvedTopupMmk + directReadingMmk,
    };
  }, [topups, readings]);

  const filteredReadings = useMemo(() => {
    if (filter === "all") return readings;
    return readings.filter((r) => r.payment_status === filter);
  }, [readings, filter]);

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-panel rounded-3xl px-8 py-6 text-xs text-[#cbb6e3]">
          Admin ခွင့်ပြုချက် စစ်ဆေးနေပါသည်...
        </div>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-panel rounded-3xl max-w-md w-full p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <img
              src="/may-kyi-logo.png"
              alt="မေးကြည့်"
              className="h-11 w-auto object-contain select-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
            />
            <Link href="/" className="inline-flex items-center gap-1 text-xs text-white/60 hover:text-white">
              <ArrowLeft className="w-3.5 h-3.5" />
              ပင်မစာမျက်နှာသို့
            </Link>
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#fae59c] mb-1.5">
              <Lock className="w-3.5 h-3.5" />
              Admin Only · စီမံခန့်ခွဲမှု ဝင်ရောက်ရန်
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#f8f5fc] leading-snug">
              Admin အကောင့်ဖြင့် ဝင်ရောက်ပါ
            </h1>
            <p className="text-xs text-white/65 mt-2 leading-relaxed">
              ခွင့်ပြုချက်ရ Admin အကောင့်ဖြင့်သာ ဒင်္ဂါးဖြည့်ပြေစာများနှင့် ဟောစာတမ်းများကို စီမံခန့်ခွဲနိုင်ပါသည်။
            </p>
          </div>
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-[#a894c0] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Admin အီးမေးလ်"
                className="w-full rounded-xl bg-black/45 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66]"
              />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#a894c0] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Admin စကားဝှက်"
                className="w-full rounded-xl bg-black/45 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66]"
              />
            </div>
            {authError && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                {authError}
              </div>
            )}
            <button
              type="submit"
              disabled={signingIn}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#f2cf66] to-[#d9a73b] text-[#1b1124] text-sm font-bold hover:brightness-105 disabled:opacity-60 transition-all"
            >
              {signingIn ? "စစ်ဆေးနေပါသည်..." : "Admin ဝင်ရောက်ရန်"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#fae59c] hover:underline mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            မေးကြည့် (May Kyi) ပင်မစာမျက်နှာသို့
          </Link>
          <div className="flex items-center gap-3">
            <img
              src="/may-kyi-logo.png"
              alt="မေးကြည့်"
              className="h-12 w-auto object-contain select-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
            />
            <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#f8f5fc]">
              စီမံခန့်ခွဲမှု
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <span className="text-xs text-[#cbb6e3] px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10">
            {adminEmail}
          </span>
          <button
            type="button"
            onClick={fetchAll}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#f2cf66]/35 bg-[#54376a] text-xs font-semibold text-white hover:bg-[#664480]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            ပြန်စစ်ရန်
          </button>
          <button
            type="button"
            onClick={handleAdminSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-400/35 bg-rose-500/15 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
          >
            <LogOut className="w-3.5 h-3.5" />
            ထွက်ရန်
          </button>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-white/80 leading-relaxed">
          <strong className="text-[#fae59c]">Telegram Admin Bot (@MayKyibot):</strong>{" "}
          ဒင်္ဂါးဖြည့်ပြေစာများကို Telegram မှ တိုက်ရိုက် Approve လုပ်လိုက်သည်နှင့် အသုံးပြုသူအကောင့်ထဲသို့ ဒင်္ဂါးများ ချက်ချင်းဝင်သွားပါမည်။
        </div>
        <a
          href="https://t.me/MayKyibot"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-xs font-semibold text-sky-200 shrink-0"
        >
          @MayKyibot ဖွင့်ရန် <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-amber-200/80">စစ်ဆေးရန် Top-Up</div>
          <div className="font-serif text-3xl font-semibold text-amber-200 mt-1">
            {stats.pendingTopups}
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-white/65">စုစုပေါင်း Top-Up</div>
          <div className="font-serif text-3xl font-semibold text-[#f8f5fc] mt-1">
            {stats.totalTopups}
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-emerald-300/80">စုစုပေါင်း ဟောစာတမ်း</div>
          <div className="font-serif text-3xl font-semibold text-emerald-300 mt-1">
            {stats.totalReadings}
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-[#fae59c]/80">အတည်ပြုပြီး ဝင်ငွေ</div>
          <div className="font-serif text-2xl sm:text-3xl font-semibold text-[#fae59c] mt-1">
            {stats.totalRevenueMmk.toLocaleString()} ကျပ်
          </div>
        </div>
      </div>

      {/* Section Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSection("topups")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
            section === "topups"
              ? "border-[#f2cf66] bg-[#54376a] text-white"
              : "border-white/10 bg-[#261734] text-white/65 hover:text-white"
          }`}
        >
          <Coins className="w-4 h-4 text-[#fae59c]" />
          ဒင်္ဂါးဖြည့်သွင်းမှုများ ({topups.length})
        </button>
        <button
          type="button"
          onClick={() => setSection("readings")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
            section === "readings"
              ? "border-[#f2cf66] bg-[#54376a] text-white"
              : "border-white/10 bg-[#261734] text-white/65 hover:text-white"
          }`}
        >
          <Sparkles className="w-4 h-4 text-[#fae59c]" />
          ဟောစာတမ်းများ ({readings.length})
        </button>
      </div>

      {/* COIN TOP-UPS SECTION */}
      {section === "topups" && (
        <div className="space-y-4">
          {topups.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm text-white/60">
              ဒင်္ဂါးဖြည့်သွင်းမှု မရှိသေးပါ။
            </div>
          ) : (
            topups.map((t) => (
              <div key={t.id} className="glass-panel rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-black/45 border border-[#f2cf66]/30 text-[#fae59c]">
                      {t.topup_code}
                    </span>
                    <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-[#432b56] text-[#e8daf7]">
                      {t.wallet_id}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#f2cf66]/15 text-[#fae59c]">
                      +{t.coins} Coins · {t.amount_mmk.toLocaleString()} ကျပ်
                    </span>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-white/[0.06] text-white/85">
                      {t.payment_method}
                    </span>
                    {t.status === "approved" && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                        <CheckCircle2 className="w-3 h-3" /> ထည့်သွင်းပြီး
                      </span>
                    )}
                    {t.status === "pending_verification" && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-200 border border-amber-400/30">
                        <Clock className="w-3 h-3" /> စစ်ဆေးနေဆဲ
                      </span>
                    )}
                    {t.status === "rejected" && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-200 border border-rose-400/30">
                        <XCircle className="w-3 h-3" /> ပယ်ဖျက်ပြီး
                      </span>
                    )}
                  </div>
                  <div className="text-base font-semibold text-white">
                    {t.user_name}
                    {t.transaction_ref && (
                      <span className="text-xs font-mono font-normal text-white/65 ml-2">
                        · Ref: {t.transaction_ref}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-white/50">
                    {new Date(t.created_at).toLocaleString()}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {t.receipt_url && (
                    <a
                      href={t.receipt_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[#f2cf66]/50 text-xs text-white/85"
                    >
                      ပြေစာကြည့်ရန် <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {t.status !== "approved" && (
                    <button
                      type="button"
                      disabled={savingId === t.id}
                      onClick={() => handleApproveTopup(t.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-semibold text-emerald-200 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve (+{t.coins} Coins)
                    </button>
                  )}
                  {t.status === "pending_verification" && (
                    <button
                      type="button"
                      disabled={savingId === t.id}
                      onClick={() => handleRejectTopup(t.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-semibold text-rose-200 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      ပယ်ဖျက်ရန်
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* READINGS SECTION */}
      {section === "readings" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "အားလုံး" },
                { id: "pending_verification", label: "စစ်ဆေးရန် ကျန်ရှိ" },
                { id: "verified", label: "အတည်ပြုပြီး" },
                { id: "rejected", label: "ပယ်ဖျက်ပြီး" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  filter === tab.id
                    ? "border-[#f2cf66] bg-[#54376a] text-white"
                    : "border-white/10 bg-[#261734] text-white/65 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredReadings.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm text-white/60">
              ဤကဏ္ဍတွင် ဟောစာတမ်း မရှိသေးပါ။
            </div>
          ) : (
            filteredReadings.map((reading) => (
              <div key={reading.id} className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-black/45 border border-[#f2cf66]/30 text-[#fae59c]">
                        {reading.reading_code}
                      </span>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-white/[0.06] text-white/85">
                        {CATEGORY_META[reading.category].label}
                      </span>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-white/[0.06] text-[#fae59c]">
                        {reading.transaction_ref?.startsWith("COINS-")
                          ? reading.transaction_ref
                          : `${reading.payment_method} · ${reading.amount_mmk.toLocaleString()} ကျပ်`}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#f8f5fc]">
                      {reading.seeker_name}
                    </h3>
                    <p className="text-sm text-white/80 leading-relaxed">
                      &ldquo;{reading.question}&rdquo;
                    </p>
                    <div className="text-xs text-white/55">
                      ကျသောကတ်များ:{" "}
                      <strong className="text-[#fae59c]">
                        {reading.cards_drawn.length > 0
                          ? reading.cards_drawn.map((c) => c.name).join(" · ")
                          : "ကတ်မရွေးရသေးပါ"}
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-white/10">
                  <input
                    type="text"
                    value={noteDrafts[reading.id] ?? ""}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [reading.id]: e.target.value }))
                    }
                    placeholder="တားရော့ဆရာ၏ အထူးမှတ်ချက် ထည့်သွင်းရန်..."
                    className="flex-1 rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#f2cf66]"
                  />
                  <button
                    type="button"
                    disabled={savingId === reading.id}
                    onClick={() =>
                      updateReading(reading.id, {
                        admin_note: noteDrafts[reading.id]?.trim() || "",
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#f2cf66]/35 bg-[#54376a] hover:bg-[#664480] text-xs font-semibold text-white disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    မှတ်ချက်သိမ်းရန်
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
