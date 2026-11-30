import "server-only";
import { getLocale, type Locale } from "./i18n";

// Client portal texts in English, Kurdish (Sorani) and Arabic.
// Have a native speaker check the Kurdish and Arabic before launch.
const en = {
  nav: { support: "Support", projects: "My projects", projectsShort: "Projects", content: "Content calendar", contentShort: "Content", ideas: "Ideas", studio: "Shoshi Studio", studioShort: "Studio", files: "Files", invoices: "Invoices", brand: "Brand kit", profile: "My profile", website: "Website", install: "Install the app", logout: "Log out", notifications: "Notifications", more: "More", points: "points", client: "Client", shoot: "Book a shoot", shootShort: "Shoot", refer: "Invite a business" },
  jump: { placeholder: "Go to a page…", searchAll: "Search for “{q}”", none: "Nothing matches.", close: "Close", pages: "Pages", actions: "Quick", account: "Account" },
  side: { PRODUCTION: "Production", DEV: "Dev", BOTH: "Production + Dev" },
  stages: { PRODUCTION: ["Brief", "Shooting", "Editing", "Your review", "Delivered"], DEV: ["Plan", "Design", "Build", "Test", "Live"], BOTH: ["Brief", "Production", "Development", "Your review", "Delivered"] },
  home: {
    hi: "Hi", inProgress: (n: number) => `${n} project${n === 1 ? "" : "s"} in progress`, waiting: (n: number) => `${n} waiting for your approval`,
    newIdea: "Send a new idea", noProjects: "No projects yet. Send us an idea and we will start.", needsReview: "Needs your review", delivered: "Delivered", due: "Due",
    packages: "My packages", noPackage: "No monthly package.", seePackages: "See packages", perMonth: "/ month", reels: "Reels this month", designs: "Designs this month", usedOf: "{a} of {b}", full: "All used", over: "Extra",
    nextShoot: "Next shoot", noShoot: "No shoot booked.", bookShoot: "Book a shoot", toPay: "To pay", nothingToPay: "Nothing to pay. Thank you.", late: "Late", payNow: "Pay now",
    points: "Loyalty points", pointsNote: "You earn 1 point for every $10. 500 points = a free reel.",
  },
  project: {
    waitingReview: "Waiting for your review", contact: "Your contact", review: "Review", approve: "Approve and finish", whatChange: "What should we change?", askChanges: "Ask for changes",
    brief: "Brief", briefEmpty: "The team will add the brief here.", files: "Files", approved: "Approved", uploadRefs: "Upload references", uploading: "Uploading…", invoices: "Invoices",
  },
  player: {
    empty: "Nothing to review yet. The team will upload the first version here.", pinHint: "Click to pin a comment to this moment",
    videoHint: "Click the bar, or pause the video, to comment on that exact second.", download: "Download", noComments: "No comments yet.",
    commentAt: "Comment at", commentSpot: "Comment on this spot", commentImage: "Write a comment (click the image to pin it)", send: "Send comment", you: "You", comments: "Comments",
  },
  rate: { title: "How did we do?", sub: "Your review helps other businesses find us. We show it on our website after a quick check.", stars: "Stars", text: "Your words", textPh: "What did you like? What changed for your business?", name: "Show my name as", send: "Send review", thanks: "Thank you for your review!", pending: "We will show it on our website soon.", live: "It is on our website." },
  shoot: { prep: { title: "Get ready for your shoot", items: ["Clean and tidy the place, and turn off loud music", "Products clean, labels to the front, and enough stock for the shots", "People on camera ready, in your brand colours or uniform", "Logo and any text for the video added in your Brand kit", "One person from your team there to help us", "Parking or a door close by for our gear"], done: "{a} of {b} ready", allDone: "All ready" }, title: "Book a shoot", sub: "Pick a free day and time. We confirm within one working day.", day: "Day", free: "Free", busy: "Few places", full: "Full", closed: "Closed", time: "Start time", hours: "How long", hoursUnit: "hours", location: "Where", locationPh: "Address or Google Maps link", project: "For which project", none: "New shoot (no project yet)", note: "What should we film?", notePh: "Products, people, style, anything we should know", send: "Ask for this shoot", sending: "Sending…", sent: "Request sent. We will confirm soon.", mine: "Your shoots", empty: "No shoots booked yet.", status: { REQUESTED: "Waiting for us", CONFIRMED: "Confirmed", DECLINED: "Not possible" }, cancel: "Cancel request", pickDay: "Pick a free day and a start time.", badLocation: "Write where we should shoot.", badDay: "This day is full now. Please pick another one." },
  ideas: {
    title: "Ideas", sub: "Tell us what you want. Our AI helper writes a brief and a first price at once.", empty: "Your ideas will show here.",
    status: { NEW: "Waiting for quote", QUOTED: "Quote ready", ACCEPTED: "Started", DECLINED: "Closed" }, yes: "Yes, let's start", no: "No thanks", saidYes: "You said yes. We will start and send you the first invoice.", aiBrief: "AI brief", quote: "Quote", openProject: "Open project",
    form: {
      title: "Send a new idea", name: "Title", namePh: "Hot chocolate launch video", body: "Tell us your idea",
      bodyPh: "What do you want, where will you use it, any examples you like? Write in Kurdish, Arabic or English.",
      type: "Type", prod: "Production (video, montage, design)", dev: "Dev (website, app, system, hardware)", budget: "Budget in USD (optional)",
      links: "Links to examples (optional)", linksPh: "Instagram or YouTube links", files: "Photos, voice notes or files (optional)", send: "Send idea", errTitle: "Give your idea a short title.", errBody: "Tell us a bit more about your idea.", sent: "Idea sent. We will reply with a quote soon.", sending: "Sending…",
    },
  },
  files: { title: "Files", sub: "Everything we delivered, your uploads and your Studio edits.", upload: "Upload", uploading: "Uploading…", empty: "No files yet.", download: "Download",
    kind: { deliverable: "Final", draft: "Draft", reference: "Reference", studio: "Studio", brand: "Brand" } as Record<string, string> },
  invoices: {
    title: "Invoices", sub: "Pay by FIB, Qi Card, ZainCash, bank transfer or cash.", empty: "No invoices yet.", invoice: "Invoice", for: "For", due: "Due", amount: "Amount", status: "Status",
    print: "Print / PDF", paid: "Paid", partly: "Partly paid", balance: "Still to pay", paidSoFar: "Paid so far", toPay: "Total to pay", youPaid: (m: string) => `You paid by ${m}. We are confirming.`, iPaid: "I paid", method: "Payment method",
    gateway: "Online card payment (FIB / Qi Card gateway) will be switched on when Shoshi opens a merchant account.",
    st: { DRAFT: "Draft", SENT: "Waiting", PAID: "Paid", OVERDUE: "Late", CANCELLED: "Cancelled" } as Record<string, string>,
  },
  brand: { title: "Brand kit", sub: "Your colours and fonts. Our designers and Shoshi Studio use them automatically.", colors: "Colours (hex codes, comma separated)", fonts: "Fonts", save: "Save brand kit" },
  studio: { sub: "Edit your photos and videos. Your brand colours are ready in the colour picker." },
  support: { title: "Support", sub: "Something wrong with your website, app or system? Tell us here and follow the fix.", new: "Ask for help", what: "Short title", whatPh: "Contact form does not send on iPhone", body: "What happened?", bodyPh: "What did you do, what did you expect, and what happened? Add the page link if you can.", project: "Which project", none: "Not sure / other", priority: "How urgent", send: "Send", sending: "Sending…", errEmpty: "Write a short title and what happened.", mine: "Your tickets", empty: "No tickets. Everything is working.", reply: "Write a reply", replyBtn: "Send reply", close: "It is fixed, close it", you: "You", opened: "Opened", back: "All tickets", status: { OPEN: "Open", IN_PROGRESS: "We are on it", WAITING: "Waiting for you", DONE: "Fixed" }, prio: { LOW: "Low, when you can", NORMAL: "Normal", HIGH: "High, it hurts my work", URGENT: "Urgent, it is down" } },
  recap: { nav: "Monthly recap", title: "Your month with Shoshi", sub: "What we made for {company} in {month}.", posts: "Posts published", shoots: "Shoot days", files: "Files delivered", hours: "Hours our team worked for you", published: "Published this month", projects: "Your projects", next: "Coming next month", nextPosts: "{n} posts planned", nextShoots: "{n} shoots booked", none: "Nothing planned yet. Send us your ideas.", paid: "Paid this month", points: "Your loyalty points", thanks: "Thank you for working with us. Questions? Message us on WhatsApp any time.", print: "Print or save PDF", back: "Back", prev: "Previous month", nextMonth: "Next month" },
  start: { title: "Get the most from your portal", done: "{a} of {b} done", brand: "Add your brand colours and fonts", push: "Turn on notifications on your phone", idea: "Send us your first idea", shoot: "Book your first shoot", ticket: "Ask your first question in Support" },
  refer: { title: "Invite a business", sub: "Know a shop, clinic or company that needs videos, design or a website? Send them your link.", how: "When a business you sent becomes our client, you get {n} points. 500 points = a free reel.", link: "Your invite link", copy: "Copy", copied: "Copied", share: "Send on WhatsApp", shareText: "I work with Shoshi for our videos and design. They are very good. Get a price here:", mine: "Businesses you sent", empty: "Nobody yet. Your link is ready when you are.", status: { open: "Talking to us", won: "Became a client", lost: "Not this time" } },
  push: { title: "Notifications on this phone", sub: "Get a message on this phone or computer when something needs you.", on: "Turn on", off: "Turn off", isOn: "On. You will get a message here when something needs you.", blocked: "Notifications are blocked for this site. Allow them in your browser settings.", unsupported: "This browser cannot show notifications.", iphone: "On iPhone: Share, then \"Add to Home Screen\", then open Shoshi from there to turn this on." },
  notes: { title: "Notifications", readAll: "Mark all as read", empty: "No notifications." },
  content: {
    title: "Content calendar", sub: "Every post we plan for you this month. Check the ones waiting for your OK.", waiting: "Waiting for your OK",
    notePh: "Anything to change? (optional for approve)", approve: "Approve", approveAll: "Approve all {n}", change: "Ask for changes", empty: "No posts planned for this month yet.",
    date: "Date", post: "Post", where: "Where", status: "Status", yourNote: "Your note",
    st: { PLANNED: "Planned", IN_DESIGN: "Being made", CLIENT_REVIEW: "Waiting for you", APPROVED: "Approved", PUBLISHED: "Published" } as Record<string, string>,
  },
  profile: {
    title: "My profile", details: "My details", name: "Name", email: "Email (used to log in)", phone: "Phone or WhatsApp", save: "Save",
    pw: "Change password", current: "Current password", next: "New password (8+ characters)", again: "New password again",
  },
  error: { title: "Something went wrong", body: "Nothing was lost. Try again, and if it keeps happening tell the office.", retry: "Try again" },
  auth: {
    login: "Log in", loginSub: "Clients and Shoshi team use the same login.", email: "Email", password: "Password", loggingIn: "Logging in…",
    newClient: "New client?", createLink: "Create an account", regTitle: "Create a client account", regSub: "Send ideas, follow your projects and edit your photos and videos.",
    forgot: "Forgot your password?", askUs: "Message us on WhatsApp", forgotMsg: "Hello Shoshi, I forgot my portal password. My email is: ", name: "Your name", company: "Company or brand", phone: "Phone or WhatsApp", pw8: "Password (8+ characters)", creating: "Creating…", create: "Create account", already: "Already have one?",
  },
};

