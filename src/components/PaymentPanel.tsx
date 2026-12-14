"use client";

import React, { useState } from "react";
import { Check, Copy, ImagePlus, Send, ShieldCheck, UploadCloud, X } from "lucide-react";
import type { PaymentMethod } from "@/lib/supabase";

export const ACTIVE_PAYMENT_METHODS: PaymentMethod[] = ["KBZPay", "AYA Pay"];

export const PAYMENT_ACCOUNTS: Record<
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
    accountName: "Khant Min Htin",
    phone: "09-444-988-888",
    badgeClass: "bg-sky-500/15 text-sky-200 border-sky-400/35",
    borderClass: "border-sky-400/60 bg-sky-500/15",
    note: "KBZPay (Khant Min Htin · 09444988888) သို့ ငွေလွှဲပြီး ငွေလွှဲအမှတ်စဉ် နောက်ဆုံး ၆ လုံး သို့မဟုတ် ပြေစာပုံကို တင်ပေးပါ။",
  },
  WavePay: {
    name: "WavePay",
    accountName: "Khant Min Htin",
    phone: "09-444-988-888",
    badgeClass: "bg-amber-400/15 text-amber-200 border-amber-300/35",
    borderClass: "border-amber-300/60 bg-amber-400/15",
    note: "လက်ရှိ KBZPay နှင့် AYA Pay ဖြင့်သာ လက်ခံပါသည်။",
  },
  "AYA Pay": {
    name: "AYA Pay",
    accountName: "Khant Min Htin",
    phone: "09-666-988-888",
    badgeClass: "bg-rose-400/15 text-rose-200 border-rose-300/35",
    borderClass: "border-rose-300/60 bg-rose-400/15",
    note: "AYA Pay (Khant Min Htin · 09666988888) သို့ ငွေလွှဲပြီး ငွေလွှဲအမှတ်စဉ်နှင့် ပြေစာပုံကို ထည့်သွင်းပေးပါ။",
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
  amountLabel = "၁၀,၀၀၀ ကျပ်",
  spreadLabel = "တားရော့ ၃ ကတ် ဟောစာတမ်း",
}: {
  value: PaymentFormState;
  onChange: (next: PaymentFormState) => void;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
  error: string | null;
  amountLabel?: string;
  spreadLabel?: string;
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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/10">
        <div>
          <span className="text-[11px] font-medium text-[#cbb6e3]">
            အဆင့် ၂ · ငွေပေးချေမှု
          </span>
          <h3 className="text-base font-semibold text-white mt-0.5">
            {spreadLabel}
          </h3>
        </div>
        <div className="px-3.5 py-1.5 rounded-xl bg-[#573a70] border border-[#b99cd6]/25 text-right shrink-0">
          <div className="text-[10px] text-[#d9c7ed]">ကျသင့်ငွေ</div>
          <div className="text-sm font-bold text-[#fae59c]">{amountLabel}</div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#cbb6e3] mb-2">
          ငွေလွှဲမည့် Wallet ကို ရွေးချယ်ပါ
        </label>
        <div className="grid grid-cols-2 gap-2">
          {ACTIVE_PAYMENT_METHODS.map((method) => {
            const active = value.paymentMethod === method;
            const info = PAYMENT_ACCOUNTS[method];
            return (
              <button
                key={method}
                type="button"
                onClick={() => onChange({ ...value, paymentMethod: method })}
                className={`py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all ${
                  active
                    ? `${info.borderClass} text-white shadow-md`
                    : "border-white/10 bg-[#271835] text-white/65 hover:border-white/25 hover:text-white"
                }`}
              >
                {method}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-[#b99cd6]/20 bg-[#271835] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${activeAccount.badgeClass}`}
          >
            {activeAccount.name}
          </span>
          <span className="text-[11px] text-[#cbb6e3]">Telegram မှ ချက်ချင်းစစ်ဆေးမည်</span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#1b1124] border border-white/10 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="text-[10px] text-[#b99cd6]">{activeAccount.accountName}</div>
            <div className="text-sm font-mono font-semibold tracking-wider text-[#fae59c] mt-0.5">
              {activeAccount.phone}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#573a70] hover:bg-[#694885] text-[11px] font-medium text-white transition-colors shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "ကူးပြီး" : "ကူးယူ"}
          </button>
        </div>

        <p className="text-[11px] text-[#b9a5cf] leading-relaxed">{activeAccount.note}</p>
      </div>

      <div className="space-y-3">
        <div>
          <label
            htmlFor="transaction-ref"
            className="block text-xs font-medium text-[#cbb6e3] mb-1.5"
          >
            ငွေလွှဲအမှတ်စဉ် (နောက်ဆုံး ၆ လုံး) *
          </label>
          <input
            id="transaction-ref"
            type="text"
            value={value.transactionRef}
            onChange={(e) => onChange({ ...value, transactionRef: e.target.value })}
            placeholder="ဥပမာ - 482910"
            className="w-full rounded-xl bg-[#1b1124] border border-[#b99cd6]/25 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#f2cf66]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#cbb6e3] mb-1.5">
            ငွေလွှဲပြေစာ ပုံတင်ရန် (အကြံပြုပါသည် · 5MB)
          </label>
          {previewUrl ? (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[#1b1124] border border-[#f2cf66]/40 px-3 py-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="ငွေလွှဲပြေစာ နမူနာ"
                  className="w-9 h-9 rounded-lg object-cover border border-white/15 shrink-0"
                />
                <span className="text-xs text-white/85 truncate">
                  {value.receiptFile?.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleFileChange(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white"
                aria-label="ပုံဖျက်ရန်"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#1b1124] border border-dashed border-[#b99cd6]/30 hover:border-[#f2cf66]/60 px-4 py-2.5 text-xs text-[#d6c4ea] hover:text-[#fae59c] cursor-pointer transition-colors">
              <ImagePlus className="w-4 h-4 text-[#f2cf66]" />
              <span>ငွေလွှဲပြေစာ ပုံရွေးရန်</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  if (file && file.size > 5 * 1024 * 1024) {
                    alert("ကျေးဇူးပြု၍ 5MB ထက်သေးသော ပုံကို ရွေးချယ်ပေးပါ။");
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
        <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="flex items-center gap-2 text-[11px] text-[#b9a5cf] leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
        <span>
          ငွေလွှဲပြေစာ ပေးပို့ပြီးသည်နှင့် Admin မှ Telegram မှတစ်ဆင့် စစ်ဆေးအတည်ပြုပေးမည်ဖြစ်ပြီး ကတ်ရွေးချယ်ခွင့် ချက်ချင်းပွင့်လာပါမည်။
        </span>
      </div>

      <div className="flex items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="px-4 py-3 rounded-xl border border-white/15 bg-[#271835] text-xs font-medium text-white/80 hover:text-white transition-colors"
        >
          နောက်သို့
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#f2cf66] via-[#f7dc84] to-[#d9a73b] text-[#1b1124] text-xs font-bold shadow-[0_8px_24px_rgba(242,207,102,0.28)] hover:brightness-105 disabled:opacity-60 transition-all"
        >
          {submitting ? (
            <>
              <UploadCloud className="w-4 h-4 animate-bounce" />
              ပေးပို့နေပါသည်...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              {amountLabel} ပြေစာပေးပို့ရန်
            </>
          )}
        </button>
      </div>
    </div>
  );
}
