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
    title: "တစ်ကတ်",
    cardCount: 1,
    amountMmk: 5000,
    priceLabel: "၅,၀၀၀ ကျပ်",
    shortPrice: "5,000 Ks",
    description:
      "ဤတားရော့တစ်ကတ် ဟောစာတမ်းသည် တိုတောင်းသော်လည်း ထိရောက်သော အကြံဉာဏ်နှင့် အဖြေကို တိုက်ရိုက်ပေးစွမ်းသည်။ အခြေအနေကို မြန်မြန်ဆန်ဆန် သုံးသပ်လိုသူများအတွက် အထူးသင့်တော်ပါသည်။",
  },
  three_card: {
    id: "three_card",
    title: "သုံးကတ်",
    cardCount: 3,
    amountMmk: 10000,
    priceLabel: "၁၀,၀၀၀ ကျပ်",
    shortPrice: "10,000 Ks",
    description:
      "အခြေခံအကြောင်းရင်း၊ လက်ရှိစွမ်းအင်နှင့် ရှေ့ဆက်ရမည့် လမ်းကြောင်းတို့ကို ကတ် ၃ ကတ်ဖြင့် နက်နက်နဲနဲ ဖော်ထုတ်ပေးသည်။ အချစ်ရေး၊ ပညာရေးနှင့် စီးပွားရေး မေးခွန်းများအတွက် အပြည့်စုံဆုံးဖြစ်ပါသည်။",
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