export type PortalDict = typeof en;

const ku: PortalDict = {
  nav: { support: "پشتگیری", projects: "پرۆژەکانم", projectsShort: "پرۆژەکان", content: "خشتەی ناوەڕۆک", contentShort: "ناوەڕۆک", ideas: "بیرۆکەکان", studio: "ستۆدیۆی شۆشی", studioShort: "ستۆدیۆ", files: "فایلەکان", invoices: "پسوولەکان", brand: "کیتی براند", profile: "پرۆفایلەکەم", website: "ماڵپەڕ", install: "دابەزاندنی ئەپ", logout: "چوونەدەرەوە", notifications: "ئاگادارکردنەوەکان", more: "زیاتر", points: "خاڵ", client: "کڕیار", shoot: "حجزکردنی وێنەگرتن", shootShort: "وێنەگرتن", refer: "بانگهێشتی بازرگانییەک بکە" },
  jump: { placeholder: "بڕۆ بۆ پەڕەیەک…", searchAll: "گەڕان بە دوای «{q}»", none: "هیچ شتێک نەدۆزرایەوە.", close: "داخستن", pages: "پەڕەکان", actions: "خێرا", account: "هەژمار" },
  side: { PRODUCTION: "بەرهەمهێنان", DEV: "پەرەپێدان", BOTH: "بەرهەمهێنان + پەرەپێدان" },
  stages: { PRODUCTION: ["پوختە", "وێنەگرتن", "مۆنتاژ", "پێداچوونەوەی تۆ", "ڕادەستکرا"], DEV: ["پلان", "دیزاین", "دروستکردن", "تاقیکردنەوە", "کارا"], BOTH: ["پوختە", "بەرهەمهێنان", "پەرەپێدان", "پێداچوونەوەی تۆ", "ڕادەستکرا"] },
  home: {
    hi: "سڵاو", inProgress: (n) => `${n} پرۆژە لە کاردایە`, waiting: (n) => `${n} چاوەڕێی ڕەزامەندی تۆیە`,
    newIdea: "بیرۆکەیەکی نوێ بنێرە", noProjects: "هێشتا پرۆژە نییە. بیرۆکەیەکمان بۆ بنێرە و دەست پێدەکەین.", needsReview: "پێویستی بە پێداچوونەوەی تۆیە", delivered: "ڕادەستکرا", due: "کۆتا وادە",
    packages: "پاکێجەکانم", noPackage: "پاکێجی مانگانەت نییە.", seePackages: "پاکێجەکان ببینە", perMonth: "/ مانگ", reels: "ڕیلەکانی ئەم مانگە", designs: "دیزاینەکانی ئەم مانگە", usedOf: "{a} لە {b}", full: "هەمووی بەکارهات", over: "زیادە",
    nextShoot: "وێنەگرتنی داهاتوو", noShoot: "هیچ وێنەگرتنێک حجز نەکراوە.", bookShoot: "حجزکردنی وێنەگرتن", toPay: "بۆ پارەدان", nothingToPay: "هیچ پارەیەک نەماوە. سوپاس.", late: "دواکەوتوو", payNow: "ئێستا پارە بدە",
    points: "خاڵی دڵسۆزی", pointsNote: "بۆ هەر ١٠ دۆلار ١ خاڵ وەردەگریت. ٥٠٠ خاڵ = ڕیڵێکی بەخۆڕایی.",
  },
  project: {
    waitingReview: "چاوەڕێی پێداچوونەوەی تۆیە", contact: "پەیوەندیکاری تۆ", review: "پێداچوونەوە", approve: "ڕەزامەندی و تەواوکردن", whatChange: "چی بگۆڕین؟", askChanges: "داوای گۆڕانکاری",
    brief: "پوختە", briefEmpty: "تیمەکە پوختەکە لێرە زیاد دەکات.", files: "فایلەکان", approved: "پەسەندکراو", uploadRefs: "بارکردنی نموونە", uploading: "بار دەکرێت…", invoices: "پسوولەکان",
  },
  player: {
    empty: "هێشتا هیچ بۆ پێداچوونەوە نییە. تیمەکە یەکەم وەشان لێرە بار دەکات.", pinHint: "کرتە بکە بۆ دانانی تێبینی لەم ساتەدا",
    videoHint: "کرتە لە هێڵەکە بکە، یان ڤیدیۆکە ڕابگرە، بۆ تێبینی لەسەر ئەو چرکەیە.", download: "داگرتن", noComments: "هێشتا تێبینی نییە.",
    commentAt: "تێبینی لە", commentSpot: "تێبینی لەسەر ئەم شوێنە", commentImage: "تێبینییەک بنووسە (کرتە لە وێنەکە بکە بۆ دیاریکردنی شوێن)", send: "ناردنی تێبینی", you: "تۆ", comments: "تێبینییەکان",
  },
  rate: { title: "کارەکەمان چۆن بوو؟", sub: "هەڵسەنگاندنەکەت یارمەتی بازرگانییەکانی تر دەدات بمانناسن. دوای پشکنینێکی خێرا لە ماڵپەڕەکەمان پیشانی دەدەین.", stars: "ئەستێرە", text: "قسەکانت", textPh: "چیت پێخۆش بوو؟ چی گۆڕا بۆ کارەکەت؟", name: "ناوم بەم شێوەیە پیشان بدە", send: "ناردنی هەڵسەنگاندن", thanks: "سوپاس بۆ هەڵسەنگاندنەکەت!", pending: "بەم زووانە لە ماڵپەڕەکەمان پیشانی دەدەین.", live: "لە ماڵپەڕەکەماندایە." },
  shoot: { prep: { title: "خۆت ئامادە بکە بۆ وێنەگرتن", items: ["شوێنەکە پاک و ڕێکخراو بکە، مۆسیقای بەرز بکوژێنەوە", "بەرهەمەکان پاک بن، لیبڵ بەرەو پێش، و بڕی پێویست بۆ وێنەکان", "ئەو کەسانەی لە کامێرادا دەردەکەون ئامادەبن، بە ڕەنگی براند یان یونیفۆرم", "لۆگۆ و هەر دەقێک بۆ ڤیدیۆکە لە کیتی براند زیاد بکە", "کەسێک لە تیمەکەت لەوێ بێت بۆ یارمەتیدانمان", "شوێنی ڕاگرتنی ئۆتۆمبێل یان دەرگایەکی نزیک بۆ ئامێرەکانمان"], done: "{a} لە {b} ئامادەیە", allDone: "هەمووی ئامادەیە" }, title: "حجزکردنی وێنەگرتن", sub: "ڕۆژ و کاتێکی بەتاڵ هەڵبژێرە. لە ماوەی یەک ڕۆژی کاردا پشتڕاستی دەکەینەوە.", day: "ڕۆژ", free: "بەتاڵ", busy: "جێی کەم", full: "پڕ", closed: "داخراو", time: "کاتی دەستپێک", hours: "چەند کاتژمێر", hoursUnit: "کاتژمێر", location: "لە کوێ", locationPh: "ناونیشان یان بەستەری Google Maps", project: "بۆ کام پرۆژە", none: "وێنەگرتنی نوێ (هێشتا پرۆژە نییە)", note: "چی وێنە بگرین؟", notePh: "بەرهەم، کەسەکان، ستایل، هەر شتێک پێویستە بیزانین", send: "داواکردنی ئەم وێنەگرتنە", sending: "دەنێردرێت…", sent: "داواکاری نێردرا. بەم زووانە پشتڕاستی دەکەینەوە.", mine: "وێنەگرتنەکانت", empty: "هێشتا هیچ وێنەگرتنێک حجز نەکراوە.", status: { REQUESTED: "چاوەڕێی ئێمەیە", CONFIRMED: "پشتڕاست کرایەوە", DECLINED: "ناکرێت" }, cancel: "هەڵوەشاندنەوەی داواکاری", pickDay: "ڕۆژێکی بەتاڵ و کاتی دەستپێک هەڵبژێرە.", badLocation: "بنووسە لە کوێ وێنە بگرین.", badDay: "ئەم ڕۆژە ئێستا پڕە. تکایە ڕۆژێکی تر هەڵبژێرە." },
  ideas: {
    title: "بیرۆکەکان", sub: "پێمان بڵێ چیت دەوێت. یاریدەدەری زیرەکمان یەکسەر پوختە و نرخێکی سەرەتایی دەنووسێت.", empty: "بیرۆکەکانت لێرە دەردەکەون.",
    status: { NEW: "چاوەڕێی نرخ", QUOTED: "نرخ ئامادەیە", ACCEPTED: "دەستی پێکرد", DECLINED: "داخرا" }, yes: "بەڵێ، با دەست پێبکەین", no: "نەخێر سوپاس", saidYes: "بەڵێت وت. دەست پێدەکەین و یەکەم پسوولەت بۆ دەنێرین.", aiBrief: "پوختەی زیرەک", quote: "نرخ", openProject: "کردنەوەی پرۆژە",
    form: {
      title: "بیرۆکەیەکی نوێ بنێرە", name: "ناونیشان", namePh: "ڤیدیۆی ناساندنی چۆکلێتی گەرم", body: "بیرۆکەکەت بۆمان باس بکە",
      bodyPh: "چیت دەوێت، لە کوێ بەکاری دەهێنیت، نموونەیەکت هەیە کە بەدڵت بێت؟ بە کوردی، عەرەبی یان ئینگلیزی بنووسە.",
      type: "جۆر", prod: "بەرهەمهێنان (ڤیدیۆ، مۆنتاژ، دیزاین)", dev: "پەرەپێدان (ماڵپەڕ، ئەپ، سیستەم، هاردوێر)", budget: "بودجە بە دۆلار (ئارەزوومەندانە)",
      links: "لینکی نموونە (ئارەزوومەندانە)", linksPh: "لینکی ئینستاگرام یان یوتیوب", files: "وێنە، تۆماری دەنگ یان فایل (ئارەزوومەندانە)", send: "ناردنی بیرۆکە", errTitle: "ناونیشانێکی کورت بۆ بیرۆکەکەت بنووسە.", errBody: "کەمێک زیاتر باسی بیرۆکەکەت بکە.", sent: "بیرۆکە نێردرا. بەم زووانە بە نرخەوە وەڵام دەدەینەوە.", sending: "دەنێردرێت…",
    },
  },
  files: { title: "فایلەکان", sub: "هەموو ئەوەی ڕادەستمان کردووە، ئەوەی تۆ بارت کردووە و دەستکارییەکانی ستۆدیۆ.", upload: "بارکردن", uploading: "بار دەکرێت…", empty: "هێشتا فایل نییە.", download: "داگرتن",
    kind: { deliverable: "کۆتایی", draft: "ڕەشنووس", reference: "نموونە", studio: "ستۆدیۆ", brand: "براند" } },
  invoices: {
    title: "پسوولەکان", sub: "پارەدان بە FIB، کارتی کی، زەین کاش، گواستنەوەی بانکی یان نەختینە.", empty: "هێشتا پسوولە نییە.", invoice: "پسوولە", for: "بۆ", due: "کۆتا وادە", amount: "بڕ", status: "دۆخ",
    print: "چاپ / PDF", paid: "دراوە", partly: "بەشێکی دراوە", balance: "ماوە بۆ دان", paidSoFar: "تا ئێستا دراوە", toPay: "کۆی پارەی دان", youPaid: (m) => `بە ${m} پارەت داوە. پشتڕاستی دەکەینەوە.`, iPaid: "پارەم دا", method: "شێوازی پارەدان",
    gateway: "پارەدانی ئۆنلاین (FIB / کارتی کی) کارا دەکرێت کاتێک شۆشی هەژماری بازرگانی دەکاتەوە.",
    st: { DRAFT: "ڕەشنووس", SENT: "چاوەڕێ", PAID: "دراوە", OVERDUE: "دواکەوتوو", CANCELLED: "هەڵوەشاوە" },
  },
  brand: { title: "کیتی براند", sub: "ڕەنگ و فۆنتەکانت. دیزاینەرەکانمان و ستۆدیۆی شۆشی خۆکارانە بەکاریان دەهێنن.", colors: "ڕەنگەکان (کۆدی hex، بە فاریزە جیا بکەرەوە)", fonts: "فۆنتەکان", save: "پاشەکەوتکردنی کیتی براند" },
  studio: { sub: "وێنە و ڤیدیۆکانت دەستکاری بکە. ڕەنگەکانی براندەکەت لە هەڵبژاردنی ڕەنگدا ئامادەن." },
  support: { title: "پشتگیری", sub: "کێشەیەک لە ماڵپەڕ، ئەپ یان سیستەمەکەتدا هەیە؟ لێرە پێمان بڵێ و چاککردنەکە بەدوادا بچۆ.", new: "داوای یارمەتی", what: "ناونیشانی کورت", whatPh: "فۆڕمی پەیوەندی لە ئایفۆن نانێردرێت", body: "چی ڕوویدا؟", bodyPh: "چیت کرد، چاوەڕێی چی بوویت، و چی ڕوویدا؟ ئەگەر دەتوانیت بەستەری پەڕەکە دابنێ.", project: "کام پرۆژە", none: "دڵنیا نیم / تر", priority: "چەند پەلەیە", send: "ناردن", sending: "دەنێردرێت…", errEmpty: "ناونیشانێکی کورت و ئەوەی ڕوویدا بنووسە.", mine: "داواکارییەکانت", empty: "هیچ داواکارییەک نییە. هەموو شتێک کار دەکات.", reply: "وەڵامێک بنووسە", replyBtn: "ناردنی وەڵام", close: "چاک بوو، دایبخە", you: "تۆ", opened: "کرایەوە", back: "هەموو داواکارییەکان", status: { OPEN: "کراوە", IN_PROGRESS: "خەریکین", WAITING: "چاوەڕێی تۆیە", DONE: "چاک کرا" }, prio: { LOW: "کەم، هەر کاتێک توانیت", NORMAL: "ئاسایی", HIGH: "بەرز، زیان بە کارەکەم دەگەیەنێت", URGENT: "زۆر پەلە، کار ناکات" } },
  recap: { nav: "پوختەی مانگانە", title: "مانگەکەت لەگەڵ شۆشی", sub: "ئەوەی لە {month} بۆ {company} دروستمان کرد.", posts: "پۆستی بڵاوکراوە", shoots: "ڕۆژی وێنەگرتن", files: "فایلی ڕادەستکراو", hours: "کاتژمێری کاری تیمەکەمان بۆ تۆ", published: "بڵاوکراوە لەم مانگەدا", projects: "پرۆژەکانت", next: "مانگی داهاتوو", nextPosts: "{n} پۆست پلان کراوە", nextShoots: "{n} وێنەگرتن حجز کراوە", none: "هێشتا هیچ پلان نەکراوە. بیرۆکەکانت بۆمان بنێرە.", paid: "پارەدراو لەم مانگەدا", points: "خاڵەکانی دڵسۆزیت", thanks: "سوپاس بۆ کارکردن لەگەڵمان. پرسیارت هەیە؟ هەر کاتێک لە واتسئاپ نامەمان بۆ بنێرە.", print: "چاپکردن یان پاشەکەوتکردن وەک PDF", back: "گەڕانەوە", prev: "مانگی پێشوو", nextMonth: "مانگی دواتر" },
  start: { title: "باشترین سوود لە پۆرتاڵەکەت وەربگرە", done: "{a} لە {b} تەواوە", brand: "ڕەنگ و فۆنتی براندەکەت زیاد بکە", push: "ئاگادارکردنەوە لەسەر مۆبایلەکەت چالاک بکە", idea: "یەکەم بیرۆکەت بۆمان بنێرە", shoot: "یەکەم وێنەگرتنت حجز بکە", ticket: "یەکەم پرسیارت لە پشتگیری بکە" },
  refer: { title: "بانگهێشتی بازرگانییەک بکە", sub: "دوکان، کلینیک یان کۆمپانیایەک دەناسیت کە پێویستی بە ڤیدیۆ، دیزاین یان ماڵپەڕ هەیە؟ بەستەرەکەتیان بۆ بنێرە.", how: "کاتێک بازرگانییەک کە ناردووتە دەبێتە کڕیارمان، {n} خاڵ وەردەگریت. 500 خاڵ = ڕیلێکی بەخۆڕایی.", link: "بەستەری بانگهێشتەکەت", copy: "کۆپی", copied: "کۆپی کرا", share: "ناردن لە واتسئاپ", shareText: "من لەگەڵ شۆشی کار دەکەم بۆ ڤیدیۆ و دیزاین. زۆر باشن. لێرە نرخ وەربگرە:", mine: "ئەو بازرگانییانەی ناردووتن", empty: "هێشتا کەس نییە. بەستەرەکەت ئامادەیە.", status: { open: "لە گفتوگۆداین", won: "بوو بە کڕیار", lost: "ئەمجارە نا" } },
  push: { title: "ئاگادارکردنەوە لەسەر ئەم مۆبایلە", sub: "کاتێک شتێک پێویستی بە تۆیە، نامەیەک لەسەر ئەم مۆبایل یان کۆمپیوتەرە وەربگرە.", on: "چالاککردن", off: "ناچالاککردن", isOn: "چالاکە. کاتێک شتێک پێویستی بە تۆیە لێرە نامە وەردەگریت.", blocked: "ئاگادارکردنەوە بۆ ئەم ماڵپەڕە داخراوە. لە ڕێکخستنی وێبگەڕەکەت ڕێگەی پێبدە.", unsupported: "ئەم وێبگەڕە ناتوانێت ئاگادارکردنەوە پیشان بدات.", iphone: "لە ئایفۆن: Share، پاشان «Add to Home Screen»، پاشان شۆشی لەوێوە بکەرەوە بۆ چالاککردنی ئەمە." },
  notes: { title: "ئاگادارکردنەوەکان", readAll: "هەمووی وەک خوێندراوە دابنێ", empty: "ئاگادارکردنەوە نییە." },
  content: {
    title: "خشتەی ناوەڕۆک", sub: "هەموو ئەو پۆستانەی ئەم مانگە بۆت پلان دەکەین. ئەوانەی چاوەڕێی ڕەزامەندی تۆن بپشکنە.", waiting: "چاوەڕێی ڕەزامەندی تۆ",
    notePh: "شتێک هەیە بگۆڕدرێت؟ (بۆ ڕەزامەندی پێویست نییە)", approve: "ڕەزامەندی", approveAll: "ڕەزامەندی بۆ هەموو {n}", change: "داوای گۆڕانکاری", empty: "هێشتا بۆ ئەم مانگە پۆست پلان نەکراوە.",
    date: "بەروار", post: "پۆست", where: "لە کوێ", status: "دۆخ", yourNote: "تێبینییەکەت",
    st: { PLANNED: "پلانکراو", IN_DESIGN: "دروست دەکرێت", CLIENT_REVIEW: "چاوەڕێی تۆ", APPROVED: "پەسەندکرا", PUBLISHED: "بڵاوکرایەوە" },
  },
  profile: {
    title: "پرۆفایلەکەم", details: "زانیارییەکانم", name: "ناو", email: "ئیمەیڵ (بۆ چوونەژوورەوە)", phone: "مۆبایل یان واتسئاپ", save: "پاشەکەوتکردن",
    pw: "گۆڕینی وشەی نهێنی", current: "وشەی نهێنی ئێستا", next: "وشەی نهێنی نوێ (٨+ پیت)", again: "دووبارە وشەی نهێنی نوێ",
  },
  error: { title: "هەڵەیەک ڕوویدا", body: "هیچ شتێک لەدەست نەچوو. دووبارە هەوڵ بدەرەوە، ئەگەر بەردەوام بوو بە نووسینگە بڵێ.", retry: "دووبارە هەوڵ بدە" },
  auth: {
    login: "چوونەژوورەوە", loginSub: "کڕیاران و تیمی شۆشی هەمان چوونەژوورەوە بەکاردەهێنن.", email: "ئیمەیڵ", password: "وشەی نهێنی", loggingIn: "چوونەژوورەوە…",
    newClient: "کڕیاری نوێیت؟", createLink: "هەژمارێک دروست بکە", regTitle: "دروستکردنی هەژماری کڕیار", regSub: "بیرۆکە بنێرە، پرۆژەکانت بەدوادا بچۆ و وێنە و ڤیدیۆکانت دەستکاری بکە.",
    forgot: "وشەی نهێنیت لەبیرچووە؟", askUs: "لە واتسئاپ نامەمان بۆ بنێرە", forgotMsg: "سڵاو شۆشی، وشەی نهێنی پۆرتاڵەکەمم لەبیرچووە. ئیمەیڵەکەم: ", name: "ناوت", company: "کۆمپانیا یان براند", phone: "مۆبایل یان واتسئاپ", pw8: "وشەی نهێنی (٨+ پیت)", creating: "دروست دەکرێت…", create: "دروستکردنی هەژمار", already: "پێشتر هەژمارت هەیە؟",
  },
};

