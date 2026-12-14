import { NextResponse } from "next/server";
import { supabase, type CoinTopupRecord, type TarotReadingRecord } from "@/lib/supabase";
import { analyzePaymentSlip } from "@/lib/ai-tarot";
import {
  buildTopupVerifyKeyboard,
  buildVerifyKeyboard,
  formatPaymentMessage,
  formatTopupMessage,
  getAdminChatId,
  isTelegramConfigured,
  telegramApi,
} from "@/lib/telegram";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { readingId?: string; topupId?: string };
    if (!body.readingId && !body.topupId) {
      return NextResponse.json({ error: "readingId or topupId is required" }, { status: 400 });
    }

    if (!isTelegramConfigured()) {
      return NextResponse.json({ sent: false, reason: "bot_not_configured" });
    }

    const adminChatId = await getAdminChatId();
    if (!adminChatId) {
      return NextResponse.json({
        sent: false,
        reason: "admin_not_linked_yet",
      });
    }

    // Coin Top-Up Notification
    if (body.topupId) {
      const { data, error } = await supabase
        .from("coin_topups")
        .select("*")
        .eq("id", body.topupId)
        .maybeSingle();

      if (error || !data) {
        return NextResponse.json({ error: "Top-up not found" }, { status: 404 });
      }

      const topup = data as CoinTopupRecord;
      const slipCheck = topup.receipt_url
        ? await analyzePaymentSlip({
            receiptUrl: topup.receipt_url,
            expectedAmountMmk: topup.amount_mmk,
            expectedRef: topup.transaction_ref,
          })
        : null;
      const messageText = slipCheck
        ? `${formatTopupMessage(topup)}\n\n🤖 <b>AI Slip Check:</b> ${slipCheck}`
        : formatTopupMessage(topup);
      const reply_markup = buildTopupVerifyKeyboard(topup.id, topup.coins);

      if (topup.receipt_url) {
        const photoRes = await telegramApi("sendPhoto", {
          chat_id: adminChatId,
          photo: topup.receipt_url,
          caption: messageText,
          parse_mode: "HTML",
          reply_markup,
        });
        if (photoRes.ok) {
          return NextResponse.json({ sent: true, type: "photo" });
        }
      }

      const msgRes = await telegramApi("sendMessage", {
        chat_id: adminChatId,
        text: topup.receipt_url ? `${messageText}\n\n📎 ပြေစာပုံ: ${topup.receipt_url}` : messageText,
        parse_mode: "HTML",
        reply_markup,
      });

      return NextResponse.json({ sent: msgRes.ok, description: msgRes.description });
    }

    // Direct Reading Payment Notification
    const { data, error } = await supabase
      .from("tarot_readings")
      .select("*")
      .eq("id", body.readingId)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ error: "Reading not found" }, { status: 404 });
    }

    const reading = data as TarotReadingRecord;
    const messageText = formatPaymentMessage(reading);
    const reply_markup = buildVerifyKeyboard(reading.id);

    if (reading.receipt_url) {
      const photoRes = await telegramApi("sendPhoto", {
        chat_id: adminChatId,
        photo: reading.receipt_url,
        caption: messageText,
        parse_mode: "HTML",
        reply_markup,
      });

      if (photoRes.ok) {
        return NextResponse.json({ sent: true, type: "photo" });
      }
    }

    const msgRes = await telegramApi("sendMessage", {
      chat_id: adminChatId,
      text: reading.receipt_url
        ? `${messageText}\n\n📎 ပြေစာပုံ: ${reading.receipt_url}`
        : messageText,
      parse_mode: "HTML",
      reply_markup,
    });

    return NextResponse.json({
      sent: msgRes.ok,
      description: msgRes.description,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to notify Telegram" },
      { status: 500 }
    );
  }
}
