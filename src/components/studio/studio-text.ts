// Shoshi Studio labels in English, Kurdish (Sorani) and Arabic. Plain strings only (passed to a client component).
export const STUDIO_EN = {
  tools: "Tools", adjust: "Adjust", filters: "Filters", crop: "Crop and rotate", text: "Text", stickers: "Stickers and logo", trim: "Trim and speed",
  undo: "Undo", redo: "Redo", open: "Open photo or video", compare: "Hold to compare", reset: "Reset", download: "Download", saveFiles: "Save to my Files",
  brightness: "Brightness", contrast: "Contrast", saturation: "Saturation", warmth: "Warmth", hue: "Colour shift", vignette: "Vignette", blur: "Blur", auto: "Auto enhance",
  original: "Original", pickSize: "Pick the size for each platform.", post: "Post 1:1", feed: "Feed 4:5", story: "Story 9:16", youtube: "YouTube 16:9", rotate: "Rotate 90°", flip: "Flip",
  yourText: "Your text", addText: "Add text", textLabel: "Text", size: "Size", regular: "Regular", bold: "Bold", heavy: "Heavy", labelBg: "Label background", deleteText: "Delete text",
  textHint: "Add text, then drag it on the picture. Click text to edit it.", circle: "Circle", star: "Star", badge: "Badge", deleteSticker: "Delete sticker", logo: "Shoshi logo in the corner",
  clip: "Clip {a}s to {b}s of {d}s", start: "Start", end: "End", burned: "Filters, text and stickers are burned into the exported video.",
  tip: "Tip: open a photo or video from your phone. Edits stay on your device until you save them.",
  exportingVideo: "Exporting video. This plays the clip once…", exporting: "Exporting…", downloaded: "Downloaded.", saved: "Saved to your Files.",
  noVideo: "This browser cannot export video. Try Chrome or Safari.", canvas: "Image being edited", colour: "Colour",
  templates: "Templates", tplHint: "One tap for a ready design. Then change the words and drag them.", frame: "Frame", frameNone: "No frame", frameRails: "Side rails", frameBorder: "Border",
  tplSale: "Sale story", tplNew: "New product post", tplQuote: "Quote card", tplEvent: "Event cover", tplMenu: "Menu item",
  wSale: "SALE", wSaleSub: "30% off this week", wNew: "Just arrived", wNewSub: "Your product name", wQuote: "\u201cYour customer's words here\u201d", wQuoteBy: "Name, company",
  wEvent: "Grand opening", wEventSub: "Friday · 8 PM · Erbil", wMenu: "Hot chocolate", wMenuPrice: "4,000 IQD",
};
export type StudioText = typeof STUDIO_EN;

export const STUDIO_KU: StudioText = {
  tools: "ئامرازەکان", adjust: "ڕێکخستن", filters: "فلتەرەکان", crop: "بڕین و سووڕاندن", text: "نووسین", stickers: "ستیکەر و لۆگۆ", trim: "کورتکردنەوە و خێرایی",
  undo: "گەڕانەوە", redo: "دووبارەکردنەوە", open: "کردنەوەی وێنە یان ڤیدیۆ", compare: "دابگرە بۆ بەراورد", reset: "سەرلەنوێ", download: "داگرتن", saveFiles: "پاشەکەوت لە فایلەکانم",
  brightness: "ڕووناکی", contrast: "جیاوازی", saturation: "تێری ڕەنگ", warmth: "گەرمی", hue: "گۆڕینی ڕەنگ", vignette: "تاریککردنی لێوار", blur: "لێڵی", auto: "باشترکردنی خۆکار",
  original: "ئەسڵی", pickSize: "قەبارەی گونجاو بۆ هەر پلاتفۆرمێک هەڵبژێرە.", post: "پۆست 1:1", feed: "فید 4:5", story: "ستۆری 9:16", youtube: "یوتیوب 16:9", rotate: "سووڕاندن 90°", flip: "هەڵگەڕاندنەوە",
  yourText: "نووسینەکەت", addText: "زیادکردنی نووسین", textLabel: "نووسین", size: "قەبارە", regular: "ئاسایی", bold: "ئەستوور", heavy: "زۆر ئەستوور", labelBg: "باکگراوندی نووسین", deleteText: "سڕینەوەی نووسین",
  textHint: "نووسین زیاد بکە، پاشان لەسەر وێنەکە ڕایبکێشە. کرتە لە نووسین بکە بۆ دەستکاری.", circle: "بازنە", star: "ئەستێرە", badge: "نیشانە", deleteSticker: "سڕینەوەی ستیکەر", logo: "لۆگۆی شۆشی لە گۆشەکەدا",
  clip: "کلیپ لە {a} چرکە تا {b} چرکە لە {d} چرکە", start: "دەستپێک", end: "کۆتایی", burned: "فلتەر و نووسین و ستیکەرەکان دەچنە ناو ڤیدیۆ هەناردەکراوەکەوە.",
  tip: "ئامۆژگاری: وێنە یان ڤیدیۆیەک لە مۆبایلەکەتەوە بکەرەوە. دەستکارییەکان لەسەر ئامێرەکەت دەمێننەوە تا پاشەکەوتیان دەکەیت.",
  exportingVideo: "ڤیدیۆ هەناردە دەکرێت. کلیپەکە یەک جار لێدەدرێت…", exporting: "هەناردە دەکرێت…", downloaded: "داگیرا.", saved: "لە فایلەکانت پاشەکەوت کرا.",
  noVideo: "ئەم وێبگەڕە ناتوانێت ڤیدیۆ هەناردە بکات. Chrome یان Safari تاقی بکەرەوە.", canvas: "وێنەی ژێر دەستکاری", colour: "ڕەنگ",
  templates: "داڕێژەکان", tplHint: "بە یەک دەستلێدان دیزاینێکی ئامادە. پاشان وشەکان بگۆڕە و ڕایانبکێشە.", frame: "چوارچێوە", frameNone: "بێ چوارچێوە", frameRails: "هێڵی لاکان", frameBorder: "لێوار",
  tplSale: "ستۆری داشکاندن", tplNew: "پۆستی بەرهەمی نوێ", tplQuote: "کارتی وتە", tplEvent: "بەرگی بۆنە", tplMenu: "خواردنی مینیو",
  wSale: "داشکاندن", wSaleSub: "30% داشکاندن ئەم هەفتەیە", wNew: "تازە گەیشت", wNewSub: "ناوی بەرهەمەکەت", wQuote: "«قسەی کڕیارەکەت لێرە»", wQuoteBy: "ناو، کۆمپانیا",
  wEvent: "کردنەوەی گەورە", wEventSub: "هەینی · 8ی ئێوارە · هەولێر", wMenu: "شوکولاتەی گەرم", wMenuPrice: "4,000 دینار",
};