const ar: PortalDict = {
  nav: { support: "الدعم", projects: "مشاريعي", projectsShort: "المشاريع", content: "تقويم المحتوى", contentShort: "المحتوى", ideas: "الأفكار", studio: "استوديو شوشي", studioShort: "الاستوديو", files: "الملفات", invoices: "الفواتير", brand: "هوية العلامة", profile: "ملفي الشخصي", website: "الموقع", install: "تثبيت التطبيق", logout: "تسجيل الخروج", notifications: "الإشعارات", more: "المزيد", points: "نقطة", client: "عميل", shoot: "احجز تصويراً", shootShort: "تصوير", refer: "ادعُ نشاطاً تجارياً" },
  jump: { placeholder: "انتقل إلى صفحة…", searchAll: "ابحث عن «{q}»", none: "لا توجد نتائج.", close: "إغلاق", pages: "الصفحات", actions: "سريع", account: "الحساب" },
  side: { PRODUCTION: "الإنتاج", DEV: "التطوير", BOTH: "الإنتاج + التطوير" },
  stages: { PRODUCTION: ["الملخص", "التصوير", "المونتاج", "مراجعتك", "تم التسليم"], DEV: ["الخطة", "التصميم", "البناء", "الاختبار", "يعمل"], BOTH: ["الملخص", "الإنتاج", "التطوير", "مراجعتك", "تم التسليم"] },
  home: {
    hi: "مرحباً", inProgress: (n) => `${n} مشروع قيد التنفيذ`, waiting: (n) => `${n} بانتظار موافقتك`,
    newIdea: "أرسل فكرة جديدة", noProjects: "لا توجد مشاريع بعد. أرسل لنا فكرة وسنبدأ.", needsReview: "يحتاج مراجعتك", delivered: "تم التسليم", due: "الموعد",
    packages: "باقاتي", noPackage: "لا توجد باقة شهرية.", seePackages: "شاهد الباقات", perMonth: "/ شهر", reels: "ريلز هذا الشهر", designs: "تصاميم هذا الشهر", usedOf: "{a} من {b}", full: "استُخدمت كلها", over: "إضافي",
    nextShoot: "التصوير القادم", noShoot: "لا يوجد تصوير محجوز.", bookShoot: "احجز تصويراً", toPay: "للدفع", nothingToPay: "لا يوجد ما تدفعه. شكراً لك.", late: "متأخر", payNow: "ادفع الآن",
    points: "نقاط الولاء", pointsNote: "تحصل على نقطة لكل 10 دولار. 500 نقطة = ريلز مجاني.",
  },
  project: {
    waitingReview: "بانتظار مراجعتك", contact: "مسؤول التواصل", review: "المراجعة", approve: "موافقة وإنهاء", whatChange: "ماذا نغيّر؟", askChanges: "طلب تعديلات",
    brief: "الملخص", briefEmpty: "سيضيف الفريق الملخص هنا.", files: "الملفات", approved: "معتمد", uploadRefs: "رفع أمثلة", uploading: "جارٍ الرفع…", invoices: "الفواتير",
  },
  player: {
    empty: "لا يوجد شيء للمراجعة بعد. سيرفع الفريق النسخة الأولى هنا.", pinHint: "انقر لتثبيت تعليق على هذه اللحظة",
    videoHint: "انقر على الشريط، أو أوقف الفيديو، للتعليق على تلك الثانية بالضبط.", download: "تنزيل", noComments: "لا توجد تعليقات بعد.",
    commentAt: "تعليق عند", commentSpot: "تعليق على هذا المكان", commentImage: "اكتب تعليقاً (انقر على الصورة لتحديد المكان)", send: "إرسال التعليق", you: "أنت", comments: "التعليقات",
  },
  rate: { title: "كيف كان عملنا؟", sub: "تقييمك يساعد الشركات الأخرى على معرفتنا. نعرضه على موقعنا بعد مراجعة سريعة.", stars: "النجوم", text: "كلماتك", textPh: "ماذا أعجبك؟ وما الذي تغيّر في عملك؟", name: "اعرض اسمي هكذا", send: "إرسال التقييم", thanks: "شكراً على تقييمك!", pending: "سنعرضه على موقعنا قريباً.", live: "إنه على موقعنا." },
  shoot: { prep: { title: "استعد لجلسة التصوير", items: ["نظّف المكان ورتّبه، وأطفئ الموسيقى العالية", "منتجات نظيفة، الملصقات للأمام، وكمية كافية للتصوير", "الأشخاص أمام الكاميرا جاهزون بألوان علامتك أو الزي الموحد", "أضف الشعار وأي نص للفيديو في هوية العلامة", "شخص من فريقك موجود لمساعدتنا", "موقف سيارة أو باب قريب لمعداتنا"], done: "{a} من {b} جاهز", allDone: "كل شيء جاهز" }, title: "احجز تصويراً", sub: "اختر يوماً ووقتاً متاحين. نؤكد خلال يوم عمل واحد.", day: "اليوم", free: "متاح", busy: "أماكن قليلة", full: "ممتلئ", closed: "مغلق", time: "وقت البدء", hours: "المدة", hoursUnit: "ساعات", location: "المكان", locationPh: "العنوان أو رابط Google Maps", project: "لأي مشروع", none: "تصوير جديد (بدون مشروع بعد)", note: "ماذا نصوّر؟", notePh: "المنتجات، الأشخاص، الأسلوب، أي شيء يجب أن نعرفه", send: "اطلب هذا التصوير", sending: "جارٍ الإرسال…", sent: "تم إرسال الطلب. سنؤكد قريباً.", mine: "مواعيد التصوير", empty: "لا يوجد تصوير محجوز بعد.", status: { REQUESTED: "بانتظارنا", CONFIRMED: "مؤكد", DECLINED: "غير ممكن" }, cancel: "إلغاء الطلب", pickDay: "اختر يوماً متاحاً ووقت بدء.", badLocation: "اكتب أين نصوّر.", badDay: "هذا اليوم ممتلئ الآن. يرجى اختيار يوم آخر." },
  ideas: {
    title: "الأفكار", sub: "أخبرنا بما تريد. مساعدنا الذكي يكتب ملخصاً وسعراً أولياً فوراً.", empty: "ستظهر أفكارك هنا.",
    status: { NEW: "بانتظار السعر", QUOTED: "السعر جاهز", ACCEPTED: "بدأ العمل", DECLINED: "مغلق" }, yes: "نعم، لنبدأ", no: "لا شكراً", saidYes: "وافقت. سنبدأ ونرسل لك الفاتورة الأولى.", aiBrief: "الملخص الذكي", quote: "السعر", openProject: "فتح المشروع",
    form: {
      title: "أرسل فكرة جديدة", name: "العنوان", namePh: "فيديو إطلاق الشوكولاتة الساخنة", body: "أخبرنا بفكرتك",
      bodyPh: "ماذا تريد، وأين ستستخدمه، وهل لديك أمثلة تعجبك؟ اكتب بالكردية أو العربية أو الإنجليزية.",
      type: "النوع", prod: "الإنتاج (فيديو، مونتاج، تصميم)", dev: "التطوير (موقع، تطبيق، نظام، أجهزة)", budget: "الميزانية بالدولار (اختياري)",
      links: "روابط أمثلة (اختياري)", linksPh: "روابط إنستغرام أو يوتيوب", files: "صور أو رسائل صوتية أو ملفات (اختياري)", send: "إرسال الفكرة", errTitle: "أعطِ فكرتك عنواناً قصيراً.", errBody: "أخبرنا المزيد عن فكرتك.", sent: "تم إرسال الفكرة. سنرد بعرض سعر قريباً.", sending: "جارٍ الإرسال…",
    },
  },
  files: { title: "الملفات", sub: "كل ما سلّمناه، وما رفعته أنت، وتعديلاتك في الاستوديو.", upload: "رفع", uploading: "جارٍ الرفع…", empty: "لا توجد ملفات بعد.", download: "تنزيل",
    kind: { deliverable: "نهائي", draft: "مسودة", reference: "مثال", studio: "استوديو", brand: "هوية" } },
  invoices: {
    title: "الفواتير", sub: "ادفع عبر FIB أو كي كارد أو زين كاش أو تحويل بنكي أو نقداً.", empty: "لا توجد فواتير بعد.", invoice: "الفاتورة", for: "مقابل", due: "الاستحقاق", amount: "المبلغ", status: "الحالة",
    print: "طباعة / PDF", paid: "مدفوعة", partly: "مدفوعة جزئياً", balance: "المتبقي للدفع", paidSoFar: "المدفوع حتى الآن", toPay: "إجمالي المستحق", youPaid: (m) => `دفعت عبر ${m}. نحن نتحقق من ذلك.`, iPaid: "دفعت", method: "طريقة الدفع",
    gateway: "سيتم تفعيل الدفع الإلكتروني (FIB / كي كارد) عندما تفتح شوشي حساب تاجر.",
    st: { DRAFT: "مسودة", SENT: "بانتظار الدفع", PAID: "مدفوعة", OVERDUE: "متأخرة", CANCELLED: "ملغاة" },
  },
  brand: { title: "هوية العلامة", sub: "ألوانك وخطوطك. يستخدمها مصممونا واستوديو شوشي تلقائياً.", colors: "الألوان (رموز hex مفصولة بفواصل)", fonts: "الخطوط", save: "حفظ هوية العلامة" },
  studio: { sub: "عدّل صورك وفيديوهاتك. ألوان علامتك جاهزة في منتقي الألوان." },
  support: { title: "الدعم", sub: "هل هناك مشكلة في موقعك أو تطبيقك أو نظامك؟ أخبرنا هنا وتابع الإصلاح.", new: "اطلب المساعدة", what: "عنوان قصير", whatPh: "نموذج التواصل لا يُرسل على الآيفون", body: "ماذا حدث؟", bodyPh: "ماذا فعلت، وماذا توقعت، وماذا حدث؟ أضف رابط الصفحة إن أمكن.", project: "أي مشروع", none: "لست متأكداً / غير ذلك", priority: "مدى الاستعجال", send: "إرسال", sending: "جارٍ الإرسال…", errEmpty: "اكتب عنواناً قصيراً وما حدث.", mine: "طلباتك", empty: "لا توجد طلبات. كل شيء يعمل.", reply: "اكتب رداً", replyBtn: "إرسال الرد", close: "تم الإصلاح، أغلقه", you: "أنت", opened: "فُتح", back: "كل الطلبات", status: { OPEN: "مفتوح", IN_PROGRESS: "نعمل عليه", WAITING: "بانتظارك", DONE: "تم الإصلاح" }, prio: { LOW: "منخفض، عندما تستطيع", NORMAL: "عادي", HIGH: "مرتفع، يضر بعملي", URGENT: "عاجل، متوقف" } },
  recap: { nav: "الملخص الشهري", title: "شهرك مع شوشي", sub: "ما صنعناه لـ {company} في {month}.", posts: "منشورات نُشرت", shoots: "أيام تصوير", files: "ملفات سُلّمت", hours: "ساعات عمل فريقنا لك", published: "نُشر هذا الشهر", projects: "مشاريعك", next: "الشهر القادم", nextPosts: "{n} منشورات مخططة", nextShoots: "{n} جلسات تصوير محجوزة", none: "لا شيء مخطط بعد. أرسل لنا أفكارك.", paid: "المدفوع هذا الشهر", points: "نقاط الولاء", thanks: "شكراً لعملك معنا. لديك سؤال؟ راسلنا على واتساب في أي وقت.", print: "طباعة أو حفظ PDF", back: "رجوع", prev: "الشهر السابق", nextMonth: "الشهر التالي" },
  start: { title: "استفد أكثر من بوابتك", done: "{a} من {b} مكتمل", brand: "أضف ألوان وخطوط علامتك", push: "فعّل الإشعارات على هاتفك", idea: "أرسل لنا فكرتك الأولى", shoot: "احجز أول جلسة تصوير", ticket: "اطرح سؤالك الأول في الدعم" },
  refer: { title: "ادعُ نشاطاً تجارياً", sub: "تعرف متجراً أو عيادة أو شركة تحتاج فيديو أو تصميماً أو موقعاً؟ أرسل لهم رابطك.", how: "عندما يصبح النشاط الذي أرسلته عميلاً لدينا، تحصل على {n} نقطة. 500 نقطة = ريل مجاني.", link: "رابط دعوتك", copy: "نسخ", copied: "تم النسخ", share: "إرسال عبر واتساب", shareText: "أتعامل مع شوشي لفيديوهاتنا وتصاميمنا. ممتازون. اطلب سعراً من هنا:", mine: "الأنشطة التي أرسلتها", empty: "لا أحد بعد. رابطك جاهز متى شئت.", status: { open: "نتحدث معهم", won: "أصبح عميلاً", lost: "ليس هذه المرة" } },
  push: { title: "الإشعارات على هذا الهاتف", sub: "استلم رسالة على هذا الهاتف أو الكمبيوتر عندما يحتاجك شيء.", on: "تفعيل", off: "إيقاف", isOn: "مفعّل. ستصلك رسالة هنا عندما يحتاجك شيء.", blocked: "الإشعارات محظورة لهذا الموقع. اسمح بها من إعدادات المتصفح.", unsupported: "هذا المتصفح لا يستطيع عرض الإشعارات.", iphone: "على الآيفون: مشاركة، ثم «إضافة إلى الشاشة الرئيسية»، ثم افتح شوشي من هناك لتفعيل هذا." },
  notes: { title: "الإشعارات", readAll: "تعليم الكل كمقروء", empty: "لا توجد إشعارات." },
  content: {
    title: "تقويم المحتوى", sub: "كل منشور نخطط له لك هذا الشهر. راجع المنشورات التي تنتظر موافقتك.", waiting: "بانتظار موافقتك",
    notePh: "هل هناك ما يجب تغييره؟ (اختياري عند الموافقة)", approve: "موافقة", approveAll: "الموافقة على الكل ({n})", change: "طلب تعديلات", empty: "لا توجد منشورات مخططة لهذا الشهر بعد.",
    date: "التاريخ", post: "المنشور", where: "المنصة", status: "الحالة", yourNote: "ملاحظتك",
    st: { PLANNED: "مخطط", IN_DESIGN: "قيد التنفيذ", CLIENT_REVIEW: "بانتظارك", APPROVED: "معتمد", PUBLISHED: "منشور" },
  },
  profile: {
    title: "ملفي الشخصي", details: "بياناتي", name: "الاسم", email: "البريد الإلكتروني (لتسجيل الدخول)", phone: "الهاتف أو واتساب", save: "حفظ",
    pw: "تغيير كلمة المرور", current: "كلمة المرور الحالية", next: "كلمة مرور جديدة (8 أحرف أو أكثر)", again: "كلمة المرور الجديدة مرة أخرى",
  },
  error: { title: "حدث خطأ ما", body: "لم يضِع شيء. حاول مرة أخرى، وإذا تكرر الأمر أخبر المكتب.", retry: "حاول مرة أخرى" },
  auth: {
    login: "تسجيل الدخول", loginSub: "العملاء وفريق شوشي يستخدمون نفس صفحة الدخول.", email: "البريد الإلكتروني", password: "كلمة المرور", loggingIn: "جارٍ الدخول…",
    newClient: "عميل جديد؟", createLink: "أنشئ حساباً", regTitle: "إنشاء حساب عميل", regSub: "أرسل أفكارك، وتابع مشاريعك، وعدّل صورك وفيديوهاتك.",
    forgot: "نسيت كلمة المرور؟", askUs: "راسلنا على واتساب", forgotMsg: "مرحباً شوشي، نسيت كلمة مرور البوابة. بريدي هو: ", name: "اسمك", company: "الشركة أو العلامة", phone: "الهاتف أو واتساب", pw8: "كلمة المرور (8 أحرف أو أكثر)", creating: "جارٍ الإنشاء…", create: "إنشاء الحساب", already: "لديك حساب؟",
  },
};

const DICTS: Record<Locale, PortalDict> = { en, ku, ar };

export async function getPortalDict() {
  const locale = await getLocale();
  return { p: DICTS[locale], locale, dir: (locale === "en" ? "ltr" : "rtl") as "ltr" | "rtl" };
}

/** Dates in the visitor's language (Kurdish uses Arabic-script month names via ckb). */
export function dateIn(locale: Locale, d: Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  if (!d) return "—";
  const tag = locale === "ku" ? "ckb-IQ" : locale === "ar" ? "ar-IQ" : "en-GB";
  return new Date(d).toLocaleDateString(tag, { ...opts, numberingSystem: "latn" });
}
