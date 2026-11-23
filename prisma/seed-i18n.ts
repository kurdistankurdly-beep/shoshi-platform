// Kurdish (Sorani) and Arabic versions of the demo package features and offers.
// Have a native speaker check these before launch.
export const FEATURES: Record<string, { ku: string; ar: string }> = {
  "8 short reels": { ku: "٨ ڕیڵی کورت", ar: "8 ريلز قصيرة" },
  "12 social designs": { ku: "١٢ دیزاینی سۆشیاڵ", ar: "12 تصميماً للسوشيال" },
  "1 revision round each": { ku: "یەک جار دەستکاری بۆ هەریەکە", ar: "جولة تعديل واحدة لكل عمل" },
  "Monthly content plan": { ku: "پلانی ناوەڕۆکی مانگانە", ar: "خطة محتوى شهرية" },
  "1 shoot day": { ku: "یەک ڕۆژ وێنەگرتن", ar: "يوم تصوير واحد" },
  "15 reels + 20 designs": { ku: "١٥ ڕیڵ + ٢٠ دیزاین", ar: "15 ريلز + 20 تصميماً" },
  "1 brand video": { ku: "یەک ڤیدیۆی براند", ar: "فيديو واحد للعلامة" },
  "Ads management basics": { ku: "بەڕێوەبردنی سەرەتایی ڕیکلام", ar: "إدارة إعلانات أساسية" },
  "Shooting team of 2": { ku: "تیمی وێنەگرتنی ٢ کەسی", ar: "فريق تصوير من شخصين" },
  "Same-day highlight edit": { ku: "مۆنتاژی کورت لە هەمان ڕۆژ", ar: "مونتاج مختصر في نفس اليوم" },
  "100+ edited photos": { ku: "زیاتر لە ١٠٠ وێنەی دەستکاریکراو", ar: "أكثر من 100 صورة معدّلة" },
  "Drone add-on": { ku: "درۆن وەک زیادە", ar: "درون كإضافة" },
  "5-page website": { ku: "ماڵپەڕی ٥ لاپەڕە", ar: "موقع من 5 صفحات" },
  "Kurdish, Arabic, English": { ku: "کوردی، عەرەبی، ئینگلیزی", ar: "كردي، عربي، إنجليزي" },
  "Hosting setup": { ku: "ڕێکخستنی هۆستینگ", ar: "إعداد الاستضافة" },
  "1 month support": { ku: "یەک مانگ پشتگیری", ar: "دعم لمدة شهر" },
  "Custom dashboard": { ku: "داشبۆردی تایبەت", ar: "لوحة تحكم مخصصة" },
  "Accounts and invoices": { ku: "ژمێریاری و پسوولە", ar: "حسابات وفواتير" },
  "Staff roles": { ku: "ڕۆڵی کارمەندان", ar: "صلاحيات الموظفين" },
  "Training for your team": { ku: "ڕاهێنان بۆ تیمەکەت", ar: "تدريب لفريقك" },
  "iOS and Android app": { ku: "ئەپی iOS و Android", ar: "تطبيق iOS و Android" },
  "Devices, cameras, IoT": { ku: "ئامێر، کامێرا، IoT", ar: "أجهزة، كاميرات، IoT" },
  "Installation on site": { ku: "دامەزراندن لە شوێنەکە", ar: "التركيب في الموقع" },
  "Yearly maintenance": { ku: "چاکسازی ساڵانە", ar: "صيانة سنوية" },
  "Website + hosting": { ku: "ماڵپەڕ + هۆستینگ", ar: "موقع + استضافة" },
  "10 reels + 15 designs a month": { ku: "١٠ ڕیڵ + ١٥ دیزاین لە مانگێکدا", ar: "10 ريلز + 15 تصميماً شهرياً" },
  "Ads management": { ku: "بەڕێوەبردنی ڕیکلام", ar: "إدارة الإعلانات" },
  "Monthly results report": { ku: "ڕاپۆرتی ئەنجامی مانگانە", ar: "تقرير نتائج شهري" },
  "Logo and brand identity": { ku: "لۆگۆ و ناسنامەی براند", ar: "شعار وهوية بصرية" },
  "Website": { ku: "ماڵپەڕ", ar: "موقع إلكتروني" },
  "Launch video": { ku: "ڤیدیۆی دەستپێک", ar: "فيديو الإطلاق" },
  "Social media setup": { ku: "ڕێکخستنی سۆشیاڵ میدیا", ar: "إعداد حسابات السوشيال ميديا" },
};

export const OFFER_BODY = {
  newYear: {
    ku: "پێش ٣١ی دیسەمبەر پاکێجی بەهێزکردنی براند بۆ ٣ مانگ حجز بکە و ڤیدیۆیەکی براندی بەخۆڕایی وەربگرە.",
    ar: "احجز باقة تعزيز العلامة لمدة 3 أشهر قبل 31 ديسمبر واحصل على فيديو مجاني لعلامتك.",
  },
  siteCheck: {
    ku: "خێرایی، دیزاین و پلەی گووگڵی ماڵپەڕەکەت دەپشکنین و ڕاپۆرتێکت بۆ دەنێرین.",
    ar: "نراجع سرعة موقعك وتصميمه وترتيبه في جوجل ونرسل لك تقريراً.",
  },
};

export function featuresI18n(en: string[]) {
  return { en, ku: en.map((f) => FEATURES[f]?.ku ?? f), ar: en.map((f) => FEATURES[f]?.ar ?? f) };
}
