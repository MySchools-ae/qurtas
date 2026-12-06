import type { SouqCondition } from "@/lib/souq";

export const conditionIconKeys = [
  "special-serial",
  "polymer",
  "security-tape",
  "stamp",
  "governor-signature",
  "writing",
  "highlighter",
  "light-ink",
  "heavy-ink",
  "adhesive",
  "dirt",
  "burn",
  "rounded-corner",
  "folds",
  "center-fold",
  "serrated",
  "not-flat",
  "ruptured",
  "uncut",
  "pinhole",
  "stapler-holes",
  "puncture",
  "limited",
  "special-choice",
  "withdrawn",
  "rare",
  "replacement",
  "memorial",
  "certificate",
  "shipping-refund",
] as const;

export type ConditionIconKey = (typeof conditionIconKeys)[number];
export type ConditionCategory = "serial" | "material" | "marks" | "damage" | "special";

export type ConditionGuideInfo = {
  icon: ConditionIconKey;
  nameAr: string;
  nameEn: string;
  detailAr: string;
  detailEn: string;
  category: ConditionCategory;
};

export const conditionGuideInfo: ConditionGuideInfo[] = [
  {
    icon: "special-serial",
    nameAr: "رقم تسلسلي مميز أو متسلسل",
    nameEn: "A unique serial number or sequence",
    detailAr: "رقم تسلسلي مميز أو متسلسل، مثل 01111111111 أو 25599552، أو رقم تسلسلي صغير مثل 784.",
    detailEn: "A unique or sequential serial number, such as 01111111111 or 25599552, or a low serial number such as 784.",
    category: "serial",
  },
  {
    icon: "polymer",
    nameAr: "عملة بلاستيكية (بوليمير)",
    nameEn: "Polymer banknote",
    detailAr: "ورقة نقدية مصنوعة من مادة البوليمير.",
    detailEn: "A banknote made from polymer.",
    category: "material",
  },
  {
    icon: "security-tape",
    nameAr: "شريط أمني",
    nameEn: "Security tape",
    detailAr: "ورقة نقدية تحوي شريطاً أمنياً للحماية، غالباً باللون الفضي.",
    detailEn: "A banknote with a security thread or tape, usually silver in colour.",
    category: "material",
  },
  {
    icon: "stamp",
    nameAr: "ختم",
    nameEn: "Stamp (Seal)",
    detailAr: "ورقة نقدية أضيف إليها ختم لإخفاء المحتوى أو تعديله.",
    detailEn: "A banknote to which a stamp or seal has been added, sometimes to hide or modify content.",
    category: "marks",
  },
  {
    icon: "governor-signature",
    nameAr: "توقيع الحاكم",
    nameEn: "Signature of the Governor",
    detailAr: "ورقة نقدية تحمل توقيع شخصية مشهورة مثل رئيس الدولة أو حاكم المصرف.",
    detailEn: "A banknote signed by a prominent person, such as a president or governor.",
    category: "marks",
  },
  {
    icon: "writing",
    nameAr: "هناك أثر لكتابة",
    nameEn: "Trace of writing",
    detailAr: "توجد آثار كتابة يدوية واضحة على الورقة النقدية.",
    detailEn: "There are visible traces of handwriting on the banknote.",
    category: "marks",
  },
  {
    icon: "highlighter",
    nameAr: "قلم تمييز ملون",
    nameEn: "Highlighter marker",
    detailAr: "توجد آثار كتابة بقلم تمييز ملون فسفوري.",
    detailEn: "There are marks made with a coloured highlighter.",
    category: "marks",
  },
  {
    icon: "light-ink",
    nameAr: "هناك أثر خفيف للحبر",
    nameEn: "There is a mild impact of ink",
    detailAr: "توجد آثار بقع حبر صغيرة على الورقة النقدية.",
    detailEn: "There are small traces of ink on the banknote.",
    category: "marks",
  },
  {
    icon: "heavy-ink",
    nameAr: "هناك أثر واضح للحبر",
    nameEn: "Noticeable impact of ink",
    detailAr: "يوجد أثر واضح للحبر في منطقة كبيرة من الورقة النقدية.",
    detailEn: "There are visible ink marks covering a larger area of the banknote.",
    category: "marks",
  },
  {
    icon: "adhesive",
    nameAr: "هناك آثار مادة لاصقة",
    nameEn: "Traces of adhesive",
    detailAr: "يوجد أثر للغراء أو مادة لاصقة على الورقة النقدية.",
    detailEn: "There is a trace of glue or adhesive on the banknote.",
    category: "marks",
  },
  {
    icon: "dirt",
    nameAr: "هناك أثر لأوساخ",
    nameEn: "There is a trace of dirt",
    detailAr: "يمكن ملاحظة أثر للأوساخ على الورقة النقدية.",
    detailEn: "A noticeable trace of dirt can be seen on the banknote.",
    category: "damage",
  },
  {
    icon: "burn",
    nameAr: "هناك أثر للحرق",
    nameEn: "There is a trace of burn",
    detailAr: "تظهر على الورقة النقدية آثار حرق بسبب اللهب.",
    detailEn: "There are traces of flame or burn damage on the banknote.",
    category: "damage",
  },
  {
    icon: "rounded-corner",
    nameAr: "زاوية أو أكثر ليست حادة",
    nameEn: "One or more angles are not sharp",
    detailAr: "زوايا الورقة النقدية ليست قائمة بدرجة 90.",
    detailEn: "One or more corners of the banknote are not sharp 90-degree angles.",
    category: "damage",
  },
  {
    icon: "folds",
    nameAr: "هناك أثر لطيات",
    nameEn: "Trace of folds",
    detailAr: "توجد طيات واضحة على الورقة النقدية.",
    detailEn: "Clearly visible folds are present on the banknote.",
    category: "damage",
  },
  {
    icon: "center-fold",
    nameAr: "طية في المنتصف",
    nameEn: "Fold trace in the middle",
    detailAr: "هناك أثر لطية في المنتصف، وقد تكون أفقية أو عمودية.",
    detailEn: "There is a fold in the middle, which may be horizontal or vertical.",
    category: "damage",
  },
  {
    icon: "serrated",
    nameAr: "هوامش مسننة",
    nameEn: "Serrated margins",
    detailAr: "الهوامش غير مستقيمة وتحتوي على مسننات.",
    detailEn: "The margins are uneven or serrated rather than straight.",
    category: "damage",
  },
  {
    icon: "not-flat",
    nameAr: "غير مسطحة ومتعرجة",
    nameEn: "Not flat surface",
    detailAr: "لا تبدو العملة مسطحة، بل يبدو سطحها متعرجاً.",
    detailEn: "The banknote is not flat and has a rippled or uneven surface.",
    category: "damage",
  },
  {
    icon: "ruptured",
    nameAr: "ممزقة",
    nameEn: "Ruptured",
    detailAr: "العملة ممزقة وقد تفقد بعض أجزائها.",
    detailEn: "The banknote is torn and may be missing some parts.",
    category: "damage",
  },
  {
    icon: "uncut",
    nameAr: "غير مقطوعة",
    nameEn: "Un-Cut",
    detailAr: "أوراق نقدية غير مقطوعة وتبقى ضمن ورقة واحدة.",
    detailEn: "An uncut sheet containing multiple banknotes.",
    category: "special",
  },
  {
    icon: "pinhole",
    nameAr: "هناك أثر لدبوس",
    nameEn: "Trace of pin hole",
    detailAr: "تظهر على الورقة النقدية ثقوب صغيرة ناتجة عن تثبيتها بدبوس.",
    detailEn: "There are traces of a pin hole on the banknote.",
    category: "damage",
  },
  {
    icon: "stapler-holes",
    nameAr: "هناك أثر لثقوب (دباسة)",
    nameEn: "Trace of stapler holes",
    detailAr: "توجد آثار ثقوب ناتجة عن استخدام دباسة الأوراق.",
    detailEn: "There are holes caused by stapling the banknote.",
    category: "damage",
  },
  {
    icon: "puncture",
    nameAr: "هناك أثر لثقب واسع",
    nameEn: "Trace of puncture holes",
    detailAr: "توجد آثار ثقب واسع ناتج عن استخدام أداة لثقب الأوراق.",
    detailEn: "There are larger puncture holes made by a piercing tool.",
    category: "damage",
  },
  {
    icon: "limited",
    nameAr: "عرض حصري أو آخر نسخة متوفرة",
    nameEn: "Limited offer or last piece",
    detailAr: "عرض حصري أو آخر نسخة متوفرة من القطعة.",
    detailEn: "A limited offer or the last available piece.",
    category: "special",
  },
  {
    icon: "special-choice",
    nameAr: "خياراً مميزاً",
    nameEn: "Special choice",
    detailAr: "ننصح باقتناء هذه العملة لأنها خيار مميز.",
    detailEn: "We recommend this banknote as a special choice for a collection.",
    category: "special",
  },
  {
    icon: "withdrawn",
    nameAr: "توقف التداول / إصدار قديم",
    nameEn: "Stopped trading / old issue",
    detailAr: "ورقة نقدية لم تعد متداولة أو لا يمكن استخدامها في السوق.",
    detailEn: "A banknote that is no longer circulated or accepted in the market.",
    category: "material",
  },
  {
    icon: "rare",
    nameAr: "نادرة",
    nameEn: "Rare",
    detailAr: "ورقة نقدية نادرة وقد يصعب العثور عليها.",
    detailEn: "A rare banknote that can be difficult to find.",
    category: "special",
  },
  {
    icon: "replacement",
    nameAr: "إحلال",
    nameEn: "Replacement",
    detailAr: "ورقة نقدية صدرت لإحلال ورقة أخرى أثناء الطباعة.",
    detailEn: "A replacement banknote issued to replace another note during production.",
    category: "special",
  },
  {
    icon: "memorial",
    nameAr: "عملة ترفيهية أو تذكارية",
    nameEn: "Fun or memorial issue",
    detailAr: "عملة طبعت لغرض ترفيهي أو تذكاري.",
    detailEn: "A banknote issued for fun or commemorative purposes.",
    category: "material",
  },
  {
    icon: "certificate",
    nameAr: "مع شهادة تقييم",
    nameEn: "With certificate",
    detailAr: "ورقة نقدية مرفقة بشهادة تقييم.",
    detailEn: "A banknote accompanied by a grading certificate.",
    category: "special",
  },
  {
    icon: "shipping-refund",
    nameAr: "استرجع قيمة الشحن",
    nameEn: "Get back your shipping charge",
    detailAr: "استرجع قيمة الشحن حتى 50 درهماً كقسيمة شرائية.",
    detailEn: "Get back your shipping charge up to AED 50 as a purchase coupon.",
    category: "special",
  },
];

