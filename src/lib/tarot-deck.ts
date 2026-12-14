import type { DrawnCardRecord, ReadingCategory } from "./supabase";

export interface TarotCard {
  id: number;
  numeral: string;
  name: string;
  element: "Fire" | "Water" | "Air" | "Earth" | "Aether";
  archetype: string;
  motif:
    | "sun"
    | "moon"
    | "star"
    | "crown"
    | "scales"
    | "flame"
    | "chalice"
    | "wheel"
    | "sword"
    | "eye"
    | "lotus"
    | "compass";
  keywords: {
    upright: string[];
    reversed: string[];
  };
  interpretations: Record<
    ReadingCategory,
    {
      upright: string;
      reversed: string;
    }
  >;
}

export const CATEGORY_META: Record<
  ReadingCategory,
  {
    label: string;
    subtitle: string;
    positions: [string, string, string];
    sampleQuestions: string[];
    accent: string;
  }
> = {
  love: {
    label: "Love & Relationships",
    subtitle: "Clarity on romance, soulmate alignment, healing, and unspoken feelings.",
    positions: ["Heart's Foundation", "Current Energy", "Path Ahead"],
    sampleQuestions: [
      "What are their true feelings toward me right now, and where is this connection heading?",
      "Am I ready for a new relationship, and what energy will attract the right partner?",
      "How can we heal recent misunderstandings and deepen our trust?",
    ],
    accent: "from-rose-400/20 via-amber-300/10 to-transparent",
  },
  education: {
    label: "Education & Growth",
    subtitle: "Guidance for exams, scholarships, study focus, and academic milestones.",
    positions: ["Current Mastery", "Hidden Obstacle", "Breakthrough"],
    sampleQuestions: [
      "Will I succeed in my upcoming exam or scholarship application, and what should I focus on?",
      "Which study path or major will bring me the strongest long-term fulfillment?",
      "What is blocking my concentration right now, and how do I overcome it?",
    ],
    accent: "from-sky-400/20 via-indigo-300/10 to-transparent",
  },
  business: {
    label: "Business & Wealth",
    subtitle: "Strategic insight for ventures, career pivots, partnerships, and prosperity.",
    positions: ["Market Position", "Immediate Leverage", "Outcome & Growth"],
    sampleQuestions: [
      "Is this the right season to launch my new business idea or expand my current work?",
      "What hidden opportunity or risk should I watch for in my upcoming partnership?",
      "How can I unlock stronger financial momentum over the next three months?",
    ],
    accent: "from-emerald-400/20 via-amber-300/10 to-transparent",
  },
};

