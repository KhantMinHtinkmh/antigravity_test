"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Heart,
  RefreshCw,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
} from "lucide-react";
import {
  isSupabaseConfigured,
  supabase,
  type ReadingCategory,
  type TarotReadingRecord,
} from "@/lib/supabase";
import {
  buildTarotReading,
  CATEGORY_META,
  generateReadingCode,
  SPREAD_META,
  type SpreadType,
} from "@/lib/tarot-deck";
import {
  GoldCoinIcon,
  SpreadBannerIllustration,
  TarotCardBack,
  TarotFlipCard,
} from "./TarotCardArtwork";
import { PaymentPanel, type PaymentFormState } from "./PaymentPanel";

type AppTab = "menu" | "reading" | "result" | "shop";
type ReadingStep = "question" | "draw" | "payment";

const CATEGORY_ICONS: Record<ReadingCategory, React.ReactNode> = {
  love: <Heart className="w-4 h-4 text-rose-300" />,
  education: <BookOpen className="w-4 h-4 text-sky-300" />,
  business: <Briefcase className="w-4 h-4 text-emerald-300" />,
};

const COIN_PACKS = [
  {
    id: "starter",
    coins: 5,
    price: "၁၀,၀၀၀ ကျပ်",
    tag: "လူကြိုက်များ",
    desc: "သုံးကတ် ဟောစာတမ်း ၁ ကြိမ် (သို့) တစ်ကတ် ၂ ကြိမ်",
  },
  {
    id: "mystic",
    coins: 12,
    price: "၂၀,၀၀၀ ကျပ်",
    tag: "တန်ဖိုးအရှိဆုံး",
    desc: "သုံးကတ် ၂ ကြိမ် + တစ်ကတ် ၁ ကြိမ် ကြည့်ရှုနိုင်သည်",
  },
  {
    id: "oracle",
    coins: 30,
    price: "၄၅,၀၀၀ ကျပ်",
    tag: "VIP",
    desc: "တစ်လလုံး စိတ်ကြိုက် တားရော့မေးမြန်းနိုင်ရန်",
  },
];

function TarotCardsNavIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <rect
        x="4"
        y="4.5"
        width="10"
        height="14.5"
        rx="2"
        transform="rotate(-12 9 11.75)"
        fillOpacity="0.65"
      />
      <rect
        x="9.5"
        y="4.5"
        width="10.5"
        height="15"
        rx="2.2"
        transform="rotate(8 14.75 12)"
      />
      <circle cx="14.7" cy="12" r="2.1" fill="#432b56" />
    </svg>
  );
}

function ResultNavIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path
        d="M12 7.6L13.4 10.6L16.4 12L13.4 13.4L12 16.4L10.6 13.4L7.6 12L10.6 10.6L12 7.6Z"
        fill="#432b56"
      />
    </svg>
  );
}