const legacyIcons: Record<string, ConditionIconKey> = {
  pin: "pinhole",
  pen: "writing",
  drop: "dirt",
  fold: "center-fold",
};

export function normalizeConditionIcon(icon: string): ConditionIconKey {
  const normalized = legacyIcons[icon] ?? icon;
  return conditionIconKeys.includes(normalized as ConditionIconKey)
    ? (normalized as ConditionIconKey)
    : "folds";
}

export type ConditionGuideEntry = ConditionGuideInfo & { id?: number };

export type ConditionTone = "gold" | "trust" | "technical" | "neutral";

export function conditionTone(icon: string): ConditionTone {
  const key = normalizeConditionIcon(icon);
  if (key === "certificate" || key === "shipping-refund") return "trust";
  if (["special-serial", "governor-signature", "limited", "special-choice", "rare", "memorial"].includes(key)) return "gold";
  if (["polymer", "security-tape", "uncut", "replacement", "withdrawn"].includes(key)) return "technical";
  return "neutral";
}

export function mergeConditionGuide(rows: SouqCondition[]): ConditionGuideEntry[] {
  return conditionGuideInfo.map((info) => {
    const row = rows.find((condition) => normalizeConditionIcon(condition.icon) === info.icon);
    if (!row) return info;
    return {
      id: row.id,
      icon: info.icon,
      category: info.category,
      nameAr: row.name_ar,
      nameEn: row.name_en,
      detailAr: row.detail_desc_ar,
      detailEn: row.detail_desc_en,
    };
  });
}

