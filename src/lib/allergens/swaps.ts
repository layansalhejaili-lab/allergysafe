import type { AllergenId, Localized } from "./data";

/**
 * Proposed substitutions. Every swap is shown as UNVERIFIED in the UI.
 * Swaps are generic (no brand names) on purpose: AllergySafe cannot verify a product.
 *
 * contains: allergens the swap itself contains. A swap is hidden when it contains
 *           one of the user's own allergies (e.g. peanut butter for a peanut-allergic user).
 * often:    allergens the swap frequently contains depending on the product. The swap is
 *           still shown, with an extra warning naming the user's matching allergy.
 */
export interface Swap {
  id: string;
  text: Localized;
  note: Localized;
  contains: AllergenId[];
  often: AllergenId[];
}

const s = (
  id: string,
  en: string,
  ar: string,
  noteEn: string,
  noteAr: string,
  contains: AllergenId[] = [],
  often: AllergenId[] = [],
): Swap => ({ id, text: { en, ar }, note: { en: noteEn, ar: noteAr }, contains, often });

export const SWAPS: Record<string, Swap> = Object.fromEntries(
  [
    // Dairy
    s("plant_block", "Dairy-free baking block or spread", "زبدة نباتية للخَبز أو سمن نباتي خالٍ من الألبان",
      "Use the same weight. Texture and browning may differ.", "استخدم الوزن نفسه. قد يختلف القوام ودرجة التحمير.", [], ["soy", "tree_nuts"]),
    s("neutral_oil", "Neutral vegetable oil", "زيت نباتي محايد النكهة",
      "Use about three-quarters of the butter weight. Works in cakes and muffins, not in pastry.", "استخدم نحو ثلاثة أرباع وزن الزبدة. يناسب الكعك والمافن ولا يناسب العجين المورّق.", [], ["soy"]),
    s("oat_milk", "Oat drink (unsweetened)", "حليب الشوفان غير المُحلّى",
      "Use the same amount.", "استخدم الكمية نفسها.", [], ["gluten"]),
    s("soy_milk", "Soy drink (unsweetened)", "حليب الصويا غير المُحلّى",
      "Use the same amount.", "استخدم الكمية نفسها.", ["soy"]),
    s("rice_milk", "Rice drink", "حليب الأرز",
      "Thinner than milk; sauces may need extra thickening.", "أخفّ قوامًا من الحليب؛ قد تحتاج الصلصات إلى تكثيف إضافي.", []),
    s("coconut_cream", "Coconut cream", "كريمة جوز الهند",
      "Adds coconut flavour. Chill before whipping.", "تضيف نكهة جوز الهند. بَرِّدها قبل خفقها.", []),
    s("oat_cream", "Oat-based cream alternative", "بديل كريمة مصنوع من الشوفان",
      "Does not whip like dairy cream.", "لا يُخفَق مثل الكريمة الحيوانية.", [], ["gluten"]),
    s("df_cheese", "Dairy-free cheese alternative", "بديل جبن خالٍ من الألبان",
      "Melts differently from dairy cheese.", "يذوب بطريقة مختلفة عن الجبن العادي.", [], ["soy", "tree_nuts"]),
    s("nutritional_yeast", "Nutritional yeast (for a cheesy flavour)", "خميرة غذائية (لنكهة تشبه الجبن)",
      "Gives flavour, not texture. Start with 1–2 tablespoons.", "تمنح النكهة لا القوام. ابدأ بملعقة أو ملعقتين كبيرتين.", []),
    s("coconut_yogurt", "Coconut yogurt alternative", "بديل زبادي من جوز الهند",
      "Use the same amount; slightly sweeter.", "استخدم الكمية نفسها؛ مذاقه أحلى قليلًا.", []),
    s("soy_yogurt", "Soy yogurt alternative", "بديل زبادي من الصويا",
      "Use the same amount.", "استخدم الكمية نفسها.", ["soy"]),
    // Eggs
    s("flax_egg", "Flax “egg” (1 tbsp ground flaxseed + 3 tbsp water per egg)", "«بيضة» بذور الكتان (ملعقة كبيرة كتان مطحون + ٣ ملاعق كبيرة ماء لكل بيضة)",
      "Rest 5 minutes before using. Best in muffins and cookies; it will not whip.", "اتركها ٥ دقائق قبل الاستخدام. تناسب المافن والكوكيز، ولا يمكن خفقها.", []),
    s("aquafaba", "Aquafaba (3 tbsp chickpea water per egg)", "ماء الحمّص (٣ ملاعق كبيرة لكل بيضة)",
      "Can be whipped like egg whites; results vary.", "يمكن خفقه مثل بياض البيض؛ تتفاوت النتائج.", []),
    s("applesauce", "Unsweetened apple purée (¼ cup per egg)", "هريس تفاح غير مُحلّى (ربع كوب لكل بيضة)",
      "Adds moisture and sweetness; cakes may be denser.", "يضيف رطوبة وحلاوة؛ وقد يصبح الكعك أثقل.", []),
    s("eggfree_mayo", "Egg-free mayonnaise", "مايونيز خالٍ من البيض",
      "Use the same amount.", "استخدم الكمية نفسها.", [], ["soy", "mustard"]),
    // Gluten
    s("gf_flour", "Certified gluten-free flour blend", "خليط دقيق خالٍ من الغلوتين ومُعتمَد",
      "Use the same weight. Bakes may need ½ tsp xanthan gum per 150 g and turn out more crumbly.", "استخدم الوزن نفسه. قد يحتاج الخَبز إلى نصف ملعقة صغيرة من صمغ الزانثان لكل ١٥٠ غ، وقد يكون أكثر تفتّتًا.", []),
    s("gf_breadcrumbs", "Gluten-free breadcrumbs", "فتات خبز خالٍ من الغلوتين",
      "Use the same amount.", "استخدم الكمية نفسها.", []),
    s("gf_pasta", "Gluten-free pasta (rice or corn)", "معكرونة خالية من الغلوتين (أرز أو ذرة)",
      "Cooking time differs; follow the packet.", "يختلف وقت الطهي؛ اتبع تعليمات العبوة.", []),
    s("gf_bread", "Gluten-free bread or wraps", "خبز أو رقائق خالية من الغلوتين",
      "Texture differs; toasting helps.", "يختلف القوام؛ والتحميص يساعد.", [], ["eggs"]),
    s("quinoa", "Quinoa or rice", "الكينوا أو الأرز",
      "Cook separately; adjust liquid and time.", "اطهِها على حدة واضبط كمية السائل والوقت.", []),
    s("gf_tamari", "Tamari labelled gluten-free", "صلصة تماري مكتوب عليها خالية من الغلوتين",
      "Use the same amount. Still contains soy.", "استخدم الكمية نفسها. ما زالت تحتوي على الصويا.", ["soy"]),
    s("coconut_aminos", "Coconut aminos", "أمينو جوز الهند",
      "Sweeter and less salty; add salt to taste.", "أحلى وأقل ملوحة؛ أضف الملح حسب الرغبة.", []),
    s("gf_oats", "Oats labelled gluten-free", "شوفان مكتوب عليه خالٍ من الغلوتين",
      "Some people with coeliac disease also react to oats.", "بعض المصابين بالداء البطني يتحسّسون أيضًا من الشوفان.", []),
    // Nuts and seeds
    s("sunflower_seeds", "Toasted sunflower or pumpkin seeds", "بذور دوّار الشمس أو اليقطين المحمّصة",
      "Similar crunch; different flavour.", "قرمشة مشابهة بنكهة مختلفة.", [], ["sesame"]),
    s("seed_butter", "Sunflower seed butter", "زبدة بذور دوّار الشمس",
      "Can turn green in baking with baking soda; this is harmless.", "قد يتحوّل لونها إلى الأخضر عند الخَبز مع بيكربونات الصوديوم، وهذا غير ضار.", []),
    s("cocoa_seed_spread", "Sunflower seed butter mixed with cocoa", "زبدة بذور دوّار الشمس ممزوجة بالكاكاو",
      "Mix 3 parts seed butter with 1 part cocoa and a little sugar.", "اخلط ٣ أجزاء من زبدة البذور مع جزء من الكاكاو وقليل من السكر.", []),
    s("nutfree_choc_spread", "Chocolate spread labelled nut-free", "شوكولاتة قابلة للدهن مكتوب عليها خالية من المكسّرات",
      "Read the full label for your other allergies.", "اقرأ الملصق كاملًا للتحقق من حساسياتك الأخرى.", [], ["dairy", "soy"]),
    s("peanut_butter", "Peanut butter", "زبدة الفول السوداني",
      "Only for people who can eat peanuts.", "فقط لمن لا يعاني من حساسية الفول السوداني.", ["peanut"]),
    s("tahini", "Tahini", "الطحينة",
      "Stronger, slightly bitter flavour.", "نكهة أقوى ومُرّة قليلًا.", ["sesame"]),
    s("toasted_oats", "Toasted oats", "شوفان محمّص",
      "Gives crunch instead of nuts.", "يعطي قرمشة بدلًا من المكسّرات.", [], ["gluten"]),
    // Other
    s("df_pesto", "Basil pesto made without cheese or nuts", "بيستو الريحان من دون جبن أو مكسّرات",
      "Blend basil, olive oil, garlic and lemon; add seeds for body.", "اخلط الريحان وزيت الزيتون والثوم والليمون، وأضف بذورًا لقوام أكثف.", []),
    s("seaweed_salt", "A little salt with lime juice and seaweed flakes", "قليل من الملح مع عصير الليمون ورقائق الأعشاب البحرية",
      "Gives savoury depth; flavour differs from fish sauce.", "يعطي نكهة غنية، لكنها تختلف عن صلصة السمك.", []),
    s("white_grape_juice", "White grape juice with a splash of vinegar", "عصير عنب أبيض مع قليل من الخل",
      "Use the same amount; less acidic and sweeter.", "استخدم الكمية نفسها؛ أقل حموضة وأحلى.", [], ["sulphites"]),
    s("homemade_stock", "Stock made from scratch with your own ingredients", "مرق تُحضّره بنفسك من مكوّنات تعرفها",
      "Lets you control every ingredient.", "يتيح لك التحكم في كل المكوّنات.", []),
  ].map((x) => [x.id, x]),
);

