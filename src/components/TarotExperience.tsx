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
  Sparkles,
  Stars,
} from "lucide-react";
import {
  supabase,
  type ReadingCategory,
  type TarotReadingRecord,
} from "@/lib/supabase";
import {
  buildTarotReading,
  CATEGORY_META,
  generateReadingCode,
} from "@/lib/tarot-deck";
import { TarotCardBack, TarotFlipCard } from "./TarotCardArtwork";
import { PaymentPanel, type PaymentFormState } from "./PaymentPanel";

type Step = "question" | "draw" | "payment" | "reading";

const CATEGORY_ICONS: Record<ReadingCategory, React.ReactNode> = {
  love: <Heart className="w-5 h-5 text-rose-300" />,
  education: <BookOpen className="w-5 h-5 text-sky-300" />,
  business: <Briefcase className="w-5 h-5 text-emerald-300" />,
};

export function TarotExperience() {
  const [step, setStep] = useState<Step>("question");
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

  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const categoryMeta = CATEGORY_META[category];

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
    }, 350);
  };

  const handleSelectSlot = (slot: number) => {
    if (selectedSlots.includes(slot)) {
      setSelectedSlots(selectedSlots.filter((s) => s !== slot));
      return;
    }
    if (selectedSlots.length >= 3) return;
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
    setStep("draw");
  };

  const handleSubmitReading = async () => {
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
        amount_mmk: 10000,
        payment_method: payment.paymentMethod,
        transaction_ref: payment.transactionRef.trim() || null,
        receipt_url: receiptUrl,
        payment_status: "pending_verification" as const,
        cards_drawn: generated.cards,
        synthesis: generated.synthesis,
        action_steps: generated.actionSteps,
      };

      const { data, error } = await supabase
        .from("tarot_readings")
        .insert(payload)
        .select("*")
        .single();

      if (error) {
        throw new Error(error.message);
      }

      setActiveReading(data as TarotReadingRecord);
      setFlippedIndices([false, false, false]);
      setStep("reading");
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

      setActiveReading(data as TarotReadingRecord);
      setCategory((data as TarotReadingRecord).category);
      setFlippedIndices([true, true, true]);
      setStep("reading");
      setLookupOpen(false);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "ဟောစာတမ်း ရှာဖွေ၍ မရပါ။");
    } finally {
      setLookupLoading(false);
    }
  };

  const resetReading = () => {
    setStep("question");
    setSelectedSlots([]);
    setActiveReading(null);
    setFlippedIndices([false, false, false]);
    setPayment({ paymentMethod: "KBZPay", transactionRef: "", receiptFile: null });
    setSubmitError(null);
  };

  const allFlipped = useMemo(() => flippedIndices.every(Boolean), [flippedIndices]);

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

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#e2c285]/12 bg-[#07080d]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={resetReading}
            className="flex items-center gap-2.5 group text-left"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#e2c285]/25 to-[#e2c285]/5 border border-[#e2c285]/40 flex items-center justify-center text-[#f3dfb6] group-hover:scale-105 transition-transform">
              <Stars className="w-4 h-4" />
            </span>
            <div>
              <div className="font-serif text-lg sm:text-xl font-semibold text-[#f7f3ea] leading-none">
                Arcana MM
              </div>
              <div className="text-[11px] text-[#e2c285]/75 mt-0.5">
                ခေတ်မီ တားရော့ဗေဒင်
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setLookupOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/12 bg-white/[0.03] hover:border-[#e2c285]/40 text-xs sm:text-sm text-white/85 hover:text-[#f3dfb6] transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[#e2c285]" />
              <span>ဟောစာတမ်း ရှာရန်</span>
            </button>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e2c285]/20 bg-[#e2c285]/[0.06] hover:bg-[#e2c285]/15 text-xs sm:text-sm text-[#f3dfb6] transition-colors"
            >
              <Shield className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">စီမံခန့်ခွဲမှု</span>
              <span className="sm:hidden">Admin</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {step === "question" && (
          <section className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#e2c285]/30 bg-[#e2c285]/10 text-xs font-medium text-[#f3dfb6] mb-5">
              <Sparkles className="w-3.5 h-3.5 text-[#e2c285]" />
              <span>ကိုယ်ပိုင် တားရော့ ၃ ကတ် ဟောစာတမ်း · ၁၀,၀၀၀ ကျပ်</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.3] text-[#f7f3ea]">
              <span className="gold-shimmer-text">အချစ်ရေး၊ ပညာရေးနှင့် စီးပွားရေး</span>{" "}
              အတွက် ရှင်းလင်းသော တားရော့လမ်းညွှန်ချက်
            </h1>
            <p className="mt-4 text-sm sm:text-base text-white/65 max-w-2xl mx-auto leading-loose">
              သင့်ရင်ထဲက သိလိုတဲ့ မေးခွန်းကို ရေးသားပြီး စိတ်နှလုံးတည်ငြိမ်စွာဖြင့် တားရော့ကတ် ၃ ကတ် ရွေးချယ်ပါ။
              ၁၀,၀၀၀ ကျပ် ငွေလွှဲပြီးသည်နှင့် ကိုယ်ပိုင်ဟောစာတမ်းကို ချက်ချင်း ကြည့်ရှုသိမ်းဆည်းနိုင်ပါသည်။
            </p>
          </section>
        )}

        {/* Step Indicator */}
        {step !== "reading" && (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-8">
            {(
              [
                { id: "question", label: "၁။ မေးခွန်းမေးရန်" },
                { id: "draw", label: "၂။ ကတ် ၃ ကတ်ရွေးရန်" },
                { id: "payment", label: "၃။ ၁၀,၀၀၀ ကျပ် ငွေချေရန်" },
              ] as const
            ).map((item, idx) => {
              const stepOrder: Step[] = ["question", "draw", "payment"];
              const currentIdx = stepOrder.indexOf(step);
              const isDone = idx < currentIdx;
              const isActive = item.id === step;
              return (
                <div key={item.id} className="flex items-center gap-2 sm:gap-3">
                  <div
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      isActive
                        ? "border-[#e2c285] bg-[#e2c285]/15 text-[#f8ecd2]"
                        : isDone
                          ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                          : "border-white/10 bg-white/[0.02] text-white/45"
                    }`}
                  >
                    {item.label}
                  </div>
                  {idx < 2 && <div className="hidden sm:block w-8 h-px bg-white/15" />}
                </div>
              );
            })}
          </div>
        )}

        {/* STEP 1: CATEGORY & QUESTION */}
        {step === "question" && (
          <div className="glass-panel rounded-3xl p-6 sm:p-9 space-y-8">
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-semibold text-[#e2c285]">
                  မေးမြန်းလိုသော ကဏ္ဍကို ရွေးချယ်ပါ
                </label>
                <span className="text-xs text-white/60">တစ်ကြိမ်လျှင် ၁၀,၀၀၀ ကျပ်</span>
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                {(["love", "education", "business"] as ReadingCategory[]).map((cat) => {
                  const meta = CATEGORY_META[cat];
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`relative rounded-2xl p-5 text-left border transition-all overflow-hidden ${
                        active
                          ? "border-[#e2c285] bg-gradient-to-br " + meta.accent + " shadow-[0_0_30px_rgba(226,194,133,0.16)]"
                          : "border-white/10 bg-white/[0.02] hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="p-2.5 rounded-xl bg-black/35 border border-white/10">
                          {CATEGORY_ICONS[cat]}
                        </span>
                        <span className="text-xs font-semibold text-[#e2c285]">
                          ၁၀,၀၀၀ ကျပ်
                        </span>
                      </div>
                      <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#f7f3ea] leading-snug">
                        {meta.label}
                      </h3>
                      <p className="text-xs text-white/65 mt-2 leading-relaxed">
                        {meta.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="seeker-name"
                  className="block text-xs font-medium text-white/75 mb-2"
                >
                  သင့်အမည် *
                </label>
                <input
                  id="seeker-name"
                  type="text"
                  value={seekerName}
                  onChange={(e) => setSeekerName(e.target.value)}
                  placeholder="ဥပမာ - စုမြတ်"
                  className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#e2c285]"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-info"
                  className="block text-xs font-medium text-white/75 mb-2"
                >
                  ဖုန်းနံပါတ် / Viber / Telegram (ထည့်လိုက ထည့်နိုင်သည်)
                </label>
                <input
                  id="contact-info"
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="ဥပမာ - 09-7xx-xxx-xxx"
                  className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#e2c285]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="tarot-question"
                className="block text-xs font-medium text-white/75 mb-2"
              >
                သင်သိလိုသော {categoryMeta.label} မေးခွန်း *
              </label>
              <textarea
                id="tarot-question"
                rows={4}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="သင့်လက်ရှိအခြေအနေနှင့် သိလိုသော မေးခွန်းကို ရှင်းရှင်းလင်းလင်း ရေးသားပေးပါ..."
                className="w-full rounded-2xl bg-black/40 border border-white/15 px-4 py-3.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#e2c285] resize-none leading-relaxed"
              />

              <div className="mt-3">
                <span className="text-xs text-white/50 block mb-2">
                  သို့မဟုတ် နမူနာမေးခွန်းတစ်ခုကို နှိပ်၍ ရွေးချယ်ပါ -
                </span>
                <div className="flex flex-wrap gap-2">
                  {categoryMeta.sampleQuestions.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setQuestion(sample)}
                      className="text-left text-xs px-3.5 py-2 rounded-2xl border border-white/10 bg-white/[0.03] hover:border-[#e2c285]/45 hover:text-[#f3dfb6] text-white/75 transition-colors leading-relaxed"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {formError && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                {formError}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/10">
              <div className="text-xs text-white/60 leading-relaxed">
                ကတ် ၃ ကတ် နေရာများ -{" "}
                <span className="text-[#f3dfb6]">{categoryMeta.positions.join(" · ")}</span>
              </div>
              <button
                type="button"
                onClick={handleProceedToDraw}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#e2c285] via-[#f0d59d] to-[#c99c52] text-[#0b0d17] text-sm font-bold shadow-[0_10px_35px_rgba(226,194,133,0.28)] hover:brightness-105 transition-all shrink-0"
              >
                ကတ်ရွေးချယ်ရန် ဆက်သွားမည်
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: INTUITIVE CARD DRAW */}
        {step === "draw" && (
          <div className="glass-panel rounded-3xl p-6 sm:p-9 space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-medium text-[#e2c285]">
                  အဆင့် ၂ / ၃ · အာရုံပြု၍ ကတ်ရွေးချယ်ခြင်း
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#f7f3ea] mt-1 leading-snug">
                  မေးခွန်းကို အာရုံပြုပြီး ကတ် ၃ ကတ် ရွေးချယ်ပါ
                </h2>
                <p className="text-sm text-white/65 mt-1.5 max-w-xl leading-relaxed">
                  &ldquo;{question}&rdquo;
                </p>
              </div>
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-xl border border-[#e2c285]/30 bg-[#e2c285]/10 text-xs font-semibold text-[#f3dfb6] hover:bg-[#e2c285]/20 transition-colors shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${shuffling ? "animate-spin" : ""}`} />
                ကတ်ပြန်ကုလားဖန်ထိုးရန်
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {categoryMeta.positions.map((pos, idx) => {
                const filled = selectedSlots[idx] !== undefined;
                const myanmarIdx = ["၁", "၂", "၃"][idx];
                return (
                  <div
                    key={pos}
                    className={`rounded-xl px-3 py-2.5 border text-center transition-colors ${
                      filled
                        ? "border-[#e2c285]/60 bg-[#e2c285]/12 text-[#f8ecd2]"
                        : "border-white/10 bg-white/[0.02] text-white/45"
                    }`}
                  >
                    <div className="text-[11px]">ကတ် ({myanmarIdx})</div>
                    <div className="text-xs font-medium mt-0.5 leading-snug">{pos}</div>
                  </div>
                );
              })}
            </div>

            <div
              className={`grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 sm:gap-4 transition-opacity duration-300 ${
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

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setStep("question")}
                className="px-5 py-3 rounded-xl border border-white/15 text-sm font-medium text-white/75 hover:text-white hover:border-white/30 transition-colors"
              >
                မေးခွန်းပြန်ပြင်ရန်
              </button>
              <button
                type="button"
                disabled={selectedSlots.length !== 3}
                onClick={() => setStep("payment")}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#e2c285] via-[#f0d59d] to-[#c99c52] text-[#0b0d17] text-sm font-bold shadow-[0_10px_35px_rgba(226,194,133,0.28)] hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                ၁၀,၀၀၀ ကျပ် ငွေချေရန် ဆက်သွားမည် ({selectedSlots.length}/3)
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: LOCAL PAYMENT */}
        {step === "payment" && (
          <div className="glass-panel rounded-3xl p-6 sm:p-9">
            <PaymentPanel
              value={payment}
              onChange={setPayment}
              onBack={() => setStep("draw")}
              onSubmit={handleSubmitReading}
              submitting={submitting}
              error={submitError}
            />
          </div>
        )}

        {/* STEP 4: UNLOCKED READING RESULT */}
        {step === "reading" && activeReading && (
          <div className="space-y-8">
            <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#e2c285]/15 text-[#f3dfb6] border border-[#e2c285]/30">
                    {CATEGORY_META[activeReading.category].label}
                  </span>
                  {activeReading.payment_status === "verified" ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      ငွေပေးချေမှု အတည်ပြုပြီး
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/15 text-amber-200 border border-amber-400/30">
                      <Clock className="w-3.5 h-3.5" />
                      {activeReading.payment_method} · စစ်ဆေးအတည်ပြုနေဆဲ
                    </span>
                  )}
                </div>

                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#f7f3ea] leading-snug">
                  {activeReading.seeker_name} အတွက် တားရော့ဟောစာတမ်း
                </h2>
                <p className="text-sm text-white/70 mt-1.5 max-w-2xl leading-relaxed">
                  &ldquo;{activeReading.question}&rdquo;
                </p>
              </div>

              <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                <span className="text-xs text-white/55">သိမ်းဆည်းထားသော ဟောစာတမ်းကုဒ်</span>
                <button
                  type="button"
                  onClick={copyReadingCode}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-black/45 border border-[#e2c285]/40 font-mono text-base font-bold tracking-widest text-[#f3dfb6] hover:bg-[#e2c285]/15 transition-colors"
                >
                  {activeReading.reading_code}
                  {copiedCode ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-[#e2c285]" />
                  )}
                </button>
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-6 sm:p-9 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-[#f7f3ea]">
                    သင်ရွေးချယ်ထားသော ကတ် ၃ ကတ်
                  </h3>
                  <p className="text-xs text-white/60 mt-1">
                    ကတ်တစ်ကတ်ချင်းစီကို နှိပ်၍ လှန်ကြည့်နိုင်သလို ကတ်အားလုံးကို တစ်ပြိုင်နက်လည်း ဖွင့်ကြည့်နိုင်ပါသည်။
                  </p>
                </div>
                {!allFlipped && (
                  <button
                    type="button"
                    onClick={() => setFlippedIndices([true, true, true])}
                    className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-xl bg-[#e2c285] text-[#0b0d17] text-xs font-bold hover:brightness-105 transition-all shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    ကတ်အားလုံး လှန်ကြည့်ရန်
                  </button>
                )}
              </div>

              <div className="grid md:grid-cols-3 gap-6 sm:gap-8 pt-2">
                {activeReading.cards_drawn.map((card, idx) => (
                  <TarotFlipCard
                    key={`${card.id}-${idx}`}
                    card={card}
                    index={idx}
                    flipped={flippedIndices[idx]}
                    onFlip={() =>
                      setFlippedIndices((prev) =>
                        prev.map((v, i) => (i === idx ? !v : v))
                      )
                    }
                  />
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              {activeReading.cards_drawn.map((card, idx) => {
                const myanmarIdx = ["၁", "၂", "၃"][idx] ?? String(idx + 1);
                return (
                  <div
                    key={`interp-${card.id}-${idx}`}
                    className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs font-medium text-[#e2c285]">
                        ကတ် ({myanmarIdx}) · {card.position}
                      </div>
                      <h4 className="font-serif text-xl font-semibold text-[#f7f3ea] mt-1.5 leading-snug">
                        {card.name}{" "}
                        <span className="text-xs font-sans font-normal text-white/55 block mt-0.5">
                          ({card.upright ? "အတည့်" : "အပြောင်းပြန်"})
                        </span>
                      </h4>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {card.keywords.map((kw) => (
                          <span
                            key={kw}
                            className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/80"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm text-white/80 leading-loose mt-4">
                        {card.meaning}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="glass-panel rounded-3xl p-6 sm:p-9 space-y-6">
              <div>
                <span className="text-xs font-semibold text-[#e2c285]">
                  ခြုံငုံသုံးသပ်ချက်
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#f7f3ea] mt-1 leading-snug">
                  ကတ် ၃ ကတ်၏ စုပေါင်းအဖြေ
                </h3>
                <p className="text-sm sm:text-base text-white/85 leading-loose mt-3">
                  {activeReading.synthesis}
                </p>
              </div>

              <div className="pt-5 border-t border-white/10">
                <span className="text-xs font-semibold text-[#e2c285]">
                  လက်တွေ့လုပ်ဆောင်သင့်သော အချက် ၃ ချက်
                </span>
                <div className="grid sm:grid-cols-3 gap-4 mt-4">
                  {activeReading.action_steps.map((action, i) => (
                    <div
                      key={i}
                      className="rounded-2xl bg-black/35 border border-[#e2c285]/18 p-4 text-sm text-white/85 leading-loose"
                    >
                      <div className="text-xs font-bold text-[#e2c285] mb-1.5">
                        အချက် ({["၁", "၂", "၃"][i] ?? i + 1})
                      </div>
                      {action}
                    </div>
                  ))}
                </div>
              </div>

              {activeReading.admin_note && (
                <div className="rounded-2xl border border-[#e2c285]/35 bg-[#e2c285]/[0.08] p-5">
                  <div className="text-xs font-semibold text-[#e2c285] mb-1.5">
                    တားရော့ဆရာ၏ အထူးမှတ်ချက်
                  </div>
                  <p className="text-sm text-[#f7f3ea] leading-loose">
                    {activeReading.admin_note}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
                <p className="text-xs text-white/60 leading-relaxed">
                  သင့်ကုဒ်နံပါတ်{" "}
                  <strong className="text-[#f3dfb6] font-mono">{activeReading.reading_code}</strong>{" "}
                  ကို သိမ်းထားပြီး အချိန်မရွေး ပြန်လည်ဖွင့်ကြည့်နိုင်ပါသည်။
                </p>
                <button
                  type="button"
                  onClick={resetReading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#e2c285]/35 bg-[#e2c285]/10 text-xs font-semibold text-[#f3dfb6] hover:bg-[#e2c285]/20 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  နောက်ထပ်မေးခွန်းတစ်ခု မေးမြန်းရန်
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-6 text-center text-xs text-white/50">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} Arcana MM · ခေတ်မီ တားရော့ဗေဒင် (၁၀,၀၀၀ ကျပ်)</span>
          <span>အချစ်ရေး · ပညာရေး · စီးပွားရေး</span>
        </div>
      </footer>

      {/* Reading Code Lookup Modal */}
      {lookupOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#f7f3ea]">
                  သိမ်းဆည်းထားသော ဟောစာတမ်း ရှာရန်
                </h3>
                <p className="text-xs text-white/65 mt-1 leading-relaxed">
                  ငွေပေးချေပြီး ရရှိထားသော ဟောစာတမ်းကုဒ် (ဥပမာ - ARC-7K2M9P) ကို ထည့်သွင်းပါ။
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLookupOpen(false)}
                className="text-white/55 hover:text-white text-xs shrink-0"
              >
                ပိတ်ရန်
              </button>
            </div>

            <form onSubmit={handleLookup} className="space-y-4">
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="ARC-XXXXXX"
                className="w-full rounded-xl bg-black/45 border border-white/15 px-4 py-3 text-sm font-mono uppercase tracking-widest text-white placeholder:text-white/30 focus:outline-none focus:border-[#e2c285]"
              />
              {lookupError && (
                <p className="text-xs text-rose-300 leading-relaxed">{lookupError}</p>
              )}
              <button
                type="submit"
                disabled={lookupLoading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#e2c285] to-[#c99c52] text-[#0b0d17] text-sm font-bold hover:brightness-105 disabled:opacity-60 transition-all"
              >
                {lookupLoading ? "ရှာဖွေနေပါသည်..." : "ဟောစာတမ်း ဖွင့်ကြည့်ရန်"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
