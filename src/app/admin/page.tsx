"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  RefreshCw,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  supabase,
  type PaymentStatus,
  type TarotReadingRecord,
} from "@/lib/supabase";
import { CATEGORY_META } from "@/lib/tarot-deck";

const ADMIN_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || "2026";

export default function AdminDashboardPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  const [readings, setReadings] = useState<TarotReadingRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"all" | PaymentStatus>("all");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchReadings = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("tarot_readings")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      const typed = data as TarotReadingRecord[];
      setReadings(typed);
      const drafts: Record<string, string> = {};
      typed.forEach((r) => {
        drafts[r.id] = r.admin_note ?? "";
      });
      setNoteDrafts(drafts);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (unlocked) {
      fetchReadings();
    }
  }, [unlocked, fetchReadings]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setUnlocked(true);
      setPinError(null);
    } else {
      setPinError("PIN နံပါတ် မှားယွင်းနေပါသည်။ (မူလ PIN မှာ 2026 ဖြစ်ပါသည်)");
    }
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
    const total = readings.length;
    const pending = readings.filter((r) => r.payment_status === "pending_verification").length;
    const verified = readings.filter((r) => r.payment_status === "verified").length;
    const verifiedMmk = readings
      .filter((r) => r.payment_status === "verified")
      .reduce((sum, r) => sum + (r.amount_mmk || 0), 0);
    return { total, pending, verified, verifiedMmk };
  }, [readings]);

  const filteredReadings = useMemo(() => {
    if (filter === "all") return readings;
    return readings.filter((r) => r.payment_status === filter);
  }, [readings, filter]);

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-panel rounded-3xl max-w-md w-full p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#e2c285]">
              <Lock className="w-3.5 h-3.5" />
              စတူဒီယို စီမံခန့်ခွဲမှု
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs text-white/60 hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              ပင်မစာမျက်နှာသို့
            </Link>
          </div>

          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#f7f3ea] leading-snug">
              ငွေပေးချေမှု စစ်ဆေးအတည်ပြုရန်
            </h1>
            <p className="text-xs text-white/65 mt-2 leading-relaxed">
              KBZPay / WavePay / AYA Pay (၅,၀၀၀ ကျပ် / ၁၀,၀၀၀ ကျပ်) ငွေလွှဲပြေစာများကို စစ်ဆေးရန်နှင့် ဆရာ၏ မှတ်ချက်ထည့်ရန် PIN နံပါတ် ရိုက်ထည့်ပါ။
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN နံပါတ်ထည့်ပါ (မူလ: 2026)"
              className="w-full rounded-xl bg-black/45 border border-white/15 px-4 py-3 text-sm tracking-widest text-white placeholder:text-white/30 focus:outline-none focus:border-[#e2c285]"
            />
            {pinError && <p className="text-xs text-rose-300">{pinError}</p>}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#e2c285] to-[#c99c52] text-[#0b0d17] text-sm font-bold hover:brightness-105 transition-all"
            >
              ဝင်ရောက်ရန်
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
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#e2c285] hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            မေးကြည့် (May Kyi) ပင်မစာမျက်နှာသို့
          </Link>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#f7f3ea]">
            မေးကြည့် (May Kyi) စီမံခန့်ခွဲမှု · ဟောစာတမ်းနှင့် ငွေပေးချေမှုများ
          </h1>
        </div>
        <button
          type="button"
          onClick={fetchReadings}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-xl border border-[#e2c285]/30 bg-[#e2c285]/10 text-xs font-semibold text-[#f3dfb6] hover:bg-[#e2c285]/20"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          ပြန်လည်စစ်ဆေးရန်
        </button>
      </div>

      <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-[#e2c285]/25">
        <div className="text-xs text-white/75 leading-relaxed">
          <strong className="text-[#f3dfb6]">Telegram Admin Bot (@MayKyibot):</strong>{" "}
          Telegram မှတစ်ဆင့် ငွေလွှဲပြေစာများကို တိုက်ရိုက် Approve / Reject လုပ်ရန် Bot ကို ဖွင့်ပြီး <code className="px-1.5 py-0.5 rounded bg-black/40 text-[#e2c285]">/start</code> နှိပ်ထားပါ။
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
          <div className="text-xs text-white/60">စုစုပေါင်း ဟောစာတမ်း</div>
          <div className="font-serif text-3xl font-semibold text-[#f7f3ea] mt-1">
            {stats.total}
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-amber-200/80">စစ်ဆေးရန် ကျန်ရှိ</div>
          <div className="font-serif text-3xl font-semibold text-amber-200 mt-1">
            {stats.pending}
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-emerald-300/80">အတည်ပြုပြီး</div>
          <div className="font-serif text-3xl font-semibold text-emerald-300 mt-1">
            {stats.verified}
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs text-[#e2c285]/80">အတည်ပြုပြီး ဝင်ငွေ</div>
          <div className="font-serif text-2xl sm:text-3xl font-semibold text-[#f3dfb6] mt-1">
            {stats.verifiedMmk.toLocaleString()} ကျပ်
          </div>
        </div>
      </div>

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
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              filter === tab.id
                ? "border-[#e2c285] bg-[#e2c285]/15 text-[#f8ecd2]"
                : "border-white/10 bg-white/[0.02] text-white/65 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filteredReadings.length === 0 ? (
          <div className="glass-panel rounded-3xl p-10 text-center text-sm text-white/60">
            <Sparkles className="w-6 h-6 text-[#e2c285] mx-auto mb-2" />
            ဤကဏ္ဍတွင် ဟောစာတမ်း မရှိသေးပါ။
          </div>
        ) : (
          filteredReadings.map((reading) => (
            <div
              key={reading.id}
              className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-black/45 border border-[#e2c285]/30 text-[#f3dfb6]">
                      {reading.reading_code}
                    </span>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-white/[0.06] text-white/85">
                      {CATEGORY_META[reading.category].label}
                    </span>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-white/[0.06] text-[#e2c285]">
                      {reading.payment_method} · {reading.amount_mmk.toLocaleString()} ကျပ်
                    </span>
                    {reading.payment_status === "verified" && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                        <CheckCircle2 className="w-3 h-3" /> အတည်ပြုပြီး
                      </span>
                    )}
                    {reading.payment_status === "pending_verification" && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-200 border border-amber-400/30">
                        <Clock className="w-3 h-3" /> စစ်ဆေးနေဆဲ
                      </span>
                    )}
                    {reading.payment_status === "rejected" && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-200 border border-rose-400/30">
                        <XCircle className="w-3 h-3" /> ပယ်ဖျက်ပြီး
                      </span>
                    )}
                  </div>

                  <h3 className="font-serif text-xl font-semibold text-[#f7f3ea]">
                    {reading.seeker_name}{" "}
                    {reading.contact_info && (
                      <span className="text-xs font-sans font-normal text-white/55">
                        · {reading.contact_info}
                      </span>
                    )}
                  </h3>
                  <p className="text-sm text-white/80 leading-relaxed">
                    &ldquo;{reading.question}&rdquo;
                  </p>
                  <div className="text-xs text-white/55 flex flex-wrap gap-3 pt-1">
                    <span>
                      ငွေလွှဲအမှတ်:{" "}
                      <strong className="text-white/85">
                        {reading.transaction_ref || "မထည့်ထားပါ"}
                      </strong>
                    </span>
                    <span>
                      ကျသောကတ်များ:{" "}
                      <strong className="text-[#f3dfb6]">
                        {reading.cards_drawn.length > 0
                          ? reading.cards_drawn.map((c) => c.name).join(" · ")
                          : "ကတ်မရွေးရသေးပါ (ငွေအတည်ပြုပြီးမှ ရွေးမည်)"}
                      </strong>
                    </span>
                    <span>{new Date(reading.created_at).toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {reading.receipt_url && (
                    <a
                      href={reading.receipt_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[#e2c285]/50 text-xs text-white/85"
                    >
                      ပြေစာကြည့်ရန် <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={savingId === reading.id}
                    onClick={() =>
                      updateReading(reading.id, { payment_status: "verified" })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-semibold text-emerald-200 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    အတည်ပြုရန်
                  </button>
                  <button
                    type="button"
                    disabled={savingId === reading.id}
                    onClick={() =>
                      updateReading(reading.id, { payment_status: "rejected" })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-semibold text-rose-200 disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    ပယ်ဖျက်ရန်
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-white/10">
                <input
                  type="text"
                  value={noteDrafts[reading.id] ?? ""}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({
                      ...prev,
                      [reading.id]: e.target.value,
                    }))
                  }
                  placeholder="တားရော့ဆရာ၏ အထူးမှတ်ချက် ထည့်သွင်းရန် (ကုဒ်ဖြင့် ပြန်ကြည့်သူ မြင်တွေ့ရမည်)..."
                  className="flex-1 rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#e2c285]"
                />
                <button
                  type="button"
                  disabled={savingId === reading.id}
                  onClick={() =>
                    updateReading(reading.id, {
                      admin_note: noteDrafts[reading.id]?.trim() || "",
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#e2c285]/35 bg-[#e2c285]/12 hover:bg-[#e2c285]/22 text-xs font-semibold text-[#f3dfb6] disabled:opacity-50 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  မှတ်ချက်သိမ်းရန်
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
