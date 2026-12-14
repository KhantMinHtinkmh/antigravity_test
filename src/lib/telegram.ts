import { supabase, type CoinTopupRecord, type TarotReadingRecord } from "./supabase";
import { CATEGORY_META } from "./tarot-deck";

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? "";

export function isTelegramConfigured(): boolean {
  return Boolean(BOT_TOKEN);
}

export async function telegramApi<T = unknown>(
  method: string,
  body: Record<string, unknown>
): Promise<{ ok: boolean; result?: T; description?: string }> {
  if (!BOT_TOKEN) {
    return { ok: false, description: "TELEGRAM_BOT_TOKEN is not configured" };
  }

  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  try {
    return (await res.json()) as { ok: boolean; result?: T; description?: string };
  } catch {
    return { ok: false, description: `HTTP ${res.status}` };
  }
}

export async function getAdminChatId(): Promise<string | null> {
  if (process.env.TELEGRAM_ADMIN_CHAT_ID) {
    return process.env.TELEGRAM_ADMIN_CHAT_ID;
  }

  const { data } = await supabase
    .from("tarot_settings")
    .select("value")
    .eq("key", "telegram_admin_chat_id")
    .maybeSingle();

  return data?.value ?? null;
}

export async function saveAdminChatId(chatId: string): Promise<void> {
  await supabase.from("tarot_settings").upsert(
    {
      key: "telegram_admin_chat_id",
      value: chatId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function formatPaymentMessage(reading: TarotReadingRecord): string {
  const categoryLabel = CATEGORY_META[reading.category]?.label ?? reading.category;
  const spreadLabel = reading.amount_mmk <= 5000 ? "တစ်ကတ် (1 Card)" : "သုံးကတ် (3 Cards)";
  const lines = [
    `🔮 <b>ငွေပေးချေမှု အသစ်ဝင်လာပါပြီ — မေးကြည့် (May Kyi)</b>`,
    ``,
    `🆔 ကုဒ်နံပါတ်: <code>${escapeHtml(reading.reading_code)}</code>`,
    `👤 အမည်: <b>${escapeHtml(reading.seeker_name)}</b>`,
    reading.contact_info ? `📞 ဆက်သွယ်ရန်: ${escapeHtml(reading.contact_info)}` : null,
    `🃏 အမျိုးအစား: <b>${spreadLabel}</b>`,
    `✨ ကဏ္ဍ: ${escapeHtml(categoryLabel)}`,
    `💳 Wallet: <b>${escapeHtml(reading.payment_method)}</b> · <b>${reading.amount_mmk.toLocaleString()} MMK</b>`,
    `🧾 ငွေလွှဲအမှတ်: <code>${escapeHtml(reading.transaction_ref || "မထည့်ထားပါ")}</code>`,
    ``,
    `❓ <b>မေးခွန်း:</b>`,
    `<i>"${escapeHtml(reading.question.slice(0, 350))}"</i>`,
  ].filter(Boolean);

  return lines.join("\n");
}

export function buildVerifyKeyboard(readingId: string) {
  return {
    inline_keyboard: [
      [
        {
          text: "✅ အတည်ပြုရန် (Approve)",
          callback_data: `approve:${readingId}`,
        },
        {
          text: "❌ ပယ်ဖျက်ရန် (Reject)",
          callback_data: `reject:${readingId}`,
        },
      ],
    ],
  };
}

export function formatTopupMessage(topup: CoinTopupRecord): string {
  const lines = [
    `🪙 <b>ဒင်္ဂါးဖြည့်သွင်းမှု အသစ် — မေးကြည့် (May Kyi)</b>`,
    ``,
    `🆔 Top-up Code: <code>${escapeHtml(topup.topup_code)}</code>`,
    `🪪 Account ID: <code>${escapeHtml(topup.wallet_id)}</code>`,
    `👤 အမည်: <b>${escapeHtml(topup.user_name)}</b>`,
    topup.contact_info ? `📞 ဆက်သွယ်ရန်: ${escapeHtml(topup.contact_info)}` : null,
    `🪙 ဒင်္ဂါးပမာဏ: <b>+${topup.coins} Coins</b>`,
    `💳 Wallet: <b>${escapeHtml(topup.payment_method)}</b> · <b>${topup.amount_mmk.toLocaleString()} MMK</b>`,
    `🧾 ငွေလွှဲအမှတ်: <code>${escapeHtml(topup.transaction_ref || "မထည့်ထားပါ")}</code>`,
  ].filter(Boolean);

  return lines.join("\n");
}

export function buildTopupVerifyKeyboard(topupId: string, coins: number) {
  return {
    inline_keyboard: [
      [
        {
          text: `✅ Approve (+${coins} Coins)`,
          callback_data: `approve_topup:${topupId}`,
        },
        {
          text: "❌ Reject",
          callback_data: `reject_topup:${topupId}`,
        },
      ],
    ],
  };
}
