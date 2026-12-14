import type { DrawnCardRecord, ReadingCategory } from "./supabase";
import { CATEGORY_META } from "./tarot-deck";

export interface AiTarotEnhancement {
  cardMeanings: string[];
  synthesis: string;
  actionSteps: string[];
  modelUsed: string;
}

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

function getGeminiApiKey(): string {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    ""
  ).trim();
}

export function isAiTarotConfigured(): boolean {
  return Boolean(getGeminiApiKey());
}

export async function generateAiBurmeseReading(params: {
  seekerName: string;
  birthDate?: string | null;
  zodiacSign?: string | null;
  category: ReadingCategory;
  question: string;
  cards: DrawnCardRecord[];
}): Promise<AiTarotEnhancement | null> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return null;
  }

  const { seekerName, birthDate, zodiacSign, category, question, cards } = params;
  const meta = CATEGORY_META[category];

  const cardSummary = cards
    .map((c, idx) => {
      const orientation = c.upright ? "Upright (အတည့်)" : "Reversed (အပြောင်းပြန်)";
      const arcana = c.arcana === "minor" ? "Minor Arcana" : "Major Arcana";
      return `${idx + 1}. Position: ${c.position} | Card: ${c.name} | ${arcana} | Element: ${c.element} | Orientation: ${orientation} | Keywords: ${c.keywords.join(", ")}`;
    })
    .join("\n");

  const prompt = `You are "မေးကြည့် (May Kyi)", an empathetic, modern, authentic Rider-Waite-Smith Tarot reader writing in natural, warm, polished Burmese (Myanmar Unicode).

Seeker Name: ${seekerName}
${birthDate ? `Seeker Birth Date: ${birthDate}` : ""}
${zodiacSign ? `Seeker Birth Day & Zodiac: ${zodiacSign}` : ""}
Reading Category: ${meta.label} (${category})
Seeker's Exact Question: "${question}"
Spread Size: ${cards.length} card(s)

Drawn Cards:
${cardSummary}

Instructions:
1. Write 100% in natural, modern, easy-to-read Burmese (Myanmar Unicode). Avoid stiff translationese and avoid fatalistic fear. Be warm, honest, grounded, and empowering.
2. Directly address the seeker's exact question ("${question}"), weave in their name (${seekerName}), and if their Myanmar birth weekday/zodiac (${zodiacSign || "none"}) is provided, gently reflect how their personal energy interacts with the drawn cards.
3. For "cardMeanings", return an array of EXACTLY ${cards.length} Burmese interpretations (2-3 rich sentences each), one for each card in the exact order above, explaining how that specific card's RWS symbolism and upright/reversed energy answers that spread position for their question.
4. For "synthesis", write a cohesive 3-5 sentence Burmese summary that weaves the cards together using authentic Tarot reading principles: Major vs. Minor Arcana weight (fated turning point vs. personal choices), Elemental Dignities (how Fire/Water/Air/Earth support or challenge each other), and the overall emotional/practical trajectory for their question.
5. For "actionSteps", return an array of EXACTLY 3 concrete, practical Burmese next steps (1-2 clear sentences each) tailored specifically to their question and these exact cards.`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.75,
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                cardMeanings: {
                  type: "ARRAY",
                  items: { type: "STRING" },
                },
                synthesis: { type: "STRING" },
                actionSteps: {
                  type: "ARRAY",
                  items: { type: "STRING" },
                },
              },
              required: ["cardMeanings", "synthesis", "actionSteps"],
            },
          },
        }),
      }
    );

    if (!res.ok) {
      return null;
    }

    const json = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText) as {
      cardMeanings?: unknown;
      synthesis?: unknown;
      actionSteps?: unknown;
    };

    if (
      !Array.isArray(parsed.cardMeanings) ||
      parsed.cardMeanings.length !== cards.length ||
      typeof parsed.synthesis !== "string" ||
      !parsed.synthesis.trim() ||
      !Array.isArray(parsed.actionSteps) ||
      parsed.actionSteps.length < 3
    ) {
      return null;
    }

    return {
      cardMeanings: parsed.cardMeanings.map((m) => String(m).trim()),
      synthesis: parsed.synthesis.trim(),
      actionSteps: parsed.actionSteps.slice(0, 3).map((s) => String(s).trim()),
      modelUsed: GEMINI_MODEL,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function analyzePaymentSlip(params: {
  receiptUrl: string;
  expectedAmountMmk: number;
  expectedRef?: string | null;
}): Promise<string | null> {
  const apiKey = getGeminiApiKey();
  if (!apiKey || !params.receiptUrl) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const imgRes = await fetch(params.receiptUrl, { signal: controller.signal });
    if (!imgRes.ok) return null;
    const contentType = imgRes.headers.get("content-type") || "image/jpeg";
    const buf = Buffer.from(await imgRes.arrayBuffer());
    const base64 = buf.toString("base64");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType: contentType,
                    data: base64,
                  },
                },
                {
                  text: `You are verifying a Myanmar mobile wallet payment slip (KBZPay, WavePay, or AYA Pay).
Expected amount: ${params.expectedAmountMmk} MMK.
Expected transaction ref: ${params.expectedRef || "not provided"}.
Read the image and return a single short one-line summary in this exact format:
"<Amount> Ks · Ref <Last6DigitsOrUnknown> · <Match ✅ or Mismatch ⚠️>"`,
                },
              ],
            },
          ],
          generationConfig: { temperature: 0.1 },
        }),
      }
    );

    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text ? text.replace(/\n+/g, " ").slice(0, 120) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateFollowupAnswer(params: {
  seekerName: string;
  category: ReadingCategory;
  originalQuestion: string;
  followupQuestion: string;
  cards: DrawnCardRecord[];
}): Promise<string | null> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;

  const cardSummary = params.cards
    .map(
      (c, idx) =>
        `${idx + 1}. ${c.position}: ${c.name} (${c.upright ? "အတည့်" : "အပြောင်းပြန်"}, ${c.element})`
    )
    .join("\n");

  const prompt = `You are "မေးကြည့် (May Kyi)", a warm, modern Rider-Waite-Smith Tarot reader writing in natural Burmese (Myanmar Unicode).
Seeker: ${params.seekerName}
Original Question: "${params.originalQuestion}"
Cards Already Drawn:
${cardSummary}

Follow-up Question: "${params.followupQuestion}"

Answer the follow-up question in 3-4 clear, empathetic Burmese sentences grounded strictly in the cards already drawn above.`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7 },
        }),
      }
    );

    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
