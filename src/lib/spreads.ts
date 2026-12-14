import type { DrawnCardRecord, ReadingCategory } from "./supabase";
import { buildTarotReading, CATEGORY_META } from "./tarot-deck";

export type SpreadType = "one_card" | "three_card";

export const SPREAD_META: Record<
  SpreadType,
  {
    id: SpreadType;
    title: string;
    cardCount: 1 | 3;
    amountMmk: number;
    priceLabel: string;
    shortPrice: string;
    description: string;
  }
> = {
  one_card: {
    id: "one_card",
    title: "တစ်ကတ် ဟောစာတမ်း",
    cardCount: 1,
    amountMmk: 5000,
    priceLabel: "၅,၀၀၀ ကျပ်",
    shortPrice: "5,000 Ks",
    description:
      "တိုတောင်းရှင်းလင်းသော တိုက်ရိုက်အဖြေနှင့် အကြံဉာဏ်ကို အမြန်ရယူလိုသူများအတွက်။",
  },
  three_card: {
    id: "three_card",
    title: "သုံးကတ် ဟောစာတမ်း",
    cardCount: 3,
    amountMmk: 10000,
    priceLabel: "၁၀,၀၀၀ ကျပ်",
    shortPrice: "10,000 Ks",
    description:
      "အခြေခံအကြောင်းရင်း၊ လက်ရှိအခြေအနေနှင့် ရှေ့ဆက်ရမည့် လမ်းကြောင်းကို အပြည့်စုံဆုံး ကြည့်ရှုရန်။",
  },
};

export function getExpectedCardCount(amountMmk: number): 1 | 3 {
  return amountMmk <= 5000 ? 1 : 3;
}

export function buildSpreadReading(params: {
  seekerName: string;
  category: ReadingCategory;
  question: string;
  selectedDeckIndices: number[];
}): {
  cards: DrawnCardRecord[];
  synthesis: string;
  actionSteps: string[];
} {
  const { seekerName, category, question, selectedDeckIndices } = params;
  if (selectedDeckIndices.length === 1) {
    const slot = selectedDeckIndices[0];
    const three = buildTarotReading({
      seekerName,
      category,
      question,
      selectedDeckIndices: [slot, (slot + 4) % 12, (slot + 8) % 12],
    });
    const c1: DrawnCardRecord = {
      ...three.cards[0],
      position: "အဓိက သတင်းစကား",
    };
    const meta = CATEGORY_META[category];
    const firstName = seekerName.trim() || "မိတ်ဆွေ";
    const synthesis =
      `${firstName} ၏ ${meta.label} မေးခွန်းအတွက် ကျလာသော အဓိကကတ်မှာ ${c1.name}${c1.upright ? "" : " (အပြောင်းပြန်)"} ဖြစ်ပါတယ်။ ` +
      `ဤကတ်သည် "${c1.keywords[0]}" နှင့် "${c1.keywords[1]}" တို့ကို အဓိကညွှန်ပြနေပြီး ${
        c1.upright
          ? "လက်ရှိအချိန်တွင် ရှင်းလင်းသော ဦးတည်ချက်နှင့် အခွင့်အလမ်းကောင်းများ ပွင့်လင်းနေကြောင်း ဖော်ပြနေပါတယ်။"
          : "အလျင်စလို မဆုံးဖြတ်မီ စိတ်အေးအေးထား၍ ပြန်လည်သုံးသပ်ရန် သတိပေးနေပါတယ်။"
      }`;
    return {
      cards: [c1],
      synthesis,
      actionSteps: three.actionSteps,
    };
  }

  return buildTarotReading(params);
}
