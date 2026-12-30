import type { LocalizedText } from './content.ts';
import type { PersonaKey } from './profile.ts';

/**
 * Pregnancy copy that replaces the live site's strings (S5b, QA2). The engine now also keeps
 * kojic acid, tranexamic acid, peel shots and micro-needle (spicule) products out of pregnancy /
 * "prefer not to say" routines, so the note names them. It says "listed key ingredients" because the catalog holds highlights, not
 * full ingredient lists. The Arabic is a DRAFT that the owner must confirm before release (QA-Q2).
 * The UI reads these two constants instead of the extracted legacy strings for note code
 * `pregnancyRetinoidFree` and reason code `pregnancySafeChoice`.
 */
export const PREGNANCY_NOTE: LocalizedText = {
  en: 'Based on their listed key ingredients, the products in this routine avoid retinoids, bakuchiol, kojic acid, tranexamic acid, leave-on salicylic acid, peel shots and micro-needle (spicule) formulas, because you are pregnant, breastfeeding, trying to conceive or prefer not to say. A wash-off cleanser or clay mask may still contain salicylic acid. Please check any product with your doctor.',
  ar: 'بناءً على المكونات الرئيسية المذكورة للمنتجات، يتجنب هذا الروتين الريتينويدات والباكوتشيول وحمض الكوجيك وحمض الترانيكساميك وحمض الساليسيليك المتروك على البشرة ومنتجات التقشير المركّز (Peel Shot) ومنتجات الإبر الدقيقة (Spicule) لأنك حامل أو مرضعة أو تحاولين الحمل أو فضلت عدم الإجابة. قد يحتوي غسول الوجه أو قناع الطين على حمض الساليسيليك. يرجى استشارة طبيبك بشأن أي منتج.',
};

/** Reason shown on the evening treatment when the profile is not cleared for retinoids. */
export const PREGNANCY_SAFE_CHOICE_REASON: LocalizedText = {
  en: 'No retinoids, kojic acid or tranexamic acid among its listed key ingredients, chosen because you are pregnant, breastfeeding, trying to conceive or prefer not to say',
  ar: 'لا تتضمن مكوناته الرئيسية المذكورة الريتينويد أو حمض الكوجيك أو حمض الترانيكساميك، وقد اختير لأنك حامل أو مرضعة أو تحاولين الحمل أو فضلت عدم الإجابة',
};

/**
 * Persona strategy sentences that would contradict the profile. They are the live strategy with
 * the offending clause omitted (nothing new is claimed); the generated copy stays untouched.
 * - `pregnancy`: glowSeeker named tranexamic acid, youthGuardian a retinoid and clearPath a
 *   "pore-clearing" active (which can be salicylic acid), all excluded when the profile is not
 *   cleared for retinoids.
 * - `dry`: clearPath talks about oil-free care and balancing oil, which Dry skin (low oiliness) does not need.
 * The Arabic follows the English clause for clause and is a DRAFT for the owner to confirm.
 */
export const STRATEGY_OVERRIDES = {
  pregnancy: {
    glowSeeker: {
      en: 'Layer niacinamide and gentle brightening actives like vitamin C, and protect results with daily sunscreen.',
      ar: 'استخدم النياسيناميد ومكونات التفتيح اللطيفة مثل فيتامين سي، وحافظ على النتائج بواقي الشمس يوميًا.',
    },
    youthGuardian: {
      en: 'Support elasticity with peptides and antioxidants, and protect with daily sunscreen.',
      ar: 'ادعم المرونة بالببتيدات ومضادات الأكسدة، واحمِ بشرتك بواقي الشمس يوميًا.',
    },
    clearPath: {
      en: 'Use a calming active at night, with lightweight, oil-free hydration to keep skin balanced.',
      ar: 'استخدم مكونًا يهدئ البشرة ليلًا، مع ترطيب خفيف خالٍ من الزيوت للحفاظ على التوازن.',
    },
  },
  dry: {
    clearPath: {
      en: 'Use a pore-clearing or calming active at night, with lightweight hydration to keep skin balanced.',
      ar: 'استخدم مكونًا ينظف المسام أو يهدئ البشرة ليلًا، مع ترطيب خفيف للحفاظ على التوازن.',
    },
  },
  pregnancyAndDry: {
    clearPath: {
      en: 'Use a calming active at night, with lightweight hydration to keep skin balanced.',
      ar: 'استخدم مكونًا يهدئ البشرة ليلًا، مع ترطيب خفيف للحفاظ على التوازن.',
    },
  },
} as const satisfies Record<string, Partial<Record<PersonaKey, LocalizedText>>>;

/**
 * Ingredient families the routine keeps out of pregnancy / "prefer not to say" profiles (QA2).
 * A wash-off product can still carry one of them, but the results screen must not present it as
 * a benefit ("Contains salicylic acid to target breakouts"), so those reasons and key-active
 * chips are left out for such profiles.
 */
export const PREGNANCY_HIDDEN_ACTIVES: ReadonlySet<string> = new Set(['retinoid', 'bakuchiol', 'bha', 'kojic', 'txa']);
