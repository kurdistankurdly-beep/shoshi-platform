/* Demo data so every screen has something real to show.
   Run: npm run db:reset   (wipes the database, then seeds)
   All demo accounts use the password: shoshi123 */
import { PrismaClient, type Role, type Side } from "@prisma/client";
import bcrypt from "bcryptjs";
import { mkdir, copyFile, stat } from "node:fs/promises";
import path from "node:path";

const db = new PrismaClient();
const now = new Date();
const daysFromNow = (n: number, h = 10) => {
  const d = new Date(now);
  d.setDate(d.getDate() + n);
  d.setHours(h, 0, 0, 0);
  return d;
};
const monthsAgo = (m: number, day = 5) => new Date(now.getFullYear(), now.getMonth() - m, day, 12);

async function main() {
  const hash = await bcrypt.hash("shoshi123", 10);

  const staff: { email: string; name: string; role: Role; hourlyCost: number; monthlySalary: number }[] = [
    { email: "owner@shoshi.local", name: "Hassan", role: "OWNER", hourlyCost: 0, monthlySalary: 0 },
    { email: "manager@shoshi.local", name: "Dilan", role: "MANAGER", hourlyCost: 8, monthlySalary: 1100 },
    { email: "aram@shoshi.local", name: "Aram", role: "VIDEOGRAPHER", hourlyCost: 7, monthlySalary: 950 },
    { email: "shilan@shoshi.local", name: "Shilan", role: "EDITOR", hourlyCost: 7, monthlySalary: 900 },
    { email: "rebaz@shoshi.local", name: "Rebaz", role: "DESIGNER", hourlyCost: 6, monthlySalary: 800 },
    { email: "karwan@shoshi.local", name: "Karwan", role: "DEVELOPER", hourlyCost: 9, monthlySalary: 1200 },
  ];
  const u: Record<string, { id: string }> = {};
  for (const s of staff) {
    u[s.name] = await db.user.create({ data: { ...s, passwordHash: hash } });
  }

  const clientsData = [
    { email: "lana@client.local", name: "Lana", company: "Lana Café", city: "Erbil", industry: "Food and drink", colors: ["#6b3f22", "#f5c842", "#ffffff"] },
    { email: "nova@client.local", name: "Dr. Sara", company: "Nova Clinic", city: "Sulaymaniyah", industry: "Health", colors: ["#1b6fa8", "#ffffff"] },
    { email: "zagros@client.local", name: "Kamal", company: "Zagros Motors", city: "Erbil", industry: "Automotive", colors: ["#111111", "#d2452c"] },
    { email: "school@client.local", name: "Shno", company: "Hawler School", city: "Erbil", industry: "Education", colors: ["#2e9e62", "#ffffff"] },
    { email: "tours@client.local", name: "Rawand", company: "Kurd Tours", city: "Duhok", industry: "Travel", colors: ["#4bb8d0", "#e8622c"] },
  ];
  const c: Record<string, { id: string; userId: string | null }> = {};
  for (const cd of clientsData) {
    const user = await db.user.create({ data: { email: cd.email, name: cd.name, role: "CLIENT", passwordHash: hash } });
    c[cd.company] = await db.client.create({
      data: {
        userId: user.id,
        company: cd.company,
        contact: cd.name,
        email: cd.email,
        phone: "+964 750 000 0000",
        city: cd.city,
        industry: cd.industry,
        points: Math.floor(Math.random() * 400),
        brandKit: { colors: cd.colors, fonts: ["Montserrat"] },
      },
    });
  }

  // Packages
  const pk = async (
    slug: string, side: Side, nameEn: string, priceUsd: number | null, priceUnit: string, features: string[], popular = false, sortOrder = 0,
    nameKu?: string, nameAr?: string,
  ) => db.package.create({ data: { slug, side, nameEn, nameKu, nameAr, priceUsd, priceUnit, features: { en: features }, popular, sortOrder } });

  const pStarter = await pk("starter-social", "PRODUCTION", "Starter Social", 450, "month", ["8 short reels", "12 social designs", "1 revision round each", "Monthly content plan"], false, 1, "سۆشیاڵی سەرەتا", "سوشيال البداية");
  const pBoost = await pk("brand-boost", "PRODUCTION", "Brand Boost", 1200, "month", ["1 shoot day", "15 reels + 20 designs", "1 brand video", "Ads management basics"], true, 2, "بەهێزکردنی براند", "تعزيز العلامة");
  await pk("event-coverage", "PRODUCTION", "Event Coverage", 350, "event", ["Shooting team of 2", "Same-day highlight edit", "100+ edited photos", "Drone add-on"], false, 3, "داپۆشینی بۆنە", "تغطية المناسبات");
  const pSite = await pk("launch-site", "DEV", "Launch Site", 600, "from", ["5-page website", "Kurdish, Arabic, English", "Hosting setup", "1 month support"], false, 1, "ماڵپەڕی دەستپێک", "موقع الانطلاق");
  const pSystem = await pk("business-system", "DEV", "Business System", 2500, "from", ["Custom dashboard", "Accounts and invoices", "Staff roles", "Training for your team"], true, 2, "سیستەمی کار", "نظام الأعمال");
  await pk("app-hardware", "DEV", "App + Hardware", null, "once", ["iOS and Android app", "Devices, cameras, IoT", "Installation on site", "Yearly maintenance"], false, 3, "ئەپ + هاردوێر", "تطبيق + أجهزة");
  await pk("full-growth", "BOTH", "Full Growth", 1800, "month", ["Website + hosting", "10 reels + 15 designs a month", "Ads management", "Monthly results report"], true, 1, "گەشەی تەواو", "النمو الكامل");
  await pk("new-business-kit", "BOTH", "New Business Kit", 2200, "once", ["Logo and brand identity", "Website", "Launch video", "Social media setup"], false, 2, "کیتی کاری نوێ", "حزمة العمل الجديد");

  await db.offer.createMany({
    data: [
      { side: "PRODUCTION", titleEn: "New year offer: 20% off Brand Boost", titleKu: "ئۆفەری ساڵی نوێ: ٢٠٪ داشکاندن", titleAr: "عرض رأس السنة: خصم 20%", bodyEn: "Book a 3-month Brand Boost before 31 December and get a free brand video.", badge: "-20%", endsAt: new Date(now.getFullYear(), 11, 31) },
      { side: "DEV", titleEn: "Free website check", titleKu: "پشکنینی بەخۆڕایی ماڵپەڕ", titleAr: "فحص مجاني للموقع", bodyEn: "We review your site speed, design and Google ranking and send you a report.", badge: "Free" },
    ],
  });

  await db.portfolioItem.createMany({
    data: [
      { side: "PRODUCTION", title: "Winter menu reel", category: "reel", client: "Lana Café", summary: "15-second reel, 120k views in a week", color: "orange", featured: true, sortOrder: 1 },
      { side: "PRODUCTION", title: "Brand identity", category: "brand", client: "Rojava Bakery", summary: "Logo, colours, packaging", color: "teal", featured: true, sortOrder: 2 },
      { side: "PRODUCTION", title: "Wedding film", category: "event", client: "Private", summary: "Same-day highlight edit", color: "yellow", featured: true, sortOrder: 3 },
      { side: "DEV", title: "Clinic booking app", category: "app", client: "Nova Clinic", summary: "Online booking for 6 doctors", color: "teal", featured: true, sortOrder: 4 },
      { side: "DEV", title: "School website", category: "web", client: "Hawler School", summary: "3 languages, news, admissions", color: "orange", sortOrder: 5 },
      { side: "PRODUCTION", title: "Promo film", category: "reel", client: "Kurd Tours", summary: "Drone and travel film", color: "teal", sortOrder: 6 },
      { side: "DEV", title: "Showroom screens", category: "hardware", client: "Zagros Motors", summary: "4 smart screens with live offers", color: "yellow", sortOrder: 7 },
      { side: "DEV", title: "Stock and sales system", category: "system", client: "City Pharmacy", summary: "Stock, sales and staff in one dashboard", color: "orange", sortOrder: 8 },
    ],
  });

  // Projects
  const proj = await Promise.all([
    db.project.create({ data: { code: "PR-1001", title: "Winter menu reel", side: "PRODUCTION", service: "montage", status: "REVIEW", stage: 3, clientId: c["Lana Café"].id, packageId: pBoost.id, managerId: u.Dilan.id, priceUsd: 1200, budgetHours: 60, extraCostUsd: 80, dueDate: daysFromNow(2), brief: "15-second vertical reel for the new hot chocolate. Warm, cosy, golden light, steam close-ups." } }),
    db.project.create({ data: { code: "DV-1002", title: "Company website", side: "DEV", service: "web", status: "IN_PROGRESS", stage: 2, clientId: c["Hawler School"].id, packageId: pSite.id, managerId: u.Dilan.id, priceUsd: 1250, budgetHours: 80, dueDate: daysFromNow(14), brief: "School website in Kurdish, Arabic and English with news and admissions form." } }),
    db.project.create({ data: { code: "PR-1003", title: "Promo film", side: "PRODUCTION", service: "video", status: "IN_PROGRESS", stage: 2, clientId: c["Kurd Tours"].id, managerId: u.Dilan.id, priceUsd: 1400, budgetHours: 70, extraCostUsd: 450, dueDate: daysFromNow(6), brief: "2-minute promo of Duhok and Amedi trips. Drone shots, local music." } }),
    db.project.create({ data: { code: "DV-1004", title: "Booking app (phase 1)", side: "DEV", service: "app", status: "IN_PROGRESS", stage: 2, clientId: c["Nova Clinic"].id, packageId: pSystem.id, managerId: u.Karwan.id, priceUsd: 1800, budgetHours: 120, dueDate: daysFromNow(20), brief: "Patients book online, doctors see their day, reception manages walk-ins." } }),
    db.project.create({ data: { code: "PR-1005", title: "Showroom event coverage", side: "PRODUCTION", service: "video", status: "DELIVERED", stage: 4, clientId: c["Zagros Motors"].id, managerId: u.Dilan.id, priceUsd: 700, budgetHours: 30, extraCostUsd: 40, dueDate: daysFromNow(-10), startDate: daysFromNow(-20) } }),
    db.project.create({ data: { code: "PR-1006", title: "December social posts", side: "PRODUCTION", service: "design", status: "IN_PROGRESS", stage: 1, clientId: c["Lana Café"].id, packageId: pBoost.id, managerId: u.Dilan.id, priceUsd: 0, budgetHours: 20, dueDate: daysFromNow(9) } }),
  ]);
  const [reel, site, promo, booking, event, posts] = proj;

  await db.subscription.create({ data: { clientId: c["Lana Café"].id, packageId: pBoost.id, priceUsd: 1200, startDate: monthsAgo(3, 1) } });
  await db.subscription.create({ data: { clientId: c["Zagros Motors"].id, packageId: pStarter.id, priceUsd: 450, startDate: monthsAgo(5, 1) } });

  // Tasks
  const T = (
    title: string, role: Role, assignee: string, side: Side, projectId: string | null, dueIn: number, status: "TODO" | "IN_PROGRESS" | "DONE", extra: Record<string, unknown> = {},
  ) =>
    db.task.create({
      data: {
        title, role, side, status, projectId, assigneeId: u[assignee].id, creatorId: u.Dilan.id, dueAt: daysFromNow(dueIn, 10 + Math.abs(dueIn % 6)),
        completedAt: status === "DONE" ? daysFromNow(-1) : null, ...extra,
      },
    });
  await Promise.all([
    T("Shoot winter menu at Lana Café", "VIDEOGRAPHER", "Aram", "PRODUCTION", posts.id, 0, "TODO", { location: "Lana Café, 100m Street, Erbil", details: "Gear: FX3, 35mm, 2 lights", priority: "HIGH", checklist: [{ text: "Hot chocolate close-ups", done: false }, { text: "Barista pouring", done: false }, { text: "Exterior at night", done: false }] }),
    T("Drone shots in Amedi", "VIDEOGRAPHER", "Aram", "PRODUCTION", promo.id, 1, "TODO", { location: "Amedi", details: "Check wind before leaving" }),
    T("Upload showroom footage", "VIDEOGRAPHER", "Aram", "PRODUCTION", event.id, -2, "DONE"),
    T("Edit winter menu reel v2", "EDITOR", "Shilan", "PRODUCTION", reel.id, 1, "IN_PROGRESS", { details: "Fix the 2 client comments", priority: "HIGH" }),
    T("Colour grade promo film", "EDITOR", "Shilan", "PRODUCTION", promo.id, 4, "TODO", { details: "Use the warm travel LUT" }),
    T("Subtitles Kurdish and Arabic", "EDITOR", "Shilan", "PRODUCTION", promo.id, -1, "IN_PROGRESS", { priority: "URGENT" }),
    T("12 December social posts", "DESIGNER", "Rebaz", "PRODUCTION", posts.id, 3, "IN_PROGRESS", { details: "Use Lana Café brand kit" }),
    T("Logo concepts for Rojava Bakery", "DESIGNER", "Rebaz", "PRODUCTION", null, 5, "TODO", { details: "3 directions" }),
    T("Website UI screens", "DESIGNER", "Rebaz", "DEV", site.id, -4, "DONE"),
    T("Booking calendar API", "DEVELOPER", "Karwan", "DEV", booking.id, 0, "IN_PROGRESS", { details: "Bug: double bookings at 10:00", priority: "HIGH" }),
    T("Admissions form with file upload", "DEVELOPER", "Karwan", "DEV", site.id, 3, "TODO"),
    T("Deploy staging site", "DEVELOPER", "Karwan", "DEV", site.id, -3, "DONE"),
    T("Send quote to City Pharmacy", "MANAGER", "Dilan", "DEV", null, 0, "TODO"),
  ]);

  // Time logs (drive project profit)
  const logs: [string, string, number][] = [
    ["Aram", reel.id, 600], ["Shilan", reel.id, 1500], ["Rebaz", reel.id, 240],
    ["Rebaz", site.id, 900], ["Karwan", site.id, 1800],
    ["Aram", promo.id, 1500], ["Shilan", promo.id, 2700], ["Dilan", promo.id, 600],
    ["Karwan", booking.id, 4200], ["Rebaz", booking.id, 600],
    ["Aram", event.id, 900], ["Shilan", event.id, 600],
    ["Rebaz", posts.id, 420],
  ];
  for (const [who, projectId, minutes] of logs) {
    await db.timeLog.create({ data: { userId: u[who].id, projectId, minutes, date: daysFromNow(-Math.floor(Math.random() * 10)) } });
  }

  // Review comments on the reel
  const lanaUser = c["Lana Café"].userId!;
  const root = path.resolve(process.env.UPLOAD_DIR ?? "./uploads");
  await mkdir(path.join(root, "demo"), { recursive: true });
  const demoFile = async (name: string, mime: string, kind: string, projectId: string, uploader: string) => {
    const key = `demo/${name}`;
    await copyFile(path.join(__dirname, "demo", name), path.join(root, key));
    const size = (await stat(path.join(root, key))).size;
    return db.fileAsset.create({ data: { name, mime, size, path: key, kind, projectId, clientId: c["Lana Café"].id, uploaderId: u[uploader].id } });
  };
  const reelFile = await demoFile("winter-reel.mp4", "video/mp4", "deliverable", reel.id, "Shilan");
  const postFile = await demoFile("december-post.jpg", "image/jpeg", "draft", posts.id, "Rebaz");
  await db.comment.createMany({
    data: [
      { projectId: reel.id, fileId: reelFile.id, authorId: lanaUser, body: "Can the logo stay on screen a bit longer?", atSecond: 4 },
      { projectId: reel.id, fileId: reelFile.id, authorId: lanaUser, body: "Love this shot.", atSecond: 11 },
      { projectId: reel.id, fileId: reelFile.id, authorId: u.Shilan.id, body: "Done, the logo now holds for 2 seconds. New version uploaded.", atSecond: 4 },
      { projectId: posts.id, fileId: postFile.id, authorId: lanaUser, body: "Make the cup a bit bigger here", x: 0.5, y: 0.42 },
    ],
  });

  // Invoices + transactions
  let n = 1040;
  const inv = async (clientId: string, projectId: string | null, text: string, total: number, issuedDaysAgo: number, dueIn: number, paid: boolean, side: Side, method = "FIB") => {
    const i = await db.invoice.create({
      data: {
        number: `INV-${n++}`, clientId, projectId, items: [{ text, qty: 1, priceUsd: total }], totalUsd: total,
        status: paid ? "PAID" : dueIn < 0 ? "OVERDUE" : "SENT", issuedAt: daysFromNow(-issuedDaysAgo), dueAt: daysFromNow(dueIn), paidAt: paid ? daysFromNow(-issuedDaysAgo + 3) : null, method: paid ? method : null,
      },
    });
    if (paid) await db.transaction.create({ data: { type: "INCOME", side, category: projectId ? "project" : "package", amountUsd: total, date: daysFromNow(-issuedDaysAgo + 3), projectId, invoiceId: i.id, note: i.number } });
  };
  await inv(c["Lana Café"].id, reel.id, "Brand Boost, November", 1200, 18, -4, true, "PRODUCTION", "Qi Card");
  await inv(c["Hawler School"].id, site.id, "Website, first half", 600, 20, -6, true, "DEV", "Bank transfer");
  await inv(c["Hawler School"].id, site.id, "Website, second half", 650, 2, 25, false, "DEV");
  await inv(c["Nova Clinic"].id, booking.id, "Booking app, phase 1 deposit", 1800, 16, -8, false, "DEV");
  await inv(c["Zagros Motors"].id, event.id, "Showroom event coverage", 700, 12, -2, true, "PRODUCTION", "Cash");
  await inv(c["Kurd Tours"].id, promo.id, "Promo film, deposit 50%", 700, 9, 5, true, "PRODUCTION", "ZainCash");
  await inv(c["Lana Café"].id, null, "Brand Boost, December", 1200, 0, 15, false, "PRODUCTION");

  // Six months of history for the owner dashboard
  const hist = [
    { prod: 5200, dev: 1500 }, { prod: 6100, dev: 2200 }, { prod: 5800, dev: 1800 }, { prod: 7400, dev: 3600 }, { prod: 8200, dev: 4100 },
  ];
  for (let i = 0; i < hist.length; i++) {
    const m = hist.length - i; // months ago
    await db.transaction.create({ data: { type: "INCOME", side: "PRODUCTION", category: "package", amountUsd: hist[i].prod, date: monthsAgo(m, 10), note: "Monthly packages and projects" } });
    await db.transaction.create({ data: { type: "INCOME", side: "DEV", category: "project", amountUsd: hist[i].dev, date: monthsAgo(m, 12), note: "Dev projects" } });
    const exp: [string, Side, number][] = [
      ["salaries", "PRODUCTION", 2650 + i * 80], ["salaries", "DEV", 1200 + i * 60], ["rent", "BOTH", 700], ["equipment", "PRODUCTION", 250 + i * 60],
      ["software", "BOTH", 180 + i * 20], ["marketing", "BOTH", 300 + i * 40], ["transport", "PRODUCTION", 120 + i * 15],
    ];
    for (const [category, side, amountUsd] of exp) await db.transaction.create({ data: { type: "EXPENSE", side, category, amountUsd, date: monthsAgo(m, 20) } });
  }
  const thisMonth: [string, "INCOME" | "EXPENSE", Side, number][] = [
    ["package", "INCOME", "PRODUCTION", 4500], ["project", "INCOME", "DEV", 2200],
    ["salaries", "EXPENSE", "PRODUCTION", 2650], ["salaries", "EXPENSE", "DEV", 1200], ["rent", "EXPENSE", "BOTH", 700], ["equipment", "EXPENSE", "PRODUCTION", 620], ["software", "EXPENSE", "BOTH", 260], ["marketing", "EXPENSE", "BOTH", 380], ["transport", "EXPENSE", "PRODUCTION", 140],
  ];
  for (const [category, type, side, amountUsd] of thisMonth) await db.transaction.create({ data: { type, side, category, amountUsd, date: daysFromNow(-Math.min(now.getDate() - 1, 3)) } });

  // Strategy
  const q = `${now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0)}-Q${now.getMonth() >= 9 ? 1 : Math.floor(now.getMonth() / 3) + 2}`;
  await db.goal.createMany({
    data: [
      { side: "PRODUCTION", quarter: q, title: "Sign 10 monthly retainer clients", target: 10, current: 6, unit: "clients", ownerId: u.Dilan.id },
      { side: "PRODUCTION", quarter: q, title: "Deliver every reel within 72 hours", target: 100, current: 82, unit: "%", status: "AT_RISK", ownerId: u.Shilan.id },
      { side: "PRODUCTION", quarter: q, title: "Grow Instagram to 25k followers", target: 25, current: 17.4, unit: "k", ownerId: u.Rebaz.id },
      { side: "DEV", quarter: q, title: "Launch 4 client websites", target: 4, current: 1, unit: "sites", status: "BEHIND", ownerId: u.Karwan.id },
      { side: "DEV", quarter: q, title: "Sell 2 business systems", target: 2, current: 1, unit: "systems", ownerId: u.Hassan.id },
      { side: "DEV", quarter: q, title: "Release Shoshi Studio to all clients", target: 100, current: 40, unit: "%", ownerId: u.Karwan.id },
    ],
  });
  await db.planItem.createMany({
    data: [
      { side: "PRODUCTION", kind: "campaign", title: "Year-in-review reel", date: daysFromNow(11) },
      { side: "DEV", kind: "campaign", title: "Case study: clinic booking app", date: daysFromNow(20) },
      { side: "BOTH", kind: "campaign", title: "New year offer launch", date: daysFromNow(30) },
      { side: "PRODUCTION", kind: "risk", title: "Only one montage editor for all reels", level: "high" },
      { side: "BOTH", kind: "risk", title: "Late payments from 2 clients", level: "medium" },
      { side: "DEV", kind: "milestone", title: "Hire one more developer", date: daysFromNow(45) },
      { side: "PRODUCTION", kind: "milestone", title: "Buy second cinema camera kit", date: daysFromNow(75) },
      { side: "BOTH", kind: "idea", title: "Template shop inside Shoshi Studio" },
      { side: "PRODUCTION", kind: "idea", title: "Wedding package with same-day edit" },
    ],
  });
  await db.lead.createMany({
    data: [
      { name: "Dilan Gym", side: "PRODUCTION", service: "Reels package", valueUsd: 450, monthly: true, stage: "NEW", source: "Instagram" },
      { name: "Rojava Bakery", side: "PRODUCTION", service: "Brand identity", valueUsd: 900, stage: "NEW", source: "Referral" },
      { name: "City Pharmacy", side: "DEV", service: "Online store", valueUsd: 1800, stage: "NEW", source: "Website quote" },
      { name: "Nova Clinic", side: "DEV", service: "Booking app phase 2", valueUsd: 3500, stage: "QUOTE_SENT", source: "Existing client" },
      { name: "Kurd Tours", side: "PRODUCTION", service: "Summer campaign", valueUsd: 1400, stage: "QUOTE_SENT", source: "Existing client" },
      { name: "Zagros Motors", side: "BOTH", service: "Full Growth", valueUsd: 1800, monthly: true, stage: "NEGOTIATING", source: "Existing client" },
      { name: "Lana Café", side: "PRODUCTION", service: "Brand Boost", valueUsd: 1200, monthly: true, stage: "WON", source: "Walk-in" },
      { name: "Hawler School", side: "DEV", service: "Website", valueUsd: 1250, stage: "WON", source: "Referral" },
    ],
  });

  await db.equipment.createMany({
    data: [
      { name: "Sony FX3", category: "camera", valueUsd: 3900, status: "CHECKED_OUT", holderId: u.Aram.id, returnBy: daysFromNow(0, 20) },
      { name: "Sony A7S III", category: "camera", valueUsd: 3500 },
      { name: "Sigma 35mm f/1.4", category: "lens", valueUsd: 850, status: "CHECKED_OUT", holderId: u.Aram.id, returnBy: daysFromNow(0, 20) },
      { name: "Sony 24-70mm GM II", category: "lens", valueUsd: 2300 },
      { name: "DJI Mavic 3 Pro", category: "drone", valueUsd: 2200 },
      { name: "Aputure 300d (x2)", category: "light", valueUsd: 1400 },
      { name: "Rode Wireless Pro", category: "audio", valueUsd: 400, status: "REPAIR", notes: "Receiver does not charge" },
      { name: "Edit workstation (RTX 4080)", category: "computer", valueUsd: 2800, holderId: u.Shilan.id, status: "CHECKED_OUT" },
    ],
  });

  await db.idea.createMany({
    data: [
      { clientId: c["Lana Café"].id, authorId: lanaUser, side: "PRODUCTION", service: "design", title: "Menu board photos", body: "Photos for our new menu board, 24 items.", status: "QUOTED", quoteLowUsd: 300, quoteHighUsd: 380, reply: "We can shoot all 24 items in one morning. Quote attached." },
      { clientId: c["Nova Clinic"].id, authorId: c["Nova Clinic"].userId, side: "DEV", service: "app", title: "Patient reminders", body: "Can the app send WhatsApp reminders the day before the appointment?", status: "NEW" },
    ],
  });

  await db.notification.createMany({
    data: [
      { userId: lanaUser, title: "Winter menu reel is ready for your review", href: `/portal/projects/${reel.id}` },
      { userId: u.Hassan.id, title: "Promo film is over its hour budget", href: `/admin/projects/${promo.id}` },
      { userId: u.Hassan.id, title: "Nova Clinic invoice is 8 days late", href: "/admin/finance" },
    ],
  });

  console.log("Seeded. Log in with owner@shoshi.local / shoshi123 (or any demo email).");
}

main().finally(() => db.$disconnect());