export const MAJOR_ARCANA: TarotCard[] = [
  {
    id: 0,
    numeral: "0",
    name: "The Fool",
    element: "Air",
    archetype: "Sacred Beginning",
    motif: "compass",
    keywords: {
      upright: ["Fresh start", "Leap of faith", "Open potential"],
      reversed: ["Hesitation", "Unplanned risk", "Fear of the unknown"],
    },
    interpretations: {
      love: {
        upright:
          "A spontaneous, light-hearted chapter is opening. Release past expectations and let curiosity guide your heart toward genuine connection.",
        reversed:
          "Guardedness or rushing without emotional grounding may cloud judgment. Slow down and check whether intentions match actions.",
      },
      education: {
        upright:
          "An exciting new subject, course, or overseas opportunity calls for bold curiosity. Beginner's mind is your greatest asset now.",
        reversed:
          "Scattered preparation could cost you easy wins. Build a simple daily study rhythm before taking on extra commitments.",
      },
      business: {
        upright:
          "Green light for an original concept or fresh venture. First-mover energy favors you when you test quickly and stay nimble.",
        reversed:
          "Validate numbers and contracts before leaping. Enthusiasm is strong, but a missing detail needs your attention first.",
      },
    },
  },
  {
    id: 1,
    numeral: "I",
    name: "The Magician",
    element: "Air",
    archetype: "Focused Creation",
    motif: "flame",
    keywords: {
      upright: ["Resourcefulness", "Manifestation", "Personal power"],
      reversed: ["Scattered energy", "Self-doubt", "Unused talent"],
    },
    interpretations: {
      love: {
        upright:
          "Magnetic chemistry and clear communication are in your hands. Express what you genuinely desire with warmth and confidence.",
        reversed:
          "Mixed signals or holding back your true voice creates unnecessary distance. Alignment begins with honest conversation.",
      },
      education: {
        upright:
          "You already possess every tool needed to excel. Channel your focus into structured practice and you will turn theory into top results.",
        reversed:
          "Multitasking is diluting your sharpness. Pick one priority exam or project and give it uninterrupted attention.",
      },
      business: {
        upright:
          "Peak execution energy—your skills, network, and pitch are aligned to convert ideas into tangible revenue.",
        reversed:
          "Beware of overpromising or spreading capital too thin. Refine your core offer until it speaks for itself.",
      },
    },
  },
  {
    id: 2,
    numeral: "II",
    name: "The High Priestess",
    element: "Water",
    archetype: "Quiet Intuition",
    motif: "moon",
    keywords: {
      upright: ["Inner knowing", "Unspoken truth", "Patience"],
      reversed: ["Ignored instincts", "Surface noise", "Hidden facts"],
    },
    interpretations: {
      love: {
        upright:
          "Deep emotional undercurrents are at work. Trust your quiet intuition—subtle gestures reveal more than loud promises right now.",
        reversed:
          "Avoid overanalyzing every message or seeking constant external reassurance. Stillness will show you what you already sense.",
      },
      education: {
        upright:
          "Deep comprehension and pattern recognition are heightened. Quiet solo study and reflective note-taking will outperform cramming.",
        reversed:
          "External pressure or comparing yourself to peers is drowning out your best learning style. Reclaim a calm study space.",
      },
      business: {
        upright:
          "Read between the lines before finalizing a deal. Crucial market insight is emerging—observe quietly before making your next move.",
        reversed:
          "Do not dismiss a gut warning about a partner or expense. Request full transparency and review the fine print.",
      },
    },
  },
  {
    id: 3,
    numeral: "III",
    name: "The Empress",
    element: "Earth",
    archetype: "Abundant Nurturing",
    motif: "lotus",
    keywords: {
      upright: ["Abundance", "Warmth", "Creative bloom"],
      reversed: ["Burnout", "Over-giving", "Creative pause"],
    },
    interpretations: {
      love: {
        upright:
          "Lush affection, emotional safety, and deepening devotion flourish. When you honor your own worth, love responds in kind.",
        reversed:
          "Pouring all your energy into someone else leaves your own cup dry. Restore self-care to revive natural magnetism.",
      },
      education: {
        upright:
          "Ideas mature effortlessly when nurtured steadily. Creative projects, essays, and presentations carry an unusually polished touch.",
        reversed:
          "Mental fatigue is slowing your output. Rest and physical nourishment will unlock better recall than another late night.",
      },
      business: {
        upright:
          "Strong harvest energy—brand appeal, customer loyalty, and organic revenue growth are poised to blossom.",
        reversed:
          "A project needs pruning rather than more spending. Focus on nurturing your most profitable customers first.",
      },
    },
  },
  {
    id: 4,
    numeral: "IV",
    name: "The Emperor",
    element: "Fire",
    archetype: "Sovereign Structure",
    motif: "crown",
    keywords: {
      upright: ["Stability", "Leadership", "Clear boundaries"],
      reversed: ["Rigidity", "Control struggle", "Lack of structure"],
    },
    interpretations: {
      love: {
        upright:
          "Loyal, protective, and steady commitment is highlighted. Clear expectations create the safety where lasting romance thrives.",
        reversed:
          "Stubbornness or unspoken power dynamics may be creating friction. Soften the stance without abandoning your core standards.",
      },
      education: {
        upright:
          "Discipline and a disciplined timetable will deliver standout performance. Mentors and senior faculty respect your composure.",
        reversed:
          "Procrastination or resisting structured feedback is holding back your score. Set firm study blocks and protect them.",
      },
      business: {
        upright:
          "Authority, scalable systems, and decisive leadership bring lasting expansion. Step confidently into the decision-maker seat.",
        reversed:
          "Micromanagement or weak operational processes are slowing momentum. Delegate clearly and formalize your workflow.",
      },
    },
  },
  {
    id: 5,
    numeral: "V",
    name: "The Hierophant",
    element: "Earth",
    archetype: "Sacred Wisdom",
    motif: "eye",
    keywords: {
      upright: ["Mentorship", "Tradition", "Shared values"],
      reversed: ["Unconventional path", "Outgrown rules", "Independent thought"],
    },
    interpretations: {
      love: {
        upright:
          "Alignment on core values, family harmony, and meaningful commitment come to the foreground.",
        reversed:
          "Your relationship does not need to follow anyone else's script. Define commitment in a way that feels authentic to both of you.",
      },
      education: {
        upright:
          "Formal credentials, respected institutions, and experienced teachers offer direct doors to advancement.",
        reversed:
          "Self-directed learning or an alternative specialization could suit you far better than the conventional route.",
      },
      business: {
        upright:
          "Proven frameworks, compliance, and trusted industry alliances strengthen your credibility and client trust.",
        reversed:
          "Break away from outdated industry habits—your edge lies in modernizing what competitors take for granted.",
      },
    },
  },
  {
    id: 6,
    numeral: "VI",
    name: "The Lovers",
    element: "Air",
    archetype: "Heartfelt Alignment",
    motif: "chalice",
    keywords: {
      upright: ["Union", "Soul alignment", "Conscious choice"],
      reversed: ["Indecision", "Misaligned values", "Mixed priorities"],
    },
    interpretations: {
      love: {
        upright:
          "Mutual attraction, heartfelt reciprocity, and an unmistakable sense of choosing each other consciously.",
        reversed:
          "A crossroads asks you to be honest about what you truly value rather than settling for half-hearted harmony.",
      },
      education: {
        upright:
          "Choosing a field you genuinely care about multiplies your excellence. Collaborative study partners also elevate your work.",
        reversed:
          "Torn between two study paths? Weigh long-term resonance over short-term approval from others.",
      },
      business: {
        upright:
          "A harmonious partnership or aligned client relationship can double your reach. Shared ethics are the secret multiplier.",
        reversed:
          "Clarify roles and profit expectations before committing—unspoken differences now become costly later.",
      },
    },
  },
  {
    id: 7,
    numeral: "VII",
    name: "The Chariot",
    element: "Water",
    archetype: "Directed Triumph",
    motif: "compass",
    keywords: {
      upright: ["Momentum", "Victory", "Focused drive"],
      reversed: ["Detour", "Rushed pace", "Pulling two ways"],
    },
    interpretations: {
      love: {
        upright:
          "Forward motion clears old stagnation. Shared goals or travel together can accelerate emotional closeness.",
        reversed:
          "Avoid forcing the timeline. Let feelings catch up with ambition so both hearts move at the same pace.",
      },
      education: {
        upright:
          "Breakthrough determination—you are on track to surpass a competitive benchmark or admission hurdle.",
        reversed:
          "Re-center your compass before sprinting harder. Strategy beats sheer hours right now.",
      },
      business: {
        upright:
          "Decisive expansion and competitive victory. Lock in your target market and execute with bold consistency.",
        reversed:
          "Check operational alignment before scaling. Fixing one bottleneck now prevents costly delays down the road.",
      },
    },
  },
  {
    id: 8,
    numeral: "VIII",
    name: "Strength",
    element: "Fire",
    archetype: "Gentle Courage",
    motif: "flame",
    keywords: {
      upright: ["Resilience", "Compassion", "Quiet mastery"],
      reversed: ["Self-doubt", "Emotional fatigue", "Impatience"],
    },
    interpretations: {
      love: {
        upright:
          "Patience, tenderness, and emotional maturity dissolve tension and deepen genuine intimacy.",
        reversed:
          "Old insecurities are asking for compassion, not self-criticism. Ground yourself before reacting.",
      },
      education: {
        upright:
          "Steady endurance carries you through challenging material. Confidence grows noticeably with every practice round.",
        reversed:
          "Imposter syndrome is loud, not accurate. Review how far you have already come and pace your energy.",
      },
      business: {
        upright:
          "Calm negotiation and steady nerve win high-stakes deals. Soft power and consistency outperform aggression.",
        reversed:
          "Protect your bandwidth—exhaustion clouds strategic judgment. Reset so you lead from composure.",
      },
    },
  },
  {
    id: 9,
    numeral: "IX",
    name: "The Hermit",
    element: "Earth",
    archetype: "Inner Lantern",
    motif: "star",
    keywords: {
      upright: ["Clarity", "Reflection", "Wise solitude"],
      reversed: ["Isolation", "Overthinking", "Withdrawing too far"],
    },
    interpretations: {
      love: {
        upright:
          "A brief season of honest reflection clarifies what kind of love truly honors your spirit.",
        reversed:
          "Do not lock your heart behind walls out of habit. Letting a trusted person in brings unexpected warmth.",
      },
      education: {
        upright:
          "Deep research, focused independent study, and seeking wisdom from a true specialist bring remarkable clarity.",
        reversed:
          "Studying completely alone may be keeping you stuck on one blind spot—ask a mentor or peer for perspective.",
      },
      business: {
        upright:
          "Step back from daily noise to refine your long-term strategy. Quality and niche mastery beat chasing every trend.",
        reversed:
          "Visibility matters now—do not keep a great product hidden while perfecting minor details.",
      },
    },
  },
  {
    id: 10,
    numeral: "X",
    name: "Wheel of Fortune",
    element: "Fire",
    archetype: "Turning Cycle",
    motif: "wheel",
    keywords: {
      upright: ["Fortunate shift", "Timing", "Destiny"],
      reversed: ["Temporary delay", "Resisting change", "Repeat lesson"],
    },
    interpretations: {
      love: {
        upright:
          "A serendipitous meeting or positive turning point shifts the emotional tide in your favor.",
        reversed:
          "Notice if an old relationship pattern is repeating. Choosing a new response breaks the cycle immediately.",
      },
      education: {
        upright:
          "Timing aligns smoothly—an unexpected opening, scholarship window, or favorable exam topic works in your favor.",
        reversed:
          "A minor schedule shift is actually buying you valuable preparation time. Stay adaptable.",
      },
      business: {
        upright:
          "Market momentum swings upward. Move swiftly when a timely introduction or demand surge appears.",
        reversed:
          "Build cash-flow resilience for seasonal dips. Reviewing past cycles shows exactly how to stabilize growth.",
      },
    },
  },
  {
    id: 11,
    numeral: "XI",
    name: "Justice",
    element: "Air",
    archetype: "Clear Equilibrium",
    motif: "scales",
    keywords: {
      upright: ["Fairness", "Truth", "Balanced decision"],
      reversed: ["Imbalance", "Avoided truth", "Unequal effort"],
    },
    interpretations: {
      love: {
        upright:
          "Honest reciprocity and emotional fairness restore peace. What you give sincerely returns in equal measure.",
        reversed:
          "Check whether effort and emotional accountability are balanced on both sides before investing more.",
      },
      education: {
        upright:
          "Fair evaluation and merit-based reward—your consistent work will be recognized accurately.",
        reversed:
          "Double-check requirements, citations, and exam rubrics so small technicalities do not reduce your score.",
      },
      business: {
        upright:
          "Contracts, legal clarity, and transparent pricing protect your upside and attract serious partners.",
        reversed:
          "Put every verbal agreement in writing and audit hidden costs before signing off.",
      },
    },
  },
  {
    id: 12,
    numeral: "XII",
    name: "The Hanged One",
    element: "Water",
    archetype: "Sacred Perspective",
    motif: "eye",
    keywords: {
      upright: ["New viewpoint", "Intentional pause", "Insight"],
      reversed: ["Stalling", "Needless sacrifice", "Ready to move"],
    },
    interpretations: {
      love: {
        upright:
          "Viewing the situation through your partner's eyes unlocks a gentle breakthrough that pushing never could.",
        reversed:
          "Waiting passively for someone else to decide has run its course. Reclaim your own movement.",
      },
      education: {
        upright:
          "A fresh mental model turns a confusing subject into something crystal clear. Try visual or reverse-engineered study.",
        reversed:
          "Stop circling the same doubt—commit to a study decision and let momentum build.",
      },
      business: {
        upright:
          "Pausing briefly to rethink positioning reveals a smarter, leaner path to profit.",
        reversed:
          "Delaying an obvious pivot is costing opportunity. Release what no longer yields return.",
      },
    },
  },
  {
    id: 13,
    numeral: "XIII",
    name: "Death",
    element: "Water",
    archetype: "Deep Renewal",
    motif: "moon",
    keywords: {
      upright: ["Transformation", "Clean slate", "Rebirth"],
      reversed: ["Clinging to the past", "Slow transition", "Fear of release"],
    },
    interpretations: {
      love: {
        upright:
          "An outgrown chapter closes gracefully so a far more authentic, vibrant connection can take root.",
        reversed:
          "Holding onto old resentments or past attachments delays the renewal waiting right at your doorstep.",
      },
      education: {
        upright:
          "You are graduating from an old level of thinking. Dropping ineffective study habits produces a sudden leap.",
        reversed:
          "Let go of outdated expectations about how your path 'should' look—evolution is your friend.",
      },
      business: {
        upright:
          "A decisive rebrand, pivot, or sunsetting of low-margin work clears space for much stronger profitability.",
        reversed:
          "Keeping a stagnant offer alive drains energy from your next breakthrough. Simplify boldly.",
      },
    },
  },
  {
    id: 14,
    numeral: "XIV",
    name: "Temperance",
    element: "Fire",
    archetype: "Golden Alchemy",
    motif: "chalice",
    keywords: {
      upright: ["Harmony", "Patience", "Skilled blending"],
      reversed: ["Extremes", "Impatience", "Off-balance pace"],
    },
    interpretations: {
      love: {
        upright:
          "Peaceful chemistry, mutual healing, and natural rhythm. Two different worlds blend into something steady and rare.",
        reversed:
          "All-or-nothing reactions create avoidable turbulence. Small, calm adjustments restore warmth quickly.",
      },
      education: {
        upright:
          "Balanced pacing between study, rest, and revision produces your highest retention and calm exam performance.",
        reversed:
          "Avoid last-minute marathons followed by total burnout. Consistency wins the long race.",
      },
      business: {
        upright:
          "Sustainable growth through smart blending of creativity and financial discipline. Partnerships flow smoothly.",
        reversed:
          "Rebalance ambition with operational capacity so quality stays high as demand rises.",
      },
    },
  },
  {
    id: 15,
    numeral: "XV",
    name: "The Devil",
    element: "Earth",
    archetype: "Shadow & Desire",
    motif: "flame",
    keywords: {
      upright: ["Intense pull", "Ambition", "Attachment test"],
      reversed: ["Liberation", "Breaking habits", "Reclaimed freedom"],
    },
    interpretations: {
      love: {
        upright:
          "Intense magnetism is undeniable—just stay mindful that passion stays rooted in respect rather than obsession.",
        reversed:
          "You are breaking free from unhealthy dynamics or emotional loops and stepping into clearer self-respect.",
      },
      education: {
        upright:
          "Watch out for distractions, doom-scrolling, or perfectionism traps stealing your peak study hours.",
        reversed:
          "A distracting habit loses its grip—your focus returns sharply once you remove one obvious temptation.",
      },
      business: {
        upright:
          "High material drive can generate big wins, provided you avoid golden-handcuff deals or short-term shortcuts.",
        reversed:
          "Stepping out of an unfair arrangement or debt cycle opens cleaner, more sovereign prosperity.",
      },
    },
  },
  {
    id: 16,
    numeral: "XVI",
    name: "The Tower",
    element: "Fire",
    archetype: "Sudden Awakening",
    motif: "sword",
    keywords: {
      upright: ["Truth revealed", "Breakthrough", "Clearing illusions"],
      reversed: ["Softened shift", "Delayed change", "Internal realization"],
    },
    interpretations: {
      love: {
        upright:
          "A candid revelation clears away illusion. Though startling at first, honesty rebuilds love on solid ground.",
        reversed:
          "You already sense what needs to shift—addressing it proactively prevents unnecessary drama later.",
      },
      education: {
        upright:
          "A wake-up call about preparation or direction arrives just in time to help you rebuild a far stronger plan.",
        reversed:
          "Quietly updating your strategy now spares you from a stressful last-minute scramble.",
      },
      business: {
        upright:
          "Sudden market or structural change exposes a weak foundation—and hands you the chance to rebuild smarter.",
        reversed:
          "A stress-test reveals vulnerabilities early. Fortify operations now while you still hold full control.",
      },
    },
  },
  {
    id: 17,
    numeral: "XVII",
    name: "The Star",
    element: "Air",
    archetype: "Radiant Hope",
    motif: "star",
    keywords: {
      upright: ["Renewal", "Inspiration", "Guided destiny"],
      reversed: ["Temporary doubt", "Low morale", "Reconnect with vision"],
    },
    interpretations: {
      love: {
        upright:
          "Gentle healing, sincere hope, and soul-level optimism. A wish close to your heart is aligning quietly.",
        reversed:
          "Do not let past disappointment dim your faith in genuine affection—brighter energy is already approaching.",
      },
      education: {
        upright:
          "Inspired clarity and standout originality. Your long-term academic dream is well within reach.",
        reversed:
          "Reconnect with *why* you started this journey; inspiration returns the moment pressure gives way to purpose.",
      },
      business: {
        upright:
          "Magnetic brand reputation, visionary alignment, and long-term goodwill attract ideal opportunities.",
        reversed:
          "Keep faith in the bigger vision while adjusting short-term tactics—results are closer than they appear.",
      },
    },
  },
  {
    id: 18,
    numeral: "XVIII",
    name: "The Moon",
    element: "Water",
    archetype: "Dreaming Horizon",
    motif: "moon",
    keywords: {
      upright: ["Mystery", "Subconscious insight", "Navigate gently"],
      reversed: ["Fog lifting", "Clarity returning", "Truth unveiled"],
    },
    interpretations: {
      love: {
        upright:
          "Emotions run deep and poetic, though assumptions can distort reality. Ask gently rather than guessing in the dark.",
        reversed:
          "Confusion and mixed signals are finally clearing—honest understanding replaces lingering uncertainty.",
      },
      education: {
        upright:
          "Creative imagination shines, while facts need double-checking. Clarify exam expectations early.",
        reversed:
          "A topic that once felt foggy suddenly clicks into place with unmistakable clarity.",
      },
      business: {
        upright:
          "Not every detail is visible yet. Gather data, verify assumptions, and avoid rushed commitments in the dark.",
        reversed:
          "Hidden variables come into full view, allowing you to make a confident, well-informed decision.",
      },
    },
  },
  {
    id: 19,
    numeral: "XIX",
    name: "The Sun",
    element: "Fire",
    archetype: "Golden Clarity",
    motif: "sun",
    keywords: {
      upright: ["Joy", "Success", "Unmistakable warmth"],
      reversed: ["Brief cloud", "Understated win", "Celebrate progress"],
    },
    interpretations: {
      love: {
        upright:
          "Radiant happiness, mutual openness, and joyful milestones. Love feels warm, effortless, and celebratory.",
        reversed:
          "Goodness is already present—do not let minor worries overshadow a genuinely bright connection.",
      },
      education: {
        upright:
          "Shining achievement, top marks, and proud recognition. Your preparation pays off visibly.",
        reversed:
          "Success is still yours—just give yourself credit for steady progress instead of chasing impossible perfection.",
      },
      business: {
        upright:
          "Clear prosperity, high visibility, and strong client enthusiasm. Launch, pitch, and shine boldly.",
        reversed:
          "Momentum is positive; a small polish in presentation will unlock the full spotlight you deserve.",
      },
    },
  },
  {
    id: 20,
    numeral: "XX",
    name: "Judgement",
    element: "Fire",
    archetype: "Higher Calling",
    motif: "crown",
    keywords: {
      upright: ["Awakening", "Milestone decision", "Elevation"],
      reversed: ["Self-criticism", "Hesitating on the call", "Second-guessing"],
    },
    interpretations: {
      love: {
        upright:
          "A meaningful renewal or heartfelt realization elevates your relationship to a more mature, honest level.",
        reversed:
          "Forgive past mistakes—yours or theirs—so you can step cleanly into the next chapter.",
      },
      education: {
        upright:
          "A defining academic milestone or calling becomes unmistakable. Answer the opportunity with conviction.",
        reversed:
          "Silence harsh inner judgment; constructive review serves you far better than regret.",
      },
      business: {
        upright:
          "Time to level up—your past experience converges into a higher-tier role, offer, or strategic breakthrough.",
        reversed:
          "Stop second-guessing an opportunity you are already qualified to lead.",
      },
    },
  },
  {
    id: 21,
    numeral: "XXI",
    name: "The World",
    element: "Earth",
    archetype: "Wholeness & Mastery",
    motif: "wheel",
    keywords: {
      upright: ["Completion", "Fulfillment", "Global horizon"],
      reversed: ["Final 10%", "Loose ends", "Almost there"],
    },
    interpretations: {
      love: {
        upright:
          "Deep fulfillment, emotional wholeness, and a cycle reaching a joyful, lasting milestone together.",
        reversed:
          "Tie up one remaining loose end from the past so you can enjoy full harmony in the present.",
      },
      education: {
        upright:
          "Graduation, distinction, international study, or full mastery of a major chapter is beautifully supported.",
        reversed:
          "You are nearly at the finish line—complete the final details thoroughly to claim the full reward.",
      },
      business: {
        upright:
          "Major goal achieved, cross-border reach, and scalable mastery. Celebrate this milestone before setting the next horizon.",
        reversed:
          "Close out lingering operational details so your project can launch cleanly at full strength.",
      },
    },
  },
];

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function generateReadingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `ARC-${suffix}`;
}

