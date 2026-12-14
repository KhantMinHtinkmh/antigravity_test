"use client";

import React, { useState } from "react";
import { Check, Copy, ImagePlus, ShieldCheck, Sparkles, UploadCloud, X } from "lucide-react";
import type { PaymentMethod } from "@/lib/supabase";

const PAYMENT_ACCOUNTS: Record<
  PaymentMethod,
  {
    name: string;
    accountName: string;
    phone: string;
    badgeClass: string;
    borderClass: string;
    note: string;
  }
> = {
  KBZPay: {
    name: "KBZPay",
    accountName: "Arcana MM Tarot Studio",
    phone: "09-798-442-109",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-400/30",
    borderClass: "border-sky-400/50 bg-sky-500/[0.07]",
    note: "Transfer 10,000 MMK via KBZPay and enter the last 6 digits of your Transaction ID.",
  },
  WavePay: {
    name: "WavePay",
    accountName: "Arcana MM Tarot Studio",
    phone: "09-798-442-109",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-400/30",
    borderClass: "border-amber-400/50 bg-amber-500/[0.07]",
    note: "Transfer 10,000 MMK via WavePay and upload your confirmation screenshot.",
  },
  "AYA Pay": {
    name: "AYA Pay",
    accountName: "Arcana MM Tarot Studio",
    phone: "09-442-881-019",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-400/30",
    borderClass: "border-rose-400/50 bg-rose-500/[0.07]",
    note: "Transfer 10,000 MMK via AYA Pay and attach your payment slip below.",
  },
};

export interface PaymentFormState {
  paymentMethod: PaymentMethod;
  transactionRef: string;
  receiptFile: File | null;
}

