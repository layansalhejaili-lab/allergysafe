/**
 * Transparent, rule-based allergen dictionary (Adaptive AI layer, part 1).
 *
 * This is NOT a trained model. Each rule is a list of words that, when found in an
 * ingredient line, flag that line for an allergen. "likely" means the word normally
 * names a food containing the allergen; "check" means it often does, depending on the
 * product or brand, so the user must read the label.
 *
 * The lists are deliberately cautious and incomplete. They can miss ingredients and
 * they can over-flag. The UI always says so.
 */

export type Localized = { en: string; ar: string };

export type AllergenId =
  | "gluten"
  | "hazelnut"
  | "dairy"
  | "eggs"
  | "peanut"
  | "tree_nuts"
  | "soy"
  | "sesame"
  | "fish"
  | "shellfish"
  | "molluscs"
  | "mustard"
  | "celery"
  | "lupin"
  | "sulphites";

export type Level = "likely" | "check";

export interface Rule {
  /** Trigger key; used to look up substitutions. Shared keys mean shared swaps. */
  key: string;
  level: Level;
  terms: string[];
  /** Optional reason shown for "check" rules. */
  why?: Localized;
}

export interface AllergenDef {
  id: AllergenId;
  name: Localized;
  /** Words people type in the "Other" field that mean this allergen. */
  aliases: string[];
  /** Phrases removed from a line before matching (e.g. "peanut butter" is not dairy). */
  except: string[];
  /** Phrases that mean the recipe says the item is free from this allergen. */
  freeFrom: string[];
  rules: Rule[];
}

/** The four checkboxes shown on A1/A3, in this order (from M2 S1 and SPEC A1). */
export const PRIMARY_ALLERGENS: AllergenId[] = ["gluten", "hazelnut", "dairy", "eggs"];

const BRAND_VARIES: Localized = {
  en: "Ingredients vary by product and brand.",
  ar: "تختلف المكوّنات حسب المنتج والعلامة التجارية.",
};
const CROSS_CONTACT: Localized = {
  en: "Often made where cross-contact can happen.",
  ar: "غالبًا ما يُصنَع في منشآت قد يحدث فيها تلامس مع مسبّبات الحساسية.",
};
const MAY_CONTAIN_NUTS: Localized = {
  en: "Often carries a 'may contain nuts' warning.",
  ar: "غالبًا ما يحمل تحذير «قد يحتوي على مكسّرات».",
};