/** Trigger key (from data.ts rules) → candidate swaps, in default order. */
export const SWAPS_BY_TRIGGER: Record<string, string[]> = {
  butter: ["plant_block", "neutral_oil"],
  milk: ["oat_milk", "soy_milk", "rice_milk"],
  cream: ["coconut_cream", "oat_cream"],
  cheese: ["df_cheese", "nutritional_yeast"],
  yogurt: ["coconut_yogurt", "soy_yogurt"],
  egg: ["flax_egg", "aquafaba", "applesauce"],
  mayo: ["eggfree_mayo"],
  flour: ["gf_flour"],
  wheat: ["gf_flour", "quinoa"],
  couscous: ["quinoa"],
  breadcrumbs: ["gf_breadcrumbs"],
  bread: ["gf_bread"],
  pasta: ["gf_pasta"],
  soy_sauce: ["gf_tamari", "coconut_aminos"],
  hazelnut: ["sunflower_seeds", "toasted_oats"],
  hazelnut_spread: ["cocoa_seed_spread", "nutfree_choc_spread", "peanut_butter"],
  tree_nut: ["sunflower_seeds", "toasted_oats"],
  nut_paste: ["seed_butter"],
  peanut: ["sunflower_seeds"],
  peanut_butter: ["seed_butter", "tahini"],
  soy: [],
  sesame: ["seed_butter"],
  pesto: ["df_pesto"],
  fish: [],
  shellfish: [],
  molluscs: [],
  sulphites: ["white_grape_juice"],
  celery_check: ["homemade_stock"],
};