export function PaymentPanel({
  value,
  onChange,
  onBack,
  onSubmit,
  submitting,
  error,
}: {
  value: PaymentFormState;
  onChange: (next: PaymentFormState) => void;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
  error: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const activeAccount = PAYMENT_ACCOUNTS[value.paymentMethod];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeAccount.phone.replace(/-/g, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleFileChange = (file: File | null) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }
    onChange({ ...value, receiptFile: file });
  };

  return (
    <div className="space-y-6">
      {/* Header & Price Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <span className="text-xs uppercase tracking-[0.22em] text-[#e2c285]">
            Step 3 of 3 · Local Payment
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#f7f3ea] mt-1">
            Complete Your 10,000 MMK Reading
          </h2>
        </div>
        <div className="inline-flex items-center gap-2.5 self-start sm:self-auto px-4 py-2.5 rounded-2xl bg-[#e2c285]/12 border border-[#e2c285]/35">
          <Sparkles className="w-4 h-4 text-[#e2c285]" />
          <div className="leading-tight">
            <div className="text-[10px] uppercase tracking-[0.18em] text-[#e2c285]/80">
              Full 3-Card Spread
            </div>
            <div className="text-lg font-bold text-[#f8ecd2]">10,000 MMK</div>
          </div>
        </div>
      </div>

      {/* Payment Method Tabs */}
      <div>
        <label className="block text-xs uppercase tracking-[0.18em] text-white/60 mb-2.5">
          Select Payment Wallet
        </label>
        <div className="grid grid-cols-3 gap-3">
          {(["KBZPay", "WavePay", "AYA Pay"] as PaymentMethod[]).map((method) => {
            const active = value.paymentMethod === method;
            const info = PAYMENT_ACCOUNTS[method];
            return (
              <button
                key={method}
                type="button"
                onClick={() => onChange({ ...value, paymentMethod: method })}
                className={`py-3 px-3 rounded-xl border text-sm font-semibold transition-all ${
                  active
                    ? `${info.borderClass} text-white shadow-lg`
                    : "border-white/10 bg-white/[0.02] text-white/65 hover:border-white/25 hover:text-white"
                }`}
              >
                {method}
              </button>
            );
          })}
        </div>
      </div>

      {/* Transfer Details Card */}
      <div className="grid md:grid-cols-5 gap-5 items-stretch">
        <div className="md:col-span-3 rounded-2xl border border-[#e2c285]/20 bg-white/[0.03] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${activeAccount.badgeClass}`}
              >
                {activeAccount.name}
              </span>
              <span className="text-xs text-white/50">Instant Unlock</span>
            </div>

            <div>
              <div className="text-xs text-white/50">Account Name</div>
              <div className="text-base font-medium text-[#f7f3ea] mt-0.5">
                {activeAccount.accountName}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-black/35 border border-white/10 px-4 py-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-white/45">
                  Wallet Phone Number
                </div>
                <div className="text-lg font-mono font-semibold tracking-wider text-[#f3dfb6] mt-0.5">
                  {activeAccount.phone}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#e2c285]/15 hover:bg-[#e2c285]/25 border border-[#e2c285]/30 text-xs font-medium text-[#f3dfb6] transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <p className="text-xs text-white/60 leading-relaxed">{activeAccount.note}</p>
        </div>

        {/* Stylized QR Display */}
        <div className="md:col-span-2 rounded-2xl border border-[#e2c285]/20 bg-gradient-to-b from-[#171a2d] to-[#0f111d] p-5 flex flex-col items-center justify-center text-center">
          <div className="w-28 h-28 rounded-xl bg-[#f7f3ea] p-2.5 shadow-inner flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-full h-full text-[#0b0d17]" fill="currentColor">
              <rect x="6" y="6" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="6" />
              <rect x="14" y="14" width="10" height="10" />
              <rect x="68" y="6" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="6" />
              <rect x="76" y="14" width="10" height="10" />
              <rect x="6" y="68" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="6" />
              <rect x="14" y="76" width="10" height="10" />
              <rect x="42" y="10" width="8" height="8" />
              <rect x="42" y="26" width="8" height="8" />
              <rect x="52" y="18" width="8" height="16" />
              <rect x="10" y="42" width="16" height="8" />
              <rect x="34" y="42" width="14" height="14" />
              <rect x="56" y="42" width="12" height="8" />
              <rect x="76" y="42" width="16" height="8" />
              <rect x="42" y="64" width="8" height="12" />
              <rect x="56" y="58" width="14" height="14" />
              <rect x="76" y="60" width="8" height="22" />
              <rect x="44" y="84" width="24" height="8" />
              <rect x="86" y="78" width="8" height="14" />
            </svg>
          </div>
          <span className="mt-3 text-xs font-semibold text-[#f3dfb6]">
            {activeAccount.name} · 10,000 MMK
          </span>
          <span className="text-[11px] text-white/50 mt-0.5">
            Scan or transfer to number
          </span>
        </div>
      </div>

      {/* Transaction Ref & Receipt Upload */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="transaction-ref"
            className="block text-xs uppercase tracking-[0.16em] text-white/65 mb-2"
          >
            Transaction ID / Last 6 Digits *
          </label>
          <input
            id="transaction-ref"
            type="text"
            value={value.transactionRef}
            onChange={(e) => onChange({ ...value, transactionRef: e.target.value })}
            placeholder="e.g. 482910"
            className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#e2c285]"
          />
        </div>

        <div>
          <label className="block text-xs uppercase tracking-[0.16em] text-white/65 mb-2">
            Payment Screenshot (Optional, Max 5MB)
          </label>
          {previewUrl ? (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-black/40 border border-[#e2c285]/40 px-3 py-2">
              <div className="flex items-center gap-3 min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Payment receipt preview"
                  className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0"
                />
                <span className="text-xs text-white/80 truncate">
                  {value.receiptFile?.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleFileChange(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white"
                aria-label="Remove receipt"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label className="flex items-center justify-center gap-2.5 w-full rounded-xl bg-black/40 border border-dashed border-white/20 hover:border-[#e2c285]/60 px-4 py-3 text-sm text-white/70 hover:text-[#f3dfb6] cursor-pointer transition-colors">
              <ImagePlus className="w-4 h-4 text-[#e2c285]" />
              <span>Upload Slip Image</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  if (file && file.size > 5 * 1024 * 1024) {
                    alert("Please choose an image smaller than 5MB.");
                    return;
                  }
                  handleFileChange(file);
                }}
              />
            </label>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-white/55">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>
          Your reading is saved privately in Supabase with a unique code so you can revisit it anytime.
        </span>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="px-5 py-3 rounded-xl border border-white/15 text-sm font-medium text-white/75 hover:text-white hover:border-white/30 transition-colors"
        >
          Back to Cards
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#e2c285] via-[#f0d59d] to-[#c99c52] text-[#0b0d17] text-sm font-bold tracking-wide shadow-[0_10px_35px_rgba(226,194,133,0.28)] hover:brightness-105 disabled:opacity-60 transition-all"
        >
          {submitting ? (
            <>
              <UploadCloud className="w-4 h-4 animate-bounce" />
              Unlocking Your Spread...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Confirm 10,000 MMK & Reveal Reading
            </>
          )}
        </button>
      </div>
    </div>
  );
}
