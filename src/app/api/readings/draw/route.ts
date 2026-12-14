import { NextResponse } from "next/server";
import { supabase, type TarotReadingRecord } from "@/lib/supabase";
import { buildSpreadReading, getExpectedCardCount } from "@/lib/spreads";
import { generateAiBurmeseReading } from "@/lib/ai-tarot";

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      readingId?: string;
      selectedSlots?: number[];
    };

    if (!body.readingId || !Array.isArray(body.selectedSlots) || body.selectedSlots.length === 0) {
      return NextResponse.json(
        { error: "ကျေးဇူးပြု၍ သတ်မှတ်ထားသော တားရော့ကတ် အရေအတွက်အတိုင်း ရွေးချယ်ပေးပါ။" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("tarot_readings")
      .select("*")
      .eq("id", body.readingId)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ error: "ဟောစာတမ်း မတွေ့ရှိပါ။" }, { status: 404 });
    }

    const existing = data as TarotReadingRecord;

    if (existing.payment_status !== "verified") {
      return NextResponse.json(
        { error: "ငွေပေးချေမှု အတည်ပြုပြီးမှသာ ကတ်ရွေးချယ်နိုင်ပါသည်။" },
        { status: 403 }
      );
    }

    const expectedCount = getExpectedCardCount(existing.amount_mmk);
    if (body.selectedSlots.length !== expectedCount) {
      return NextResponse.json(
        {
          error:
            expectedCount === 1
              ? "ကျေးဇူးပြု၍ ကတ် ၁ ကတ် ရွေးချယ်ပေးပါ။"
              : "ကျေးဇူးပြု၍ ကတ် ၃ ကတ် အတိအကျ ရွေးချယ်ပေးပါ။",
        },
        { status: 400 }
      );
    }

    // If cards were already drawn for this paid reading, return them as-is
    if (Array.isArray(existing.cards_drawn) && existing.cards_drawn.length >= expectedCount) {
      return NextResponse.json({ reading: existing });
    }

    // 1. Draw authentic 78-card Rider-Waite-Smith spread (also serves as instant fallback)
    const generated = buildSpreadReading({
      seekerName: existing.seeker_name,
      category: existing.category,
      question: existing.question,
      selectedDeckIndices: body.selectedSlots,
    });

    // 2. Enhance with Gemini AI personalized Burmese synthesis for the seeker's exact question
    const aiResult = await generateAiBurmeseReading({
      seekerName: existing.seeker_name,
      birthDate: existing.birth_date,
      zodiacSign: existing.zodiac_sign,
      category: existing.category,
      question: existing.question,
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

    const { data: updated, error: updateError } = await supabase
      .from("tarot_readings")
      .update({
        cards_drawn: finalCards,
        synthesis: finalSynthesis,
        action_steps: finalActionSteps,
      })
      .eq("id", existing.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: updateError?.message || "ကတ်ရွေးချယ်မှု သိမ်းဆည်း၍ မရပါ။" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      reading: updated,
      aiEnhanced: Boolean(aiResult),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
