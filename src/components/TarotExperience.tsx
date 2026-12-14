"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Heart,
  RefreshCw,
  Search,
  Send,
  Shield,
  Sparkles,
  Star,
  XCircle,
} from "lucide-react";
import {
  supabase,
  type PaymentMethod,
  type ReadingCategory,
  type TarotReadingRecord,
} from "@/lib/supabase";
import {
  CATEGORY_META,
  FULL_TAROT_DECK,
  generateReadingCode,
  getBurmeseBirthProfile,
} from "@/lib/tarot-deck";
import {
  getExpectedCardCount,
  SPREAD_META,
  type SpreadType,
} from "@/lib/spreads";
import {
  MotifGlyph,
  SpreadBannerIllustration,
  TarotCardBack,
  TarotFlipCard,
} from "./TarotCardArtwork";
import {
  PAYMENT_ACCOUNTS,
  PaymentPanel,
  type PaymentFormState,
} from "./PaymentPanel";

type AppTab = "menu" | "reading" | "result" | "payinfo";
type ReadingStep = "question" | "payment" | "waiting" | "draw";

const CATEGORY_ICONS: Record<ReadingCategory, React.ReactNode> = {
  love: <Heart className="w-4 h-4 text-rose-300" />,
  education: <BookOpen className="w-4 h-4 text-sky-300" />,
  business: <Briefcase className="w-4 h-4 text-emerald-300" />,
};

function TarotCardsNavIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <rect x="4" y="4.5" width="10" height="14.5" rx="2" transform="rotate(-12 9 11.75)" fillOpacity="0.65" />
      <rect x="9.5" y="4.5" width="10.5" height="15" rx="2.2" transform="rotate(8 14.75 12)" />
      <circle cx="14.7" cy="12" r="2.1" fill="#432b56" />
    </svg>
  );
}

function ResultNavIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.6L13.4 10.6L16.4 12L13.4 13.4L12 16.4L10.6 13.4L7.6 12L10.6 10.6L12 7.6Z" fill="#432b56" />
    </svg>
  );
}

