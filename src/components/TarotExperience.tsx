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
  Heart,
  ImagePlus,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  UploadCloud,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import {
  supabase,
  type CoinTopupRecord,
  type PaymentMethod,
  type ReadingCategory,
  type TarotReadingRecord,
} from "@/lib/supabase";
import { CATEGORY_META, getBurmeseBirthProfile } from "@/lib/tarot-deck";
import {
  COIN_TOPUP_PACKS,
  generateTopupCode,
  generateWalletId,
  SPREAD_META,
  type CoinTopupPack,
  type SpreadType,
} from "@/lib/spreads";
import {
  GoldCoinIcon,
  SpreadBannerIllustration,
  TarotCardBack,
  TarotFlipCard,
} from "./TarotCardArtwork";
import { ACTIVE_PAYMENT_METHODS, PAYMENT_ACCOUNTS } from "./PaymentPanel";

type AppTab = "menu" | "reading" | "result" | "topup";
type ReadingStep = "question" | "draw";

const WALLET_STORAGE_KEY = "maykyi_wallet_id";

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

  const [currentUser, setCurrentUser] = useState<{
    id: string;
    email: string;
    name: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    const syncUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (!mounted) return;
      if (data.user) {
        const name =
          (data.user.user_metadata?.full_name as string | undefined) ||
          data.user.email?.split("@")[0] ||
          "အသုံးပြုသူ";
        setCurrentUser({ id: data.user.id, email: data.user.email ?? "", name });
        setSeekerName((prev) => prev || name);

        // Sync user's coin wallet + grant 2 Welcome Bonus Coins on first signup
        try {
          const fallbackId = window.localStorage.getItem(WALLET_STORAGE_KEY);
          const { data: synced } = await supabase.rpc("sync_user_coin_wallet", {
            p_user_id: data.user.id,
            p_fallback_wallet_id: fallbackId,
          });
          const row = Array.isArray(synced) ? synced[0] : synced;
          if (row?.wallet_id) {
            window.localStorage.setItem(WALLET_STORAGE_KEY, row.wallet_id);
            setWalletId(row.wallet_id);
            setCoinBalance(Number(row.balance ?? 0));
          }
        } catch {
          // ignore
        }
      } else {
        setCurrentUser(null);
      }
    };
    syncUser();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      syncUser();
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
  };

  // Persistent Coin Wallet State
  const [walletId, setWalletId] = useState<string>("");
  const [coinBalance, setCoinBalance] = useState<number>(0);
  const [walletLoading, setWalletLoading] = useState<boolean>(true);
  const [recentTopups, setRecentTopups] = useState<CoinTopupRecord[]>([]);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [switchInput, setSwitchInput] = useState("");
  const [copiedWallet, setCopiedWallet] = useState(false);

  // Follow-up Q&A (+2 Coins) & Story Card state
  const [followupInput, setFollowupInput] = useState("");
  const [followupLoading, setFollowupLoading] = useState(false);
  const [followupError, setFollowupError] = useState<string | null>(null);

  // Reading Form State
  const [category, setCategory] = useState<ReadingCategory>("love");
  const [seekerName, setSeekerName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<"" | "အမျိုးသား" | "အမျိုးသမီး">("");
  const [lifeContext, setLifeContext] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [question, setQuestion] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const birthProfile = useMemo(() => getBurmeseBirthProfile(birthDate), [birthDate]);

  // Card Draw State
  const [deckOrder, setDeckOrder] = useState<number[]>(() =>
    Array.from({ length: 12 }, (_, i) => i)
  );
  const [selectedSlots, setSelectedSlots] = useState<number[]>([]);
  const [shuffling, setShuffling] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [drawError, setDrawError] = useState<string | null>(null);

  // Result & Lookup State
  const [activeReading, setActiveReading] = useState<TarotReadingRecord | null>(null);
  const [flippedIndices, setFlippedIndices] = useState<boolean[]>([false, false, false]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showLookupForm, setShowLookupForm] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Coin Top-Up Form State
  const [selectedPack, setSelectedPack] = useState<CoinTopupPack>(COIN_TOPUP_PACKS[1]);
  const [topupMethod, setTopupMethod] = useState<PaymentMethod>("KBZPay");
  const [topupName, setTopupName] = useState("");
  const [topupContact, setTopupContact] = useState("");
  const [topupRef, setTopupRef] = useState("");
  const [topupFile, setTopupFile] = useState<File | null>(null);
  const [topupPreview, setTopupPreview] = useState<string | null>(null);
  const [topupSubmitting, setTopupSubmitting] = useState(false);
  const [topupError, setTopupError] = useState<string | null>(null);
  const [topupSuccess, setTopupSuccess] = useState<string | null>(null);
  const [copiedPhone, setCopiedPhone] = useState(false);

  const spreadMeta = SPREAD_META[spread];
  const categoryMeta = CATEGORY_META[category];
  const hasEnoughCoins = coinBalance >= spreadMeta.coins;
  const hasPendingTopup = useMemo(
    () => recentTopups.some((t) => t.status === "pending_verification"),
    [recentTopups]
  );

  const syncWallet = useCallback(async (id: string) => {
    if (!id) return;
    setWalletLoading(true);
    try {
      const { data: walletData } = await supabase
        .from("coin_wallets")
        .select("*")
        .eq("wallet_id", id)
        .maybeSingle();

      if (walletData) {
        setCoinBalance(Number(walletData.balance ?? 0));
      } else {
        await supabase
          .from("coin_wallets")
          .insert({ wallet_id: id, display_name: "", balance: 0 });
        setCoinBalance(0);
      }

      const { data: topupsData } = await supabase
        .from("coin_topups")
        .select("*")
        .eq("wallet_id", id)
        .order("created_at", { ascending: false })
        .limit(8);

      if (topupsData) {
        setRecentTopups(topupsData as CoinTopupRecord[]);
      }
    } finally {
      setWalletLoading(false);
    }
  }, []);

  // Initialize persistent wallet ID on mount
  useEffect(() => {
    let saved = "";
    try {
      saved = window.localStorage.getItem(WALLET_STORAGE_KEY) || "";
      if (!saved) {
        saved = generateWalletId();
        window.localStorage.setItem(WALLET_STORAGE_KEY, saved);
      }
    } catch {
      saved = generateWalletId();
    }
    setWalletId(saved);
    syncWallet(saved);
  }, [syncWallet]);

  // Auto-poll wallet & topups every 4s while there is a pending top-up so coins appear automatically once Admin approves!
  useEffect(() => {
    if (!walletId || !hasPendingTopup) return;
    const timer = setInterval(() => {
      syncWallet(walletId);
    }, 4000);
    return () => clearInterval(timer);
  }, [walletId, hasPendingTopup, syncWallet]);

  const handleSwitchWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = switchInput.trim().toUpperCase();
    if (cleaned.length < 4) return;
    try {
      window.localStorage.setItem(WALLET_STORAGE_KEY, cleaned);
    } catch {
      // ignore
    }
    setWalletId(cleaned);
    setSwitchOpen(false);
    setSwitchInput("");
    await syncWallet(cleaned);
  };

  const headerTitle = useMemo(() => {
    switch (activeTab) {
      case "menu":
        return "မေးကြည့်";
      case "reading":
        return `${spreadMeta.title} · ${spreadMeta.coins} Coins`;
      case "result":
        return "ဟောစာတမ်း ရလဒ်";
      case "topup":
        return "ဒင်္ဂါးဖြည့်သွင်းရန်";
    }
  }, [activeTab, spreadMeta.coins, spreadMeta.title]);

  const startSpread = (chosen: SpreadType) => {
    setSpread(chosen);
    setSelectedSlots([]);
    setStep("question");
    setFormError(null);
    setDrawError(null);
    setActiveTab("reading");
  };

  const openTopupForSpread = (neededCoins: 5 | 10) => {
    const pack =
      COIN_TOPUP_PACKS.find((p) => p.coins === neededCoins) ?? COIN_TOPUP_PACKS[1];
    setSelectedPack(pack);
    if (seekerName && !topupName) setTopupName(seekerName);
    if (contactInfo && !topupContact) setTopupContact(contactInfo);
    setActiveTab("topup");
  };

  const handleProceedToDraw = () => {
    if (!seekerName.trim()) {
      setFormError("ကျေးဇူးပြု၍ သင့်အမည်ကို ထည့်သွင်းပေးပါ။");
      return;
    }
    if (question.trim().length < 5) {
      setFormError("သင်သိလိုသော မေးခွန်းကို အနည်းငယ် ပြည့်ပြည့်စုံစုံ ရေးပေးပါ။");
      return;
    }
    if (!hasEnoughCoins) {
      setFormError(
        `ဒင်္ဂါးလက်ကျန် မလုံလောက်ပါ (${spreadMeta.coins} Coins လိုအပ်ပြီး လက်ရှိ ${coinBalance} Coins သာရှိပါသည်)။ အရင်ဆုံး ဒင်္ဂါးဖြည့်သွင်းပေးပါ။`
      );
      return;
    }
    setFormError(null);
    setDrawError(null);
    setSelectedSlots([]);
    setStep("draw");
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

  const handleInstantCoinDraw = async () => {
    if (!walletId || selectedSlots.length !== spreadMeta.cardCount) return;

    setDrawing(true);
    setDrawError(null);
    try {
      const res = await fetch("/api/readings/coin-draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletId,
          userId: currentUser?.id ?? null,
          spread,
          category,
          seekerName: seekerName.trim(),
          birthDate: birthDate || null,
          zodiacSign: birthProfile || null,
          contactInfo: contactInfo.trim(),
          question: [
            question.trim(),
            gender ? `(${gender})` : "",
            lifeContext.trim() ? `[${lifeContext.trim()}]` : "",
          ]
            .filter(Boolean)
            .join(" "),
          selectedSlots,
        }),
      });

      const json = (await res.json()) as {
        reading?: TarotReadingRecord;
        newBalance?: number;
        error?: string;
        code?: string;
      };

      if (!res.ok || !json.reading) {
        if (json.code === "INSUFFICIENT_COINS") {
          await syncWallet(walletId);
        }
        throw new Error(json.error || "ဟောစာတမ်း ဖွင့်ရာတွင် အမှားဖြစ်ပွားပါသည်။");
      }

      if (typeof json.newBalance === "number") {
        setCoinBalance(json.newBalance);
      }
      setActiveReading(json.reading);
      setFlippedIndices(json.reading.cards_drawn.map(() => false));
      setShowLookupForm(false);
      setStep("question");
      setSelectedSlots([]);
      setActiveTab("result");
    } catch (err) {
      setDrawError(err instanceof Error ? err.message : "ဟောစာတမ်း ဖွင့်၍ မရပါ။");
    } finally {
      setDrawing(false);
    }
  };

  const handleTopupFileChange = (file: File | null) => {
    if (topupPreview) URL.revokeObjectURL(topupPreview);
    setTopupPreview(file ? URL.createObjectURL(file) : null);
    setTopupFile(file);
  };

  const handleSubmitTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletId) return;
    if (!topupName.trim()) {
      setTopupError("ကျေးဇူးပြု၍ သင့်အမည်ကို ထည့်သွင်းပေးပါ။");
      return;
    }
    if (topupRef.trim().length < 4 && !topupFile) {
      setTopupError("ငွေလွှဲအမှတ်စဉ် (နောက်ဆုံး ၆ လုံး) ထည့်ပါ သို့မဟုတ် ငွေလွှဲပြေစာပုံ တင်ပေးပါ။");
      return;
    }

    setTopupSubmitting(true);
    setTopupError(null);
    setTopupSuccess(null);

    try {
      // Ensure wallet row exists
      await supabase
        .from("coin_wallets")
        .upsert(
          { wallet_id: walletId, display_name: topupName.trim(), updated_at: new Date().toISOString() },
          { onConflict: "wallet_id", ignoreDuplicates: true }
        );

      const topupCode = generateTopupCode();
      let receiptUrl: string | null = null;

      if (topupFile) {
        const ext = topupFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const filePath = `topup-${topupCode.toLowerCase()}-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("tarot-receipts")
          .upload(filePath, topupFile, { cacheControl: "3600", upsert: false });

        if (uploadError) {
          throw new Error(`ပြေစာပုံတင်ရာတွင် အမှားဖြစ်ပွားပါသည်: ${uploadError.message}`);
        }
        const { data: urlData } = supabase.storage.from("tarot-receipts").getPublicUrl(filePath);
        receiptUrl = urlData.publicUrl;
      }

      const { data: created, error } = await supabase
        .from("coin_topups")
        .insert({
          topup_code: topupCode,
          wallet_id: walletId,
          user_name: topupName.trim(),
          contact_info: topupContact.trim() || null,
          coins: selectedPack.coins,
          amount_mmk: selectedPack.amountMmk,
          payment_method: topupMethod,
          transaction_ref: topupRef.trim() || null,
          receipt_url: receiptUrl,
          status: "pending_verification",
        })
        .select("*")
        .single();

      if (error || !created) {
        throw new Error(error?.message || "ဒင်္ဂါးဖြည့်သွင်းမှု သိမ်းဆည်း၍ မရပါ။");
      }

      // Notify Admin on Telegram (@MayKyibot)
      fetch("/api/telegram/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topupId: created.id }),
      }).catch(() => {});

      setTopupRef("");
      handleTopupFileChange(null);
      setTopupSuccess(
        `✅ ${selectedPack.coins} Coins (${selectedPack.priceLabel}) ငွေလွှဲပြေစာကို Admin ထံ ပေးပို့ပြီးပါပြီ! Admin အတည်ပြုလိုက်သည်နှင့် ဒင်္ဂါးများ အလိုအလျောက် ဝင်လာပါမည်။`
      );
      await syncWallet(walletId);
    } catch (err) {
      setTopupError(err instanceof Error ? err.message : "ဒင်္ဂါးဖြည့်သွင်းရာတွင် အမှားဖြစ်ပွားပါသည်။");
    } finally {
      setTopupSubmitting(false);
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
        setLookupError(`"${cleaned}" ကုဒ်နံပါတ်ဖြင့် ဟောစာတမ်း မတွေ့ရှိပါ။`);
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

  const allFlipped = useMemo(
    () => flippedIndices.length > 0 && flippedIndices.every(Boolean),
    [flippedIndices]
  );

  const copyText = async (text: string, type: "code" | "wallet" | "phone") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "code") {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } else if (type === "wallet") {
        setCopiedWallet(true);
        setTimeout(() => setCopiedWallet(false), 1800);
      } else {
        setCopiedPhone(true);
        setTimeout(() => setCopiedPhone(false), 1800);
      }
    } catch {
      // ignore
    }
  };

  const activeAccount = PAYMENT_ACCOUNTS[topupMethod];

  return (
    <div className="min-h-screen flex items-center justify-center sm:py-6 sm:px-4">
      <div className="w-full sm:max-w-[430px] min-h-screen sm:min-h-[820px] sm:max-h-[92vh] bg-[#1b1124] sm:rounded-[38px] sm:border sm:border-[#78539c]/35 sm:shadow-[0_30px_90px_rgba(4,1,12,0.85)] flex flex-col overflow-hidden relative">
        {/* TOP ROUNDED PURPLE HEADER */}
        <header className="bg-[#432b56] rounded-b-[26px] px-5 pt-4 pb-3.5 flex items-center justify-between gap-3 shadow-[0_8px_24px_rgba(12,5,22,0.45)] shrink-0 z-20">
          <button
            type="button"
            onClick={() => setActiveTab("menu")}
            className="text-left group focus:outline-none"
            aria-label="မေးကြည့် ပင်မစာမျက်နှာ"
          >
            {activeTab === "menu" ? (
              <div className="flex items-center gap-2.5">
                <h1 className="sr-only">မေးကြည့် (May Kyi)</h1>
                <img
                  src="/may-kyi-logo.png"
                  alt="မေးကြည့်"
                  className="h-12 w-auto object-contain select-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)] transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </div>
            ) : (
              <div className="flex items-baseline gap-2">
                <h1 className="text-[19px] font-semibold tracking-tight text-white leading-snug group-hover:text-[#f4ecff] transition-colors">
                  {headerTitle}
                </h1>
              </div>
            )}
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("topup")}
              aria-label="ဒင်္ဂါးလက်ကျန် ကြည့်ရန်နှင့် ဖြည့်သွင်းရန်"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#593c73] hover:bg-[#694886] border border-white/10 transition-colors"
            >
              <GoldCoinIcon className="w-5 h-5 shrink-0" />
              <span className="text-sm font-semibold text-white tabular-nums">
                {walletLoading ? "..." : coinBalance}
              </span>
            </button>

            {currentUser ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={`${currentUser.name} · ထွက်ရန်`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-2xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/12 text-xs font-medium text-[#fae59c] transition-colors"
              >
                <span className="max-w-[58px] truncate">{currentUser.name}</span>
                <LogOut className="w-3.5 h-3.5" />
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-2xl bg-[#f2cf66] hover:brightness-105 text-xs font-bold text-[#1b1124] transition-all"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>ဝင်ရန်</span>
              </Link>
            )}
          </div>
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
                    <div className="grid grid-cols-[108px_1fr] gap-3 items-start">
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

              {/* Quick Top-Up Prompt if balance < 5 */}
              {!walletLoading && coinBalance < 5 && (
                <div className="rounded-2xl bg-[#261734] border border-[#f2cf66]/30 p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#fae59c]">
                      ကြိုတင် ဒင်္ဂါးဖြည့်ထားပါ
                    </div>
                    <p className="text-[11px] text-[#cbb6e3] mt-0.5 leading-relaxed">
                      ဒင်္ဂါးရှိထားပါက တားရော့ဖွင့်ချိန်တွင် Admin စောင့်စရာမလိုဘဲ ချက်ချင်း ကြည့်ရှုနိုင်ပါသည်။
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("topup")}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#f2cf66] to-[#d9a73b] text-[#1b1124] text-xs font-bold shrink-0"
                  >
                    ဖြည့်ရန်
                  </button>
                </div>
              )}

              {/* Quick Category Pills */}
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
                          setStep("question");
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

          {/* ================= TAB 2: READING (INSTANT ZERO-WAIT WITH COINS) ================= */}
          {activeTab === "reading" && (
            <div className="space-y-5">
              {/* 2-Step Instant Flow */}
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "question", label: "၁။ မေးခွန်းရေးရန်" },
                    { id: "draw", label: `၂။ ကတ် ${spreadMeta.cardCount} ကတ်ရွေးရန်` },
                  ] as const
                ).map((item, idx) => {
                  const isActive = item.id === step;
                  const isDone = step === "draw" && idx === 0;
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
                            setFormError(null);
                          }}
                          className={`flex items-center justify-center gap-2 py-2.5 px-2 rounded-xl transition-all ${
                            active
                              ? "bg-[#54376a] text-white shadow"
                              : "text-[#a994bf] hover:text-white"
                          }`}
                        >
                          <span className="text-xs font-semibold">{meta.title}</span>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#fae59c]">
                            <GoldCoinIcon className="w-4 h-4" />
                            {meta.coins}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Balance Check Banner */}
                  {!hasEnoughCoins ? (
                    <div className="rounded-2xl bg-amber-500/12 border border-amber-300/35 p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-amber-200">
                          {spreadMeta.coins} Coins လိုအပ်ပါသည် (လက်ကျန်: {coinBalance})
                        </div>
                        <p className="text-[11px] text-amber-100/80 mt-0.5 leading-relaxed">
                          ဒင်္ဂါးဖြည့်ပြီး Admin အတည်ပြုပြီးသည်နှင့် ချက်ချင်း ကတ်ဖွင့်နိုင်ပါမည်။
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openTopupForSpread(spreadMeta.coins)}
                        className="px-3 py-2 rounded-xl bg-[#f2cf66] text-[#1b1124] text-xs font-bold shrink-0"
                      >
                        ဒင်္ဂါးဖြည့်ရန်
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/30 px-3.5 py-2.5 flex items-center justify-between text-xs text-emerald-200">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        စောင့်စရာမလို · ချက်ချင်းဖွင့်နိုင်သည်
                      </span>
                      <span className="font-semibold">လက်ကျန်: {coinBalance} Coins</span>
                    </div>
                  )}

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

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="birth-date" className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
                          မွေးနေ့ (နေ့နံ/ရာသီခွင်)
                        </label>
                        <input
                          id="birth-date"
                          type="date"
                          value={birthDate}
                          onChange={(e) => setBirthDate(e.target.value)}
                          className="w-full rounded-xl bg-[#261734] border border-[#b99cd6]/20 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#f2cf66] [color-scheme:dark]"
                        />
                      </div>
                      <div>
                        <span className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
                          ကျား / မ (ရွေးချယ်နိုင်)
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(["အမျိုးသား", "အမျိုးသမီး"] as const).map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setGender((prev) => (prev === g ? "" : g))}
                              className={`py-2.5 px-2 rounded-xl border text-[11px] font-medium transition-colors ${
                                gender === g
                                  ? "bg-[#432b56] border-[#f2cf66]/60 text-[#fae59c]"
                                  : "bg-[#261734] border-[#b99cd6]/20 text-[#cbb6e3]"
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {birthProfile && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3e2657] border border-[#f2cf66]/35 text-[11px] font-medium text-[#fae59c]">
                        <Sparkles className="w-3 h-3" />
                        <span>{birthProfile}</span>
                      </div>
                    )}

                    <div>
                      <label htmlFor="life-context" className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
                        လက်ရှိအခြေအနေ (ဥပမာ - တစ်ကိုယ်တည်း / ကျောင်းသား / ကိုယ်ပိုင်လုပ်ငန်း)
                      </label>
                      <input
                        id="life-context"
                        type="text"
                        value={lifeContext}
                        onChange={(e) => setLifeContext(e.target.value)}
                        placeholder="တားရော့အဖြေ ပိုမိုတိကျစေရန် ထည့်နိုင်သည်"
                        className="w-full rounded-xl bg-[#261734] border border-[#b99cd6]/20 px-3.5 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66]"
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

                  {hasEnoughCoins ? (
                    <button
                      type="button"
                      onClick={handleProceedToDraw}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#1b1124] text-sm font-bold shadow-[0_10px_28px_rgba(242,207,102,0.28)] hover:brightness-105 transition-all"
                    >
                      ကတ်ရွေးချယ်ရန် ဆက်သွားမည် ({spreadMeta.coins} Coins)
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openTopupForSpread(spreadMeta.coins)}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#1b1124] text-sm font-bold shadow-[0_10px_28px_rgba(242,207,102,0.28)] hover:brightness-105 transition-all"
                    >
                      <GoldCoinIcon className="w-4 h-4" />
                      ဒင်္ဂါး {spreadMeta.coins} ခု အရင်ဖြည့်သွင်းရန်
                    </button>
                  )}
                </div>
              )}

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

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setStep("question")}
                      disabled={drawing}
                      className="px-4 py-3.5 rounded-2xl border border-white/15 bg-[#261734] text-xs font-medium text-white/80 hover:text-white transition-colors"
                    >
                      နောက်သို့
                    </button>
                    <button
                      type="button"
                      disabled={drawing || selectedSlots.length !== spreadMeta.cardCount}
                      onClick={handleInstantCoinDraw}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#1b1124] text-xs font-bold shadow-[0_8px_24px_rgba(242,207,102,0.28)] hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <Sparkles className="w-4 h-4" />
                      {drawing
                        ? "ဟောစာတမ်း ဖွင့်နေပါသည်..."
                        : `ဒင်္ဂါး ${spreadMeta.coins} ခုဖြင့် ချက်ချင်းဖွင့်မည် (${selectedSlots.length}/${spreadMeta.cardCount})`}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: RESULT & CODE LOOKUP ================= */}
          {activeTab === "result" && (
            <div className="space-y-5">
              {(!activeReading || showLookupForm) && (
                <div className="rounded-2xl bg-[#261734] border border-[#b99cd6]/20 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">ဟောစာတမ်းကုဒ်ဖြင့် ရှာရန်</h3>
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
                  <h3 className="text-base font-semibold text-white">ဟောစာတမ်း မရှိသေးပါ</h3>
                  <p className="text-xs text-[#b9a7cc] leading-relaxed">
                    မီနူးမှ တစ်ကတ် (5 Coins) သို့မဟုတ် သုံးကတ် (10 Coins) ကို ရွေးချယ်ပြီး ချက်ချင်း ဖွင့်ကြည့်နိုင်ပါသည်။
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
                      <p className="text-xs text-[#cbb6e3] mt-1 leading-relaxed">
                        &ldquo;{activeReading.question}&rdquo;
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                      <span className="text-[11px] text-[#9e89b5]">ဟောစာတမ်းကုဒ်</span>
                      <button
                        type="button"
                        onClick={() => copyText(activeReading.reading_code, "code")}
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
                      <h4 className="text-sm font-semibold text-white">ရွေးချယ်ထားသော ကတ်များ</h4>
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

                    {/* 1-Tap Follow-Up Question (+2 Coins) */}
                    <div className="pt-3 border-t border-white/10 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#fae59c]">
                          နောက်ဆက်တွဲ မေးခွန်းမေးရန်
                        </span>
                        {!activeReading.followup_answer && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#3e2657] text-[#fae59c] border border-[#f2cf66]/30">
                            2 Coins
                          </span>
                        )}
                      </div>

                      {activeReading.followup_answer ? (
                        <div className="rounded-xl bg-[#1b1124] border border-[#f2cf66]/25 p-3 space-y-1.5">
                          <div className="text-[11px] text-[#baa6d1]">
                            ❓ {activeReading.followup_question}
                          </div>
                          <p className="text-xs text-[#ede4f7] leading-loose">
                            {activeReading.followup_answer}
                          </p>
                        </div>
                      ) : (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!walletId || followupInput.trim().length < 4) return;
                            setFollowupLoading(true);
                            setFollowupError(null);
                            try {
                              const res = await fetch("/api/readings/followup", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  readingId: activeReading.id,
                                  walletId,
                                  followupQuestion: followupInput.trim(),
                                }),
                              });
                              const json = (await res.json()) as {
                                reading?: TarotReadingRecord;
                                newBalance?: number;
                                error?: string;
                              };
                              if (!res.ok || !json.reading) {
                                throw new Error(json.error || "မေးခွန်းပေးပို့၍ မရပါ။");
                              }
                              if (typeof json.newBalance === "number") {
                                setCoinBalance(json.newBalance);
                              }
                              setActiveReading(json.reading);
                              setFollowupInput("");
                            } catch (err) {
                              setFollowupError(
                                err instanceof Error ? err.message : "မေးခွန်းပေးပို့၍ မရပါ။"
                              );
                            } finally {
                              setFollowupLoading(false);
                            }
                          }}
                          className="space-y-2"
                        >
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={followupInput}
                              onChange={(e) => setFollowupInput(e.target.value)}
                              placeholder="ဤကတ်များနှင့် ပတ်သက်ပြီး ထပ်မေးလိုသည်..."
                              className="flex-1 rounded-xl bg-[#1b1124] border border-[#b99cd6]/25 px-3 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#f2cf66]"
                            />
                            <button
                              type="submit"
                              disabled={followupLoading || followupInput.trim().length < 4}
                              className="px-3.5 py-2 rounded-xl bg-[#f2cf66] text-[#1b1124] text-xs font-bold disabled:opacity-50 shrink-0"
                            >
                              {followupLoading ? "..." : "မေးမည်"}
                            </button>
                          </div>
                          {followupError && (
                            <p className="text-[11px] text-rose-300">{followupError}</p>
                          )}
                        </form>
                      )}
                    </div>

                    {/* 1-Tap Shareable Story Card (9:16 PNG, hides private question) */}
                    <button
                      type="button"
                      onClick={() => {
                        const canvas = document.createElement("canvas");
                        canvas.width = 720;
                        canvas.height = 1280;
                        const ctx = canvas.getContext("2d");
                        if (!ctx) return;

                        const grad = ctx.createLinearGradient(0, 0, 0, 1280);
                        grad.addColorStop(0, "#1c0f2b");
                        grad.addColorStop(0.5, "#2c1845");
                        grad.addColorStop(1, "#12091c");
                        ctx.fillStyle = grad;
                        ctx.fillRect(0, 0, 720, 1280);

                        ctx.strokeStyle = "rgba(242, 207, 102, 0.45)";
                        ctx.lineWidth = 3;
                        ctx.strokeRect(36, 36, 648, 1208);

                        ctx.fillStyle = "#fae59c";
                        ctx.font = "bold 34px sans-serif";
                        ctx.textAlign = "center";
                        ctx.fillText("မေးကြည့် (May Kyi) Tarot", 360, 130);

                        ctx.fillStyle = "#cbb6e3";
                        ctx.font = "22px sans-serif";
                        ctx.fillText(CATEGORY_META[activeReading.category].label, 360, 180);

                        activeReading.cards_drawn.slice(0, 3).forEach((c, idx) => {
                          const y = 300 + idx * 240;
                          ctx.fillStyle = "rgba(255,255,255,0.06)";
                          ctx.fillRect(80, y - 55, 560, 185);
                          ctx.strokeStyle = "rgba(242,207,102,0.35)";
                          ctx.lineWidth = 1.5;
                          ctx.strokeRect(80, y - 55, 560, 185);

                          ctx.fillStyle = "#f2cf66";
                          ctx.font = "bold 20px sans-serif";
                          ctx.fillText(`${c.position} · ${c.element}`, 360, y - 10);

                          ctx.fillStyle = "#ffffff";
                          ctx.font = "bold 26px sans-serif";
                          ctx.fillText(c.name, 360, y + 36);

                          ctx.fillStyle = "#d9c7ed";
                          ctx.font = "19px sans-serif";
                          ctx.fillText(c.keywords.join(" · "), 360, y + 82);
                        });

                        ctx.fillStyle = "#fae59c";
                        ctx.font = "20px monospace";
                        ctx.fillText(`Code: ${activeReading.reading_code}`, 360, 1140);
                        ctx.fillStyle = "#a894c0";
                        ctx.font = "18px sans-serif";
                        ctx.fillText("arcana-mm-tarot.vercel.app", 360, 1185);

                        const link = document.createElement("a");
                        link.download = `maykyi-${activeReading.reading_code}.png`;
                        link.href = canvas.toDataURL("image/png");
                        link.click();
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#f2cf66]/35 bg-[#39234f] hover:bg-[#492d64] text-xs font-semibold text-[#fae59c] transition-colors"
                    >
                      📸 Story ပုံအဖြစ် သိမ်းဆည်းရန်
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("menu")}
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

          {/* ================= TAB 4: COIN TOP-UP STORE ================= */}
          {activeTab === "topup" && (
            <div className="space-y-5">
              {/* Wallet Balance & Account ID Card */}
              <div className="rounded-2xl spread-banner-bg border border-[#9e75d0]/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-[#d9c7ed]">လက်ရှိ ဒင်္ဂါးလက်ကျန်</div>
                    <div className="text-2xl font-bold text-white mt-0.5 flex items-center gap-2">
                      <GoldCoinIcon className="w-6 h-6" />
                      <span>{coinBalance} Coins</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => syncWallet(walletId)}
                    className="p-2 rounded-xl bg-[#1b1124]/60 hover:bg-[#1b1124] border border-white/10 text-[#e6d2ff]"
                    aria-label="လက်ကျန် ပြန်စစ်ရန်"
                  >
                    <RefreshCw className={`w-4 h-4 ${walletLoading ? "animate-spin" : ""}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/15">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#e6d2ff]">
                    <Wallet className="w-3.5 h-3.5 text-[#fae59c]" />
                    <span>Account ID:</span>
                    <button
                      type="button"
                      onClick={() => copyText(walletId, "wallet")}
                      className="inline-flex items-center gap-1 font-mono font-bold text-[#fae59c]"
                    >
                      {walletId}
                      {copiedWallet ? (
                        <Check className="w-3 h-3 text-emerald-300" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSwitchOpen((v) => !v)}
                    className="text-[11px] text-[#fae59c] underline"
                  >
                    {switchOpen ? "ပိတ်ရန်" : "အကောင့်ပြောင်း"}
                  </button>
                </div>

                {switchOpen && (
                  <form onSubmit={handleSwitchWallet} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={switchInput}
                      onChange={(e) => setSwitchInput(e.target.value)}
                      placeholder="MK-XXXXXX"
                      className="flex-1 rounded-xl bg-[#1b1124]/85 border border-white/15 px-3 py-2 text-xs font-mono uppercase text-white placeholder:text-white/35 focus:outline-none focus:border-[#f2cf66]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-[#f2cf66] text-[#1b1124] text-xs font-bold shrink-0"
                    >
                      ချိတ်ဆက်
                    </button>
                  </form>
                )}
              </div>

              {/* Select Coin Pack */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">၁။ ဒင်္ဂါးပမာဏ ရွေးချယ်ပါ</h3>
                  <span className="text-[11px] text-[#cbb6e3]">1 Coin = 1,000 Ks</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {COIN_TOPUP_PACKS.map((pack) => {
                    const active = selectedPack.coins === pack.coins;
                    return (
                      <button
                        key={pack.coins}
                        type="button"
                        onClick={() => setSelectedPack(pack)}
                        className={`rounded-2xl p-3.5 text-left border transition-all ${
                          active
                            ? "bg-[#432b56] border-[#f2cf66] shadow-[0_0_20px_rgba(242,207,102,0.16)]"
                            : "bg-[#261734] border-white/10 hover:border-[#b99cd6]/35"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1.5 text-base font-bold text-white">
                            <GoldCoinIcon className="w-5 h-5" />
                            {pack.coins}
                          </span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#593c73] text-[#fae59c] font-medium">
                            {pack.badge}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-[#fae59c] mt-1.5">
                          {pack.priceLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Proof Form */}
              <form
                onSubmit={handleSubmitTopup}
                className="rounded-2xl bg-[#261734] border border-[#b99cd6]/20 p-4 space-y-3.5"
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                  <h3 className="text-sm font-semibold text-white">၂။ ငွေလွှဲပြီး ပြေစာတင်ပါ</h3>
                  <span className="text-xs font-bold text-[#fae59c]">
                    {selectedPack.coins} Coins · {selectedPack.priceLabel}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {ACTIVE_PAYMENT_METHODS.map((method) => {
                    const active = topupMethod === method;
                    const info = PAYMENT_ACCOUNTS[method];
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setTopupMethod(method)}
                        className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-all ${
                          active
                            ? `${info.borderClass} text-white`
                            : "border-white/10 bg-[#1b1124] text-white/65"
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl bg-[#1b1124] border border-white/10 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[10px] text-[#b99cd6]">{activeAccount.accountName}</div>
                    <div className="text-sm font-mono font-semibold text-[#fae59c] mt-0.5">
                      {activeAccount.phone}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(activeAccount.phone.replace(/-/g, ""), "phone")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#573a70] hover:bg-[#694885] text-[11px] font-medium text-white shrink-0"
                  >
                    {copiedPhone ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedPhone ? "ကူးပြီး" : "ကူးယူ"}
                  </button>
                </div>

                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={topupName}
                    onChange={(e) => setTopupName(e.target.value)}
                    placeholder="သင့်အမည် *"
                    className="w-full rounded-xl bg-[#1b1124] border border-[#b99cd6]/25 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#f2cf66]"
                  />
                  <input
                    type="text"
                    value={topupRef}
                    onChange={(e) => setTopupRef(e.target.value)}
                    placeholder="ငွေလွှဲအမှတ်စဉ် (နောက်ဆုံး ၆ လုံး) *"
                    className="w-full rounded-xl bg-[#1b1124] border border-[#b99cd6]/25 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#f2cf66]"
                  />

                  {topupPreview ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#1b1124] border border-[#f2cf66]/40 px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={topupPreview}
                          alt="ပြေစာနမူနာ"
                          className="w-8 h-8 rounded-lg object-cover shrink-0"
                        />
                        <span className="text-xs text-white/80 truncate">{topupFile?.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTopupFileChange(null)}
                        className="p-1 text-white/60 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#1b1124] border border-dashed border-[#b99cd6]/30 hover:border-[#f2cf66]/60 px-3 py-2.5 text-xs text-[#d6c4ea] cursor-pointer">
                      <ImagePlus className="w-4 h-4 text-[#f2cf66]" />
                      <span>ငွေလွှဲပြေစာ ပုံတင်ရန် (5MB)</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          if (file && file.size > 5 * 1024 * 1024) {
                            alert("5MB ထက်သေးသော ပုံကို ရွေးပေးပါ။");
                            return;
                          }
                          handleTopupFileChange(file);
                        }}
                      />
                    </label>
                  )}
                </div>

                {topupError && (
                  <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                    {topupError}
                  </div>
                )}

                {topupSuccess && (
                  <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2.5 text-xs text-emerald-200 leading-relaxed">
                    {topupSuccess}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={topupSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#1b1124] text-xs font-bold shadow-[0_8px_22px_rgba(242,207,102,0.25)] hover:brightness-105 disabled:opacity-60 transition-all"
                >
                  {topupSubmitting ? (
                    <>
                      <UploadCloud className="w-4 h-4 animate-bounce" />
                      ပေးပို့နေပါသည်...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      {selectedPack.priceLabel} ပြေစာပေးပို့ပြီး {selectedPack.coins} Coins ဖြည့်ရန်
                    </>
                  )}
                </button>
              </form>

              {/* Recent Top-Up History */}
              {recentTopups.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#cbb6e3]">
                      ဒင်္ဂါးဖြည့်သွင်းမှု မှတ်တမ်း
                    </h3>
                    {hasPendingTopup && (
                      <span className="text-[10px] text-amber-200 animate-pulse">
                        အလိုအလျောက် စစ်ဆေးနေသည်...
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    {recentTopups.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl bg-[#261734] border border-white/8 px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-semibold text-white">
                            +{t.coins} Coins · {t.amount_mmk.toLocaleString()} Ks
                          </div>
                          <div className="text-[10px] text-[#9e89b5]">
                            {t.topup_code} · {t.payment_method}
                          </div>
                        </div>
                        {t.status === "approved" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                            <CheckCircle2 className="w-3 h-3" />
                            ထည့်ပြီး
                          </span>
                        )}
                        {t.status === "pending_verification" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-400/15 text-amber-200 border border-amber-300/30">
                            <Clock className="w-3 h-3" />
                            စစ်ဆေးနေဆဲ
                          </span>
                        )}
                        {t.status === "rejected" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-500/15 text-rose-200 border border-rose-400/30">
                            <XCircle className="w-3 h-3" />
                            ပယ်ဖျက်
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!currentUser && (
                <div className="pt-1">
                  <Link
                    href="/login"
                    className="flex items-center justify-between w-full px-4 py-3.5 rounded-2xl bg-[#39234f] hover:bg-[#482c64] border border-[#f2cf66]/30 text-xs font-semibold text-[#fae59c] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <LogIn className="w-4 h-4" />
                      <span>အကောင့်ဝင်ရန် / အကောင့်အသစ် ဖွင့်ရန်</span>
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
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
                label: "မေးမြန်း",
                icon: () => <TarotCardsNavIcon className="w-5 h-5" />,
              },
              {
                id: "result",
                label: "ရလဒ်",
                icon: () => <ResultNavIcon className="w-5 h-5" />,
              },
              {
                id: "topup",
                label: "ဒင်္ဂါးဖြည့်",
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