export function TarotExperience() {
  const [activeTab, setActiveTab] = useState<AppTab>("menu");
  const [coins, setCoins] = useState<number>(12);
  const [spread, setSpread] = useState<SpreadType>("three_card");

  const [step, setStep] = useState<ReadingStep>("question");
  const [category, setCategory] = useState<ReadingCategory>("love");
  const [seekerName, setSeekerName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [question, setQuestion] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [deckOrder, setDeckOrder] = useState<number[]>(() =>
    Array.from({ length: 12 }, (_, i) => i)
  );
  const [selectedSlots, setSelectedSlots] = useState<number[]>([]);
  const [shuffling, setShuffling] = useState(false);

  const [payment, setPayment] = useState<PaymentFormState>({
    paymentMethod: "KBZPay",
    transactionRef: "",
    receiptFile: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [activeReading, setActiveReading] = useState<TarotReadingRecord | null>(null);
  const [flippedIndices, setFlippedIndices] = useState<boolean[]>([false, false, false]);
  const [copiedCode, setCopiedCode] = useState(false);

  const [showLookupForm, setShowLookupForm] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [shopNotice, setShopNotice] = useState<string | null>(null);

  const spreadMeta = SPREAD_META[spread];
  const categoryMeta = CATEGORY_META[category];

  const headerTitle = useMemo(() => {
    switch (activeTab) {
      case "menu":
        return "Arcana MM";
      case "reading":
        return `${spreadMeta.title} ဟောစာတမ်း`;
      case "result":
        return "ဟောစာတမ်း ရလဒ်";
      case "shop":
        return "ဒင်္ဂါးဆိုင်";
    }
  }, [activeTab, spreadMeta.title]);

  const startSpread = (chosen: SpreadType) => {
    setSpread(chosen);
    setSelectedSlots([]);
    setStep("question");
    setFormError(null);
    setSubmitError(null);
    setActiveTab("reading");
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
    if (selectedSlots.length >= spreadMeta.cardCount) return;
    setSelectedSlots([...selectedSlots, slot]);
  };

  const handleProceedToDraw = () => {
    if (!seekerName.trim()) {
      setFormError("ကျေးဇူးပြု၍ သင့်အမည်ကို ထည့်သွင်းပေးပါ။");
      return;
    }
    if (question.trim().length < 5) {
      setFormError("ကတ်မရွေးမီ သင်သိလိုသော မေးခွန်းကို အနည်းငယ် ပြည့်ပြည့်စုံစုံ ရေးပေးပါ။");
      return;
    }
    setFormError(null);
    setSelectedSlots([]);
    setStep("draw");
  };

  const handleUnlockWithCoins = async () => {
    if (coins < spreadMeta.coins) {
      setSubmitError("ဒင်္ဂါးလက်ကျန် မလုံလောက်ပါ။ ဒင်္ဂါးဆိုင်တွင် ဖြည့်သွင်းပါ သို့မဟုတ် Wallet ဖြင့် ငွေချေပါ။");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const readingCode = generateReadingCode();
      const generated = buildTarotReading({
        seekerName: seekerName.trim(),
        category,
        question: question.trim(),
        selectedDeckIndices: selectedSlots,
      });

      const nowIso = new Date().toISOString();
      const localRecord: TarotReadingRecord = {
        id: readingCode,
        reading_code: readingCode,
        seeker_name: seekerName.trim(),
        contact_info: contactInfo.trim() || null,
        category,
        question: question.trim(),
        amount_mmk: spreadMeta.amountMmk,
        payment_method: "KBZPay",
        transaction_ref: `COINS-${spreadMeta.coins}`,
        receipt_url: null,
        payment_status: "verified",
        cards_drawn: generated.cards,
        synthesis: generated.synthesis,
        action_steps: generated.actionSteps,
        admin_note: null,
        created_at: nowIso,
        updated_at: nowIso,
      };

      if (isSupabaseConfigured) {
        const { data } = await supabase
          .from("tarot_readings")
          .insert({
            reading_code: readingCode,
            seeker_name: localRecord.seeker_name,
            contact_info: localRecord.contact_info,
            category: localRecord.category,
            question: localRecord.question,
            amount_mmk: localRecord.amount_mmk,
            payment_method: localRecord.payment_method,
            transaction_ref: localRecord.transaction_ref,
            receipt_url: null,
            payment_status: "verified",
            cards_drawn: localRecord.cards_drawn,
            synthesis: localRecord.synthesis,
            action_steps: localRecord.action_steps,
          })
          .select("*")
          .single();

        setActiveReading((data as TarotReadingRecord) || localRecord);
      } else {
        setActiveReading(localRecord);
      }

      setCoins((c) => Math.max(0, c - spreadMeta.coins));
      setFlippedIndices(generated.cards.map(() => false));
      setShowLookupForm(false);
      setActiveTab("result");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "ဟောစာတမ်း ဖွင့်ရာတွင် အမှားဖြစ်ပွားပါသည်။ ထပ်မံကြိုးစားကြည့်ပါ။"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitWalletReading = async () => {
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

      if (payment.receiptFile && isSupabaseConfigured) {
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

      const generated = buildTarotReading({
        seekerName: seekerName.trim(),
        category,
        question: question.trim(),
        selectedDeckIndices: selectedSlots,
      });

      const payload = {
        reading_code: readingCode,
        seeker_name: seekerName.trim(),
        contact_info: contactInfo.trim() || null,
        category,
        question: question.trim(),
        amount_mmk: spreadMeta.amountMmk,
        payment_method: payment.paymentMethod,
        transaction_ref: payment.transactionRef.trim() || null,
        receipt_url: receiptUrl,
        payment_status: "pending_verification" as const,
        cards_drawn: generated.cards,
        synthesis: generated.synthesis,
        action_steps: generated.actionSteps,
      };

      if (isSupabaseConfigured) {
        const { data, error } = await supabase
          .from("tarot_readings")
          .insert(payload)
          .select("*")
          .single();

        if (error) {
          throw new Error(error.message);
        }
        setActiveReading(data as TarotReadingRecord);
      } else {
        const nowIso = new Date().toISOString();
        setActiveReading({
          id: readingCode,
          ...payload,
          admin_note: null,
          created_at: nowIso,
          updated_at: nowIso,
        });
      }

      setFlippedIndices(generated.cards.map(() => false));
      setShowLookupForm(false);
      setActiveTab("result");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "ဟောစာတမ်း သိမ်းဆည်းရာတွင် အမှားအယွင်း ဖြစ်ပွားပါသည်။ ထပ်မံကြိုးစားကြည့်ပါ။"
      );
    } finally {
      setSubmitting(false);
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
      setActiveReading(record);
      setCategory(record.category);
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
    setSubmitError(null);
    setFormError(null);
    setPayment({ paymentMethod: "KBZPay", transactionRef: "", receiptFile: null });
    setActiveTab("menu");
  };

  const allFlipped = useMemo(
    () => flippedIndices.length > 0 && flippedIndices.every(Boolean),
    [flippedIndices]
  );

  const copyReadingCode = async () => {
    if (!activeReading) return;
    try {
      await navigator.clipboard.writeText(activeReading.reading_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDemoTopUp = (amount: number) => {
    setCoins((prev) => prev + amount);
    setShopNotice(`ဒင်္ဂါး ${amount} ခုကို သင့်လက်ကျန်ထဲသို့ ထည့်သွင်းပြီးပါပြီ။`);
    setTimeout(() => setShopNotice(null), 3000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center sm:py-6 sm:px-4">
      {/* Mobile-first Cosmic App Shell */}
      <div className="w-full sm:max-w-[430px] min-h-screen sm:min-h-[820px] sm:max-h-[92vh] bg-[#1b1124] sm:rounded-[38px] sm:border sm:border-[#78539c]/35 sm:shadow-[0_30px_90px_rgba(4,1,12,0.85)] flex flex-col overflow-hidden relative">
        {/* TOP ROUNDED PURPLE HEADER */}
        <header className="bg-[#432b56] rounded-b-[26px] px-5 pt-5 pb-4 flex items-center justify-between gap-3 shadow-[0_8px_24px_rgba(12,5,22,0.45)] shrink-0 z-20">
          <button
            type="button"
            onClick={() => setActiveTab("menu")}
            className="text-left group"
          >
            <h1 className="text-[18px] font-semibold tracking-tight text-white leading-snug group-hover:text-[#f4ecff] transition-colors">
              {headerTitle}
            </h1>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("shop")}
            aria-label="ဒင်္ဂါးလက်ကျန် ကြည့်ရန်"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#593c73] hover:bg-[#694886] border border-white/10 transition-colors shrink-0"
          >
            <GoldCoinIcon className="w-5 h-5 shrink-0" />
            <span className="text-sm font-semibold text-white tabular-nums">{coins}</span>
          </button>
        </header>

        {/* MAIN SCROLLABLE CONTENT */}
        <main className="flex-1 overflow-y-auto px-5 pt-5 pb-6 space-y-6">
          {/* ================= TAB 1: MENU (SPREADS) ================= */}
          {activeTab === "menu" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] font-semibold text-white tracking-tight">
                  တားရော့ ဖြန့်ခင်းမှုများ
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowLookupForm(true);
                    setActiveTab("result");
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#cbb6e3] hover:text-white transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  ကုဒ်ရှာရန်
                </button>
              </div>

              {(["one_card", "three_card"] as SpreadType[]).map((key) => {
                const item = SPREAD_META[key];
                return (
                  <section key={key} className="space-y-3.5">
                    <div className="grid grid-cols-[106px_1fr] gap-3 items-start">
                      <div>
                        <h3 className="text-[15px] font-medium text-white leading-snug">
                          {item.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => startSpread(key)}
                          className="mt-3 inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#54376a] hover:bg-[#65447f] border border-white/10 transition-colors"
                        >
                          <GoldCoinIcon className="w-5 h-5 shrink-0" />
                          <span className="text-sm font-semibold text-white tabular-nums">
                            {item.coins}
                          </span>
                        </button>
                      </div>

                      <p className="text-[12px] leading-[1.68] text-[#b9a7cc]">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => startSpread(key)}
                      className="group block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f2cf66] rounded-2xl"
                      aria-label={`${item.title} ဟောစာတမ်း စတင်ရန်`}
                    >
                      <SpreadBannerIllustration variant={key} />
                    </button>
                  </section>
                );
              })}

              {/* Quick Category Pills matching app features */}
              <div className="pt-2 border-t border-white/8">
                <div className="text-[11px] font-medium text-[#9e89b5] mb-2.5">
                  မေးမြန်းနိုင်သော ကဏ္ဍများ
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(["love", "education", "business"] as ReadingCategory[]).map((cat) => {
                    const meta = CATEGORY_META[cat];
                    const isSelected = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setCategory(cat);
                          setActiveTab("reading");
                        }}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-[11px] font-medium transition-all ${
                          isSelected
                            ? "bg-[#432b56] border-[#b99cd6]/45 text-white"
                            : "bg-[#261734] border-white/8 text-[#cbb6e3] hover:border-[#b99cd6]/30 hover:text-white"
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

          {/* ================= TAB 2: READING (QUESTION / DRAW / PAYMENT) ================= */}
          {activeTab === "reading" && (
            <div className="space-y-5">
              {/* Compact Step Pills */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "question", label: "၁။ မေးခွန်း" },
                    { id: "draw", label: `၂။ ကတ် (${spreadMeta.cardCount})` },
                    { id: "payment", label: "၃။ ဖွင့်ရန်" },
                  ] as const
                ).map((item, idx) => {
                  const order: ReadingStep[] = ["question", "draw", "payment"];
                  const currentIdx = order.indexOf(step);
                  const isActive = item.id === step;
                  const isDone = idx < currentIdx;
                  return (
                    <div
                      key={item.id}
                      className={`py-2 px-2 rounded-xl text-center text-[11px] font-semibold border transition-colors ${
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
                          onClick={() => {
                            setSpread(key);
                            setSelectedSlots([]);
                          }}
                          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all ${
                            active
                              ? "bg-[#54376a] text-white shadow"
                              : "text-[#a994bf] hover:text-white"
                          }`}
                        >
                          <span>{meta.title}</span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#fae59c]">
                            <GoldCoinIcon className="w-3.5 h-3.5" />
                            {meta.coins}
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

                  {/* Name & Contact */}
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="seeker-name"
                        className="block text-xs font-medium text-[#cbb6e3] mb-1.5"
                      >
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
                      <label
                        htmlFor="contact-info"
                        className="block text-xs font-medium text-[#cbb6e3] mb-1.5"
                      >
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
                      <label
                        htmlFor="tarot-question"
                        className="block text-xs font-medium text-[#cbb6e3] mb-1.5"
                      >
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
                    onClick={handleProceedToDraw}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#1b1124] text-sm font-bold shadow-[0_10px_28px_rgba(242,207,102,0.28)] hover:brightness-105 transition-all"
                  >
                    ကတ်ရွေးချယ်ရန် ဆက်သွားမည်
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* STEP 2: INTUITIVE CARD DRAW */}
              {step === "draw" && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#261734] border border-white/8 p-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#fae59c]">
                        အာရုံပြုပြီး ကတ် {spreadMeta.cardCount} ကတ် ရွေးချယ်ပါ
                      </div>
                      <p className="text-xs text-[#d4c4e8] mt-1 line-clamp-2 leading-relaxed">
                        &ldquo;{question}&rdquo;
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

                  {/* Position Indicators */}
                  <div
                    className={`grid gap-2 ${
                      spreadMeta.cardCount === 1 ? "grid-cols-1" : "grid-cols-3"
                    }`}
                  >
                    {(spreadMeta.cardCount === 1
                      ? ["အဓိက သတင်းစကား"]
                      : categoryMeta.positions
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

                  {/* 12 Ornate Purple Mandala Cards */}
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

                  <div className="flex items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep("question")}
                      className="px-4 py-3 rounded-xl border border-white/15 bg-[#261734] text-xs font-medium text-white/80 hover:text-white transition-colors"
                    >
                      နောက်သို့
                    </button>
                    <button
                      type="button"
                      disabled={selectedSlots.length !== spreadMeta.cardCount}
                      onClick={() => setStep("payment")}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#1b1124] text-xs font-bold shadow-[0_8px_24px_rgba(242,207,102,0.28)] hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      ဟောစာတမ်းဖွင့်ရန် ({selectedSlots.length}/{spreadMeta.cardCount})
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: UNLOCK WITH COINS OR LOCAL WALLET */}
              {step === "payment" && (
                <div className="space-y-4">
                  {/* Fast Coin Unlock Card */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#4b2e66] to-[#321d47] border border-[#b99cd6]/30 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-white">
                          ဒင်္ဂါးဖြင့် ချက်ချင်းဖွင့်ကြည့်ရန်
                        </div>
                        <div className="text-[11px] text-[#cbb6e3] mt-0.5">
                          လက်ကျန်ဒင်္ဂါး - {coins} ခု
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1b1124]/60 border border-white/10">
                        <GoldCoinIcon className="w-4 h-4" />
                        <span className="text-xs font-bold text-[#fae59c]">
                          {spreadMeta.coins}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={submitting || coins < spreadMeta.coins}
                      onClick={handleUnlockWithCoins}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#1b1124] text-xs font-bold shadow-[0_8px_22px_rgba(242,207,102,0.25)] hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
                    >
                      <Sparkles className="w-4 h-4" />
                      {coins >= spreadMeta.coins
                        ? `ဒင်္ဂါး ${spreadMeta.coins} ခုဖြင့် ချက်ချင်းဖွင့်မည်`
                        : "ဒင်္ဂါးမလုံလောက်ပါ (ဆိုင်တွင် ဖြည့်ပါ)"}
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-[#8f79a6]">
                    <div className="flex-1 h-px bg-white/10" />
                    <span>သို့မဟုတ် Wallet ဖြင့် တိုက်ရိုက်ငွေချေရန်</span>
                    <div className="flex-1 h-px bg-white/10" />
                  </div>

                  <div className="rounded-2xl bg-[#251733] border border-white/10 p-4">
                    <PaymentPanel
                      value={payment}
                      onChange={setPayment}
                      onBack={() => setStep("draw")}
                      onSubmit={handleSubmitWalletReading}
                      submitting={submitting}
                      error={submitError}
                      amountLabel={spreadMeta.priceLabel}
                      spreadLabel={`တားရော့ ${spreadMeta.title} ဟောစာတမ်း`}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: RESULT & CODE LOOKUP ================= */}
          {activeTab === "result" && (
            <div className="space-y-5">
              {/* Reading Code Lookup Panel */}
              {(!activeReading || showLookupForm) && (
                <div className="rounded-2xl bg-[#261734] border border-[#b99cd6]/20 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        သိမ်းဆည်းထားသော ဟောစာတမ်း ရှာရန်
                      </h3>
                      <p className="text-[11px] text-[#b9a7cc] mt-0.5">
                        ဟောစာတမ်းကုဒ် (ဥပမာ - ARC-7K2M9P) ကို ထည့်သွင်းပါ။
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
                    မီနူးမှ တစ်ကတ် သို့မဟုတ် သုံးကတ် ဟောစာတမ်းကို ရွေးချယ်ပြီး သင့်မေးခွန်းအတွက် တားရော့ကတ် ဖွင့်ကြည့်လိုက်ပါ။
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
                  {/* Reading Summary Header */}
                  <div className="rounded-2xl bg-[#261734] border border-[#b99cd6]/20 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#54376a] text-[#f4ecff]">
                          {CATEGORY_META[activeReading.category].label}
                        </span>
                        {activeReading.payment_status === "verified" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                            <CheckCircle2 className="w-3 h-3" />
                            အတည်ပြုပြီး
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-400/15 text-amber-200 border border-amber-300/30">
                            <Clock className="w-3 h-3" />
                            {activeReading.payment_method} · စစ်ဆေးနေဆဲ
                          </span>
                        )}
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
                      <p className="text-xs text-[#cbb6e3] mt-1 leading-relaxed">
                        &ldquo;{activeReading.question}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                      <span className="text-[11px] text-[#9e89b5]">ဟောစာတမ်းကုဒ်</span>
                      <button
                        type="button"
                        onClick={copyReadingCode}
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

                  {/* Flip Cards */}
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

                  {/* Card Interpretations */}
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

                  {/* Synthesis & Action Steps */}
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

          {/* ================= TAB 4: SHOP (COIN PACKS & ADMIN) ================= */}
          {activeTab === "shop" && (
            <div className="space-y-5">
              <div className="rounded-2xl spread-banner-bg border border-[#9e75d0]/30 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-[#d9c7ed]">လက်ရှိ ဒင်္ဂါးလက်ကျန်</div>
                  <div className="text-2xl font-bold text-white mt-0.5 flex items-center gap-2">
                    <GoldCoinIcon className="w-6 h-6" />
                    <span>{coins}</span>
                  </div>
                </div>
                <div className="text-right text-[11px] text-[#e6d2ff] leading-relaxed">
                  <div>၁ ကတ် · 2 Coins</div>
                  <div>၃ ကတ် · 5 Coins</div>
                </div>
              </div>

              {shopNotice && (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-200">
                  {shopNotice}
                </div>
              )}

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white">ဒင်္ဂါး ဖြည့်သွင်းရန်</h3>
                {COIN_PACKS.map((pack) => (
                  <div
                    key={pack.id}
                    className="rounded-2xl bg-[#261734] border border-[#b99cd6]/20 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-base font-bold text-white">
                          <GoldCoinIcon className="w-5 h-5" />
                          {pack.coins} ဒင်္ဂါး
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#54376a] text-[#fae59c] font-medium">
                          {pack.tag}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#b9a7cc] leading-relaxed">{pack.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDemoTopUp(pack.coins)}
                      className="px-3.5 py-2 rounded-xl bg-[#54376a] hover:bg-[#674582] border border-white/10 text-xs font-semibold text-[#fae59c] shrink-0 transition-colors"
                    >
                      {pack.price}
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[#261734] border border-white/8 p-4 space-y-2 text-[11px] text-[#b9a7cc] leading-relaxed">
                <div className="font-semibold text-white text-xs">
                  KBZPay · WavePay · AYA Pay
                </div>
                <p>
                  တိုက်ရိုက် ငွေလွှဲပြေစာတင်၍ ဟောစာတမ်းဖွင့်လိုပါက ဟောစာတမ်း အဆင့် (၃) တွင် KBZPay / WavePay / AYA Pay ဖြင့်လည်း တိုက်ရိုက်ငွေပေးချေနိုင်ပါသည်။
                </p>
              </div>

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
          )}
        </main>

        {/* BOTTOM ROUNDED PURPLE NAVIGATION BAR */}
        <nav
          aria-label="အဓိက မီနူး"
          className="bg-[#432b56] rounded-t-[26px] px-2 pt-2.5 pb-3 grid grid-cols-4 gap-1 shadow-[0_-8px_24px_rgba(12,5,22,0.45)] shrink-0 z-20"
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
                label: "ဟောစာတမ်း",
                icon: () => <TarotCardsNavIcon className="w-5 h-5" />,
              },
              {
                id: "result",
                label: "ရလဒ်",
                icon: () => <ResultNavIcon className="w-5 h-5" />,
              },
              {
                id: "shop",
                label: "ဆိုင်",
                icon: (active: boolean) => (
                  <ShoppingBag className={`w-5 h-5 ${active ? "fill-white/20" : ""}`} />
                ),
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
