import { NextResponse } from "next/server";
import { supabase, type TarotReadingRecord } from "@/lib/supabase";
import { generateFollowupAnswer } from "@/lib/ai-tarot";

export const maxDuration = 25;

const FOLLOWUP_COST_COINS = 2;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      readingId?: string;
      walletId?: string;
      followupQuestion?: string;
    };

    const readingId = body.readingId?.trim();
    const walletId = body.walletId?.trim().toUpperCase();
    const followupQuestion = body.followupQuestion?.trim() || "";

    if (!readingId || !walletId) {
      return NextResponse.json({ error: "အချက်အလက် မပြည့်စုံပါ။" }, { status: 400 });
    }
    if (followupQuestion.length < 4) {
      return NextResponse.json(
        { error: "နောက်ဆက်တွဲ မေးခွန်းကို အနည်းငယ် ပြည့်စုံစွာ ရေးပေးပါ။" },
        { status: 400 }
      );
    }

    const { data: readingData, error: readingErr } = await supabase
      .from("tarot_readings")
      .select("*")
      .eq("id", readingId)
      .maybeSingle();

    if (readingErr || !readingData) {
      return NextResponse.json({ error: "ဟောစာတမ်း မတွေ့ရှိပါ။" }, { status: 404 });
    }

    const reading = readingData as TarotReadingRecord;

    if (reading.followup_answer) {
      return NextResponse.json({ reading });
    }

    const { data: newBalance, error: spendError } = await supabase.rpc("spend_coins_for_reading", {
      p_wallet_id: walletId,
      p_cost: FOLLOWUP_COST_COINS,
    });

    if (spendError) {
      if (spendError.message.includes("INSUFFICIENT_COINS")) {
        return NextResponse.json(
          {
            error: `ဒင်္ဂါးလက်ကျန် မလုံလောက်ပါ (${FOLLOWUP_COST_COINS} Coins လိုအပ်ပါသည်)။`,
            code: "INSUFFICIENT_COINS",
          },
          { status: 402 }
        );
      }
      return NextResponse.json({ error: spendError.message }, { status: 500 });
    }

    const aiAnswer = await generateFollowupAnswer({
      seekerName: reading.seeker_name,
      category: reading.category,
      originalQuestion: reading.question,
      followupQuestion,
      cards: reading.cards_drawn,
    });

    const fallbackAnswer = `${reading.seeker_name} ၏ နောက်ဆက်တွဲ မေးခွန်းအတွက် ${reading.cards_drawn[0]?.name || "ကျလာသောကတ်"} ၏ စွမ်းအင်အရ စိတ်အေးအေးထားပြီး လက်တွေ့ကျသော ခြေလှမ်းတစ်ခုကို ယုံကြည်မှုရှိရှိ စတင်လုပ်ဆောင်ရန် အကြံပြုပါတယ်။`;
    const finalAnswer = aiAnswer || fallbackAnswer;

    const { data: updated, error: updateErr } = await supabase
      .from("tarot_readings")
      .update({
        followup_question: followupQuestion,
        followup_answer: finalAnswer,
      })
      .eq("id", reading.id)
      .select("*")
      .single();

    if (updateErr || !updated) {
      await supabase
        .from("coin_wallets")
        .update({ balance: Number(newBalance) + FOLLOWUP_COST_COINS })
        .eq("wallet_id", walletId);
      return NextResponse.json(
        { error: updateErr?.message || "မေးခွန်းအဖြေ သိမ်းဆည်း၍ မရပါ။" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      reading: updated as TarotReadingRecord,
      newBalance: Number(newBalance),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