function normalizeSearch(value: string) {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ");
}

export function filterConditionGuide(
  entries: ConditionGuideEntry[],
  query: string,
  category: ConditionCategory | "all",
) {
  const needle = normalizeSearch(query);
  return entries.filter(
    (entry) =>
      (category === "all" || entry.category === category) &&
      (!needle ||
        normalizeSearch(`${entry.nameAr} ${entry.nameEn} ${entry.detailAr} ${entry.detailEn}`).includes(needle)),
  );
}

export type SerialPattern = {
  id: string;
  nameAr: string;
  nameEn: string;
  formula: string;
  examples: string[];
  detailAr: string;
  detailEn: string;
};

export const serialPatterns: SerialPattern[] = [
  { id: "super-radar", nameAr: "الرادار الفائق", nameEn: "Super Radar", formula: "ABC/DEFCBA", examples: ["425/111524", "167/565761"], detailAr: "يمكن قراءة الرقم من الجانبين مع وجود بادئة.", detailEn: "The number can be read from both sides with a prefix." },
  { id: "palindrome", nameAr: "رقم الرادار", nameEn: "Palindrome Radar", formula: "ABCCBA", examples: ["645546", "253352"], detailAr: "يمكن قراءة الرقم بالطريقة نفسها من الجانبين.", detailEn: "The number reads the same from both sides." },
  { id: "solid", nameAr: "الرقم المصمت", nameEn: "Solid Number", formula: "AAAAAA", examples: ["111111", "777777", "555555"], detailAr: "جميع خانات الرقم التسلسلي متطابقة.", detailEn: "Every digit in the serial number is identical." },
  { id: "number-one", nameAr: "الرقم واحد", nameEn: "Number One", formula: "000001", examples: ["0001", "000001", "000000001"], detailAr: "رقم تسلسلي يمثل الرقم واحد مع أصفار بادئة.", detailEn: "A serial representing number one with leading zeroes." },
  { id: "progressive", nameAr: "الرقم التصاعدي", nameEn: "Progressive Number", formula: "00000AA", examples: ["000000007", "000000077", "000000777"], detailAr: "تتزايد قيمة الرقم مع أصفار بادئة متشابهة.", detailEn: "A rising value with a run of leading zeroes." },
  { id: "low", nameAr: "الرقم المنخفض", nameEn: "Low Number", formula: "000ABC", examples: ["000001", "000032", "000007"], detailAr: "رقم تسلسلي منخفض يتقدمه عدد من الأصفار.", detailEn: "A low serial number preceded by zeroes." },
  { id: "binary", nameAr: "الرقم الثنائي", nameEn: "Binary Number", formula: "11010", examples: ["11010", "101011"], detailAr: "يتكون الرقم من رقمين مختلفين فقط، مثل 0 و1.", detailEn: "The serial uses only two different digits, such as 0 and 1." },
  { id: "doubles", nameAr: "الرقم المزدوج", nameEn: "Doubles Number", formula: "AABBCC", examples: ["448822", "774499"], detailAr: "ثلاثة أزواج متتالية من الأرقام المتطابقة.", detailEn: "Three consecutive pairs of identical digits." },
  { id: "repeater", nameAr: "الرقم المكرر", nameEn: "Repeater Number", formula: "ABCABC", examples: ["252525", "354354", "58905890"], detailAr: "تتكرر مجموعة الأرقام نفسها بالتسلسل.", detailEn: "The same group of digits repeats in sequence." },
  { id: "bookend", nameAr: "رقم المساند", nameEn: "Bookend Number", formula: "ABCDAB", examples: ["764976", "253825"], detailAr: "تتكرر أرقام البداية في نهاية الرقم.", detailEn: "The opening digits repeat at the end of the serial." },
  { id: "radar-bookend", nameAr: "رادار المساند", nameEn: "Radar Bookend Number", formula: "ABCDBA", examples: ["762967", "253852"], detailAr: "يجمع بين خاصية الرادار وتطابق الطرفين.", detailEn: "A radar pattern with matching digits at both ends." },
  { id: "ladder", nameAr: "الرقم السلمي", nameEn: "Ladder Number", formula: "ABCDEF", examples: ["012345", "654321"], detailAr: "أرقام متتالية تصاعدياً أو تنازلياً.", detailEn: "A complete ascending or descending sequence." },
  { id: "partial-ladder", nameAr: "السلم الجزئي", nameEn: "Partial Ladder Number", formula: "ABCDXY", examples: ["123456723", "876543226"], detailAr: "يحتوي جزء من الرقم على تسلسل سلمي واضح.", detailEn: "Part of the serial forms a clear ladder sequence." },
  { id: "unique", nameAr: "الرقم الفريد", nameEn: "Unique Number", formula: "A000000", examples: ["100000", "500000"], detailAr: "رقم أول مختلف تتبعه خانات متطابقة من الأصفار.", detailEn: "A leading digit followed entirely by zeroes." },
  { id: "special-solid", nameAr: "المصمت الخاص", nameEn: "Special Solid Number", formula: "AA/AAAAA", examples: ["11111/111", "222222/22"], detailAr: "يتكرر الرقم نفسه في البادئة وفي بقية التسلسل.", detailEn: "The same digit repeats in both the prefix and the remaining serial." },
  { id: "double-code", nameAr: "الرمز المزدوج", nameEn: "Double Code Number", formula: "AAABBB", examples: ["777888", "333555"], detailAr: "مجموعتان متتاليتان، كل مجموعة من رقم مكرر.", detailEn: "Two consecutive groups, each made of one repeated digit." },
  { id: "five-row", nameAr: "خمسة متتالية", nameEn: "Five-In-A-Row", formula: "AAAAAB", examples: ["655555", "333337"], detailAr: "خمسة أرقام متطابقة ومتتالية.", detailEn: "Five identical digits appear consecutively." },
  { id: "six-row", nameAr: "ستة متتالية", nameEn: "Six-In-A-Row", formula: "AAAAAAB", examples: ["6555555", "3333337"], detailAr: "ستة أرقام متطابقة ومتتالية.", detailEn: "Six identical digits appear consecutively." },
  { id: "seven-row", nameAr: "سبعة متتالية", nameEn: "Seven-In-A-Row", formula: "AAAAAAAB", examples: ["65555555", "33333337"], detailAr: "سبعة أرقام متطابقة ومتتالية.", detailEn: "Seven identical digits appear consecutively." },
  { id: "three-kind", nameAr: "ثلاثة من نوع واحد", nameEn: "Three-Of-A-Kind", formula: "AAABA", examples: ["556555", "37333"], detailAr: "ثلاثة أرقام متطابقة ضمن التسلسل.", detailEn: "Three identical digits appear within the serial." },
  { id: "four-kind", nameAr: "أربعة من نوع واحد", nameEn: "Four-Of-A-Kind", formula: "AAAABA", examples: ["5565555", "373333"], detailAr: "أربعة أرقام متطابقة ضمن التسلسل.", detailEn: "Four identical digits appear within the serial." },
  { id: "five-kind", nameAr: "خمسة من نوع واحد", nameEn: "Five-Of-A-Kind", formula: "AAAAABA", examples: ["55655555", "3733333"], detailAr: "خمسة أرقام متطابقة ضمن التسلسل.", detailEn: "Five identical digits appear within the serial." },
];

export function filterSerialPatterns(patterns: SerialPattern[], query: string) {
  const needle = normalizeSearch(query);
  if (!needle) return patterns;
  return patterns.filter((pattern) =>
    normalizeSearch(
      `${pattern.nameAr} ${pattern.nameEn} ${pattern.formula} ${pattern.examples.join(" ")} ${pattern.detailAr} ${pattern.detailEn}`,
    ).includes(needle),
  );
}
