import type { DrawnCardRecord, ReadingCategory } from "./supabase";
import * as tarotDeck from "./tarot-deck";
import { CATEGORY_META, type TarotCard } from "./tarot-deck";

export type SpreadType = "one_card" | "three_card";

export const SPREAD_META: Record<
  SpreadType,
  {
    id: SpreadType;
    title: string;
    cardCount: 1 | 3;
    coins: 5 | 10;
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
    coins: 5,
    amountMmk: 5000,
    priceLabel: "၅,၀၀၀ ကျပ်",
    shortPrice: "5 Coins",
    description:
      "ဤတားရော့တစ်ကတ် ဟောစာတမ်းသည် တိုတောင်းသော်လည်း ထိရောက်သော အကြံဉာဏ်နှင့် အဖြေကို တိုက်ရိုက်ပေးစွမ်းသည်။ အခြေအနေကို မြန်မြန်ဆန်ဆန် သုံးသပ်လိုသူများအတွက် အထူးသင့်တော်ပါသည်။",
  },
  three_card: {
    id: "three_card",
    title: "သုံးကတ်",
    cardCount: 3,
    coins: 10,
    amountMmk: 10000,
    priceLabel: "၁၀,၀၀၀ ကျပ်",
    shortPrice: "10 Coins",
    description:
      "အခြေခံအကြောင်းရင်း၊ လက်ရှိစွမ်းအင်နှင့် ရှေ့ဆက်ရမည့် လမ်းကြောင်းတို့ကို ကတ် ၃ ကတ်ဖြင့် နက်နက်နဲနဲ ဖော်ထုတ်ပေးသည်။ အချစ်ရေး၊ ပညာရေးနှင့် စီးပွားရေး မေးခွန်းများအတွက် အပြည့်စုံဆုံးဖြစ်ပါသည်။",
  },
};

export interface CoinTopupPack {
  coins: 5 | 10 | 20 | 50;
  amountMmk: 5000 | 10000 | 20000 | 50000;
  priceLabel: string;
  badge: string;
  desc: string;
}

export const COIN_TOPUP_PACKS: CoinTopupPack[] = [
  {
    coins: 5,
    amountMmk: 5000,
    priceLabel: "၅,၀၀၀ ကျပ်",
    badge: "တစ်ကတ် ၁ ကြိမ်",
    desc: "တစ်ကတ် ဟောစာတမ်း ၁ ကြိမ် ချက်ချင်းဖွင့်ကြည့်နိုင်သည်",
  },
  {
    coins: 10,
    amountMmk: 10000,
    priceLabel: "၁၀,၀၀၀ ကျပ်",
    badge: "လူကြိုက်များ",
    desc: "သုံးကတ် ၁ ကြိမ် (သို့) တစ်ကတ် ၂ ကြိမ် ချက်ချင်းဖွင့်နိုင်သည်",
  },
  {
    coins: 20,
    amountMmk: 20000,
    priceLabel: "၂၀,၀၀၀ ကျပ်",
    badge: "အကြိမ်များစွာ",
    desc: "သုံးကတ် ၂ ကြိမ် (သို့) တစ်ကတ် ၄ ကြိမ် စောင့်ဆိုင်းရန်မလို",
  },
  {
    coins: 50,
    amountMmk: 50000,
    priceLabel: "၅၀,၀၀၀ ကျပ်",
    badge: "VIP",
    desc: "အချိန်မရွေး စိတ်ကြိုက် တားရော့မေးမြန်းနိုင်ရန်",
  },
];

export function generateWalletId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MK-${suffix}`;
}

export function generateTopupCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TOP-${suffix}`;
}

export function getExpectedCardCount(amountMmk: number): 1 | 3 {
  return amountMmk <= 5000 ? 1 : 3;
}

type FlexibleCard = TarotCard & {
  arcana?: string;
  suit?: string | null;
  rankNumber?: number | null;
};

