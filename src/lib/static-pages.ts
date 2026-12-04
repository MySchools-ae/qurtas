export type StaticSection = {
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
};

export type StaticPage = {
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  sections: StaticSection[];
};

export const policyPages: Record<string, StaticPage> = {
  terms: {
    titleAr: "الشروط والأحكام",
    titleEn: "Terms & Conditions",
    descriptionAr: "الشروط العامة لاستخدام موقع وموسوعة قرطاس.",
    descriptionEn: "General terms for using the Qurtas website and encyclopedia.",
    sections: [
      {
        titleAr: "استخدام الموسوعة",
        titleEn: "Using the encyclopedia",
        bodyAr:
          "تُقدّم موسوعة قرطاس معلومات وصوراً لأغراض التوثيق والتعلم. يمكنك تصفح المحتوى المنشور ومشاركة روابطه، مع الحفاظ على حقوق قرطاس وأصحاب المواد المعروضة.",
        bodyEn:
          "Qurtas Encyclopedia provides information and images for documentation and learning. You may browse published content and share its links while respecting the rights of Qurtas and content owners.",
      },
      {
        titleAr: "السوق والعضوية",
        titleEn: "Market and membership",
        bodyAr:
          "ميزات الشراء والطلبات وبرامج العضوية ليست مفعّلة حالياً. عند إطلاقها، ستظهر شروط كل خدمة بوضوح قبل الاشتراك أو إتمام أي طلب.",
        bodyEn:
          "Purchases, orders and membership programmes are not active yet. When launched, the terms of each service will be shown clearly before subscribing or placing an order.",
      },
    ],
  },
  returns: {
    titleAr: "سياسة الإرجاع",
    titleEn: "Return Policy",
    descriptionAr: "كيفية التعامل مع طلبات الإرجاع عند تفعيل سوق قرطاس.",
    descriptionEn: "How return requests will work when Qurtas Market launches.",
    sections: [
      {
        titleAr: "قبل إطلاق السوق",
        titleEn: "Before the market launches",
        bodyAr:
          "لا يستقبل قرطاس مدفوعات أو طلبات شراء في الوقت الحالي، ولذلك لا توجد عمليات إرجاع قائمة. الأسعار الظاهرة في الصفحة الرئيسية استرشادية للعرض فقط.",
        bodyEn:
          "Qurtas does not currently accept payments or purchase orders, so there are no active returns. Homepage prices are indicative presentation prices only.",
      },
      {
        titleAr: "عند تفعيل الطلبات",
        titleEn: "When orders become available",
        bodyAr:
          "ستوضح صفحة كل منتج شروط الإرجاع الخاصة به قبل الدفع. للاستفسار عن سياسة مستقبلية، تواصل معنا عبر info@qurtas.net أو WhatsApp.",
        bodyEn:
          "Each product page will show its return conditions before payment. For questions about a future policy, contact info@qurtas.net or WhatsApp.",
      },
    ],
  },
  support: {
    titleAr: "سياسة الدعم",
    titleEn: "Support Policy",
    descriptionAr: "قنوات الدعم والمساعدة لمستخدمي قرطاس.",
    descriptionEn: "Support and assistance channels for Qurtas users.",
    sections: [
      {
        titleAr: "قنوات التواصل",
        titleEn: "Contact channels",
        bodyAr:
          "يمكنك إرسال استفسارك إلى info@qurtas.net أو التواصل عبر WhatsApp على ‎+971555222050. اذكر رابط الصفحة أو معرّف العملة Q-ID عندما يكون السؤال عن سجل محدد.",
        bodyEn:
          "Email info@qurtas.net or contact WhatsApp at +971555222050. Include the page URL or banknote Q-ID when asking about a specific record.",
      },
      {
        titleAr: "جودة المعلومات",
        titleEn: "Information quality",
        bodyAr:
          "نراجع البلاغات المتعلقة بصحة البيانات أو الصور ونحدّث السجل عند التحقق. لا ترسل بيانات دفع أو كلمات مرور ضمن رسائل الدعم.",
        bodyEn:
          "We review reports about data or image accuracy and update records after verification. Never include payment details or passwords in support messages.",
      },
    ],
  },
  privacy: {
    titleAr: "سياسة الخصوصية",
    titleEn: "Privacy Policy",
    descriptionAr: "البيانات التي يستخدمها قرطاس وكيفية حمايتها.",
    descriptionEn: "The data Qurtas uses and how it is protected.",
    sections: [
      {
        titleAr: "النشرة البريدية",
        titleEn: "Newsletter",
        bodyAr:
          "عند الاشتراك، نحفظ بريدك الإلكتروني لاستخدامه في النشرة البريدية فقط. لا تظهر قائمة المشتركين للزوار أو لمستخدمي الموقع الآخرين.",
        bodyEn:
          "When you subscribe, we store your email address for the newsletter only. Subscriber lists are not visible to visitors or other website users.",
      },
      {
        titleAr: "تفضيلات التصفح",
        titleEn: "Browsing preferences",
        bodyAr:
          "يحفظ متصفحك اختيار اللغة وعملة عرض الأسعار محلياً على جهازك. هذه التفضيلات لا تتضمن معلومات شخصية ويمكنك حذفها بمسح بيانات الموقع من المتصفح.",
        bodyEn:
          "Your browser stores language and price-currency preferences locally on your device. They contain no personal information and can be removed by clearing site data.",
      },
      {
        titleAr: "الصور والمقتنيات",
        titleEn: "Images and collectibles",
        bodyAr:
          "تُعالج صور العملات لإخفاء الأرقام التسلسلية قبل نشرها وفق أدوات الإدارة. لا تُرفع النسخة الأصلية غير المعدلة عند استخدام استوديو الصور.",
        bodyEn:
          "Banknote images are processed to hide serial numbers before publication through administration tools. The unedited original is not uploaded when using Image Studio.",
      },
    ],
  },
};

