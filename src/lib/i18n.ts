import "server-only";
import { cookies, headers } from "next/headers";

export const LOCALES = ["en", "ku", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_NAME: Record<Locale, string> = { en: "EN", ku: "کوردی", ar: "عربي" };
export const isRtl = (l: Locale) => l !== "en";

export async function getLocale(): Promise<Locale> {
  // A "?lang=" link wins (set by the middleware), then the visitor's saved choice.
  const v = (await headers()).get("x-lang") ?? (await cookies()).get("lang")?.value;
  return (LOCALES as readonly string[]).includes(v ?? "") ? (v as Locale) : "en";
}

// Kurdish (Sorani) and Arabic texts should be checked by a native speaker before launch.
const en = {
  nav: { production: "Production", dev: "Dev", packages: "Packages", work: "Work", quote: "Get a quote", login: "Client login", portal: "My portal", office: "Back office" },
  hero: {
    kick: "Get People",
    big: "TALKING",
    sub: "About your Brand",
    p: "Shoshi shoots, edits and designs content that people share, and Shoshi Dev builds the websites, apps and systems behind your business. One team, two sides.",
    c1: "See packages",
    c2: "Send us your idea",
  },
  prod: {
    tag: "SHOSHI PRODUCTION",
    title: "We make your brand move.",
    items: [
      ["Video shooting", "Ads, reels, events, interviews, drone"],
      ["Montage and editing", "Reels, colour grading, motion graphics, subtitles"],
      ["Graphic design", "Brand identity, social posts, print, packaging"],
    ],
  },
  dev: {
    tag: "SHOSHI DEV",
    title: "We build what runs your business.",
    items: [
      ["Web and app development", "Websites, online stores, iOS and Android apps"],
      ["Business systems", "Dashboards, accounting, booking, staff management"],
      ["Hardware and IoT", "Devices, cameras, networks, smart installations"],
    ],
  },
  how: {
    title: "How it works",
    steps: [
      ["Send your idea", "Write it, record a voice note or share links. Our AI helper turns it into a clear brief."],
      ["Get a price", "You get a price range at once and a final quote within a day."],
      ["Follow every step", "See shooting, editing or building progress live in your portal."],
      ["Review and approve", "Comment on the exact second of a video or spot on a design, then approve."],
    ],
  },
  latest: "Latest work",
  allWork: "Full portfolio",
  packagesTitle: "Packages and offers",
  packagesNote: "Pick a package or ask for a custom quote.",
  popular: "Most popular",
  choose: "Choose",
  askQuote: "Ask for quote",
  perMonth: "/ month",
  once: "one time",
  perEvent: "/ event",
  from: "from",
  offers: "Current offers",
  endsIn: "Ends in",
  days: "days",
  quoteTitle: "Get a price in 30 seconds",
  quoteNeed: "What do you need?",
  quoteSize: "How many / how big",
  quoteExtras: "Extras",
  quoteRange: "Estimated price range",
  quoteNote: "Final price after a short call.",
  quoteName: "Your name",
  quotePhone: "Phone or WhatsApp",
  quoteSend: "Book a call",
  quoteThanks: "Thank you. We will call you within one working day.",
  errs: { quote: "Please write your name and phone number.", quoteLimit: "We already got your request. We will call you soon.", contact: "Please write your name, phone and a short message.", contactLimit: "Too many messages. Please call or WhatsApp us." },
  contact: "Contact",
  footer: "Video, montage, design, software and hardware. Made in Kurdistan.",
  workTitle: "Our work",
  all: "All",
  more: {
    reviewsTitle: "What clients say",
    about: "About",
    contactUs: "Contact",
    aboutKick: "ABOUT SHOSHI",
    aboutTitle: "One team. Two sides.",
    aboutP: "Shoshi started in Erbil as a small video and design studio. Clients kept asking us for websites, apps and systems, so we built Shoshi Dev. Today one team handles your brand from the first shoot to the software that runs your business.",
    values: [
      ["Fast and clear", "You see every step in your portal. No chasing, no guessing."],
      ["Made for here", "Kurdish, Arabic and English. Local payments. We know the market."],
      ["Results first", "Every reel, design and app is built to bring you customers."],
    ],
    statProjects: "projects delivered",
    statClients: "happy clients",
    statTeam: "people in the team",
    team: "Meet the team",
    contactTitle: "Let's talk",
    contactP: "Tell us what you need. We answer within one working day.",
    cName: "Your name",
    cPhone: "Phone or WhatsApp",
    cEmail: "Email (optional)",
    cMsg: "Your message",
    cSide: "It's about",
    cBoth: "Not sure yet",
    cSend: "Send message",
    cThanks: "Thank you. We got your message and will reply soon.",
    hours: "Saturday to Thursday, 9:00 to 18:00",
    visit: "Visit us", address: "Erbil, Kurdistan Region",
    challenge: "The challenge",
    solution: "What we did",
    results: "Results",
    client: "Client",
    year: "Year",
    moreWork: "More work",
    startSimilar: "Start a similar project",
    back: "All work",
  },
};

type Dict = typeof en;

const ku: Dict = {
  nav: { production: "بەرهەمهێنان", dev: "پەرەپێدان", packages: "پاکێجەکان", work: "کارەکان", quote: "نرخ وەربگرە", login: "چوونەژوورەوەی کڕیار", portal: "پۆرتاڵەکەم", office: "نووسینگە" },
  hero: {
    kick: "خەڵک بخەرە",
    big: "قسەکردن",
    sub: "دەربارەی براندەکەت",
    p: "شۆشی ڤیدیۆ و مۆنتاژ و دیزاین دروست دەکات کە خەڵک بڵاوی دەکەنەوە، و شۆشی دێڤ ماڵپەڕ و ئەپ و سیستەم بۆ کارەکەت دروست دەکات. یەک تیم، دوو لایەن.",
    c1: "پاکێجەکان ببینە",
    c2: "بیرۆکەکەت بنێرە",
  },
  prod: {
    tag: "شۆشی پرۆداکشن",
    title: "براندەکەت دەجوڵێنین.",
    items: [
      ["وێنەگرتنی ڤیدیۆ", "ڕیکلام، ڕیڵ، بۆنە، چاوپێکەوتن، درۆن"],
      ["مۆنتاژ و دەستکاری", "ڕیڵ، ڕەنگ، مۆشن گرافیک، ژێرنووس"],
      ["دیزاینی گرافیک", "ناسنامەی براند، پۆستی سۆشیاڵ، چاپ، پاکێجینگ"],
    ],
  },
  dev: {
    tag: "شۆشی دێڤ",
    title: "ئەوەی کارەکەت بەڕێوە دەبات دروستی دەکەین.",
    items: [
      ["پەرەپێدانی ماڵپەڕ و ئەپ", "ماڵپەڕ، فرۆشگای ئۆنلاین، ئەپی iOS و Android"],
      ["سیستەمی کار", "داشبۆرد، ژمێریاری، حجزکردن، بەڕێوەبردنی کارمەند"],
      ["هاردوێر و IoT", "ئامێر، کامێرا، تۆڕ، دامەزراندنی زیرەک"],
    ],
  },
  how: {
    title: "چۆن کار دەکات",
    steps: [
      ["بیرۆکەکەت بنێرە", "بینووسە، دەنگ تۆمار بکە یان لینک بنێرە. یاریدەدەری AI دەیکاتە بریفێکی ڕوون."],
      ["نرخ وەربگرە", "یەکسەر مەودای نرخ وەردەگریت و لە ماوەی ڕۆژێکدا نرخی کۆتایی."],
      ["هەموو هەنگاوێک ببینە", "پێشکەوتنی کارەکەت ڕاستەوخۆ لە پۆرتاڵەکەت ببینە."],
      ["پێداچوونەوە و پەسەندکردن", "لەسەر چرکەیەکی دیاریکراوی ڤیدیۆ تێبینی بنووسە، پاشان پەسەندی بکە."],
    ],
  },
  latest: "دوایین کارەکان",
  allWork: "هەموو کارەکان",
  packagesTitle: "پاکێج و ئۆفەرەکان",
  packagesNote: "پاکێجێک هەڵبژێرە یان داوای نرخی تایبەت بکە.",
  popular: "بەناوبانگترین",
  choose: "هەڵبژاردن",
  askQuote: "داوای نرخ بکە",
  perMonth: "/ مانگ",
  once: "یەک جار",
  perEvent: "/ بۆنە",
  from: "لە",
  offers: "ئۆفەرە ئێستاکان",
  endsIn: "کۆتایی دێت لە",
  days: "ڕۆژ",
  quoteTitle: "لە ٣٠ چرکەدا نرخ وەربگرە",
  quoteNeed: "چیت پێویستە؟",
  quoteSize: "چەند / چەند گەورە",
  quoteExtras: "زیادەکان",
  quoteRange: "مەودای نرخی خەمڵێنراو",
  quoteNote: "نرخی کۆتایی دوای پەیوەندییەکی کورت.",
  quoteName: "ناوت",
  quotePhone: "ژمارەی مۆبایل یان واتسئاپ",
  quoteSend: "کاتی پەیوەندی دیاری بکە",
  quoteThanks: "سوپاس. لە ماوەی یەک ڕۆژی کاردا پەیوەندیت پێوە دەکەین.",
  errs: { quote: "تکایە ناو و ژمارەی تەلەفۆنەکەت بنووسە.", quoteLimit: "داواکارییەکەتمان وەرگرتووە. بەم زووانە پەیوەندیت پێوە دەکەین.", contact: "تکایە ناو، ژمارەی تەلەفۆن و نامەیەکی کورت بنووسە.", contactLimit: "نامەی زۆر نێردرا. تکایە پەیوەندیمان پێوە بکە یان لە واتسئاپ بنووسە." },
  contact: "پەیوەندی",
  footer: "ڤیدیۆ، مۆنتاژ، دیزاین، سۆفتوێر و هاردوێر. دروستکراو لە کوردستان.",
  workTitle: "کارەکانمان",
  all: "هەموو",
  more: {
    reviewsTitle: "کڕیاران چی دەڵێن",
    about: "دەربارە",
    contactUs: "پەیوەندی",
    aboutKick: "دەربارەی شۆشی",
    aboutTitle: "یەک تیم. دوو لایەن.",
    aboutP: "شۆشی لە هەولێر وەک ستۆدیۆیەکی بچووکی ڤیدیۆ و دیزاین دەستی پێکرد. کڕیارەکان داوای ماڵپەڕ و ئەپ و سیستەمیان لێ دەکردین، بۆیە شۆشی دێڤمان دروست کرد. ئەمڕۆ یەک تیم براندەکەت لە یەکەم وێنەگرتنەوە تا ئەو سۆفتوێرەی کارەکەت بەڕێوە دەبات بەڕێوە دەبات.",
    values: [
      ["خێرا و ڕوون", "هەموو هەنگاوێک لە پۆرتاڵەکەتدا دەبینیت. پێویست ناکات بەدوایدا بگەڕێیت."],
      ["دروستکراو بۆ ئێرە", "کوردی، عەرەبی و ئینگلیزی. پارەدانی ناوخۆیی. بازاڕەکە دەناسین."],
      ["ئەنجام یەکەمە", "هەموو ڕیڵ و دیزاین و ئەپێک بۆ هێنانی کڕیار دروست دەکرێت."],
    ],
    statProjects: "پرۆژەی تەواوکراو",
    statClients: "کڕیاری دڵخۆش",
    statTeam: "کەس لە تیمەکەدا",
    team: "تیمەکە بناسە",
    contactTitle: "با قسە بکەین",
    contactP: "پێمان بڵێ چیت پێویستە. لە ماوەی یەک ڕۆژی کاردا وەڵام دەدەینەوە.",
    cName: "ناوت",
    cPhone: "ژمارەی مۆبایل یان واتسئاپ",
    cEmail: "ئیمەیڵ (ئارەزوومەندانە)",
    cMsg: "نامەکەت",
    cSide: "دەربارەی",
    cBoth: "هێشتا دڵنیا نیم",
    cSend: "ناردنی نامە",
    cThanks: "سوپاس. نامەکەتمان وەرگرت و بەم زووانە وەڵام دەدەینەوە.",
    hours: "شەممە تا پێنجشەممە، ٩:٠٠ تا ١٨:٠٠",
    visit: "سەردانمان بکە", address: "هەولێر، هەرێمی کوردستان",
    challenge: "کێشەکە",
    solution: "چیمان کرد",
    results: "ئەنجامەکان",
    client: "کڕیار",
    year: "ساڵ",
    moreWork: "کاری زیاتر",
    startSimilar: "پرۆژەیەکی هاوشێوە دەست پێبکە",
    back: "هەموو کارەکان",
  },
};

const ar: Dict = {
  nav: { production: "الإنتاج", dev: "التطوير", packages: "الباقات", work: "أعمالنا", quote: "اطلب سعراً", login: "دخول العملاء", portal: "بوابتي", office: "المكتب" },
  hero: {
    kick: "اجعل الناس",
    big: "يتحدثون",
    sub: "عن علامتك التجارية",
    p: "شوشي تصوّر وتمنتج وتصمم محتوى يشاركه الناس، وشوشي ديف تبني المواقع والتطبيقات والأنظمة لعملك. فريق واحد، جانبان.",
    c1: "شاهد الباقات",
    c2: "أرسل فكرتك",
  },
  prod: {
    tag: "شوشي للإنتاج",
    title: "نجعل علامتك تتحرك.",
    items: [
      ["تصوير الفيديو", "إعلانات، ريلز، مناسبات، مقابلات، درون"],
      ["المونتاج والتحرير", "ريلز، تصحيح ألوان، موشن جرافيك، ترجمة"],
      ["التصميم الجرافيكي", "هوية بصرية، منشورات، طباعة، تغليف"],
    ],
  },
  dev: {
    tag: "شوشي ديف",
    title: "نبني ما يدير عملك.",
    items: [
      ["تطوير المواقع والتطبيقات", "مواقع، متاجر إلكترونية، تطبيقات iOS و Android"],
      ["أنظمة الأعمال", "لوحات تحكم، محاسبة، حجوزات، إدارة موظفين"],
      ["الأجهزة و IoT", "أجهزة، كاميرات، شبكات، تركيبات ذكية"],
    ],
  },
  how: {
    title: "كيف نعمل",
    steps: [
      ["أرسل فكرتك", "اكتبها أو سجّل رسالة صوتية أو شارك روابط. مساعد الذكاء الاصطناعي يحولها إلى ملخص واضح."],
      ["احصل على السعر", "تحصل على نطاق سعري فوراً وعرض نهائي خلال يوم."],
      ["تابع كل خطوة", "شاهد تقدم التصوير أو المونتاج أو البرمجة مباشرة في بوابتك."],
      ["راجع ووافق", "علّق على ثانية محددة من الفيديو أو نقطة في التصميم ثم وافق."],
    ],
  },
  latest: "أحدث الأعمال",
  allWork: "كل الأعمال",
  packagesTitle: "الباقات والعروض",
  packagesNote: "اختر باقة أو اطلب عرض سعر خاص.",
  popular: "الأكثر طلباً",
  choose: "اختر",
  askQuote: "اطلب السعر",
  perMonth: "/ شهرياً",
  once: "مرة واحدة",
  perEvent: "/ مناسبة",
  from: "من",
  offers: "العروض الحالية",
  endsIn: "ينتهي خلال",
  days: "أيام",
  quoteTitle: "احصل على السعر خلال 30 ثانية",
  quoteNeed: "ماذا تحتاج؟",
  quoteSize: "الكمية / الحجم",
  quoteExtras: "إضافات",
  quoteRange: "النطاق السعري التقديري",
  quoteNote: "السعر النهائي بعد مكالمة قصيرة.",
  quoteName: "اسمك",
  quotePhone: "الهاتف أو واتساب",
  quoteSend: "احجز مكالمة",
  quoteThanks: "شكراً لك. سنتصل بك خلال يوم عمل واحد.",
  errs: { quote: "يرجى كتابة اسمك ورقم هاتفك.", quoteLimit: "وصلنا طلبك. سنتصل بك قريباً.", contact: "يرجى كتابة اسمك وهاتفك ورسالة قصيرة.", contactLimit: "رسائل كثيرة. يرجى الاتصال بنا أو مراسلتنا عبر واتساب." },
  contact: "اتصل بنا",
  footer: "فيديو، مونتاج، تصميم، برمجيات وأجهزة. صُنع في كردستان.",
  workTitle: "أعمالنا",
  all: "الكل",
  more: {
    reviewsTitle: "ماذا يقول عملاؤنا",
    about: "من نحن",
    contactUs: "اتصل بنا",
    aboutKick: "عن شوشي",
    aboutTitle: "فريق واحد. جانبان.",
    aboutP: "بدأت شوشي في أربيل كاستوديو صغير للفيديو والتصميم. كان العملاء يطلبون منا مواقع وتطبيقات وأنظمة، فأسسنا شوشي ديف. اليوم يدير فريق واحد علامتك التجارية من أول تصوير حتى البرنامج الذي يدير عملك.",
    values: [
      ["سريع وواضح", "ترى كل خطوة في بوابتك. لا متابعة ولا تخمين."],
      ["مصنوع لهنا", "كردي وعربي وإنجليزي. دفع محلي. نعرف السوق."],
      ["النتائج أولاً", "كل ريلز وتصميم وتطبيق مصنوع ليجلب لك العملاء."],
    ],
    statProjects: "مشروع منجز",
    statClients: "عميل سعيد",
    statTeam: "أشخاص في الفريق",
    team: "تعرّف على الفريق",
    contactTitle: "لنتحدث",
    contactP: "أخبرنا بما تحتاج. نرد خلال يوم عمل واحد.",
    cName: "اسمك",
    cPhone: "الهاتف أو واتساب",
    cEmail: "البريد الإلكتروني (اختياري)",
    cMsg: "رسالتك",
    cSide: "بخصوص",
    cBoth: "لست متأكداً بعد",
    cSend: "إرسال الرسالة",
    cThanks: "شكراً لك. وصلتنا رسالتك وسنرد قريباً.",
    hours: "السبت إلى الخميس، 9:00 إلى 18:00",
    visit: "زورونا", address: "أربيل، إقليم كوردستان",
    challenge: "التحدي",
    solution: "ما قمنا به",
    results: "النتائج",
    client: "العميل",
    year: "السنة",
    moreWork: "أعمال أخرى",
    startSimilar: "ابدأ مشروعاً مشابهاً",
    back: "كل الأعمال",
  },
};

export const DICTS: Record<Locale, Dict> = { en, ku, ar };
export async function getDict() {
  const l = await getLocale();
  return { t: DICTS[l], locale: l };
}

/** Picks the localized field (nameEn / nameKu / nameAr) with English fallback. */
export function pick<T extends Record<string, unknown>>(row: T, base: string, l: Locale): string {
  const suffix = l === "en" ? "En" : l === "ku" ? "Ku" : "Ar";
  return (row[base + suffix] as string) || (row[base + "En"] as string) || "";
}

/** Side name in the visitor's language: Production, Dev, or both. */
export function sideName(t: Dict, side: "PRODUCTION" | "DEV" | "BOTH") {
  return side === "PRODUCTION" ? t.nav.production : side === "DEV" ? t.nav.dev : `${t.nav.production} + ${t.nav.dev}`;
}
