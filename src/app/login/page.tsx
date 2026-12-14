"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lock, Mail, User } from "lucide-react";
import { supabase } from "@/lib/supabase";

type AuthMode = "signin" | "signup";

export default function UserLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("ကျေးဇူးပြု၍ အီးမေးလ်နှင့် စကားဝှက်ကို ပြည့်စုံစွာ ထည့်သွင်းပါ။");
      return;
    }

    if (mode === "signup" && password.length < 6) {
      setError("စကားဝှက်သည် အနည်းဆုံး စာလုံး ၆ လုံး ရှိရပါမည်။");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const { data: fnData, error: fnError } = await supabase.functions.invoke("signup-user", {
          body: {
            email: trimmedEmail,
            password,
            fullName: fullName.trim() || trimmedEmail.split("@")[0],
          },
        });

        if (fnError) {
          let message = fnError.message;
          try {
            const ctx = (fnError as { context?: Response }).context;
            if (ctx && typeof ctx.json === "function") {
              const payload = (await ctx.json()) as { error?: string };
              if (payload?.error) message = payload.error;
            }
          } catch {
            // keep fallback message
          }
          throw new Error(message || "အကောင့်ဖွင့်ရာတွင် အမှားဖြစ်ပွားပါသည်။");
        }

        if (fnData?.error) {
          throw new Error(String(fnData.error));
        }

        const { error: autoSignInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (autoSignInError) {
          setNotice("အကောင့်ဖွင့်ပြီးပါပြီ! ယခု အကောင့်ဝင်ရောက်နိုင်ပါသည်။");
          setMode("signin");
          return;
        }

        router.push("/");
        router.refresh();
        return;
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (signInError) {
          throw new Error("အီးမေးလ် သို့မဟုတ် စကားဝှက် မှားယွင်းနေပါသည်။");
        }

        router.push("/");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "လုပ်ဆောင်မှု မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] glass-panel rounded-[32px] p-6 sm:p-7 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#cbb6e3] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            ပင်မစာမျက်နှာသို့
          </Link>
          <img
            src="/may-kyi-logo.png"
            alt="မေးကြည့်"
            className="h-9 w-auto object-contain select-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
          />
        </div>

        <div className="space-y-1.5">
          <h1 className="font-serif text-2xl font-semibold text-white">
            {mode === "signin" ? "အကောင့်ဝင်ရန်" : "အကောင့်အသစ် ဖွင့်ရန်"}
          </h1>
          <p className="text-xs text-[#baa6d1] leading-relaxed">
            {mode === "signin"
              ? "သင့်ဟောစာတမ်းမှတ်တမ်းများကို အချိန်မရွေး ပြန်လည်ကြည့်ရှုရန် ဝင်ရောက်ပါ။"
              : "အကောင့်ဖွင့်ထားခြင်းဖြင့် သင့်တားရော့ဟောစာတမ်းများကို လုံခြုံစွာ သိမ်းဆည်းနိုင်ပါသည်။"}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#170e22] border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`py-2.5 rounded-xl text-xs font-semibold transition-all ${
              mode === "signin"
                ? "bg-[#4d3166] text-white shadow"
                : "text-[#a894c0] hover:text-white"
            }`}
          >
            အကောင့်ဝင်ရန်
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
              setNotice(null);
            }}
            className={`py-2.5 rounded-xl text-xs font-semibold transition-all ${
              mode === "signup"
                ? "bg-[#4d3166] text-white shadow"
                : "text-[#a894c0] hover:text-white"
            }`}
          >
            အကောင့်အသစ်ဖွင့်ရန်
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label htmlFor="full-name" className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
                သင့်အမည်
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#a894c0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="ဥပမာ - စုမြတ်"
                  className="w-full rounded-xl bg-[#170e22] border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66]"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="user-email" className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
              အီးမေးလ် *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#a894c0] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="user-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl bg-[#170e22] border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="user-password" className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
              စကားဝှက် *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#a894c0] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="user-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-[#170e22] border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66]"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-200 leading-relaxed flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#170e22] text-sm font-bold shadow-[0_8px_24px_rgba(242,207,102,0.28)] hover:brightness-105 disabled:opacity-50 transition-all"
          >
            {loading
              ? "လုပ်ဆောင်နေပါသည်..."
              : mode === "signin"
                ? "အကောင့်ဝင်ရန်"
                : "အကောင့်အသစ် ဖွင့်ရန်"}
          </button>
        </form>
      </div>
    </div>
  );
}