export const guidePages: Record<string, StaticPage> = {
  grading: {
    titleAr: "كفاءة العملة",
    titleEn: "Banknote Grading",
    descriptionAr: "مدخل مبسط إلى تقييم كفاءة العملات الورقية.",
    descriptionEn: "A simple introduction to banknote grading.",
    sections: [
      {
        titleAr: "ما الذي تبحث عنه؟",
        titleEn: "What should you examine?",
        bodyAr:
          "ابدأ بسلامة الورق، ووضوح الألوان، وحدة الطباعة، ونظافة الحواف، ووجود الطيات أو الترميم. افحص الوجهين تحت إضاءة مناسبة دون تنظيف العملة أو كيّها.",
        bodyEn:
          "Start with paper integrity, colour clarity, print sharpness, clean edges, and any folds or repairs. Examine both sides under suitable light without cleaning or pressing the note.",
      },
      {
        titleAr: "توثيق الحالة",
        titleEn: "Documenting condition",
        bodyAr:
          "صوّر الوجهين والعيوب المهمة، وسجّل أي ملاحظات بدقة. التقييم الاحترافي من جهة متخصصة يختلف عن الوصف الشخصي ويمنح السجل مرجعاً أوضح.",
        bodyEn:
          "Photograph both sides and relevant flaws, and record observations accurately. Professional grading by a specialist differs from personal description and gives the record a clearer reference.",
      },
    ],
  },
  condition: {
    titleAr: "حالة العملة",
    titleEn: "Banknote Condition",
    descriptionAr: "إرشادات عملية لفهم حالة العملة والحفاظ عليها.",
    descriptionEn: "Practical guidance for understanding and preserving banknote condition.",
    sections: [
      {
        titleAr: "الفحص قبل الاقتناء",
        titleEn: "Inspection before collecting",
        bodyAr:
          "قارن الصورة بالوصف، وابحث عن الطيات والتمزقات والثقوب والبقع والكتابة والترميم. اطلب صوراً واضحة للوجهين عند الحاجة، ولا تعتمد على الاسم وحده للحكم على الحالة.",
        bodyEn:
          "Compare images with the description and look for folds, tears, holes, stains, writing and repairs. Request clear images of both sides when needed; a condition name alone is not enough.",
      },
      {
        titleAr: "الحفظ",
        titleEn: "Preservation",
        bodyAr:
          "استخدم حافظات خالية من المواد الضارة، وتجنب الرطوبة والضوء المباشر والتلامس المتكرر. أمسك العملة من حوافها بيدين نظيفتين وجافتين.",
        bodyEn:
          "Use inert archival holders and avoid humidity, direct light and repeated handling. Hold notes by their edges with clean, dry hands.",
      },
    ],
  },
  membership: {
    titleAr: "ترقية العضوية",
    titleEn: "Membership Upgrade",
    descriptionAr: "مستقبل العضويات والخدمات الإضافية في قرطاس.",
    descriptionEn: "The future of memberships and additional Qurtas services.",
    sections: [
      {
        titleAr: "قريباً",
        titleEn: "Coming soon",
        bodyAr:
          "سنعلن مستويات العضوية ومزاياها وأسعارها عندما تصبح جاهزة. لن يُطلب أي مقابل مقابل الترقية قبل ظهور هذه التفاصيل بوضوح.",
        bodyEn:
          "Membership levels, benefits and prices will be announced when ready. No upgrade payment will be requested before those details are clearly presented.",
      },
    ],
  },
  rewards: {
    titleAr: "نقاط مكافآت قرطاس",
    titleEn: "Qurtas Rewards",
    descriptionAr: "برنامج المكافآت المخطط إطلاقه مع خدمات العضوية.",
    descriptionEn: "The rewards programme planned alongside membership services.",
    sections: [
      {
        titleAr: "قريباً",
        titleEn: "Coming soon",
        bodyAr:
          "برنامج النقاط غير مفعّل حالياً، ولا تُحتسب نقاط على الزيارات أو الاشتراك في النشرة. سنوضح طريقة الكسب والاستبدال وانتهاء النقاط قبل إطلاق البرنامج.",
        bodyEn:
          "The points programme is not active and no points are earned for visits or newsletter subscriptions. Earning, redemption and expiry rules will be published before launch.",
      },
    ],
  },
  faq: {
    titleAr: "الأسئلة المتكررة",
    titleEn: "Frequently Asked Questions",
    descriptionAr: "إجابات سريعة عن استخدام موسوعة قرطاس وعرض الأسعار.",
    descriptionEn: "Quick answers about Qurtas Encyclopedia and price display.",
    sections: [
      {
        titleAr: "كيف أجد عملة بلد معين؟",
        titleEn: "How do I find a country's banknotes?",
        bodyAr:
          "اختر القارة أو التجمع أولاً لتضييق قائمة البلدان، ثم اختر البلد واضغط «اعرض». يمكنك أيضاً فتح موسوعة قرطاس والبحث بالاسم أو Q-ID أو مرجع Pick.",
        bodyEn:
          "Choose a continent or group first to narrow the country list, then choose a country and select Explore. You can also open the encyclopedia and search by name, Q-ID or Pick reference.",
      },
      {
        titleAr: "هل الأسعار الحالية أسعار بيع؟",
        titleEn: "Are current prices sale prices?",
        bodyAr:
          "أسعار الصفحة الرئيسية استرشادية، أما قطع سوق قرطاس غير التجريبية فتحمل أسعار عرض للبيع. العربة ترسل طلب شراء لتأكيد التوفر والشحن قبل الدفع، ولا تحجز القطعة تلقائياً. يمكنك اختيار الدرهم الإماراتي أو الريال السعودي من أعلى الصفحة.",
        bodyEn:
          "Home page prices are indicative; non-demo market items carry asking prices. The cart sends a purchase request to confirm availability and shipping before payment; it does not reserve items. You can select AED or SAR at the top of the page.",
      },
      {
        titleAr: "هل يمكن استخدام الموقع بالإنجليزية؟",
        titleEn: "Can I use the site in English?",
        bodyAr:
          "نعم، استخدم مفتاح اللغة أعلى الصفحة. يتغير اتجاه العرض والنصوص المتاحة، ويحفظ المتصفح اختيارك للزيارة التالية.",
        bodyEn:
          "Yes. Use the language switch at the top. Layout direction and available text change, and your browser remembers the choice for your next visit.",
      },
    ],
  },
};