const CHALLENGING_MAJOR_IDS = new Set([12, 13, 15, 16, 18]);
const FAVORABLE_MAJOR_IDS = new Set([1, 3, 6, 7, 10, 17, 19, 21]);

function isChallengingCard(card: FlexibleCard): boolean {
  if (!card.arcana || card.arcana === "major") {
    return CHALLENGING_MAJOR_IDS.has(card.id);
  }
  const r = card.rankNumber ?? 0;
  if (card.suit === "swords") return [3, 5, 7, 8, 9, 10].includes(r);
  if (card.suit === "cups") return [5, 8].includes(r);
  if (card.suit === "wands") return [5, 7, 10].includes(r);
  if (card.suit === "pentacles") return [5].includes(r);
  return false;
}

function isFavorableCard(card: FlexibleCard): boolean {
  if (!card.arcana || card.arcana === "major") {
    return FAVORABLE_MAJOR_IDS.has(card.id);
  }
  const r = card.rankNumber ?? 0;
  if (r === 1) return true;
  if (card.suit === "cups") return [2, 3, 6, 9, 10].includes(r);
  if (card.suit === "pentacles") return [3, 6, 9, 10].includes(r);
  if (card.suit === "wands") return [3, 4, 6].includes(r);
  if (card.suit === "swords") return [6].includes(r);
  return false;
}

