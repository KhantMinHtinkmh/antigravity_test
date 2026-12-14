import { NextResponse } from "next/server";
import { supabase, type CoinTopupRecord, type TarotReadingRecord } from "@/lib/supabase";
import {
  buildTopupVerifyKeyboard,
  buildVerifyKeyboard,
  formatPaymentMessage,
  formatTopupMessage,
  saveAdminChatId,
  telegramApi,
} from "@/lib/telegram";

interface TelegramUpdate {
  message?: {
    chat: { id: number };
    from?: { first_name?: string; username?: string };
    text?: string;
  };
  callback_query?: {
    id: string;
    data?: string;
    from?: { first_name?: string; username?: string };
    message?: {
      chat: { id: number };
      message_id: number;
      caption?: string;
      text?: string;
    };
  };
}

export async function POST(request: Request) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (expectedSecret) {
    const incomingSecret = request.headers.get("x-telegram-bot-api-secret-token");
    if (incomingSecret !== expectedSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  if (update.message?.text) {
    const chatId = String(update.message.chat.id);
    const text = update.message.text.trim();

    if (text.startsWith("/start")) {
      await saveAdminChatId(chatId);
      await telegramApi("sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text:
          `✅ <b>မေးကြည့် (May Kyi) Admin Bot ချိတ်ဆက်ပြီးပါပြီ!</b>\n\n` +
          `သင့် Chat ID: <code>${chatId}</code>\n\n` +
          `အသုံးပြုသူများ ဒင်္ဂါးဖြည့်သွင်းမှု (5 / 10 / 20 / 50 Coins) ငွေလွှဲတင်လိုက်တိုင်း ဤနေရာသို့ ပြေစာပုံနှင့်တကွ ချက်ချင်းရောက်လာပါမည်။ ` +
          `<b>Approve</b> နှိပ်လိုက်သည်နှင့် အသုံးပြုသူ၏ အကောင့်ထဲသို့ ဒင်္ဂါးများ ချက်ချင်းဝင်သွားပြီး စောင့်ဆိုင်းရန်မလိုဘဲ တားရော့ဖွင့်ကြည့်နိုင်ပါမည်။\n\n` +
          `စစ်ဆေးရန် ကျန်ရှိသော ငွေလွှဲများကို ကြည့်ရန် <code>/pending</code> ဟု ပို့နိုင်ပါသည်။`,
      });
      return NextResponse.json({ ok: true });
    }

    if (text.startsWith("/pending")) {
      const [{ data: topupData }, { data: readingData }] = await Promise.all([
        supabase
          .from("coin_topups")
          .select("*")
          .eq("status", "pending_verification")
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("tarot_readings")
          .select("*")
          .eq("payment_status", "pending_verification")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      const topups = (topupData as CoinTopupRecord[] | null) ?? [];
      const readings = (readingData as TarotReadingRecord[] | null) ?? [];

      if (topups.length === 0 && readings.length === 0) {
        await telegramApi("sendMessage", {
          chat_id: chatId,
          text: "✨ လက်ရှိ စစ်ဆေးရန် ကျန်ရှိသော ငွေပေးချေမှု မရှိပါ။",
        });
      } else {
        for (const topup of topups) {
          await telegramApi("sendMessage", {
            chat_id: chatId,
            text: formatTopupMessage(topup),
            parse_mode: "HTML",
            reply_markup: buildTopupVerifyKeyboard(topup.id, topup.coins),
          });
        }
        for (const reading of readings) {
          await telegramApi("sendMessage", {
            chat_id: chatId,
            text: formatPaymentMessage(reading),
            parse_mode: "HTML",
            reply_markup: buildVerifyKeyboard(reading.id),
          });
        }
      }
      return NextResponse.json({ ok: true });
    }
  }

  if (update.callback_query?.data) {
    const cq = update.callback_query;
    const [action, entityId] = (cq.data ?? "").split(":");

    // 1. Coin Top-Up Approve / Reject
    if ((action === "approve_topup" || action === "reject_topup") && entityId) {
      let statusBanner = "";
      let toastText = "";

      if (action === "approve_topup") {
        const { data, error } = await supabase.rpc("approve_coin_topup", {
          p_topup_id: entityId,
        });

        const row = Array.isArray(data) ? data[0] : data;
        if (error || !row) {
          console.error("approve_coin_topup RPC failed:", { entityId, error });
          await telegramApi("answerCallbackQuery", {
            callback_query_id: cq.id,
            text: error?.message ? `အမှားဖြစ်ပွားပါသည်: ${error.message}` : "Top-up ရှာမတွေ့ပါ။",
            show_alert: true,
          });
          return NextResponse.json({ ok: true });
        }

        statusBanner =
          `\n\n━━━━━━━━━━━━━━\n✅ <b>ဒင်္ဂါးထည့်သွင်းပြီးပါပြီ (+${row.coins} Coins)</b>\n` +
          `🪪 ${row.wallet_id} · လက်ကျန်အသစ်: <b>${row.new_balance} Coins</b>`;
        toastText = `✅ +${row.coins} Coins ထည့်သွင်းပြီးပါပြီ (လက်ကျန်: ${row.new_balance})`;
      } else {
        const { data, error } = await supabase
          .from("coin_topups")
          .update({ status: "rejected", updated_at: new Date().toISOString() })
          .eq("id", entityId)
          .select("topup_code, user_name")
          .maybeSingle();

        if (error || !data) {
          await telegramApi("answerCallbackQuery", {
            callback_query_id: cq.id,
            text: "Top-up ရှာမတွေ့ပါ။",
            show_alert: true,
          });
          return NextResponse.json({ ok: true });
        }

        statusBanner = `\n\n━━━━━━━━━━━━━━\n❌ <b>ပယ်ဖျက်ပြီးပါပြီ</b> — ${data.user_name} (${data.topup_code})`;
        toastText = "❌ ဒင်္ဂါးဖြည့်သွင်းမှုကို ပယ်ဖျက်လိုက်ပါပြီ။";
      }

      await telegramApi("answerCallbackQuery", {
        callback_query_id: cq.id,
        text: toastText,
      });

      if (cq.message) {
        const chatId = cq.message.chat.id;
        const messageId = cq.message.message_id;
        if (cq.message.caption !== undefined) {
          await telegramApi("editMessageCaption", {
            chat_id: chatId,
            message_id: messageId,
            caption: `${cq.message.caption}${statusBanner}`,
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: [] },
          });
        } else if (cq.message.text !== undefined) {
          await telegramApi("editMessageText", {
            chat_id: chatId,
            message_id: messageId,
            text: `${cq.message.text}${statusBanner}`,
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: [] },
          });
        }
      }
      return NextResponse.json({ ok: true });
    }

    // 2. Direct Reading Payment Approve / Reject (backwards-compatible)
    if ((action === "approve" || action === "reject") && entityId) {
      const nextStatus = action === "approve" ? "verified" : "rejected";

      const { data, error } = await supabase
        .from("tarot_readings")
        .update({ payment_status: nextStatus })
        .eq("id", entityId)
        .select("reading_code, seeker_name, payment_status")
        .maybeSingle();

      if (error || !data) {
        await telegramApi("answerCallbackQuery", {
          callback_query_id: cq.id,
          text: "ဟောစာတမ်း ရှာမတွေ့ပါ။",
          show_alert: true,
        });
        return NextResponse.json({ ok: true });
      }

      const statusBanner =
        action === "approve"
          ? `\n\n━━━━━━━━━━━━━━\n✅ <b>အတည်ပြုပြီးပါပြီ</b> — ${data.seeker_name} (${data.reading_code}) ကတ်ရွေးချယ်နိုင်ပါပြီ။`
          : `\n\n━━━━━━━━━━━━━━\n❌ <b>ပယ်ဖျက်ပြီးပါပြီ</b> — ${data.seeker_name} (${data.reading_code})`;

      await telegramApi("answerCallbackQuery", {
        callback_query_id: cq.id,
        text:
          action === "approve"
            ? "✅ ငွေပေးချေမှု အတည်ပြုပြီးပါပြီ! အသုံးပြုသူ ကတ်ရွေးနိုင်ပါပြီ။"
            : "❌ ငွေပေးချေမှုကို ပယ်ဖျက်လိုက်ပါပြီ။",
      });

      if (cq.message) {
        const chatId = cq.message.chat.id;
        const messageId = cq.message.message_id;

        if (cq.message.caption !== undefined) {
          await telegramApi("editMessageCaption", {
            chat_id: chatId,
            message_id: messageId,
            caption: `${cq.message.caption}${statusBanner}`,
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: [] },
          });
        } else if (cq.message.text !== undefined) {
          await telegramApi("editMessageText", {
            chat_id: chatId,
            message_id: messageId,
            text: `${cq.message.text}${statusBanner}`,
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: [] },
          });
        }
      }
    }
  }

  return NextResponse.json({ ok: true });
}