export const ALLERGENS: AllergenDef[] = [
  {
    id: "gluten",
    name: { en: "Gluten", ar: "الغلوتين" },
    aliases: ["gluten", "wheat", "coeliac", "celiac", "barley", "rye", "غلوتين", "الغلوتين", "قمح", "القمح"],
    except: [
      "gluten-free flour", "gluten free flour", "almond flour", "coconut flour", "rice flour",
      "chickpea flour", "gram flour", "buckwheat flour", "corn flour", "cornflour", "potato flour",
      "tapioca flour", "oat flour", "cassava flour", "sorghum flour", "teff flour", "millet flour",
      "rice noodles", "rice noodle", "rice paper", "corn tortilla", "buckwheat", "دقيق الذرة", "نشا الذرة", "دقيق الأرز", "طحين الأرز", "دقيق اللوز", "دقيق جوز الهند", "دقيق الحمص", "دقيق خالي من الغلوتين", "طحين خالي من الغلوتين", "دقيق الشوفان", "نودلز الأرز"],
    freeFrom: ["gluten-free", "gluten free", "خالي من الغلوتين", "خالية من الغلوتين", "خالي من الجلوتين"],
    rules: [
      { key: "flour", level: "likely", terms: ["flour", "self-raising flour", "self raising flour", "all-purpose flour", "plain flour", "bread flour", "cake flour", "wholemeal flour", "whole wheat flour", "دقيق", "طحين", "دقيق متعدد الاستعمالات", "دقيق أبيض", "طحين أبيض", "دقيق القمح", "طحين القمح", "دقيق ذاتي التخمير"] },
      { key: "wheat", level: "likely", terms: ["wheat", "spelt", "semolina", "durum", "farro", "freekeh", "seitan", "kamut", "einkorn", "قمح", "سميد", "سميدة", "فريكة", "جريش"] },
      { key: "barley_rye", level: "likely", terms: ["barley", "rye", "malt", "malted", "malt vinegar", "beer", "ale", "stout", "شعير", "شيلم", "شعير منبت"] },
      { key: "couscous", level: "likely", terms: ["couscous", "bulgur", "bulgar", "burghul", "freekeh", "كسكس", "كسكسي", "برغل"] },
      { key: "breadcrumbs", level: "likely", terms: ["breadcrumbs", "breadcrumb", "panko", "بقسماط", "فتات الخبز", "بانكو"] },
      { key: "bread", level: "likely", terms: ["bread", "brioche", "baguette", "pitta", "pita", "naan", "tortilla", "wrap", "bun", "buns", "croissant", "crackers", "biscuit", "biscuits", "cookies", "digestive", "graham cracker", "sponge fingers", "ladyfingers", "puff pastry", "shortcrust pastry", "filo", "phyllo", "pastry", "pizza dough", "croutons", "خبز", "خبز عربي", "صمون", "توست", "كرواسون", "بسكويت", "عجينة", "عجين", "رقائق العجين", "عجينة الفيلو", "جلاش", "كنافة", "شعيرية الكنافة", "بف باستري", "كعك"] },
      { key: "pasta", level: "likely", terms: ["pasta", "spaghetti", "linguine", "penne", "fusilli", "macaroni", "lasagne", "lasagna", "tagliatelle", "fettuccine", "orzo", "noodles", "noodle", "udon", "ramen", "gnocchi", "معكرونة", "مكرونة", "مقرونة", "باستا", "اسباجيتي", "سباغيتي", "لازانيا", "شعيرية", "نودلز", "مفتول"] },
      { key: "soy_sauce", level: "check", terms: ["soy sauce", "soya sauce", "teriyaki", "hoisin", "صلصة الصويا", "صوص الصويا", "صويا صوص"], why: { en: "Most soy sauce is brewed with wheat.", ar: "تُخمَّر معظم صلصات الصويا مع القمح." } },
      { key: "oats", level: "check", terms: ["oats", "oat", "oatmeal", "porridge oats", "rolled oats", "granola", "شوفان", "شوفان ملفوف", "جرانولا"], why: CROSS_CONTACT },
      { key: "stock", level: "check", terms: ["stock cube", "bouillon", "gravy", "stock powder", "baking powder", "cake mix", "sprinkles", "مكعب مرق", "مكعبات مرق", "مرق بودرة", "بيكنج باودر", "بيكنغ باودر", "بايكنج باودر", "باكنج باودر", "بيكينج باودر", "بيكينغ باودر", "مسحوق الخبز", "خميرة كيميائية"], why: BRAND_VARIES },
    ],
  },
  {
    id: "hazelnut",
    name: { en: "Hazelnut", ar: "البندق" },
    aliases: ["hazelnut", "hazelnuts", "filbert", "بندق", "البندق"],
    except: [],
    freeFrom: ["nut-free", "nut free", "hazelnut-free", "خالي من المكسرات", "خالي من البندق"],
    rules: [
      { key: "hazelnut", level: "likely", terms: ["hazelnut", "hazelnuts", "filbert", "filberts", "cobnut", "بندق", "البندق"] },
      { key: "hazelnut_spread", level: "likely", terms: ["nutella", "gianduja", "gianduia", "hazelnut spread", "chocolate hazelnut spread", "praline", "frangelico", "ferrero rocher", "hazelnut oil", "hazelnut liqueur", "نوتيلا", "نوتلا", "شوكولاتة بالبندق", "شوكولاتة البندق", "برالين", "زبدة البندق"] },
      { key: "chocolate_spread", level: "check", terms: ["chocolate spread", "nougat", "mixed nuts", "nut mix", "dukkah", "dukka", "شوكولاتة قابلة للدهن", "نوجا", "مكسرات مشكلة", "دقة"], why: BRAND_VARIES },
      { key: "chocolate", level: "check", terms: ["chocolate", "chocolate chips", "cocoa nibs", "chocolate bar", "truffles", "شوكولاتة", "شوكولاته", "شكولاتة", "شيكولاتة", "رقائق الشوكولاتة", "قطع الشوكولاتة", "حبيبات الشوكولاتة"], why: MAY_CONTAIN_NUTS },
    ],
  },
  {
    id: "dairy",
    name: { en: "Dairy", ar: "الألبان" },
    aliases: ["dairy", "milk", "lactose", "casein", "whey", "cow's milk", "حليب", "الحليب", "ألبان", "الألبان", "لبن"],
    except: [
      "peanut butter", "almond butter", "cashew butter", "nut butter", "seed butter", "sunflower butter",
      "sunflower seed butter", "cocoa butter", "shea butter", "apple butter", "butternut", "butter bean",
      "butter beans", "butterhead", "coconut milk", "coconut cream", "coconut yoghurt", "coconut yogurt",
      "almond milk", "oat milk", "soy milk", "soya milk", "rice milk", "cashew milk", "hemp milk",
      "milk chocolate free", "cream of tartar", "creamed coconut", "ice cream scoop", "cream of mushroom soup substitute", "حليب جوز الهند", "حليب اللوز", "حليب الشوفان", "حليب الصويا", "حليب الأرز", "لبن جوز الهند", "كريمة جوز الهند", "زبدة الفول السوداني", "زبدة فول سوداني", "زبدة الكاكاو", "زبدة اللوز", "زبدة الكاجو", "زبدة البندق"],
    freeFrom: ["dairy-free", "dairy free", "non-dairy", "vegan", "plant-based", "plant based", "خالي من الألبان", "خالية من الألبان", "خالي من الحليب", "نباتي", "نباتية"],
    rules: [
      { key: "butter", level: "likely", terms: ["butter", "unsalted butter", "salted butter", "ghee", "buttermilk", "brown butter", "زبدة", "زبده", "سمن بلدي", "سمن حيواني", "زبدة غير مملحة", "زبدة مملحة"] },
      { key: "milk", level: "likely", terms: ["milk", "whole milk", "semi-skimmed milk", "skimmed milk", "evaporated milk", "condensed milk", "milk powder", "dried milk", "lactose", "whey", "casein", "caseinate", "حليب", "لبن", "حليب كامل الدسم", "حليب مكثف", "حليب مبخر", "حليب بودرة", "حليب مجفف", "مصل اللبن", "لاكتوز", "كازين"] },
      { key: "cream", level: "likely", terms: ["cream", "double cream", "single cream", "heavy cream", "whipping cream", "sour cream", "soured cream", "creme fraiche", "clotted cream", "half-and-half", "half and half", "كريمة", "قشطة", "قشدة", "كريمة طبخ", "كريمة خفق", "كريمة الخفق", "كريمة حامضة", "كريمة حامضه"] },
      { key: "cheese", level: "likely", terms: ["cheese", "parmesan", "parmigiano", "pecorino", "mozzarella", "cheddar", "feta", "halloumi", "ricotta", "mascarpone", "gruyere", "brie", "camembert", "paneer", "cream cheese", "goat cheese", "goats cheese", "labneh", "quark", "cottage cheese", "burrata", "gouda", "emmental", "stilton", "manchego", "jibneh", "akkawi", "جبن", "جبنة", "جبنه", "بارميزان", "موزاريلا", "موتزاريلا", "موزريلا", "شيدر", "فيتا", "حلوم", "حلومي", "ريكوتا", "ماسكاربوني", "لبنة", "جبنة كريمية", "جبنة كريمي", "قريش", "عكاوي", "نابلسية", "جبنة بيضاء", "جبنة سائلة"] },
      { key: "yogurt", level: "likely", terms: ["yogurt", "yoghurt", "greek yogurt", "greek yoghurt", "kefir", "laban", "custard", "ice cream", "dulce de leche", "زبادي", "لبن زبادي", "روب", "كفير", "كاسترد", "مهلبية", "آيس كريم", "ايس كريم", "بوظة", "دولسي دي ليتشي"] },
      { key: "chocolate", level: "check", terms: ["chocolate", "chocolate chips", "white chocolate", "milk chocolate", "caramel", "toffee", "fudge", "nutella", "chocolate spread", "hazelnut spread", "praline", "nougat", "gianduja", "شوكولاتة", "شوكولاته", "شكولاتة", "شيكولاتة", "شوكولاتة بالحليب", "شوكولاتة بيضاء", "كراميل", "توفي", "نوتيلا", "نوتلا", "برالين"], why: { en: "Chocolate and chocolate spreads often contain milk.", ar: "غالبًا ما تحتوي الشوكولاتة والشوكولاتة القابلة للدهن على الحليب." } },
      { key: "margarine", level: "check", terms: ["margarine", "baking spread", "spread", "سمن نباتي", "سمن", "مارجرين", "مرجرين"], why: { en: "Some spreads contain buttermilk or whey.", ar: "بعض أنواع السمن النباتي تحتوي على مصل اللبن أو اللبن الرائب." } },
      { key: "pesto", level: "check", terms: ["pesto", "بيستو"], why: { en: "Pesto usually contains cheese.", ar: "يحتوي البيستو عادةً على الجبن." } },
      { key: "stock", level: "check", terms: ["stock cube", "bouillon", "gravy", "cake mix", "pancake mix", "brioche", "naan", "مكعب مرق", "مكعبات مرق"], why: BRAND_VARIES },
    ],
  },
  {
    id: "eggs",
    name: { en: "Eggs", ar: "البيض" },
    aliases: ["egg", "eggs", "بيض", "البيض"],
    except: ["eggplant", "eggplants", "egg-free", "egg free", "egg replacer", "flax egg", "flax eggs", "chia egg", "chia eggs", "nutmeg", "بدون بيض", "خالي من البيض"],
    freeFrom: ["egg-free", "egg free", "vegan", "eggless", "بدون بيض", "خالي من البيض", "نباتي"],
    rules: [
      { key: "egg", level: "likely", terms: ["egg", "eggs", "egg yolk", "egg yolks", "egg white", "egg whites", "yolk", "yolks", "whole egg", "beaten egg", "albumen", "meringue", "eggnog", "بيض", "بيضة", "بيضه", "بيضات", "صفار", "صفار البيض", "صفار بيض", "بياض البيض", "بياض بيض", "ميرنغ", "مارينج"] },
      { key: "mayo", level: "likely", terms: ["mayonnaise", "mayo", "aioli", "hollandaise", "bearnaise", "tartare sauce", "مايونيز", "مايونيزي", "صلصة الثوم بالبيض"] },
      { key: "egg_pasta", level: "check", terms: ["fresh pasta", "egg noodles", "lasagne sheets", "brioche", "marshmallow", "marshmallows", "custard powder", "pancake mix", "cake mix", "macarons", "معكرونة بالبيض", "نودلز بالبيض", "مارشميلو", "بودرة الكاسترد"], why: BRAND_VARIES },
    ],
  },
  {
    id: "peanut",
    name: { en: "Peanut", ar: "الفول السوداني" },
    aliases: ["peanut", "peanuts", "groundnut", "groundnuts", "arachis", "فول سوداني", "الفول السوداني"],
    except: [],
    freeFrom: ["peanut-free", "peanut free", "nut-free", "nut free", "خالي من الفول السوداني", "خالي من المكسرات"],
    rules: [
      { key: "peanut", level: "likely", terms: ["peanut", "peanuts", "groundnut", "groundnuts", "monkey nuts", "arachis oil", "peanut oil", "satay", "فول سوداني", "الفول السوداني", "فستق سوداني", "زيت الفول السوداني"] },
      { key: "peanut_butter", level: "likely", terms: ["peanut butter", "peanut sauce", "زبدة الفول السوداني", "زبدة فول سوداني", "صلصة الفول السوداني"] },
      { key: "chocolate", level: "check", terms: ["chocolate", "chocolate chips", "nougat", "mixed nuts", "nut butter", "praline", "granola", "شوكولاتة", "شوكولاته", "شكولاتة", "نوجا", "مكسرات مشكلة", "جرانولا"], why: MAY_CONTAIN_NUTS },
      { key: "curry_paste", level: "check", terms: ["curry paste", "pad thai sauce", "massaman"], why: BRAND_VARIES },
    ],
  },
  {
    id: "tree_nuts",
    name: { en: "Tree nuts", ar: "المكسّرات الشجرية" },
    aliases: ["tree nut", "tree nuts", "nuts", "nut", "almond", "almonds", "walnut", "walnuts", "cashew", "cashews", "pistachio", "pistachios", "pecan", "pecans", "مكسرات", "المكسرات", "لوز", "اللوز", "جوز", "كاجو", "فستق"],
    except: ["nutmeg", "butternut", "coconut", "doughnut", "donut", "water chestnut", "water chestnuts", "nut-free", "nut free", "جوز الهند", "جوزة الطيب", "جوز الطيب", "فستق سوداني", "الفستق السوداني", "فول سوداني"],
    freeFrom: ["nut-free", "nut free", "خالي من المكسرات"],
    rules: [
      { key: "tree_nut", level: "likely", terms: ["almond", "almonds", "ground almonds", "flaked almonds", "walnut", "walnuts", "cashew", "cashews", "pecan", "pecans", "pistachio", "pistachios", "macadamia", "macadamias", "brazil nut", "brazil nuts", "pine nut", "pine nuts", "pine kernels", "chestnut", "chestnuts", "hazelnut", "hazelnuts", "nuts", "mixed nuts", "لوز", "جوز", "عين الجمل", "كاجو", "فستق", "فستق حلبي", "بيكان", "صنوبر", "بندق", "مكسرات", "جوز البرازيل", "مكاديميا", "كستناء", "لوز مطحون", "شرائح اللوز"] },
      { key: "nut_paste", level: "likely", terms: ["marzipan", "frangipane", "almond extract", "almond flour", "almond milk", "almond butter", "cashew butter", "nut butter", "praline", "nutella", "gianduja", "amaretto", "amaretti", "baklava", "مرزبان", "مارزيبان", "دقيق اللوز", "حليب اللوز", "زبدة اللوز", "زبدة الكاجو", "برالين", "نوتيلا", "بقلاوة"] },
      { key: "pesto", level: "check", terms: ["pesto", "بيستو"], why: { en: "Pesto usually contains pine nuts or other nuts.", ar: "يحتوي البيستو عادةً على الصنوبر أو مكسّرات أخرى." } },
      { key: "chocolate", level: "check", terms: ["chocolate", "chocolate chips", "nougat", "granola", "muesli", "dukkah", "شوكولاتة", "شوكولاته", "شكولاتة", "نوجا", "جرانولا", "دقة"], why: MAY_CONTAIN_NUTS },
    ],
  },
  {
    id: "soy",
    name: { en: "Soy", ar: "الصويا" },
    aliases: ["soy", "soya", "soybean", "soybeans", "صويا", "الصويا"],
    except: [],
    freeFrom: ["soy-free", "soy free"],
    rules: [
      { key: "soy", level: "likely", terms: ["soy", "soya", "soybean", "soybeans", "tofu", "tempeh", "edamame", "miso", "natto", "soy milk", "soya milk", "textured vegetable protein", "صويا", "فول الصويا", "توفو", "إدامامي", "ادامامي", "ميسو", "حليب الصويا"] },
      { key: "soy_sauce", level: "likely", terms: ["soy sauce", "soya sauce", "tamari", "teriyaki", "shoyu", "صلصة الصويا", "صوص الصويا", "تماري"] },
      { key: "soy_check", level: "check", terms: ["lecithin", "vegetable oil", "margarine", "chocolate", "hoisin", "stock cube", "bouillon", "ليسيثين", "زيت نباتي", "سمن نباتي", "مكعب مرق"], why: BRAND_VARIES },
    ],
  },
  {
    id: "sesame",
    name: { en: "Sesame", ar: "السمسم" },
    aliases: ["sesame", "tahini", "سمسم", "السمسم", "طحينة"],
    except: [],
    freeFrom: ["sesame-free", "sesame free"],
    rules: [
      { key: "sesame", level: "likely", terms: ["sesame", "sesame seeds", "sesame oil", "tahini", "tahina", "halva", "halwa", "hummus", "houmous", "gomasio", "سمسم", "طحينة", "طحينه", "طحينية", "حلاوة طحينية", "حلاوة", "حمص بالطحينة", "زيت السمسم", "بذور السمسم"] },
      { key: "sesame_check", level: "check", terms: ["za'atar", "zaatar", "dukkah", "burger buns", "bagel", "bagels", "furikake", "زعتر", "دقة", "كعك بالسمسم", "خبز البرجر"], why: BRAND_VARIES },
    ],
  },
  {
    id: "fish",
    name: { en: "Fish", ar: "السمك" },
    aliases: ["fish", "سمك", "السمك"],
    except: ["fish sauce substitute"],
    freeFrom: [],
    rules: [
      { key: "fish", level: "likely", terms: ["fish", "salmon", "tuna", "cod", "haddock", "anchovy", "anchovies", "sardine", "sardines", "mackerel", "trout", "sea bass", "tilapia", "halibut", "pollock", "hake", "fish sauce", "fish stock", "bonito", "dashi", "سمك", "أسماك", "سلمون", "تونة", "تونا", "أنشوفة", "انشوجة", "سردين", "هامور", "بلطي", "فيليه سمك", "صلصة السمك", "مرق السمك"] },
      { key: "fish_check", level: "check", terms: ["worcestershire sauce", "worcestershire", "caesar dressing", "caesar", "صلصة ورشستر", "صوص الورشستر"], why: { en: "Often contains anchovies.", ar: "غالبًا ما يحتوي على الأنشوفة." } },
    ],
  },
  {
    id: "shellfish",
    name: { en: "Shellfish (crustaceans)", ar: "القشريات" },
    aliases: ["shellfish", "crustacean", "crustaceans", "shrimp", "prawn", "prawns", "crab", "lobster", "قشريات", "روبيان", "جمبري"],
    except: [],
    freeFrom: [],
    rules: [
      { key: "shellfish", level: "likely", terms: ["shrimp", "shrimps", "prawn", "prawns", "crab", "lobster", "crayfish", "langoustine", "langoustines", "scampi", "krill", "shrimp paste", "روبيان", "جمبري", "قريدس", "ربيان", "سلطعون", "كابوريا", "استاكوزا", "كركند", "لانجوستين"] },
      { key: "shellfish_check", level: "check", terms: ["seafood", "fish sauce", "seafood stock", "مأكولات بحرية", "ثمار البحر"], why: BRAND_VARIES },
    ],
  },
  {
    id: "molluscs",
    name: { en: "Molluscs", ar: "الرخويات" },
    aliases: ["mollusc", "molluscs", "mollusk", "mollusks", "squid", "mussels", "clams", "oysters", "رخويات"],
    except: [],
    freeFrom: [],
    rules: [
      { key: "molluscs", level: "likely", terms: ["mussel", "mussels", "clam", "clams", "oyster", "oysters", "oyster sauce", "scallop", "scallops", "squid", "calamari", "octopus", "cuttlefish", "snail", "snails", "escargot", "محار", "بلح البحر", "كاليماري", "كالاماري", "حبار", "سبيدج", "أخطبوط", "اخطبوط", "سكالوب", "صلصة المحار"] },
    ],
  },
  {
    id: "mustard",
    name: { en: "Mustard", ar: "الخردل" },
    aliases: ["mustard", "خردل", "الخردل"],
    except: [],
    freeFrom: [],
    rules: [
      { key: "mustard", level: "likely", terms: ["mustard", "dijon", "mustard seeds", "mustard powder", "wholegrain mustard", "خردل", "مسطردة", "مستردة", "مسطرده"] },
      { key: "mustard_check", level: "check", terms: ["mayonnaise", "vinaigrette", "curry powder", "piccalilli"], why: BRAND_VARIES },
    ],
  },
  {
    id: "celery",
    name: { en: "Celery", ar: "الكرفس" },
    aliases: ["celery", "celeriac", "كرفس", "الكرفس"],
    except: [],
    freeFrom: [],
    rules: [
      { key: "celery", level: "likely", terms: ["celery", "celeriac", "celery salt", "celery seed", "celery seeds", "كرفس", "ملح الكرفس"] },
      { key: "celery_check", level: "check", terms: ["stock cube", "bouillon", "stock", "vegetable stock", "chicken stock", "soup mix", "مكعب مرق", "مرق", "مرقة"], why: BRAND_VARIES },
    ],
  },
  {
    id: "lupin",
    name: { en: "Lupin", ar: "الترمس" },
    aliases: ["lupin", "lupine", "lupini", "ترمس", "الترمس"],
    except: [],
    freeFrom: [],
    rules: [{ key: "lupin", level: "likely", terms: ["lupin", "lupine", "lupini", "lupin flour", "ترمس", "دقيق الترمس"] }],
  },
  {
    id: "sulphites",
    name: { en: "Sulphites", ar: "الكبريتيت" },
    aliases: ["sulphite", "sulphites", "sulfite", "sulfites", "sulphur dioxide", "كبريتيت"],
    except: [],
    freeFrom: [],
    rules: [
      { key: "sulphites", level: "likely", terms: ["wine", "red wine", "white wine", "sherry", "port", "vermouth", "wine vinegar", "نبيذ", "خل النبيذ"] },
      { key: "sulphites_check", level: "check", terms: ["dried apricots", "dried fruit", "raisins", "sultanas", "vinegar", "molasses", "مشمش مجفف", "زبيب", "فواكه مجففة", "دبس"], why: BRAND_VARIES },
    ],
  },
];

export const ALLERGEN_BY_ID: Record<AllergenId, AllergenDef> = Object.fromEntries(
  ALLERGENS.map((a) => [a.id, a]),
) as Record<AllergenId, AllergenDef>;

export const ALL_ALLERGEN_IDS = ALLERGENS.map((a) => a.id);

export function isAllergenId(value: string): value is AllergenId {
  return (ALL_ALLERGEN_IDS as string[]).includes(value);
}