function scoreCardPolarity(card: FlexibleCard, upright: boolean): -1 | 0 | 1 {
  if (isChallengingCard(card)) return -1;
  if (!upright) return -1;
  if (isFavorableCard(card)) return 1;
  return 0;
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
  const { seekerName, category, selectedDeckIndices } = params;
  const meta = CATEGORY_META[category];
  const cardCount = selectedDeckIndices.length === 1 ? 1 : 3;

  const deckModule = tarotDeck as unknown as {
    FULL_TAROT_DECK?: FlexibleCard[];
    MAJOR_ARCANA: FlexibleCard[];
  };
  const pool: FlexibleCard[] = [...(deckModule.FULL_TAROT_DECK ?? deckModule.MAJOR_ARCANA)];

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const pickedRaw: FlexibleCard[] = [];
  const usedIds = new Set<number>();
  selectedDeckIndices.slice(0, cardCount).forEach((deckSlot, idx) => {
    let cursor = (deckSlot * 5 + idx * 7) % pool.length;
    while (usedIds.has(pool[cursor].id)) {
      cursor = (cursor + 1) % pool.length;
    }
    usedIds.add(pool[cursor].id);
    pickedRaw.push(pool[cursor]);
  });

  // True 50/50 upright vs reversed just like a real human tarot reading
  const chosenCards: DrawnCardRecord[] = pickedRaw.map((card, idx) => {
    const upright = Math.random() < 0.5;
    return {
      id: card.id,
      numeral: card.numeral,
      name: card.name,
      element: card.element,
      archetype: card.archetype,
      motif: card.motif,
      upright,
      position: cardCount === 1 ? "အဓိက သတင်းစကား" : meta.positions[idx],
      keywords: upright ? card.keywords.upright : card.keywords.reversed,
      meaning: upright
        ? card.interpretations[category].upright
        : card.interpretations[category].reversed,
    } as DrawnCardRecord;
  });

  const scores = pickedRaw.map((raw, idx) => scoreCardPolarity(raw, chosenCards[idx].upright));
  const totalScore = scores.reduce<number>((sum, s) => sum + s, 0);
  const tone: "favorable" | "mixed" | "caution" =
    totalScore > 0 ? "favorable" : totalScore < 0 ? "caution" : "mixed";

  const firstName = seekerName.trim() || "မိတ်ဆွေ";

  if (cardCount === 1) {
    const c1 = chosenCards[0];
    const toneLine =
      tone === "favorable"
        ? "လက်ရှိအခြေအနေသည် အကောင်းဘက်သို့ ဦးတည်နေပြီး ရှေ့ဆက်လုပ်ဆောင်ရန် အချိန်အခါသင့်ကြောင်း ဖော်ပြနေပါတယ်။"
        : tone === "caution"
          ? "လက်ရှိအချိန်တွင် အတားအဆီး၊ နှောင့်နှေးမှု သို့မဟုတ် သတိထားရမည့် အချက်များ ရှိနေသောကြောင့် အလျင်စလို မဆုံးဖြတ်ဘဲ သေချာပြန်စဉ်းစားရန် ကတ်က ပွင့်ပွင့်လင်းလင်း သတိပေးနေပါတယ်။"
          : "အခွင့်အလမ်းနှင့် စိန်ခေါ်မှု နှစ်ခုလုံး မျှတနေသော အခြေအနေဖြစ်ပြီး သင့်ရွေးချယ်မှုနှင့် စိတ်ရှည်မှုအပေါ် မူတည်၍ ရလဒ်ပြောင်းလဲနိုင်ပါတယ်။";

    const synthesis =
      `${firstName} ၏ ${meta.label} မေးခွန်းအတွက် ကျလာသော ကတ်မှာ ${c1.name}${c1.upright ? " (အတည့်)" : " (အပြောင်းပြန်)"} ဖြစ်ပါတယ်။ ` +
      `အဓိက အဓိပ္ပာယ်မှာ "${c1.keywords[0]}" နှင့် "${c1.keywords[1]}" ဖြစ်ပြီး ${toneLine}`;

    return {
      cards: chosenCards,
      synthesis,
      actionSteps: buildHonestActions(category, chosenCards, tone),
    };
  }

  const [c1, c2, c3] = chosenCards;
  const overallLine =
    tone === "favorable"
      ? "ကတ် ၃ ကတ်၏ စုပေါင်းစွမ်းအင်သည် အကောင်းဘက်သို့ ရှင်းလင်းစွာ ဦးတည်နေပြီး ယုံကြည်မှုရှိရှိ ရှေ့ဆက်နိုင်မည့် အချိန်ဖြစ်ပါတယ်။"
      : tone === "caution"
        ? "ကတ် ၃ ကတ်၏ စုပေါင်းစွမ်းအင်အရ လက်ရှိတွင် ပိတ်ဆို့မှု၊ စိတ်ရှုပ်ထွေးမှု သို့မဟုတ် မမျှော်လင့်သော အခက်အခဲများ ရှိနေနိုင်သဖြင့် အလျင်စလို မလုပ်ဘဲ သတိကြီးကြီးထား၍ ကိုင်တွယ်ရန် လိုအပ်ပါတယ်။"
        : "ကတ် ၃ ကတ်တွင် အားသာချက်နှင့် သတိပြုရမည့်အချက် နှစ်ဖက်လုံး ရောထွေးနေသောကြောင့် အချိန်ယူစောင့်ကြည့်ပြီးမှ ခြေလှမ်းချရန် အကြံပြုပါတယ်။";

  const synthesis =
    `${firstName} ၏ ${meta.label} မေးခွန်းအတွက် ကျလာသော ကတ် ၃ ကတ်ကို သုံးသပ်ရာတွင် — ${overallLine} ` +
    `${c1.position} ဖြစ်သော ${c1.name}${c1.upright ? "" : " (အပြောင်းပြန်)"} မှ "${c1.keywords[0]}" ဖြင့် စတင်ပြီး ` +
    `${c2.position} ဖြစ်သော ${c2.name}${c2.upright ? "" : " (အပြောင်းပြန်)"} က "${c2.keywords[0]}" ကို ဖြတ်သန်းကာ ` +
    `${c3.position} ဖြစ်သော ${c3.name}${c3.upright ? "" : " (အပြောင်းပြန်)"} ၏ "${c3.keywords[0]}" နှင့် "${c3.keywords[1]}" ဆီသို့ ဦးတည်နေပါတယ်။`;

  return {
    cards: chosenCards,
    synthesis,
    actionSteps: buildHonestActions(category, chosenCards, tone),
  };
}