export function TarotExperience() {
  const [activeTab, setActiveTab] = useState<AppTab>("menu");
  const [spread, setSpread] = useState<SpreadType>("three_card");
  const [step, setStep] = useState<ReadingStep>("question");

  const [category, setCategory] = useState<ReadingCategory>("love");
  const [seekerName, setSeekerName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [question, setQuestion] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const birthProfile = useMemo(() => getBurmeseBirthProfile(birthDate), [birthDate]);

  const [payment, setPayment] = useState<PaymentFormState>({
    paymentMethod: "KBZPay",
    transactionRef: "",
    receiptFile: null,
  });

  // Free Daily 1-Card Pull (Labyrinthos / Sanctuary style freemium hook from full 78-card RWS deck)
  const [dailyRevealed, setDailyRevealed] = useState(false);
  const dailyCard = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    let h = 0;
    for (let i = 0; i < today.length; i++) {
      h = (h * 31 + today.charCodeAt(i)) >>> 0;
    }
    return FULL_TAROT_DECK[h % FULL_TAROT_DECK.length];
  }, []);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [telegramStatus, setTelegramStatus] = useState<"idle" | "sent" | "pending_setup">("idle");

  const [pendingReading, setPendingReading] = useState<TarotReadingRecord | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const [deckOrder, setDeckOrder] = useState<number[]>(() =>
    Array.from({ length: 12 }, (_, i) => i)
  );
  const [selectedSlots, setSelectedSlots] = useState<number[]>([]);
  const [shuffling, setShuffling] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [drawError, setDrawError] = useState<string | null>(null);

  const [activeReading, setActiveReading] = useState<TarotReadingRecord | null>(null);
  const [flippedIndices, setFlippedIndices] = useState<boolean[]>([false, false, false]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  const [showLookupForm, setShowLookupForm] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const spreadMeta = SPREAD_META[spread];
  const categoryMeta = CATEGORY_META[category];

  const expectedCardCount = useMemo(() => {
    if (pendingReading) return getExpectedCardCount(pendingReading.amount_mmk);
    return spreadMeta.cardCount;
  }, [pendingReading, spreadMeta.cardCount]);

  const headerTitle = useMemo(() => {
    switch (activeTab) {
      case "menu":
        return "မေးကြည့်";
      case "reading":
        return `${spreadMeta.title} · ${spreadMeta.priceLabel}`;
      case "result":
        return "ဟောစာတမ်း ရလဒ်";
      case "payinfo":
        return "ငွေလွှဲ & လမ်းညွှန်";
    }
  }, [activeTab, spreadMeta.priceLabel, spreadMeta.title]);

  const startSpread = (chosen: SpreadType) => {
    setSpread(chosen);
    setSelectedSlots([]);
    setPendingReading(null);
    setStep("question");
    setFormError(null);
    setSubmitError(null);
    setDrawError(null);
    setTelegramStatus("idle");
    setActiveTab("reading");
  };

  // Poll Supabase every 3s while on waiting screen so Telegram Approve unlocks automatically
  const checkVerificationStatus = useCallback(
    async (readingId: string, showSpinner = false) => {
      if (showSpinner) setCheckingStatus(true);
      try {
        const { data } = await supabase
          .from("tarot_readings")
          .select("*")
          .eq("id", readingId)
          .maybeSingle();

        if (data) {
          const updated = data as TarotReadingRecord;
          setPendingReading(updated);
          if (updated.payment_status === "verified") {
            const needed = getExpectedCardCount(updated.amount_mmk);
            if (Array.isArray(updated.cards_drawn) && updated.cards_drawn.length >= needed) {
              setActiveReading(updated);
              setFlippedIndices(updated.cards_drawn.map(() => true));
              setActiveTab("result");
            } else {
              setSelectedSlots([]);
              setStep("draw");
            }
          }
        }
      } finally {
        if (showSpinner) setCheckingStatus(false);
      }
    },
    []
  );

  useEffect(() => {
    if (activeTab !== "reading" || step !== "waiting" || !pendingReading) return;
    if (pendingReading.payment_status !== "pending_verification") return;

    const readingId = pendingReading.id;
    const timer = setInterval(() => {
      checkVerificationStatus(readingId, false);
    }, 3000);

    const channel = supabase
      .channel(`reading-status-${readingId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "tarot_readings",
          filter: `id=eq.${readingId}`,
        },
        (payload) => {
          const updated = payload.new as TarotReadingRecord;
          setPendingReading(updated);
          if (updated.payment_status === "verified") {
            setSelectedSlots([]);
            setStep("draw");
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [activeTab, step, pendingReading, checkVerificationStatus]);

  const handleProceedToPayment = () => {
    if (!seekerName.trim()) {
      setFormError("ကျေးဇူးပြု၍ သင့်အမည်ကို ထည့်သွင်းပေးပါ။");
      return;
    }
    if (question.trim().length < 5) {
      setFormError("သင်သိလိုသော မေးခွန်းကို အနည်းငယ် ပြည့်ပြည့်စုံစုံ ရေးပေးပါ။");
      return;
    }
    setFormError(null);
    setSubmitError(null);
    setStep("payment");
  };

  const handleSubmitPayment = async () => {
    if (payment.transactionRef.trim().length < 4 && !payment.receiptFile) {
      setSubmitError(
        "ကျေးဇူးပြု၍ ငွေလွှဲအမှတ်စဉ် (နောက်ဆုံး ၆ လုံး) ထည့်ပါ သို့မဟုတ် ငွေလွှဲပြေစာပုံ တင်ပေးပါ။"
      );
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const readingCode = generateReadingCode();
      let receiptUrl: string | null = null;

      if (payment.receiptFile) {
        const ext = payment.receiptFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const filePath = `${readingCode.toLowerCase()}-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("tarot-receipts")
          .upload(filePath, payment.receiptFile, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) {
          throw new Error(`ပြေစာပုံတင်ရာတွင် အမှားဖြစ်ပွားပါသည်: ${uploadError.message}`);
        }

        const { data: urlData } = supabase.storage
          .from("tarot-receipts")
          .getPublicUrl(filePath);
        receiptUrl = urlData.publicUrl;
      }

      const payload = {
        reading_code: readingCode,
        seeker_name: seekerName.trim(),
        birth_date: birthDate || null,
        zodiac_sign: birthProfile || null,
        contact_info: contactInfo.trim() || null,
        category,
        question: question.trim(),
        amount_mmk: spreadMeta.amountMmk,
        payment_method: payment.paymentMethod,
        transaction_ref: payment.transactionRef.trim() || null,
        receipt_url: receiptUrl,
        payment_status: "pending_verification" as const,
        cards_drawn: [],
        synthesis: "",
        action_steps: [],
      };

      const { data, error } = await supabase
        .from("tarot_readings")
        .insert(payload)
        .select("*")
        .single();

      if (error || !data) {
        throw new Error(error?.message || "ငွေပေးချေမှု သိမ်းဆည်း၍ မရပါ။");
      }

      const created = data as TarotReadingRecord;
      setPendingReading(created);
      setStep("waiting");

      // Notify Admin via Telegram Bot (@MayKyibot)
      try {
        const notifyRes = await fetch("/api/telegram/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ readingId: created.id }),
        });
        const notifyJson = (await notifyRes.json()) as { sent?: boolean };
        setTelegramStatus(notifyJson.sent ? "sent" : "pending_setup");
      } catch {
        setTelegramStatus("pending_setup");
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "ငွေပေးချေမှု ပေးပို့ရာတွင် အမှားအယွင်း ဖြစ်ပွားပါသည်။ ထပ်မံကြိုးစားကြည့်ပါ။"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleShuffle = () => {
    setShuffling(true);
    setSelectedSlots([]);
    setTimeout(() => {
      setDeckOrder((prev) => {
        const copy = [...prev];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      });
      setShuffling(false);
    }, 320);
  };

  const handleSelectSlot = (slot: number) => {
    if (selectedSlots.includes(slot)) {
      setSelectedSlots(selectedSlots.filter((s) => s !== slot));
      return;
    }
    if (selectedSlots.length >= expectedCardCount) return;
    setSelectedSlots([...selectedSlots, slot]);
  };

  const handleConfirmDraw = async () => {
    if (!pendingReading || selectedSlots.length !== expectedCardCount) return;

    setDrawing(true);
    setDrawError(null);
    try {
      const res = await fetch("/api/readings/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          readingId: pendingReading.id,
          selectedSlots,
        }),
      });
      const json = (await res.json()) as { reading?: TarotReadingRecord; error?: string };
      if (!res.ok || !json.reading) {
        throw new Error(json.error || "ကတ်ဖွင့်ရာတွင် အမှားဖြစ်ပွားပါသည်။");
      }

      setActiveReading(json.reading);
      setPendingReading(null);
      setFlippedIndices(json.reading.cards_drawn.map(() => false));
      setShowLookupForm(false);
      setActiveTab("result");
    } catch (err) {
      setDrawError(err instanceof Error ? err.message : "ကတ်ဖွင့်ရာတွင် အမှားဖြစ်ပွားပါသည်။");
    } finally {
      setDrawing(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupCode.trim().toUpperCase();
    if (!cleaned) return;

    setLookupLoading(true);
    setLookupError(null);
    try {
      const { data, error } = await supabase
        .from("tarot_readings")
        .select("*")
        .eq("reading_code", cleaned)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!data) {
        setLookupError(`"${cleaned}" ကုဒ်နံပါတ်ဖြင့် ဟောစာတမ်း မတွေ့ရှိပါ။ ကုဒ်ကို ပြန်စစ်ပေးပါ။`);
        return;
      }

      const record = data as TarotReadingRecord;
      const needed = getExpectedCardCount(record.amount_mmk);
      setCategory(record.category);
      setSpread(needed === 1 ? "one_card" : "three_card");

      if (record.payment_status === "pending_verification" || record.payment_status === "rejected") {
        setPendingReading(record);
        setStep("waiting");
        setShowLookupForm(false);
        setActiveTab("reading");
        return;
      }

      if (record.payment_status === "verified" && (!record.cards_drawn || record.cards_drawn.length < needed)) {
        setPendingReading(record);
        setSelectedSlots([]);
        setStep("draw");
        setShowLookupForm(false);
        setActiveTab("reading");
        return;
      }

      setActiveReading(record);
      setFlippedIndices(record.cards_drawn.map(() => true));
      setShowLookupForm(false);
      setActiveTab("result");
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "ဟောစာတမ်း ရှာဖွေ၍ မရပါ။");
    } finally {
      setLookupLoading(false);
    }
  };

  const resetReading = () => {
    setStep("question");
    setSelectedSlots([]);
    setPendingReading(null);
    setSubmitError(null);
    setFormError(null);
    setDrawError(null);
    setTelegramStatus("idle");
    setPayment({ paymentMethod: "KBZPay", transactionRef: "", receiptFile: null });
    setActiveTab("menu");
  };

  const allFlipped = useMemo(
    () => flippedIndices.length > 0 && flippedIndices.every(Boolean),
    [flippedIndices]
  );

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const copyAccountPhone = async (method: PaymentMethod, phone: string) => {
    try {
      await navigator.clipboard.writeText(phone.replace(/-/g, ""));
      setCopiedPhone(method);
      setTimeout(() => setCopiedPhone(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center sm:py-6 sm:px-4">
      <div className="w-full sm:max-w-[430px] min-h-screen sm:min-h-[820px] sm:max-h-[92vh] bg-[#170e22] sm:rounded-[38px] sm:border sm:border-white/12 sm:shadow-[0_32px_90px_rgba(4,1,12,0.88)] flex flex-col overflow-hidden relative">
        {/* MODERN FROSTED HEADER */}
        <header className="bg-[#281838]/90 backdrop-blur-xl border-b border-white/10 px-5 pt-5 pb-4 flex items-center justify-between gap-3 shrink-0 z-20">
          <button
            type="button"
            onClick={() => setActiveTab("menu")}
            className="text-left group"
          >
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#f2cf66]/25 to-[#8c52d6]/25 border border-[#f2cf66]/30 flex items-center justify-center text-[#fae59c]">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <h1 className="text-[17px] font-semibold tracking-tight text-white leading-tight group-hover:text-[#fae59c] transition-colors">
                  {headerTitle}
                </h1>
                {activeTab === "menu" && (
                  <p className="text-[11px] text-[#baa6d1] leading-none mt-0.5">
                    ခေတ်မီ တားရော့ဗေဒင်
                  </p>
                )}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowLookupForm(true);
              setActiveTab("result");
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/12 text-xs font-medium text-white transition-colors shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-[#fae59c]" />
            <span>ကုဒ်ရှာရန်</span>
          </button>
        </header>

        {/* MAIN SCROLLABLE CONTENT */}
        <main className="flex-1 overflow-y-auto px-5 pt-5 pb-6 space-y-5">
          {/* ================= TAB 1: MENU (SPREADS) ================= */}
          {activeTab === "menu" && (
            <div className="space-y-5">
              {/* Clean Intro */}
              <div className="space-y-1">
                <h2 className="text-[18px] font-semibold text-white tracking-tight">
                  ဟောစာတမ်း ရွေးချယ်ရန်
                </h2>
                <p className="text-xs text-[#baa6d1] leading-relaxed">
                  အချစ်ရေး၊ ပညာရေးနှင့် စီးပွားရေး မေးခွန်းများအတွက် တားရော့ကတ် ၇၈ ကတ်ဖြင့် ဖြေကြားပေးပါသည်။
                </p>
              </div>

              {/* Modern Unified Spread Cards */}
              {(["three_card", "one_card"] as SpreadType[]).map((key) => {
                const item = SPREAD_META[key];
                const isRecommended = key === "three_card";
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => startSpread(key)}
                    className={`group block w-full text-left rounded-3xl p-4 border transition-all duration-300 space-y-3.5 ${
                      isRecommended
                        ? "bg-gradient-to-b from-[#2c1b3e] to-[#211330] border-[#f2cf66]/35 hover:border-[#f2cf66]/65 shadow-[0_12px_32px_rgba(0,0,0,0.32)]"
                        : "bg-[#221530]/90 border-white/10 hover:border-white/25"
                    }`}
                    aria-label={`${item.title} စတင်ရန်`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-[15px] font-semibold text-white leading-snug">
                            {item.title}
                          </h3>
                          {isRecommended && (
                            <span className="px-2 py-0.5 rounded-full bg-[#f2cf66]/15 border border-[#f2cf66]/35 text-[10px] font-semibold text-[#fae59c]">
                              လူကြိုက်များ
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] leading-[1.65] text-[#c3b1d8]">
                          {item.description}
                        </p>
                      </div>

                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#3e2657] border border-[#f2cf66]/25 text-xs font-bold text-[#fae59c] whitespace-nowrap shrink-0">
                        {item.priceLabel}
                      </span>
                    </div>

                    <SpreadBannerIllustration variant={key} />

                    <div className="flex items-center justify-between text-[11px] pt-0.5">
                      <span className="text-[#a894c0]">KBZPay · WavePay · AYA Pay</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#fae59c] group-hover:translate-x-0.5 transition-transform">
                        စတင်မေးမြန်းရန်
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* Free Daily 1-Card Pull */}
              <div className="rounded-3xl bg-[#221530]/85 border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-[#39234f] border border-[#f2cf66]/30 flex items-center justify-center text-[#fae59c] shrink-0">
                      {dailyRevealed ? (
                        <MotifGlyph motif={dailyCard.motif} className="w-6 h-6" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">
                        ယနေ့အတွက် အခမဲ့ တားရော့ ၁ ကတ်
                      </div>
                      <div className="text-[11px] text-[#baa6d1] truncate mt-0.5">
                        {dailyRevealed
                          ? `${dailyCard.name} · ${dailyCard.element}`
                          : "ယနေ့အတွက် စိတ်နှလုံး လမ်းညွှန်ချက် ဖွင့်ကြည့်ပါ"}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDailyRevealed((v) => !v)}
                    className="px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/12 text-[11px] font-semibold text-[#fae59c] shrink-0 transition-colors"
                  >
                    {dailyRevealed ? "ပိတ်ရန်" : "ဖွင့်ကြည့်ရန်"}
                  </button>
                </div>

                {dailyRevealed && (
                  <div className="pt-3 border-t border-white/10 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {dailyCard.keywords.upright.map((kw) => (
                        <span
                          key={kw}
                          className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#39234f] text-[#efe5fa]"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-[#e7dcf3] leading-[1.8]">
                      {dailyCard.interpretations[category].upright}
                    </p>
                  </div>
                )}
              </div>

              {/* Quick Category Pills */}
              <div className="pt-1">
                <div className="text-xs font-medium text-[#baa6d1] mb-2.5">
                  ကဏ္ဍအလိုက် တိုက်ရိုက်မေးရန်
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {(["love", "education", "business"] as ReadingCategory[]).map((cat) => {
                    const meta = CATEGORY_META[cat];
                    const isSelected = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setCategory(cat);
                          setStep("question");
                          setActiveTab("reading");
                        }}
                        className={`flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl border text-[11px] font-medium transition-all ${
                          isSelected
                            ? "bg-[#39234f] border-[#f2cf66]/45 text-white"
                            : "bg-[#221530]/80 border-white/8 text-[#cbb6e3] hover:border-white/20 hover:text-white"
                        }`}
                      >
                        {CATEGORY_ICONS[cat]}
                        <span className="truncate">{meta.label.split("နှင့်")[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: READING (QUESTION -> PAYMENT -> WAITING -> DRAW) ================= */}
          {activeTab === "reading" && (
            <div className="space-y-5">
              {/* 4-Step Progress Bar */}
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: "question", label: "၁။ မေးခွန်း" },
                    { id: "payment", label: "၂။ ငွေချေ" },
                    { id: "waiting", label: "၃။ စစ်ဆေး" },
                    { id: "draw", label: "၄။ ကတ်ရွေး" },
                  ] as const
                ).map((item, idx) => {
                  const order: ReadingStep[] = ["question", "payment", "waiting", "draw"];
                  const currentIdx = order.indexOf(step);
                  const isActive = item.id === step;
                  const isDone = idx < currentIdx;
                  return (
                    <div
                      key={item.id}
                      className={`py-2 px-1 rounded-xl text-center text-[10px] font-semibold border transition-colors ${
                        isActive
                          ? "bg-[#54376a] border-[#b99cd6]/50 text-white"
                          : isDone
                            ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-200"
                            : "bg-[#251733] border-white/8 text-[#8f79a6]"
                      }`}
                    >
                      {item.label}
                    </div>
                  );
                })}
              </div>

              {/* STEP 1: QUESTION */}
              {step === "question" && (
                <div className="space-y-4">
                  {/* Spread Switcher */}
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#261734] border border-white/8">
                    {(["one_card", "three_card"] as SpreadType[]).map((key) => {
                      const meta = SPREAD_META[key];
                      const active = spread === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSpread(key)}
                          className={`flex flex-col items-center justify-center py-2 px-2 rounded-xl transition-all ${
                            active
                              ? "bg-[#54376a] text-white shadow"
                              : "text-[#a994bf] hover:text-white"
                          }`}
                        >
                          <span className="text-xs font-semibold">{meta.title}</span>
                          <span className="text-[11px] text-[#fae59c] mt-0.5">
                            {meta.priceLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Category Selector */}
                  <div>
                    <label className="block text-xs font-medium text-[#cbb6e3] mb-2">
                      မေးမြန်းလိုသော ကဏ္ဍ
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["love", "education", "business"] as ReadingCategory[]).map((cat) => {
                        const meta = CATEGORY_META[cat];
                        const active = category === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCategory(cat)}
                            className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border text-center transition-all ${
                              active
                                ? "bg-[#432b56] border-[#f2cf66]/60 text-white shadow-[0_0_20px_rgba(242,207,102,0.14)]"
                                : "bg-[#261734] border-white/8 text-[#b9a7cc] hover:border-white/20"
                            }`}
                          >
                            {CATEGORY_ICONS[cat]}
                            <span className="text-[11px] font-medium leading-tight">
                              {meta.label.split("နှင့်")[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Inputs */}
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="seeker-name" className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
                        သင့်အမည် *
                      </label>
                      <input
                        id="seeker-name"
                        type="text"
                        value={seekerName}
                        onChange={(e) => setSeekerName(e.target.value)}
                        placeholder="ဥပမာ - စုမြတ်"
                        className="w-full rounded-xl bg-[#261734] border border-[#b99cd6]/20 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66]"
                      />
                    </div>

                    <div>
                      <label htmlFor="birth-date" className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
                        မွေးနေ့ (ထည့်လိုက ထည့်နိုင်သည် · နေ့နံနှင့် ရာသီခွင် အလိုအလျောက်တွက်ပေးမည်)
                      </label>
                      <input
                        id="birth-date"
                        type="date"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full rounded-xl bg-[#261734] border border-[#b99cd6]/20 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#f2cf66] [color-scheme:dark]"
                      />
                      {birthProfile && (
                        <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#3e2657] border border-[#f2cf66]/30 text-[11px] font-medium text-[#fae59c]">
                          <Sparkles className="w-3 h-3" />
                          <span>{birthProfile}</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="contact-info" className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
                        ဖုန်း / Viber / Telegram (ထည့်လိုက ထည့်နိုင်သည်)
                      </label>
                      <input
                        id="contact-info"
                        type="text"
                        value={contactInfo}
                        onChange={(e) => setContactInfo(e.target.value)}
                        placeholder="ဥပမာ - 09-7xx-xxx-xxx"
                        className="w-full rounded-xl bg-[#261734] border border-[#b99cd6]/20 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66]"
                      />
                    </div>

                    <div>
                      <label htmlFor="tarot-question" className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
                        သင်သိလိုသော {categoryMeta.label} မေးခွန်း *
                      </label>
                      <textarea
                        id="tarot-question"
                        rows={3}
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder="သင့်လက်ရှိအခြေအနေနှင့် သိလိုသော မေးခွန်းကို ရေးသားပေးပါ..."
                        className="w-full rounded-2xl bg-[#261734] border border-[#b99cd6]/20 px-3.5 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66] resize-none leading-relaxed"
                      />
                    </div>
                  </div>

                  {/* Sample Questions */}
                  <div>
                    <span className="text-[11px] text-[#9e89b5] block mb-2">
                      နမူနာမေးခွန်းများ (နှိပ်၍ ရွေးချယ်ပါ) -
                    </span>
                    <div className="space-y-1.5">
                      {categoryMeta.sampleQuestions.map((sample) => (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => setQuestion(sample)}
                          className="w-full text-left text-[11px] px-3 py-2 rounded-xl border border-white/8 bg-[#261734] hover:border-[#b99cd6]/45 text-[#d4c4e8] transition-colors leading-relaxed"
                        >
                          {sample}
                        </button>
                      ))}
                    </div>
                  </div>

                  {formError && (
                    <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                      {formError}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleProceedToPayment}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#1b1124] text-sm font-bold shadow-[0_10px_28px_rgba(242,207,102,0.28)] hover:brightness-105 transition-all"
                  >
                    {spreadMeta.priceLabel} ငွေပေးချေရန် ဆက်သွားမည်
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* STEP 2: PAYMENT PROOF SUBMISSION */}
              {step === "payment" && (
                <div className="rounded-2xl bg-[#251733] border border-white/10 p-4">
                  <PaymentPanel
                    value={payment}
                    onChange={setPayment}
                    onBack={() => setStep("question")}
                    onSubmit={handleSubmitPayment}
                    submitting={submitting}
                    error={submitError}
                    amountLabel={spreadMeta.priceLabel}
                    spreadLabel={`မေးကြည့် · ${spreadMeta.title} ဟောစာတမ်း`}
                  />
                </div>
              )}

              {/* STEP 3: LIVE WAITING FOR TELEGRAM ADMIN APPROVAL */}
              {step === "waiting" && pendingReading && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#261734] border border-[#b99cd6]/25 p-5 text-center space-y-4">
                    {pendingReading.payment_status === "rejected" ? (
                      <>
                        <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-400/40 mx-auto flex items-center justify-center text-rose-300">
                          <XCircle className="w-7 h-7" />
                        </div>
                        <div className="space-y-1.5">
                          <h3 className="text-base font-semibold text-white">
                            ငွေပေးချေမှု အတည်မပြုနိုင်ပါ
                          </h3>
                          <p className="text-xs text-[#cbb6e3] leading-relaxed">
                            ငွေလွှဲအမှတ်စဉ် သို့မဟုတ် ပြေစာပုံ မကိုက်ညီပါသဖြင့် ပြန်လည်စစ်ဆေးပြီး အသစ်တင်ပေးပါ။
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPendingReading(null);
                            setStep("payment");
                          }}
                          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#f2cf66] to-[#d9a73b] text-[#1b1124] text-xs font-bold"
                        >
                          ငွေလွှဲပြေစာ ပြန်တင်ရန်
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="w-14 h-14 rounded-2xl bg-[#54376a] border border-[#f2cf66]/40 mx-auto flex items-center justify-center text-[#fae59c] animate-pulse">
                          <Clock className="w-7 h-7" />
                        </div>
                        <div className="space-y-1.5">
                          <h3 className="text-base font-semibold text-white">
                            Admin မှ ငွေပေးချေမှု စစ်ဆေးနေပါသည်
                          </h3>
                          <p className="text-xs text-[#cbb6e3] leading-relaxed">
                            Admin မှ Telegram မှတစ်ဆင့် အတည်ပြုလိုက်သည်နှင့် ဤစာမျက်နှာတွင် တားရော့ကတ် ရွေးချယ်ခွင့် အလိုအလျောက် ပွင့်လာပါမည်။
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#1b1124] border border-white/10 p-3.5 space-y-2 text-left">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#9e89b5]">ဟောစာတမ်းကုဒ်</span>
                            <button
                              type="button"
                              onClick={() => copyCode(pendingReading.reading_code)}
                              className="inline-flex items-center gap-1.5 font-mono font-bold text-[#fae59c]"
                            >
                              {pendingReading.reading_code}
                              {copiedCode ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#9e89b5]">ငွေပေးချေမှု</span>
                            <span className="text-white font-medium">
                              {pendingReading.payment_method} · {pendingReading.amount_mmk.toLocaleString()} ကျပ်
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#9e89b5]">Telegram အကြောင်းကြားမှု</span>
                            <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                              <Send className="w-3 h-3" />
                              {telegramStatus === "sent" ? "Admin ထံ ပေးပို့ပြီး" : "စောင့်ဆိုင်းနေဆဲ"}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={checkingStatus}
                          onClick={() => checkVerificationStatus(pendingReading.id, true)}
                          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#54376a] hover:bg-[#664480] text-xs font-semibold text-white transition-colors"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? "animate-spin" : ""}`} />
                          အခြေအနေ ပြန်လည်စစ်ဆေးရန်
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 4: VERIFIED INTUITIVE CARD DRAW */}
              {step === "draw" && pendingReading && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/35 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>ငွေပေးချေမှု အတည်ပြုပြီးပါပြီ! စိတ်တည်ငြိမ်စွာ ကတ်ရွေးချယ်ပါ။</span>
                  </div>

                  <div className="rounded-2xl bg-[#341f48]/65 border border-[#f2cf66]/20 px-4 py-3 text-xs text-[#e8daf7] leading-relaxed">
                    🌿 ကတ်မရွေးမီ အသက်ပြင်းပြင်း ၃ ကြိမ် ရှူသွင်းပြီး သင့်မေးခွန်းကို စိတ်ထဲငြိမ်သက်စွာ အာရုံပြုပါ။
                  </div>

                  <div className="rounded-2xl bg-[#261734] border border-white/8 p-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#fae59c]">
                        အာရုံပြုပြီး ကတ် {expectedCardCount} ကတ် ရွေးချယ်ပါ
                      </div>
                      <p className="text-xs text-[#d4c4e8] mt-1 line-clamp-2 leading-relaxed">
                        &ldquo;{pendingReading.question}&rdquo;
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleShuffle}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#54376a] hover:bg-[#664480] text-[11px] font-semibold text-white shrink-0 transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${shuffling ? "animate-spin" : ""}`} />
                      ပြန်ထိုး
                    </button>
                  </div>

                  <div
                    className={`grid gap-2 ${
                      expectedCardCount === 1 ? "grid-cols-1" : "grid-cols-3"
                    }`}
                  >
                    {(expectedCardCount === 1
                      ? ["အဓိက သတင်းစကား"]
                      : CATEGORY_META[pendingReading.category].positions
                    ).map((pos, idx) => {
                      const filled = selectedSlots[idx] !== undefined;
                      const myanmarIdx = ["၁", "၂", "၃"][idx];
                      return (
                        <div
                          key={pos}
                          className={`rounded-xl px-2.5 py-2 border text-center transition-colors ${
                            filled
                              ? "border-[#f2cf66]/65 bg-[#54376a]/65 text-white"
                              : "border-white/10 bg-[#251733] text-[#9a86b0]"
                          }`}
                        >
                          <div className="text-[10px]">ကတ် ({myanmarIdx})</div>
                          <div className="text-[11px] font-medium mt-0.5 leading-snug">{pos}</div>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className={`grid grid-cols-4 gap-2.5 transition-opacity duration-300 ${
                      shuffling ? "opacity-40 scale-[0.98]" : "opacity-100"
                    }`}
                  >
                    {deckOrder.map((slot) => {
                      const pickedIndex = selectedSlots.indexOf(slot);
                      const isPicked = pickedIndex !== -1;
                      return (
                        <div key={slot} className="aspect-[2/3.1]">
                          <TarotCardBack
                            compact
                            selected={isPicked}
                            badge={isPicked ? `#${pickedIndex + 1}` : undefined}
                            onClick={() => handleSelectSlot(slot)}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {drawError && (
                    <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                      {drawError}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={drawing || selectedSlots.length !== expectedCardCount}
                    onClick={handleConfirmDraw}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#1b1124] text-sm font-bold shadow-[0_8px_24px_rgba(242,207,102,0.28)] hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <Sparkles className="w-4 h-4" />
                    {drawing
                      ? "ဟောစာတမ်း ဖွင့်နေပါသည်..."
                      : `ဟောစာတမ်း ကြည့်ရှုရန် (${selectedSlots.length}/${expectedCardCount})`}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: RESULT & SMART CODE LOOKUP ================= */}
          {activeTab === "result" && (
            <div className="space-y-5">
              {(!activeReading || showLookupForm) && (
                <div className="rounded-2xl bg-[#261734] border border-[#b99cd6]/20 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        ဟောစာတမ်းကုဒ်ဖြင့် ရှာရန်
                      </h3>
                      <p className="text-[11px] text-[#b9a7cc] mt-0.5">
                        သိမ်းထားသော ကုဒ် (ဥပမာ - ARC-7K2M9P) ကို ထည့်သွင်းပါ။
                      </p>
                    </div>
                    {activeReading && (
                      <button
                        type="button"
                        onClick={() => setShowLookupForm(false)}
                        className="text-[11px] text-[#cbb6e3] hover:text-white"
                      >
                        ပိတ်ရန်
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleLookup} className="flex gap-2">
                    <input
                      type="text"
                      value={lookupCode}
                      onChange={(e) => setLookupCode(e.target.value)}
                      placeholder="ARC-XXXXXX"
                      className="flex-1 rounded-xl bg-[#1b1124] border border-[#b99cd6]/25 px-3.5 py-2.5 text-xs font-mono uppercase tracking-widest text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66]"
                    />
                    <button
                      type="submit"
                      disabled={lookupLoading}
                      className="px-4 py-2.5 rounded-xl bg-[#54376a] hover:bg-[#664480] text-xs font-semibold text-white transition-colors shrink-0"
                    >
                      {lookupLoading ? "..." : "ရှာမည်"}
                    </button>
                  </form>

                  {lookupError && (
                    <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-[11px] text-rose-200">
                      {lookupError}
                    </div>
                  )}
                </div>
              )}

              {!activeReading ? (
                <div className="rounded-2xl bg-[#261734]/70 border border-white/8 p-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#432b56] mx-auto flex items-center justify-center text-[#fae59c]">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-semibold text-white">
                    ဟောစာတမ်း မရှိသေးပါ
                  </h3>
                  <p className="text-xs text-[#b9a7cc] leading-relaxed">
                    မီနူးမှ တစ်ကတ် (၅,၀၀၀ ကျပ်) သို့မဟုတ် သုံးကတ် (၁၀,၀၀၀ ကျပ်) ကို ရွေးချယ်ပြီး မေးခွန်းမေးမြန်းနိုင်ပါသည်။
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("menu")}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#f2cf66] to-[#d9a73b] text-[#1b1124] text-xs font-bold"
                  >
                    ဟောစာတမ်း စတင်ရန်
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-[#261734] border border-[#b99cd6]/20 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#54376a] text-[#f4ecff]">
                          {CATEGORY_META[activeReading.category].label}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                          <CheckCircle2 className="w-3 h-3" />
                          အတည်ပြုပြီး
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowLookupForm((v) => !v)}
                        className="text-[11px] text-[#cbb6e3] hover:text-white inline-flex items-center gap-1"
                      >
                        <Search className="w-3 h-3" />
                        ကုဒ်ရှာ
                      </button>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-white">
                        {activeReading.seeker_name} အတွက် ဟောစာတမ်း
                      </h3>
                      {activeReading.zodiac_sign && (
                        <div className="text-[11px] text-[#fae59c] mt-0.5">
                          ✨ {activeReading.zodiac_sign}
                        </div>
                      )}
                      <p className="text-xs text-[#cbb6e3] mt-1 leading-relaxed">
                        &ldquo;{activeReading.question}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                      <span className="text-[11px] text-[#9e89b5]">ဟောစာတမ်းကုဒ်</span>
                      <button
                        type="button"
                        onClick={() => copyCode(activeReading.reading_code)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1b1124] border border-[#f2cf66]/40 font-mono text-xs font-bold tracking-widest text-[#fae59c]"
                      >
                        {activeReading.reading_code}
                        {copiedCode ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#f2cf66]" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#261734] border border-white/8 p-4 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-white">
                        ရွေးချယ်ထားသော ကတ်များ
                      </h4>
                      {!allFlipped && (
                        <button
                          type="button"
                          onClick={() =>
                            setFlippedIndices(activeReading.cards_drawn.map(() => true))
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#f2cf66] text-[#1b1124] text-[11px] font-bold"
                        >
                          <Sparkles className="w-3 h-3" />
                          အားလုံးလှန်ရန်
                        </button>
                      )}
                    </div>

                    <div className="space-y-5">
                      {activeReading.cards_drawn.map((card, idx) => (
                        <TarotFlipCard
                          key={`${card.id}-${idx}`}
                          card={card}
                          index={idx}
                          flipped={Boolean(flippedIndices[idx])}
                          onFlip={() =>
                            setFlippedIndices((prev) =>
                              prev.map((v, i) => (i === idx ? !v : v))
                            )
                          }
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {activeReading.cards_drawn.map((card, idx) => {
                      const myanmarIdx = ["၁", "၂", "၃"][idx] ?? String(idx + 1);
                      return (
                        <div
                          key={`interp-${card.id}-${idx}`}
                          className="rounded-2xl bg-[#261734] border border-[#b99cd6]/18 p-4 space-y-2.5"
                        >
                          <div className="text-[11px] font-medium text-[#fae59c]">
                            ကတ် ({myanmarIdx}) · {card.position}
                          </div>
                          <div className="flex items-baseline justify-between gap-2">
                            <h4 className="font-serif text-base font-semibold text-white">
                              {card.name}
                            </h4>
                            <span className="text-[10px] text-[#cbb6e3] shrink-0">
                              {card.upright ? "အတည့်" : "အပြောင်းပြန်"}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {card.keywords.map((kw) => (
                              <span
                                key={kw}
                                className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#432b56] text-[#e8daf7]"
                              >
                                {kw}
                              </span>
                            ))}
                          </div>
                          <p className="text-xs text-[#e3d7f0] leading-loose">{card.meaning}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl bg-[#261734] border border-[#b99cd6]/20 p-4 space-y-4">
                    <div>
                      <span className="text-[11px] font-semibold text-[#fae59c]">
                        ခြုံငုံသုံးသပ်ချက်
                      </span>
                      <p className="text-xs text-[#ede4f7] leading-loose mt-2">
                        {activeReading.synthesis}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/10 space-y-2.5">
                      <span className="text-[11px] font-semibold text-[#fae59c]">
                        လက်တွေ့လုပ်ဆောင်သင့်သော အချက် ၃ ချက်
                      </span>
                      {activeReading.action_steps.map((action, i) => (
                        <div
                          key={i}
                          className="rounded-xl bg-[#1b1124] border border-white/8 p-3 text-xs text-[#e3d7f0] leading-loose"
                        >
                          <span className="font-bold text-[#f2cf66] mr-1.5">
                            ({["၁", "၂", "၃"][i] ?? i + 1})
                          </span>
                          {action}
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-white/10 space-y-2">
                      <span className="text-xs font-semibold text-[#fae59c]">
                        ကိုယ်တိုင် ပြန်လည်တွေးကြည့်ရန်
                      </span>
                      <ul className="space-y-1.5 text-xs text-[#dfd2ee] leading-[1.8] list-disc pl-4">
                        <li>
                          ဤကတ်များထဲမှ သင့်စိတ်ထဲ အထိမိဆုံး သို့မဟုတ် အနည်းငယ် စိုးရိမ်မိစေသော အချက်က ဘာဖြစ်မလဲ?
                        </li>
                        <li>
                          {activeReading.cards_drawn[activeReading.cards_drawn.length - 1]?.name} ၏ အားသာချက်ကို လက်တွေ့ဘဝထဲ ဖိတ်ခေါ်ရန် ယနေ့ ချက်ချင်းပြောင်းလဲနိုင်သော အကျင့်တစ်ခုက ဘာလဲ?
                        </li>
                      </ul>
                    </div>

                    {activeReading.admin_note && (
                      <div className="rounded-xl border border-[#f2cf66]/40 bg-[#f2cf66]/10 p-3.5">
                        <div className="text-[11px] font-semibold text-[#fae59c] mb-1">
                          တားရော့ဆရာ၏ အထူးမှတ်ချက်
                        </div>
                        <p className="text-xs text-white leading-loose">
                          {activeReading.admin_note}
                        </p>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={resetReading}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#54376a] hover:bg-[#664480] text-xs font-semibold text-white transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#f2cf66]" />
                      နောက်ထပ်မေးခွန်းတစ်ခု မေးမြန်းရန်
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 4: PAYMENT INFO & TELEGRAM ================= */}
          {activeTab === "payinfo" && (
            <div className="space-y-5">
              <div className="rounded-2xl spread-banner-bg border border-[#9e75d0]/30 p-4 space-y-2">
                <div className="text-sm font-semibold text-white">
                  မေးကြည့် (May Kyi) · ဝန်ဆောင်ခနှုန်းထား
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-xl bg-[#1b1124]/65 border border-white/10 p-2.5">
                    <div className="text-[11px] text-[#cbb6e3]">တစ်ကတ် ဟောစာတမ်း</div>
                    <div className="text-sm font-bold text-[#fae59c] mt-0.5">၅,၀၀၀ ကျပ်</div>
                  </div>
                  <div className="rounded-xl bg-[#1b1124]/65 border border-white/10 p-2.5">
                    <div className="text-[11px] text-[#cbb6e3]">သုံးကတ် ဟောစာတမ်း</div>
                    <div className="text-sm font-bold text-[#fae59c] mt-0.5">၁၀,၀၀၀ ကျပ်</div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-white">ငွေလွှဲနိုင်သော အကောင့်များ</h3>
                {(["KBZPay", "WavePay", "AYA Pay"] as PaymentMethod[]).map((method) => {
                  const acc = PAYMENT_ACCOUNTS[method];
                  return (
                    <div
                      key={method}
                      className="rounded-2xl bg-[#261734] border border-[#b99cd6]/20 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${acc.badgeClass}`}
                        >
                          {acc.name}
                        </span>
                        <div className="text-sm font-mono font-semibold text-[#fae59c] mt-1">
                          {acc.phone}
                        </div>
                        <div className="text-[11px] text-[#b9a7cc]">{acc.accountName}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyAccountPhone(method, acc.phone)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#54376a] hover:bg-[#664480] text-xs font-medium text-white shrink-0"
                      >
                        {copiedPhone === method ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedPhone === method ? "ကူးပြီး" : "ကူးယူ"}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-[#261734] border border-white/10 p-4 space-y-2 text-xs text-[#d4c4e8] leading-relaxed">
                <div className="font-semibold text-white">လုပ်ဆောင်ပုံ အဆင့်ဆင့်</div>
                <p>၁။ မီနူးမှ တစ်ကတ် သို့မဟုတ် သုံးကတ် ရွေးပြီး မေးခွန်းရေးသားပါ။</p>
                <p>၂။ KBZPay / WavePay / AYA Pay ဖြင့် ငွေလွှဲပြီး ပြေစာပုံ သို့မဟုတ် အမှတ်စဉ် တင်ပါ။</p>
                <p>၃။ Admin မှ Telegram မှတစ်ဆင့် အတည်ပြုပြီးသည်နှင့် ကတ်ရွေးချယ်၍ ဟောစာတမ်း ကြည့်ရှုနိုင်ပါပြီ။</p>
              </div>

              <div className="space-y-2">
                <a
                  href="https://t.me/MayKyibot"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between w-full px-4 py-3 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-xs text-sky-200 transition-colors"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Send className="w-4 h-4" />
                    <span>Telegram Bot (@MayKyibot)</span>
                  </span>
                  <ExternalLink className="w-4 h-4" />
                </a>

                <Link
                  href="/admin"
                  className="flex items-center justify-between w-full px-4 py-3 rounded-2xl bg-[#261734] hover:bg-[#321f45] border border-white/10 text-xs text-[#cbb6e3] hover:text-white transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#f2cf66]" />
                    <span>စီမံခန့်ခွဲမှု စာမျက်နှာ (Admin)</span>
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}
        </main>

        {/* MODERN FROSTED BOTTOM NAVIGATION BAR */}
        <nav
          aria-label="အဓိက မီနူး"
          className="bg-[#281838]/92 backdrop-blur-xl border-t border-white/10 px-3 pt-2.5 pb-3 grid grid-cols-4 gap-1 shrink-0 z-20"
        >
          {(
            [
              {
                id: "menu",
                label: "မီနူး",
                icon: (active: boolean) => (
                  <Star className={`w-5 h-5 ${active ? "fill-white" : "fill-current"}`} />
                ),
              },
              {
                id: "reading",
                label: "မေးမြန်း",
                icon: () => <TarotCardsNavIcon className="w-5 h-5" />,
              },
              {
                id: "result",
                label: "ရလဒ်",
                icon: () => <ResultNavIcon className="w-5 h-5" />,
              },
              {
                id: "payinfo",
                label: "ငွေလွှဲ",
                icon: () => <CreditCard className="w-5 h-5" />,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1 rounded-xl transition-colors ${
                  active ? "text-white" : "text-[#957da9] hover:text-[#d6c5e8]"
                }`}
              >
                {tab.icon(active)}
                <span className="text-[11px] font-medium leading-none">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