export const STUDIO_AR: StudioText = {
  tools: "الأدوات", adjust: "ضبط", filters: "الفلاتر", crop: "قص وتدوير", text: "نص", stickers: "ملصقات وشعار", trim: "قص وسرعة",
  undo: "تراجع", redo: "إعادة", open: "افتح صورة أو فيديو", compare: "اضغط مطولاً للمقارنة", reset: "إعادة ضبط", download: "تنزيل", saveFiles: "حفظ في ملفاتي",
  brightness: "السطوع", contrast: "التباين", saturation: "التشبع", warmth: "الدفء", hue: "تغيير اللون", vignette: "تظليل الحواف", blur: "تمويه", auto: "تحسين تلقائي",
  original: "الأصلي", pickSize: "اختر المقاس المناسب لكل منصة.", post: "منشور 1:1", feed: "خلاصة 4:5", story: "ستوري 9:16", youtube: "يوتيوب 16:9", rotate: "تدوير 90°", flip: "قلب",
  yourText: "نصك", addText: "إضافة نص", textLabel: "النص", size: "الحجم", regular: "عادي", bold: "عريض", heavy: "عريض جداً", labelBg: "خلفية للنص", deleteText: "حذف النص",
  textHint: "أضف نصاً ثم اسحبه على الصورة. انقر على النص لتعديله.", circle: "دائرة", star: "نجمة", badge: "شارة", deleteSticker: "حذف الملصق", logo: "شعار شوشي في الزاوية",
  clip: "المقطع من {a} ث إلى {b} ث من {d} ث", start: "البداية", end: "النهاية", burned: "الفلاتر والنصوص والملصقات تُدمج في الفيديو المُصدَّر.",
  tip: "نصيحة: افتح صورة أو فيديو من هاتفك. تبقى التعديلات على جهازك حتى تحفظها.",
  exportingVideo: "جارٍ تصدير الفيديو. سيُشغَّل المقطع مرة واحدة…", exporting: "جارٍ التصدير…", downloaded: "تم التنزيل.", saved: "تم الحفظ في ملفاتك.",
  noVideo: "هذا المتصفح لا يستطيع تصدير الفيديو. جرّب Chrome أو Safari.", canvas: "الصورة قيد التعديل", colour: "اللون",
  templates: "القوالب", tplHint: "تصميم جاهز بلمسة واحدة. ثم غيّر الكلمات واسحبها.", frame: "الإطار", frameNone: "بدون إطار", frameRails: "خطوط جانبية", frameBorder: "حدود",
  tplSale: "ستوري تخفيضات", tplNew: "منشور منتج جديد", tplQuote: "بطاقة اقتباس", tplEvent: "غلاف فعالية", tplMenu: "صنف من المنيو",
  wSale: "تخفيضات", wSaleSub: "خصم 30% هذا الأسبوع", wNew: "وصل حديثاً", wNewSub: "اسم منتجك", wQuote: "«كلمات عميلك هنا»", wQuoteBy: "الاسم، الشركة",
  wEvent: "الافتتاح الكبير", wEventSub: "الجمعة · 8 مساءً · أربيل", wMenu: "شوكولاتة ساخنة", wMenuPrice: "4,000 دينار",
};

export const STUDIO_TEXT = { en: STUDIO_EN, ku: STUDIO_KU, ar: STUDIO_AR };