function buildHonestActions(
  category: ReadingCategory,
  cards: DrawnCardRecord[],
  tone: "favorable" | "mixed" | "caution"
): string[] {
  const c1 = cards[0];
  const last = cards[cards.length - 1];

  if (tone === "caution") {
    const cautionMap: Record<ReadingCategory, string[]> = {
      love: [
        `${c1.name} ၏ သတိပေးချက်အတိုင်း ခံစားချက်အလျောက် အလျင်စလို ဆုံးဖြတ်ခြင်း သို့မဟုတ် စကားမကျွံမိစေရန် ခေတ္တအချိန်ယူပါ။`,
        `တစ်ဖက်သူ၏ ပြောစကားထက် လက်တွေ့လုပ်ရပ်နှင့် ရေရှည်ယုံကြည်စိတ်ချရမှုကို အေးဆေးစွာ ပြန်လည်စစ်ဆေးပါ။`,
        `${last.name} ၏ စိန်ခေါ်မှုကို ကျော်လွှားရန် ကိုယ့်စိတ်ကျန်းမာရေးနှင့် ကိုယ်ပိုင်နယ်နိမိတ် (Boundaries) ကို ဦးစားပေးကာကွယ်ပါ။`,
      ],
      education: [
        `${c1.name} ညွှန်ပြနေသည့် အားနည်းချက် သို့မဟုတ် အာရုံပျံ့လွင့်စေသော အကြောင်းရင်းကို အရင်ဆုံး ဖြတ်တောက်ရှင်းလင်းပါ။`,
        `လက်ရှိလေ့လာနည်းစနစ်က ထိရောက်မှုနည်းနေနိုင်သဖြင့် အချိန်ဇယားနှင့် စာကျက်နည်းကို ပြန်လည်ပြင်ဆင်ပါ။`,
        `${last.name} ၏ ဖိအားကို လျှော့ချရန် တစ်ယောက်တည်း ကြိတ်ခံမနေဘဲ ဆရာ သို့မဟုတ် ကျွမ်းကျင်သူထံ အကူအညီတောင်းပါ။`,
      ],
      business: [
        `${c1.name} ၏ သတိပေးချက်အရ ငွေကြေးအကြီးအကျယ် ရင်းနှီးမြှုပ်နှံခြင်း သို့မဟုတ် စာချုပ်အသစ်ချုပ်ဆိုခြင်းကို ခေတ္တဆိုင်းငံ့ထားပါ။`,
        `မမြင်ရသေးသော ကုန်ကျစရိတ်၊ စာရင်းအင်းနှင့် မိတ်ဖက်သဘောတူညီချက်များကို အသေးစိတ် ပြန်လည်စစ်ဆေးပါ။`,
        `${last.name} ကြောင့် ဖြစ်နိုင်သော ဆုံးရှုံးမှုကို ကာကွယ်ရန် အရန်အစီအစဉ် (Plan B) နှင့် ငွေကြေးစုဆောင်းမှုကို ဦးစားပေးပါ။`,
      ],
    };
    return cautionMap[category];
  }

  if (tone === "mixed") {
    const mixedMap: Record<ReadingCategory, string[]> = {
      love: [
        `${c1.name} ၏ အခြေအနေအတိုင်း မျှော်လင့်ချက်အလွန်အကျွံ မထားဘဲ လက်ရှိဖြစ်နေသည့် အမှန်တရားကို တည်ငြိမ်စွာ လက်ခံကြည့်ပါ။`,
        `မရှင်းလင်းသေးသော အချက်များကို တိုက်ရိုက်မေးမြန်းဆွေးနွေးပြီးမှ နောက်တစ်ဆင့်သို့ တက်လှမ်းပါ။`,
        `${last.name} အတွက် စိတ်ရှည်မှုနှင့် အချိန်ပေးစောင့်ကြည့်မှုက အမှန်ကန်ဆုံး အဖြေကို ပေးပါလိမ့်မည်။`,
      ],
      education: [
        `${c1.name} အပေါ် အခြေခံ၍ အားသာသော ဘာသာရပ်နှင့် အားနည်းသော ဘာသာရပ်ကြား အချိန်ခွဲဝေမှုကို ပြန်ညှိပါ။`,
        `ရလဒ်ချက်ချင်း မမြင်ရသေးသော်လည်း နေ့စဉ်ပုံမှန် လေ့ကျင့်မှုကို မပြတ်တမ်း ထိန်းသိမ်းထားပါ။`,
        `${last.name} အတွက် အရေးကြီးသော ဆုံးဖြတ်ချက်မချမီ အချက်အလက်အပြည့်အစုံ စုဆောင်းပါ။`,
      ],
      business: [
        `${c1.name} ညွှန်ပြသည့်အတိုင်း အခွင့်အလမ်းကို စမ်းသပ်လုပ်ဆောင်ရာတွင် အန္တရာယ်နည်းသော ပမာဏငယ်ဖြင့် အရင်စတင်ပါ။`,
        `ဈေးကွက်တုံ့ပြန်မှုနှင့် ငွေဝင်ငွေထွက်ကို အပတ်စဉ် ပြန်သုံးသပ်ပြီး လိုအပ်သလို ပြင်ဆင်ပါ။`,
        `${last.name} ၏ ရလဒ်တည်ငြိမ်စေရန် အလျင်စလို ချဲ့ထွင်ခြင်းထက် လက်ရှိအရည်အသွေးကို ခိုင်မာအောင် တည်ဆောက်ပါ။`,
      ],
    };
    return mixedMap[category];
  }

  const favorableMap: Record<ReadingCategory, string[]> = {
    love: [
      `${c1.name} ၏ စွမ်းအင်အတိုင်း ကိုယ့်စိတ်ထဲက စစ်မှန်သော ခံစားချက်ကို ရိုးသားနွေးထွေးစွာ ဖွင့်ပြောပါ။`,
      `နှစ်ဦးကြား ယုံကြည်မှု ပိုခိုင်မာလာစေရန် အတူအချိန်ပေးခြင်းနှင့် လက်တွေ့ဂရုစိုက်မှုကို ဦးစားပေးပါ။`,
      `${last.name} ၏ အခွင့်အလမ်းကောင်းကို အမိအရယူပြီး စိတ်တံခါးဖွင့်၍ ရှေ့ဆက်လိုက်ပါ။`,
    ],
    education: [
      `${c1.name} ၏ အရှိန်အဟုန်ကောင်းကို အသုံးချ၍ နေ့စဉ် အာရုံစူးစိုက်လေ့လာမည့် အချိန်ပိုင်းတစ်ခု သတ်မှတ်ပါ။`,
      `အခွင့်အလမ်းသစ်၊ စာမေးပွဲ သို့မဟုတ် ပညာသင်ဆု လျှောက်ထားမှုများကို ယုံကြည်မှုအပြည့်ဖြင့် လုပ်ဆောင်ပါ။`,
      `${last.name} ၏ ရလဒ်ကောင်းကို ပိုမိုခိုင်မာစေရန် လာမည့် ၇ ရက်အတွင်း လက်တွေ့အစမ်းဖြေခြင်း ပြုလုပ်ပါ။`,
    ],
    business: [
      `${c1.name} ၏ အားသာချက်အတိုင်း ဖောက်သည်အယုံကြည်ဆုံး ထုတ်ကုန် သို့မဟုတ် ဝန်ဆောင်မှုကို ပိုမိုအားစိုက်ပါ။`,
      `အခွင့်အလမ်းကောင်း ပွင့်နေချိန်ဖြစ်၍ အရေးကြီးသော ဖောက်သည်ချိတ်ဆက်မှုနှင့် အရောင်းမြှင့်တင်မှုကို စတင်ပါ။`,
      `${last.name} ၏ တိုးတက်မှုကို ရေရှည်ထိန်းနိုင်ရန် ငွေစာရင်းနှင့် အချိန်ဇယားကို စနစ်တကျ မှတ်တမ်းတင်ထားပါ။`,
    ],
  };
  return favorableMap[category];
}