export function buildTarotReading(params: {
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
  const meta = CATEGORY_META[category];

  // Create a deterministic-yet-fresh shuffle based on question + timestamp seed
  const seed = hashString(`${seekerName}:${category}:${question}:${Date.now()}`);
  const pool = [...MAJOR_ARCANA];
  let rng = seed || 1337;
  const nextRand = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const chosenCards = selectedDeckIndices.slice(0, 3).map((deckSlot, idx) => {
    const card = pool[(deckSlot + idx * 3) % pool.length];
    const upright = nextRand() > 0.24; // ~76% upright, ~24% reversed for balanced nuance
    return {
      id: card.id,
      numeral: card.numeral,
      name: card.name,
      element: card.element,
      archetype: card.archetype,
      motif: card.motif,
      upright,
      position: meta.positions[idx],
      keywords: upright ? card.keywords.upright : card.keywords.reversed,
      meaning: upright
        ? card.interpretations[category].upright
        : card.interpretations[category].reversed,
    };
  });

  const [c1, c2, c3] = chosenCards;
  const uprightCount = chosenCards.filter((c) => c.upright).length;
  const energyTone =
    uprightCount === 3
      ? "unusually clear and forward-moving"
      : uprightCount === 2
        ? "favorable with one key area asking for mindful adjustment"
        : "deeply reflective, inviting you to pause and realign before acting";

  const firstName = seekerName.trim().split(/\s+/)[0] || "Seeker";

  const synthesis =
    `${firstName}, regarding your ${meta.label.toLowerCase()} question, your three-card spread is ${energyTone}. ` +
    `${c1.name}${c1.upright ? "" : " (Reversed)"} anchors ${c1.position.toLowerCase()} with ${c1.keywords[0].toLowerCase()}, ` +
    `while ${c2.name}${c2.upright ? "" : " (Reversed)"} highlights ${c2.position.toLowerCase()} through ${c2.keywords[0].toLowerCase()}. ` +
    `Together they flow toward ${c3.name}${c3.upright ? "" : " (Reversed)"} as your ${c3.position.toLowerCase()}, signaling that ${c3.keywords[0].toLowerCase()} and ${c3.keywords[1].toLowerCase()} will shape the weeks ahead.`;

  const categoryActions: Record<ReadingCategory, string[]> = {
    love: [
      `Honor the energy of ${c1.name}: express one clear, honest feeling without expecting perfection.`,
      `Navigate ${c2.position.toLowerCase()} (${c2.name}) by noticing consistent actions over fleeting words this week.`,
      `Invite the promise of ${c3.name} by creating unhurried space for warmth, boundaries, and mutual respect.`,
    ],
    education: [
      `Build on ${c1.name} by turning your strongest topic into a repeatable daily 45-minute deep-focus block.`,
      `Address ${c2.position.toLowerCase()} (${c2.name}) by reviewing one weak area or rubric requirement before moving on.`,
      `Step into ${c3.name} by scheduling a timed mock practice or mentor check-in within the next 7 days.`,
    ],
    business: [
      `Leverage ${c1.name} by doubling down on the single offer or skill that already earns the strongest trust.`,
      `Respond to ${c2.position.toLowerCase()} (${c2.name}) by auditing numbers, timelines, or partner roles in writing.`,
      `Capture the upside of ${c3.name} with one decisive outreach, launch, or pricing refinement this week.`,
    ],
  };

  return {
    cards: chosenCards,
    synthesis,
    actionSteps: categoryActions[category],
  };
}
