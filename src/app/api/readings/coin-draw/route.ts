import { NextResponse } from "next/server";
import { supabase, type ReadingCategory, type TarotReadingRecord } from "@/lib/supabase";
import { generateReadingCode } from "@/lib/tarot-deck";
import { buildSpreadReading, SPREAD_META, type SpreadType } from "@/lib/spreads";
import { generateAiBurmeseReading } from "@/lib/ai-tarot";

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      walletId?: string;
      userId?: string | null;
      spread?: SpreadType;
      category?: ReadingCategory;
      seekerName?: string;
      birthDate?: string | null;
      zodiacSign?: string | null;
      contactInfo?: string;
      question?: string;
      selectedSlots?: number[];
    };

    const walletId = body.walletId?.trim().toUpperCase();
    const spread: SpreadType = body.spread === "one_card" ? "one_card" : "three_card";
    const meta = SPREAD_META[spread];
    const category: ReadingCategory =
      body.category === "education" || body.category === "business" ? body.category : "love";
    const seekerName = body.seekerName?.trim() || "";
    const question = body.question?.trim() || "";

    if (!walletId) {
      return NextResponse.json({ error: "Account ID မတွေ့ရှိပါ။" }, { status: 400 });
    }
    if (!seekerName || question.length < 5) {
      return NextResponse.json(
        { error: "ကျေးဇူးပြု၍ အမည်နှင့် မေးခွန်းကို ပြည့်စုံစွာ ထည့်သွင်းပါ။" },
        { status: 400 }
      );
    }
    if (!Array.isArray(body.selectedSlots) || body.selectedSlots.length !== meta.cardCount) {
      return NextResponse.json(
        {
          error:
            meta.cardCount === 1
              ? "ကျေးဇူးပြု၍ ကတ် ၁ ကတ် ရွေးချယ်ပေးပါ။"
              : "ကျေးဇူးပြု၍ ကတ် ၃ ကတ် အတိအကျ ရွေးချယ်ပေးပါ။",
        },
        { status: 400 }
      );
    }

    // 1. Atomically deduct 5 or 10 coins from user's verified coin wallet
    const { data: newBalance, error: spendError } = await supabase.rpc("spend_coins_for_reading", {
      p_wallet_id: walletId,
      p_cost: meta.coins,
    });

    if (spendError) {
      if (spendError.message.includes("INSUFFICIENT_COINS")) {
        return NextResponse.json(
          {
            error: `ဒင်္ဂါးလက်ကျန် မလုံလောက်ပါ (${meta.coins} Coins လိုအပ်ပါသည်)။ ဒင်္ဂါးဖြည့်သွင်းပြီးမှ ဖွင့်ကြည့်ပါ။`,
            code: "INSUFFICIENT_COINS",
          },
          { status: 402 }
        );
      }
      return NextResponse.json({ error: spendError.message }, { status: 500 });
    }

    // 2. Draw authentic 78-card Rider-Waite-Smith cards (also instant fallback)
    const readingCode = generateReadingCode();
    const generated = buildSpreadReading({
      seekerName,
      category,
      question,
      selectedDeckIndices: body.selectedSlots,
    });

    // 3. One-time Gemini 3.8 Flash AI synthesis tailored to the user's question & drawn cards
    const aiResult = await generateAiBurmeseReading({
      seekerName,
      birthDate: body.birthDate ?? null,
      zodiacSign: body.zodiacSign ?? null,
      category,
      question,
      cards: generated.cards,
    });

    const finalCards = aiResult
      ? generated.cards.map((card, idx) => ({
          ...card,
          meaning: aiResult.cardMeanings[idx] || card.meaning,
        }))
      : generated.cards;

    const finalSynthesis = aiResult?.synthesis || generated.synthesis;
    const finalActionSteps = aiResult?.actionSteps || generated.actionSteps;

    const { data: created, error: insertError } = await supabase
      .from("tarot_readings")
      .insert({
        user_id: body.userId ?? null,
        reading_code: readingCode,
        seeker_name: seekerName,
        birth_date: body.birthDate ?? null,
        zodiac_sign: body.zodiacSign ?? null,
        contact_info: body.contactInfo?.trim() || null,
        category,
        question,
        amount_mmk: meta.amountMmk,
        payment_method: "KBZPay",
        transaction_ref: `COINS-${meta.coins} (${walletId})`,
        receipt_url: null,
        payment_status: "verified",
        cards_drawn: finalCards,
        synthesis: finalSynthesis,
        action_steps: finalActionSteps,
      })
      .select("*")
      .single();

    if (insertError || !created) {
      // Refund coins if reading insert failed
      await supabase
        .from("coin_wallets")
        .update({ balance: Number(newBalance) + meta.coins })
        .eq("wallet_id", walletId);

      return NextResponse.json(
        { error: insertError?.message || "ဟောစာတမ်း သိမ်းဆည်း၍ မရပါ။" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      reading: created as TarotReadingRecord,
      newBalance: Number(newBalance),
      aiEnhanced: Boolean(aiResult),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
