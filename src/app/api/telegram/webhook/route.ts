import { NextResponse } from "next/server";
import { supabase, type TarotReadingRecord } from "@/lib/supabase";
import {
  buildVerifyKeyboard,
  formatPaymentMessage,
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

  // 1. Handle /start and /pending commands from Admin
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
          `အသုံးပြုသူများ တစ်ကတ် (၅,၀၀၀ ကျပ်) သို့မဟုတ် သုံးကတ် (၁၀,၀၀၀ ကျပ်) ငွေလွှဲတင်လိုက်တိုင်း ဤနေရာသို့ ပြေစာပုံနှင့်တကွ ချက်ချင်းရောက်လာပါမည်။ ` +
          `<b>Approve</b> နှိပ်လိုက်သည်နှင့် အသုံးပြုသူဘက်တွင် တားရော့ကတ် ရွေးချယ်ခွင့် ချက်ချင်းပွင့်သွားပါမည်။\n\n` +
          `စစ်ဆေးရန် ကျန်ရှိသော ငွေလွှဲများကို ကြည့်ရန် <code>/pending</code> ဟု ပို့နိုင်ပါသည်။`,
      });
      return NextResponse.json({ ok: true });
    }

    if (text.startsWith("/pending")) {
      const { data } = await supabase
        .from("tarot_readings")
        .select("*")
        .eq("payment_status", "pending_verification")
        .order("created_at", { ascending: false })
        .limit(5);

      const list = (data as TarotReadingRecord[] | null) ?? [];
      if (list.length === 0) {
        await telegramApi("sendMessage", {
          chat_id: chatId,
          text: "✨ လက်ရှိ စစ်ဆေးရန် ကျန်ရှိသော ငွေပေးချေမှု မရှိပါ။",
        });
      } else {
        for (const reading of list) {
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

  // 2. Handle inline Approve / Reject button taps
  if (update.callback_query?.data) {
    const cq = update.callback_query;
    const [action, readingId] = (cq.data ?? "").split(":");

    if ((action === "approve" || action === "reject") && readingId) {
      const nextStatus = action === "approve" ? "verified" : "rejected";

      const { data, error } = await supabase
        .from("tarot_readings")
        .update({ payment_status: nextStatus })
        .eq("id", readingId)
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
