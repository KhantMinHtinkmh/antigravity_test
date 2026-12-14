import { NextResponse } from "next/server";
import { supabase, type TarotReadingRecord } from "@/lib/supabase";
import { buildSpreadReading, getExpectedCardCount } from "@/lib/spreads";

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

    const generated = buildSpreadReading({
      seekerName: existing.seeker_name,
      category: existing.category,
      question: existing.question,
      selectedDeckIndices: body.selectedSlots,
    });

    const { data: updated, error: updateError } = await supabase
      .from("tarot_readings")
      .update({
        cards_drawn: generated.cards,
        synthesis: generated.synthesis,
        action_steps: generated.actionSteps,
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

    return NextResponse.json({ reading: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
