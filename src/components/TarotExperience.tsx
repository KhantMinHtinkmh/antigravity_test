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

  // Deck state (12 visual cards to choose 3 from)
  const [deckOrder, setDeckOrder] = useState<number[]>(() =>
    Array.from({ length: 12 }, (_, i) => i)
  );
  const [selectedSlots, setSelectedSlots] = useState<number[]>([]);
  const [shuffling, setShuffling] = useState(false);

  // Payment state
  const [payment, setPayment] = useState<PaymentFormState>({
    paymentMethod: "KBZPay",
    transactionRef: "",
    receiptFile: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Active reading result
  const [activeReading, setActiveReading] = useState<TarotReadingRecord | null>(null);
  const [flippedIndices, setFlippedIndices] = useState<boolean[]>([false, false, false]);
  const [copiedCode, setCopiedCode] = useState(false);

  // Lookup modal / drawer state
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
      setFormError("Please enter your name so your reading can be personalized.");
      return;
    }
    if (question.trim().length < 8) {
      setFormError("Please write your question (at least a few words) before drawing cards.");
      return;
    }
    setFormError(null);
    setStep("draw");
  };

  const handleSubmitReading = async () => {
    if (payment.transactionRef.trim().length < 4 && !payment.receiptFile) {
      setSubmitError(
        "Please enter your Transaction ID (last 6 digits) or upload your payment screenshot."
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
          throw new Error(`Receipt upload failed: ${uploadError.message}`);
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
          : "Something went wrong saving your reading. Please try again."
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
        setLookupError(`No reading found for code "${cleaned}". Check your code and try again.`);
        return;
      }

      setActiveReading(data as TarotReadingRecord);
      setCategory((data as TarotReadingRecord).category);
      setFlippedIndices([true, true, true]);
      setStep("reading");
      setLookupOpen(false);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "Unable to look up reading.");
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
              <div className="font-serif text-xl font-semibold tracking-wide text-[#f7f3ea] leading-none">
                Arcana MM
              </div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#e2c285]/70 mt-0.5">
                Modern Tarot Studio
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setLookupOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/12 bg-white/[0.03] hover:border-[#e2c285]/40 text-xs sm:text-sm text-white/80 hover:text-[#f3dfb6] transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[#e2c285]" />
              <span>Find Reading</span>
            </button>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e2c285]/20 bg-[#e2c285]/[0.06] hover:bg-[#e2c285]/15 text-xs sm:text-sm text-[#f3dfb6] transition-colors"
            >
              <Shield className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Studio Admin</span>
              <span className="sm:hidden">Admin</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {/* Hero Section (shown on first step) */}
        {step === "question" && (
          <section className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#e2c285]/30 bg-[#e2c285]/10 text-xs font-medium text-[#f3dfb6] mb-5">
              <Sparkles className="w-3.5 h-3.5 text-[#e2c285]" />
              <span>3-Card Personalized Spread · 10,000 MMK</span>
            </div>
            <h1 className="font-serif text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.08] text-[#f7f3ea]">
              Seek Clear Guidance for{" "}
              <span className="gold-shimmer-text">Love, Education & Business</span>
            </h1>
            <p className="mt-4 text-sm sm:text-base text-white/65 max-w-xl mx-auto leading-relaxed">
              Ask what weighs on your heart or ambition. Draw three Major Arcana cards intuitively,
              complete a seamless 10,000 MMK local transfer, and unlock your bespoke reading saved to your personal code.
            </p>
          </section>
        )}

        {/* Step Indicator */}
        {step !== "reading" && (
          <div className="flex items-center justify-center gap-2 sm:gap-4 mb-8">
            {(
              [
                { id: "question", label: "1. Question" },
                { id: "draw", label: "2. Draw 3 Cards" },
                { id: "payment", label: "3. 10,000 MMK" },
              ] as const
            ).map((item, idx) => {
              const stepOrder: Step[] = ["question", "draw", "payment"];
              const currentIdx = stepOrder.indexOf(step);
              const isDone = idx < currentIdx;
              const isActive = item.id === step;
              return (
                <div key={item.id} className="flex items-center gap-2 sm:gap-4">
                  <div
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide border transition-colors ${
                      isActive
                        ? "border-[#e2c285] bg-[#e2c285]/15 text-[#f8ecd2]"
                        : isDone
                          ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                          : "border-white/10 bg-white/[0.02] text-white/45"
                    }`}
                  >
                    {item.label}
                  </div>
                  {idx < 2 && <div className="w-5 sm:w-10 h-px bg-white/15" />}
                </div>
              );
            })}
          </div>
        )}

        {/* STEP 1: CATEGORY & QUESTION */}
        {step === "question" && (
          <div className="glass-panel rounded-3xl p-6 sm:p-9 space-y-8">
            {/* Category Cards */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs uppercase tracking-[0.2em] text-[#e2c285]">
                  Choose Your Reading Pillar
                </label>
                <span className="text-xs text-white/55">10,000 MMK / Session</span>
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
                        <span className="text-[11px] font-semibold text-[#e2c285]">
                          10,000 MMK
                        </span>
                      </div>
                      <h3 className="font-serif text-2xl font-semibold text-[#f7f3ea]">
                        {meta.label}
                      </h3>
                      <p className="text-xs text-white/60 mt-1.5 leading-relaxed">
                        {meta.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Seeker Details */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="seeker-name"
                  className="block text-xs uppercase tracking-[0.16em] text-white/65 mb-2"
                >
                  Your Name *
                </label>
                <input
                  id="seeker-name"
                  type="text"
                  value={seekerName}
                  onChange={(e) => setSeekerName(e.target.value)}
                  placeholder="e.g. Su Myat"
                  className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#e2c285]"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-info"
                  className="block text-xs uppercase tracking-[0.16em] text-white/65 mb-2"
                >
                  Phone / Viber / Telegram (Optional)
                </label>
                <input
                  id="contact-info"
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="e.g. 09-7xx-xxx-xxx"
                  className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#e2c285]"
                />
              </div>
            </div>

            {/* Question Input */}
            <div>
              <label
                htmlFor="tarot-question"
                className="block text-xs uppercase tracking-[0.16em] text-white/65 mb-2"
              >
                Your {categoryMeta.label} Question *
              </label>
              <textarea
                id="tarot-question"
                rows={4}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={`Write your ${category} question clearly so the 3-card spread speaks directly to your situation...`}
                className="w-full rounded-2xl bg-black/40 border border-white/15 px-4 py-3.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#e2c285] resize-none"
              />

              {/* Quick Sample Prompts */}
              <div className="mt-3">
                <span className="text-[11px] uppercase tracking-[0.16em] text-white/45 block mb-2">
                  Or start with an inspired prompt:
                </span>
                <div className="flex flex-wrap gap-2">
                  {categoryMeta.sampleQuestions.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setQuestion(sample)}
                      className="text-left text-xs px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03] hover:border-[#e2c285]/45 hover:text-[#f3dfb6] text-white/70 transition-colors"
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

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/10">
              <div className="text-xs text-white/55">
                Spread positions:{" "}
                <span className="text-[#f3dfb6]">{categoryMeta.positions.join(" · ")}</span>
              </div>
              <button
                type="button"
                onClick={handleProceedToDraw}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#e2c285] via-[#f0d59d] to-[#c99c52] text-[#0b0d17] text-sm font-bold tracking-wide shadow-[0_10px_35px_rgba(226,194,133,0.28)] hover:brightness-105 transition-all"
              >
                Continue to Draw Cards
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
                <span className="text-xs uppercase tracking-[0.22em] text-[#e2c285]">
                  Step 2 of 3 · Intuitive Selection
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#f7f3ea] mt-1">
                  Focus on Your Question & Choose 3 Cards
                </h2>
                <p className="text-sm text-white/60 mt-1.5 max-w-xl">
                  &ldquo;{question}&rdquo;
                </p>
              </div>
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-xl border border-[#e2c285]/30 bg-[#e2c285]/10 text-xs font-semibold text-[#f3dfb6] hover:bg-[#e2c285]/20 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${shuffling ? "animate-spin" : ""}`} />
                Shuffle Deck
              </button>
            </div>

            {/* 3 Position Slots Progress */}
            <div className="grid grid-cols-3 gap-3">
              {categoryMeta.positions.map((pos, idx) => {
                const filled = selectedSlots[idx] !== undefined;
                return (
                  <div
                    key={pos}
                    className={`rounded-xl px-3.5 py-2.5 border text-center transition-colors ${
                      filled
                        ? "border-[#e2c285]/60 bg-[#e2c285]/12 text-[#f8ecd2]"
                        : "border-white/10 bg-white/[0.02] text-white/45"
                    }`}
                  >
                    <div className="text-[10px] uppercase tracking-[0.2em]">
                      Card 0{idx + 1}
                    </div>
                    <div className="text-xs sm:text-sm font-medium mt-0.5 truncate">{pos}</div>
                  </div>
                );
              })}
            </div>

            {/* 12-Card Interactive Spread Grid */}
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
                Edit Question
              </button>
              <button
                type="button"
                disabled={selectedSlots.length !== 3}
                onClick={() => setStep("payment")}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#e2c285] via-[#f0d59d] to-[#c99c52] text-[#0b0d17] text-sm font-bold tracking-wide shadow-[0_10px_35px_rgba(226,194,133,0.28)] hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Proceed to 10,000 MMK Payment ({selectedSlots.length}/3)
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: MYANMAR LOCAL PAYMENT */}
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
            {/* Reading Header Card */}
            <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#e2c285]/15 text-[#f3dfb6] border border-[#e2c285]/30">
                    {CATEGORY_META[activeReading.category].label}
                  </span>
                  {activeReading.payment_status === "verified" ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Payment Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/15 text-amber-200 border border-amber-400/30">
                      <Clock className="w-3.5 h-3.5" />
                      {activeReading.payment_method} · Verification Pending
                    </span>
                  )}
                </div>

                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#f7f3ea]">
                  Reading for {activeReading.seeker_name}
                </h2>
                <p className="text-sm text-white/65 mt-1.5 max-w-2xl">
                  &ldquo;{activeReading.question}&rdquo;
                </p>
              </div>

              <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                <span className="text-[11px] uppercase tracking-[0.18em] text-white/45">
                  Saved Reading Code
                </span>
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

            {/* 3D Flippable Spread */}
            <div className="glass-panel rounded-3xl p-6 sm:p-9 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#f7f3ea]">
                    Your Three-Card Spread
                  </h3>
                  <p className="text-xs text-white/55 mt-0.5">
                    Tap each card individually to turn it over, or reveal all three at once.
                  </p>
                </div>
                {!allFlipped && (
                  <button
                    type="button"
                    onClick={() => setFlippedIndices([true, true, true])}
                    className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-xl bg-[#e2c285] text-[#0b0d17] text-xs font-bold tracking-wide hover:brightness-105 transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Reveal All Cards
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

            {/* Detailed Interpretations */}
            <div className="grid md:grid-cols-3 gap-5">
              {activeReading.cards_drawn.map((card, idx) => (
                <div
                  key={`interp-${card.id}-${idx}`}
                  className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.2em] text-[#e2c285]">
                      0{idx + 1} · {card.position}
                    </div>
                    <h4 className="font-serif text-2xl font-semibold text-[#f7f3ea] mt-1">
                      {card.name}{" "}
                      <span className="text-sm font-sans font-normal text-white/50">
                        ({card.upright ? "Upright" : "Reversed"})
                      </span>
                    </h4>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {card.keywords.map((kw) => (
                        <span
                          key={kw}
                          className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/75"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                    <p className="text-sm text-white/75 leading-relaxed mt-4">
                      {card.meaning}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Synthesis & Action Steps */}
            <div className="glass-panel rounded-3xl p-6 sm:p-9 space-y-6">
              <div>
                <span className="text-xs uppercase tracking-[0.22em] text-[#e2c285]">
                  Overall Synthesis
                </span>
                <h3 className="font-serif text-3xl font-semibold text-[#f7f3ea] mt-1">
                  The Thread Connecting Your Cards
                </h3>
                <p className="text-sm sm:text-base text-white/80 leading-relaxed mt-3">
                  {activeReading.synthesis}
                </p>
              </div>

              <div className="pt-5 border-t border-white/10">
                <span className="text-xs uppercase tracking-[0.22em] text-[#e2c285]">
                  Three Practical Next Steps
                </span>
                <div className="grid sm:grid-cols-3 gap-4 mt-4">
                  {activeReading.action_steps.map((action, i) => (
                    <div
                      key={i}
                      className="rounded-2xl bg-black/35 border border-[#e2c285]/18 p-4 text-sm text-white/80 leading-relaxed"
                    >
                      <div className="text-xs font-bold text-[#e2c285] mb-1.5">
                        Step 0{i + 1}
                      </div>
                      {action}
                    </div>
                  ))}
                </div>
              </div>

              {activeReading.admin_note && (
                <div className="rounded-2xl border border-[#e2c285]/35 bg-[#e2c285]/[0.08] p-5">
                  <div className="text-xs uppercase tracking-[0.2em] text-[#e2c285] mb-1.5">
                    Personal Note from Your Reader
                  </div>
                  <p className="text-sm text-[#f7f3ea] leading-relaxed">
                    {activeReading.admin_note}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
                <p className="text-xs text-white/50">
                  Save your code <strong className="text-[#f3dfb6]">{activeReading.reading_code}</strong>{" "}
                  to revisit this reading or check reader notes anytime.
                </p>
                <button
                  type="button"
                  onClick={resetReading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#e2c285]/35 bg-[#e2c285]/10 text-xs font-semibold text-[#f3dfb6] hover:bg-[#e2c285]/20 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Ask Another Question
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-6 text-center text-xs text-white/45">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} Arcana MM · Modern Tarot Studio (10,000 MMK)</span>
          <span>Love · Education · Business · Powered by Supabase & Vercel</span>
        </div>
      </footer>

      {/* Reading Code Lookup Modal */}
      {lookupOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#f7f3ea]">
                  Find Your Saved Reading
                </h3>
                <p className="text-xs text-white/60 mt-1">
                  Enter the reading code you received after checkout (e.g. ARC-7K2M9P).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLookupOpen(false)}
                className="text-white/50 hover:text-white text-sm"
              >
                Close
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
                <p className="text-xs text-rose-300">{lookupError}</p>
              )}
              <button
                type="submit"
                disabled={lookupLoading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#e2c285] to-[#c99c52] text-[#0b0d17] text-sm font-bold hover:brightness-105 disabled:opacity-60 transition-all"
              >
                {lookupLoading ? "Searching..." : "Open Reading"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
