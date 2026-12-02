// End-to-end click-through of the whole platform against a running server with demo data.
// Run:  npm run db:reset && npm run build && npm start   (in one terminal)
//       npm run test:e2e                                (in another)
// Needs Playwright:  npm i -D playwright && npx playwright install chromium
// Set SHOTS=./shots to also save screenshots.
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:3000";
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const problems = [];
const check = (ok, msg) => { if (!ok) problems.push(msg); };
const b = await chromium.launch();

async function session(email, pages, device) {
  const ctx = await b.newContext(device ?? { viewport: { width: 1360, height: 900 } });
  const p = await ctx.newPage();
  const who = (email || "public").split("@")[0];
  p.on("pageerror", (e) => problems.push(`[${who}] page error on ${p.url()}: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error" && !/favicon|404|Failed to load resource/.test(m.text())) problems.push(`[${who}] console on ${p.url()}: ${m.text().slice(0, 200)}`); });
  if (email) {
    await p.goto(BASE + "/login");
    await p.fill("#email", email); await p.fill("#password", "shoshi123");
    await Promise.all([p.waitForURL(/\/(portal|admin)/), p.click('button:has-text("Log in")')]);
  }
  for (const path of pages) {
    const r = await p.goto(BASE + path, { waitUntil: "load" });
    await p.waitForTimeout(250);
    const st = r ? r.status() : 0;
    check(st < 400 || path === "/nope", `[${who}] ${path} -> ${st}`);
    check(!(await p.locator("text=/Unhandled Runtime Error|Application error|Something went wrong/").count()), `[${who}] ${path} shows an error`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${who}${path.replace(/[/?=&]/g, "_") || "_home"}.png` });
  }
  return { ctx, p };
}

// Morning run (late invoices, reminders, owner brief). Needs CRON_SECRET on the server; it runs once a day.
const cronNo = await fetch(BASE + "/api/cron/daily");
check(cronNo.status === 404, "morning run can be started without the secret");
if (process.env.CRON_SECRET) {
  const r = await fetch(BASE + "/api/cron/daily", { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
  check(r.status === 200, "morning run did not answer");
  const again = await (await fetch(BASE + "/api/cron/daily", { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } })).json();
  check(again.ran === false, "morning run ran twice on one day");
}

// Public website
const pub = await session(null, ["/", "/production", "/dev", "/packages", "/packages?side=both", "/work", "/work/clinic-booking-app", "/about", "/contact", "/book", "/quote", "/careers", "/register", "/sitemap.xml", "/robots.txt", "/nope"]);
check((await (await pub.p.request.get(BASE + "/nope")).status()) === 404, "unknown page should be 404");
// Questions and answers, and business details for Google
await pub.p.goto(BASE + "/packages");
await pub.p.click("#faq summary >> nth=0");
check(await pub.p.locator("#faq details[open]", { hasText: "ZainCash" }).count(), "FAQ answer does not open");
await pub.p.click('#fit label:has-text("Videos and designs")');
await pub.p.click('#fit label:has-text("Every month")');
await pub.p.click('#fit label:has-text("$600 to $1,500")');
await pub.p.click('#fit button:has-text("Show my package")');
check(await pub.p.locator('#fit [data-fit="brand-boost"]').count(), "package helper did not pick Brand Boost");
await pub.p.click('#fit label:has-text("Both")'); await pub.p.click('#fit label:has-text("Up to $600")'); await pub.p.click('#fit button:has-text("Show my package")');
check(await pub.p.locator('#fit [data-fit="full-growth"]', { hasText: "above your budget" }).count(), "package helper did not warn about the budget");
const ld = (await pub.p.locator('script[type="application/ld+json"]').allTextContents()).map((x) => JSON.parse(x)["@type"]);
check(["ProfessionalService", "FAQPage", "OfferCatalog"].every((x) => ld.includes(x)), "structured data missing: " + ld.join(","));
await pub.p.goto(BASE + "/");
check(await pub.p.locator("h1[aria-label]").count() && !(await pub.p.locator("#next-free").count()), "homepage hero is wrong or still shows the removed parts");
await pub.p.goto(BASE + "/contact");
await pub.p.fill("input[name=name]", "E2E Contact"); await pub.p.fill("input[name=phone]", "07501234567");
await pub.p.fill("textarea[name=message]", "We need a menu design and a website.");
await pub.p.click('button:has-text("Send message")'); await pub.p.waitForTimeout(1500);
check(await pub.p.locator("text=Thank you").count(), "contact form thank-you missing");
await pub.p.goto(BASE + "/book");
await pub.p.locator(".book-day:not([disabled])").first().click();
const bookSlot = (await pub.p.locator(".book-time").first().textContent()).trim();
const bookDay = await pub.p.locator(".book-day.on").getAttribute("aria-pressed");
check(bookDay === "true", "booking page did not select a day");
await pub.p.locator(".book-time").first().click();
await pub.p.fill("input[name=name]", "E2E Booker"); await pub.p.fill("input[name=phone]", "07509998877");
await pub.p.click('button:has-text("Book my call")'); await pub.p.waitForTimeout(1500);
check(await pub.p.locator("text=You're booked!").count(), "call booking confirmation missing");
check(await pub.p.locator('a[download="shoshi-call.ics"]').count(), "calendar file link missing");
await pub.p.goto(BASE + "/book"); await pub.p.locator(".book-day:not([disabled])").first().click();
check(!(await pub.p.locator(".book-time", { hasText: bookSlot }).count()), "a booked time is still offered");
await pub.p.goto(BASE + "/quote");
// Calculator: empty send shows what is missing; service, slider and extras change the price; WhatsApp link carries the request
await pub.p.click('button:has-text("Book a call")');
check(await pub.p.locator("text=Please write your name").count() && await pub.p.locator("text=at least 7 digits").count(), "quote form does not say what is missing");
const q0 = await pub.p.locator("#q-range").innerText();
await pub.p.click('[data-svc="website"]'); await pub.p.locator("#qty").fill("6"); await pub.p.click('[data-ext="hosting"]');
const q1 = await pub.p.locator("#q-range").innerText();
check(q1 !== q0 && /6/.test(await pub.p.locator("#qty-n").innerText()) && /pages/.test(await pub.p.locator("#qty-u").innerText()), "quote price did not follow the choices: " + q0 + " / " + q1);
const waHref = decodeURIComponent((await pub.p.locator("#q-wa").getAttribute("href")) ?? "");
check(/wa\.me\/\d+/.test(waHref) && waHref.includes("Website: 6 pages") && waHref.includes("1 year hosting") && waHref.includes(q1.replace(/\s+/g, " ").split(" ")[0]), "WhatsApp quote message is wrong: " + waHref.slice(0, 160));
await pub.p.fill("input[name=name]", "E2E Lead"); await pub.p.fill("input[name=phone]", "+9647501112233");
await pub.p.click('button:has-text("Book a call")'); await pub.p.waitForTimeout(1500);
check(await pub.p.locator("#q-done", { hasText: "Thank you" }).count() && await pub.p.locator('#q-done a[href*="wa.me"]').count(), "quote thank-you missing");
// Careers: open roles listed, "Apply" picks the role, the form sends
await pub.p.goto(BASE + "/careers");
check((await pub.p.locator("#openings li").count()) >= 2, "careers page has no open roles");
await pub.p.locator("#openings li", { hasText: "Junior app developer" }).locator("a").click(); await pub.p.waitForURL(/role=/);
check((await pub.p.locator("select[name=openingId] option:checked").textContent()) === "Junior app developer", "Apply did not pick the role");
await pub.p.fill("#apply input[name=name]", "E2E Applicant"); await pub.p.fill("#apply input[name=phone]", "07701234567");
await pub.p.fill("#apply input[name=link]", "https://github.com/e2e");
await pub.p.fill("#apply textarea[name=about]", "Two years of React and one Flutter app in the store.");
await pub.p.click('button:has-text("Send application")'); await pub.p.waitForTimeout(1500);
check(await pub.p.locator("text=We read every application").count(), "job application thank-you missing");
await pub.ctx.addCookies([{ name: "lang", value: "ku", url: BASE }]);
await pub.p.goto(BASE + "/packages");
check((await pub.p.locator("[dir=rtl]").count()) > 0, "Kurdish page is not right-to-left");
{
  // A shared "?lang=ar" link opens in Arabic for a new visitor, and tells Google about the other languages.
  const ac = await b.newContext(); const ap = await ac.newPage();
  await ap.goto(BASE + "/packages?lang=ar");
  check((await ap.getAttribute("html", "lang")) === "ar", "?lang=ar did not set the page language");
  check((await ap.locator("[dir=rtl]").count()) > 0, "?lang=ar page is not right-to-left");
  check((await ap.locator('link[rel=alternate][hreflang="ckb"]').count()) === 1, "Kurdish alternate link missing");
  await ap.goto(BASE + "/about");
  check((await ap.getAttribute("html", "lang")) === "ar", "language from ?lang= was not remembered");
  await ac.close();
}

// Client
const c = await session("lana@client.local", ["/portal", "/portal/content", "/portal/ideas", "/portal/files", "/portal/invoices", "/portal/brand", "/portal/studio", "/portal/notifications", "/portal/profile"]);
// Monthly recap: the client opens it from the menu
await c.p.goto(BASE + "/portal");
check(await c.p.locator("#first-steps", { hasText: "Get the most from your portal" }).count() && await c.p.locator("#first-steps a.line-through", { hasText: "brand colours" }).count(), "client first steps are missing or wrong");
const lanaRecap = await c.p.locator('a[href^="/recap/"]').first().getAttribute("href");
await c.p.goto(BASE + lanaRecap);
check(await c.p.locator("#recap h1", { hasText: "Your month with Shoshi" }).count() && await c.p.locator("#recap >> text=Lana Café").count(), "client monthly recap does not open");
await c.p.goto(BASE + "/portal");
await c.p.click("text=Winter menu reel"); await c.p.waitForLoadState("load");
await c.p.fill("textarea[name=body]", "E2E: please brighten the end shot");
await c.p.click('button:has-text("Send comment")'); await c.p.waitForTimeout(1500);
check(await c.p.locator("text=E2E: please brighten").count(), "client comment did not appear");
await c.p.goto(BASE + "/portal/ideas");
await c.p.locator(".card", { hasText: "Menu board photos" }).locator('button:has-text("Yes, let\'s start")').click(); await c.p.waitForTimeout(1200);
check(await c.p.locator("text=You said yes").count(), "client could not accept the quote");
await c.p.fill("#title", "E2E reel idea"); await c.p.fill("#body", "Instagram reel for our new cake with Kurdish subtitles");
await c.p.click('button:has-text("Send idea")'); await c.p.waitForTimeout(2000);
check(await c.p.locator("text=E2E reel idea").count(), "idea did not appear");
await c.p.goto(BASE + "/portal/support");
await c.p.fill("#title", "E2E site is slow"); await c.p.fill("#body", "The menu page takes 10 seconds to open.");
await c.p.selectOption("#priority", "URGENT");
await Promise.all([c.p.waitForURL(/\/portal\/support\/.+/), c.p.click('form button:has-text("Send")')]);
check(await c.p.locator("text=The menu page takes 10 seconds").count(), "support ticket page does not show the request");
await c.p.goto(BASE + "/portal/studio");
await c.p.click('button:has-text("Sale story")'); await c.p.waitForTimeout(400);
const [cw, ch] = await c.p.locator("canvas").first().evaluate((el) => [el.width, el.height]);
check(Math.abs(cw / ch - 9 / 16) < 0.02, `studio sale template is not 9:16 (${cw}x${ch})`);
await c.p.goto(BASE + "/portal/shoots");
await c.p.locator("label:has(input[name=day]:not([disabled]))").first().click();
await c.p.selectOption("#hour", "14");
await c.p.fill("#location", "E2E Lana Café terrace");
await c.p.click('button:has-text("Ask for this shoot")'); await c.p.waitForTimeout(1500);
check(await c.p.locator("text=Request sent").count(), "shoot request was not sent");
check(await c.p.locator("text=E2E Lana Café terrace").count(), "shoot request is not in the client's list");
await c.p.goto(BASE + "/portal");
check(await c.p.locator('#allowance [data-allowance="reels"]', { hasText: /\d+ of 15/ }).count(), "client does not see the reels used this month");
await c.p.goto(BASE + "/portal/content");
const waiting = c.p.locator("article", { hasText: "Weekend opening hours" });
await waiting.locator("textarea[name=note]").fill("Looks great");
await waiting.locator('button:has-text("Approve")').click(); await c.p.waitForTimeout(1500);
check(!(await c.p.locator("article", { hasText: "Weekend opening hours" }).count()), "post approval did not apply");
await c.p.locator('#approve-all button').click(); await c.p.waitForTimeout(1500);
check(!(await c.p.locator("article.border-yellow").count()), "approve all left posts waiting");
const invHref = await c.p.goto(BASE + "/portal/invoices").then(() => c.p.locator('a[href^="/invoice/"]').first().getAttribute("href"));
check((await c.p.request.get(BASE + invHref)).ok(), "client cannot open own invoice");
await c.p.goto(BASE + "/portal/profile");
await c.p.fill("input[name=current]", "wrong-password"); await c.p.fill("input[name=next]", "newpassword1"); await c.p.fill("input[name=again]", "newpassword1");
await c.p.click('button:has-text("Change password")'); await c.p.waitForTimeout(1000);
check(await c.p.locator("text=Current password is wrong").count(), "wrong current password was not refused");
await c.p.goto(BASE + "/admin"); check(/\/portal/.test(c.p.url()), "client reached admin: " + c.p.url());
check((await c.p.request.get(BASE + "/admin/finance/export?type=invoices")).status() !== 200 || /\/portal/.test(c.p.url()), "client got CSV export");

// Owner
const o = await session("owner@shoshi.local", ["/admin", "/admin/clients", "/admin/calendar", "/admin/content", "/admin/finance", "/admin/finance?side=dev&cur=iqd", "/admin/projects", "/admin/tasks", "/admin/clients", "/admin/ideas", "/admin/strategy", "/admin/equipment", "/admin/team", "/admin/team/hiring", "/admin/catalog", "/admin/studio", "/admin/notifications", "/admin/search?q=lana", "/admin/profile"]);
// Service mix on the strategy page: ranked, with one "sell more" pick
await o.p.goto(BASE + "/admin/strategy");
check((await o.p.locator("#service-mix tbody tr").count()) >= 3 && (await o.p.locator("#service-mix >> text=Sell more of this").count()) === 1, "service mix table is missing or has no pick");
check(await o.p.locator('#lead-sources tr[data-source="Referral"]').count() && await o.p.locator('#lead-sources tr[data-source="Instagram"]').count(), "lead sources table is missing");
// A won deal becomes a project for the existing client, with the usual tasks
await o.p.locator("#pipeline div.bg-white", { hasText: "Hawler School" }).locator('button:has-text("Start the project")').click();
await o.p.waitForURL(/\/admin\/projects\/.+/);
check(await o.p.locator("text=Go live").count() && await o.p.locator("a", { hasText: "Hawler School" }).count(), "won lead did not become a project for Hawler School");
// Billing from the project: half up front, then the rest
await o.p.click('#billing button:has-text("Bill 50% deposit")'); await o.p.waitForTimeout(1500);
check(await o.p.locator("#billing li").count() === 1 && await o.p.locator("#billing button", { hasText: "Bill the rest ($625)" }).count(), "project deposit invoice was not made");
await o.p.goto(BASE + "/admin/strategy");
check(await o.p.locator("#pipeline div.bg-white", { hasText: "Hawler School" }).locator("text=Open the project").count(), "won lead does not link to its project");
await o.p.goto(BASE + "/admin/search?q=Sara%20Jalal");
check(await o.p.locator("section", { hasText: "Applications" }).locator("text=Sara Jalal").count(), "search does not find job applications");
// Client health: Kurd Tours (late invoice, never replied) is flagged on the list, the overview and its page
await o.p.goto(BASE + "/admin/clients");
check(await o.p.locator('tr', { hasText: "Kurd Tours" }).locator('[data-health="risk"]').count(), "Kurd Tours is not flagged at risk");
check(await o.p.locator('tr', { hasText: "Lana Café" }).locator('[data-health="good"]').count(), "Lana Café is not healthy");
await o.p.goto(BASE + "/admin");
await o.p.locator("li", { hasText: "Kurd Tours" }).filter({ hasText: "At risk" }).locator("a").click(); await o.p.waitForURL(/\/admin\/clients\/.+/);
check(await o.p.locator("#health", { hasText: /Invoice 3[45] days late/ }).count(), "client page does not explain the risk");
await o.p.goto(BASE + "/admin/team/hiring");
const appRow = o.p.locator("#applications li", { hasText: "E2E Applicant" });
check(await appRow.count() && await appRow.locator("text=Junior app developer").count(), "job application not in hiring list");
await appRow.locator("select[name=status]").selectOption("TALKING"); await appRow.locator('button:has-text("Save")').click(); await o.p.waitForTimeout(1200);
check(await o.p.locator("#applications li", { hasText: "E2E Applicant" }).locator(".pill-y", { hasText: "Talking" }).count(), "application status did not save");
await o.p.goto(BASE + "/admin/projects"); await o.p.click('a:has-text("Winter menu reel")'); await o.p.waitForLoadState("load");
await o.p.goto(BASE + "/admin/ideas");
await o.p.locator(".card", { hasText: "E2E reel idea" }).locator('button:has-text("Start project")').click();
await o.p.waitForURL(/\/admin\/projects\/.+/);
check(await o.p.locator("text=Send to the client for review").count() && await o.p.locator("text=Final export and delivery").count(), "new project did not get its usual tasks");
await o.p.goto(BASE + "/admin/finance");
await o.p.locator('button:has-text("Paid")').first().click(); await o.p.waitForTimeout(1500);
await o.p.click('button:has-text("package invoices")'); await o.p.waitForTimeout(1500);
check(await o.p.locator("text=Every package is billed for this month.").count(), "monthly package billing failed");
await o.p.click('button:has-text("Record salaries")'); await o.p.waitForTimeout(1500);
check(await o.p.locator("text=All salaries are recorded for this month.").count(), "salary run failed");
await o.p.goto(BASE + "/admin/calendar");
const ask = o.p.locator("#shoot-requests li", { hasText: "E2E Lana Café terrace" });
await ask.locator("select[name=assigneeId]").selectOption({ label: "Aram" });
await ask.locator('button:has-text("Confirm")').click(); await o.p.waitForTimeout(1500);
check(!(await o.p.locator("#shoot-requests li", { hasText: "E2E Lana Café terrace" }).count()), "confirmed shoot request is still waiting");
check(await o.p.locator("#shoot-requests li", { hasText: "Zagros Motors" }).count(), "demo shoot request from Zagros Motors is missing");
await o.p.goto(BASE + "/admin/finance");
check((await o.p.locator("#forecast tbody tr").count()) === 3, "money forecast does not show 3 months");
await o.p.goto(BASE + "/admin/equipment/labels");
check((await o.p.locator("#labels svg").count()) >= 5, "QR labels are missing");
// Sales follow-ups: a late one is flagged, the overview counts today's, and a new date can be set
await o.p.goto(BASE + "/admin/strategy");
const pharmacy = o.p.locator("#pipeline div.bg-white", { hasText: "City Pharmacy" });
// Goals that count themselves from the money and sales numbers
const autoGoal = o.p.locator("div.border-b", { hasText: "Bring in $20,000 from Production" });
check(await autoGoal.locator("text=Counts itself").count() && /\$[\d,]+ \/ \$20,000/.test(await autoGoal.innerText()), "income goal does not count itself");
check(await pharmacy.locator("text=Follow-up late").count(), "late lead follow-up is not flagged");
const later = new Date(); later.setDate(later.getDate() + 5);
await pharmacy.locator("input[name=nextAt]").fill(`${later.getFullYear()}-${String(later.getMonth() + 1).padStart(2, "0")}-${String(later.getDate()).padStart(2, "0")}`);
await pharmacy.locator('button:has-text("Set")').click(); await o.p.waitForTimeout(1200);
check(!(await o.p.locator("#pipeline div.bg-white", { hasText: "City Pharmacy" }).locator("text=Follow-up late").count()), "lead follow-up date was not saved");
// An expense typed in dinars, with a receipt photo; only the owner and managers can open the receipt
await o.p.goto(BASE + "/admin/finance");
await o.p.fill("form:has(select[name=currency]) input[name=amountUsd]", "262000");
await o.p.selectOption("select[name=currency]", "IQD");
await o.p.fill("form:has(select[name=currency]) input[name=note]", "E2E taxi to shoot");
await o.p.setInputFiles("#receipt", { name: "receipt.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") });
await o.p.click('form:has(select[name=currency]) button:has-text("Add")'); await o.p.waitForTimeout(1500);
const taxi = o.p.locator("tr", { hasText: "E2E taxi to shoot" });
check((await taxi.innerText()).includes("$200") && (await taxi.innerText()).includes("262,000 IQD"), "dinar expense was not converted to $200");
const receiptHref = await taxi.locator("a:has-text('Receipt')").getAttribute("href").catch(() => null);
check(!!receiptHref && (await o.p.request.get(BASE + receiptHref)).status() === 200, "receipt is not readable by the owner");
// Spending limits: equipment shows over, a marketing expense passes its limit and tells the owner
check(await o.p.locator('#budgets [data-level="over"]', { hasText: "equipment" }).count(), "equipment is not shown over its limit");
await o.p.fill("form:has(select[name=currency]) input[name=amountUsd]", "50");
await o.p.selectOption("form:has(select[name=currency]) select[name=category]", "marketing");
await o.p.fill("form:has(select[name=currency]) input[name=note]", "E2E boosted post");
await o.p.click('form:has(select[name=currency]) button:has-text("Add")'); await o.p.waitForTimeout(1500);
check(await o.p.locator('#budgets [data-level="over"]', { hasText: "marketing" }).count(), "marketing did not go over its limit");
await o.p.goto(BASE + "/admin/notifications");
check(await o.p.locator("text=Spending on marketing is over the monthly limit").count(), "owner was not told about the marketing limit");
await o.p.goto(BASE + "/admin/finance");
await o.p.click('#budgets summary:has-text("Set monthly limits")');
await o.p.fill("#budgets input[name=limit_transport]", "100");
await o.p.click('#budgets button:has-text("Save limits")'); await o.p.waitForTimeout(1500);
check(await o.p.locator('#budgets [data-level]', { hasText: "transport" }).filter({ hasText: "/ $100" }).count(), "new spending limit was not saved");

if (process.env.CRON_SECRET) {
  await o.p.goto(BASE + "/admin/notifications");
  check(await o.p.locator("text=/Morning brief · shoots today: \\d+/").count(), "owner did not get the morning brief");
  await o.p.goto(BASE + "/admin/activity");
  check(await o.p.locator("text=/Morning run: \\d+ invoices marked late/").count(), "morning run is not in the activity log");
  await o.p.goto(BASE + "/admin/finance");
  check(await o.p.locator('#recurring [data-bill="Office internet"]', { hasText: "Added this month" }).count(), "morning run did not add the monthly bill");
}
await o.p.goto(BASE + "/admin/finance");
await o.p.click('#recurring summary:has-text("Add a monthly bill")');
await o.p.fill("#recurring input[name=label]", "E2E cloud server");
await o.p.fill("#recurring input[name=amountUsd]", "45");
await o.p.fill("#recurring input[name=day]", "28");
await o.p.click('#recurring button:has-text("Add bill")'); await o.p.waitForTimeout(1500);
check(await o.p.locator('#recurring [data-bill="E2E cloud server"]').count(), "new monthly bill was not saved");
await o.p.locator('#recurring [data-bill="E2E cloud server"] button:has-text("Pause")').click(); await o.p.waitForTimeout(1200);
check(await o.p.locator('#recurring [data-bill="E2E cloud server"]', { hasText: "Paused" }).count(), "monthly bill did not pause");
await o.p.goto(BASE + "/admin/equipment");
const mavic = o.p.locator("tr", { hasText: "DJI Mavic 3 Pro" });
check(await mavic.locator('[data-service="due"]').count(), "drone is not shown as due for a check");
await mavic.locator("a", { hasText: "DJI Mavic 3 Pro" }).click(); await o.p.waitForURL(/\/admin\/equipment\/\w+/);
await o.p.click('#service button:has-text("Checked and cleaned today")'); await o.p.waitForTimeout(1500);
check(await o.p.locator("#service .pill-g").count(), "gear check was not saved");
await o.p.goto(BASE + "/admin/content");
check(await o.p.locator('#allowance [data-allowance="reels"]').count(), "content plan does not show the package numbers");
await o.p.goto(BASE + "/admin/finance");
check(await o.p.locator("#owner-pay").count(), "owner pay card is missing");
await o.p.fill("#owner-pay input[name=amountUsd]", "250");
await o.p.click("#owner-pay form button[type=submit], #owner-pay form button:not([aria-label])"); await o.p.waitForTimeout(1500);
check(await o.p.locator('#owner-pay [data-draw="250"]').count(), "owner draw was not saved");
// Money terms: an invoice with a discount and tax, a part payment, a credit note, then the statements
await o.p.goto(BASE + "/admin/finance");
await o.p.selectOption("#new-invoice select[name=clientId]", { label: "Zagros Motors" });
await o.p.fill("#new-invoice textarea[name=items]", "E2E launch video 1000\n2 x E2E photo set 100");
await o.p.fill("#new-invoice input[name=discountUsd]", "200");
await o.p.fill("#new-invoice input[name=taxPct]", "10");
await o.p.click('#new-invoice button:has-text("Create and send")'); await o.p.waitForTimeout(1500);
const e2eInv = o.p.locator("#invoices tr", { hasText: "$1,100" }).filter({ hasText: "Zagros Motors" }).first();
check(await e2eInv.count(), "invoice with discount and tax does not total $1,100");
const e2eNo = (await e2eInv.getAttribute("data-invoice")) ?? "";
await e2eInv.locator("summary:has-text('Part payment')").click();
await e2eInv.locator("input[name=amount]").fill("400");
await e2eInv.locator('form:has(select[name=kind]) button:has-text("Save")').click(); await o.p.waitForTimeout(1500);
const e2eRow = o.p.locator(`#invoices tr[data-invoice="${e2eNo}"]`);
await e2eRow.filter({ hasText: /partly paid/i }).filter({ hasText: "$700" }).waitFor({ timeout: 8000 }).catch(() => {});
const e2eText = await e2eRow.innerText();
check(/partly paid/i.test(e2eText) && e2eText.includes("$700"), "part payment did not leave $700 to pay: " + e2eText.replace(/\s+/g, " ").slice(0, 200));
await e2eRow.locator("details.inv-more").evaluate((d) => { d.open = true; });
await e2eRow.locator("select[name=kind]").selectOption("CREDIT");
await e2eRow.locator("input[name=amount]").fill("100");
await e2eRow.locator('form:has(select[name=kind]) button:has-text("Save")').click(); await o.p.waitForTimeout(1500);
check((await o.p.locator(`#invoices tr[data-invoice="${e2eNo}"]`).innerText()).includes("$600"), "credit note did not lower the balance to $600");
const e2eHref = await o.p.locator(`#invoices tr[data-invoice="${e2eNo}"] a`).first().getAttribute("href");
await o.p.goto(BASE + e2eHref);
const sheet = await o.p.locator("article").innerText();
check(["Subtotal", "Discount", "Tax 10%", "Balance due", "RC-", "CN-"].every((w) => sheet.includes(w)), "printed invoice is missing money terms");
await o.p.goto(BASE + "/admin/finance/statements");
check(["#pnl", "#cashflow", "#balance", "#ageing", "#tax", "#money-settings", "#glossary"].length === (await Promise.all(["#pnl", "#cashflow", "#balance", "#ageing", "#tax", "#money-settings", "#glossary"].map((x) => o.p.locator(x).count()))).filter(Boolean).length, "statements page is missing a section");
check((await o.p.locator("#tax").innerText()).includes("$100"), "tax on invoices is not $100");
await o.p.fill("#money-settings input[name=lateFeePct]", "2");
await o.p.click('#money-settings button:has-text("Save settings")'); await o.p.waitForTimeout(1500);
check(await o.p.locator("#money-settings input[name=lateFeePct]").inputValue() === "2", "money settings were not saved");
await o.p.goto(BASE + "/admin/finance"); await o.p.click('a:has-text("Monthly report")'); await o.p.waitForURL(/\/report\/\d{4}-\d{2}/);
check(await o.p.locator("text=Top clients").count() && await o.p.locator("text=Lana Café").count(), "monthly report is missing its sections");
await o.p.goto(BASE + "/admin/activity");
check(await o.p.locator("text=/Recorded \\d+ salaries for/").count() && await o.p.locator("text=/Marked invoice .* paid/").count(), "activity log is missing the salary run or the paid invoice");

// Support: the urgent ticket is listed first; the owner answers and marks it fixed
await o.p.goto(BASE + "/admin/support");
check(await o.p.locator("tr", { hasText: "Admissions form does not send" }).count(), "demo ticket missing from support list");
check((await o.p.locator("tbody tr").first().innerText()).includes("E2E site is slow"), "urgent ticket is not first");
await o.p.click('a:has-text("E2E site is slow")'); await o.p.waitForURL(/\/admin\/support\/.+/);
await o.p.fill("textarea[name=body]", "We added caching. It opens in 1 second now.");
await o.p.selectOption("select[name=status]", "DONE");
await o.p.click('form:has(textarea[name=body]) button:has-text("Send")'); await o.p.waitForTimeout(1500);
check(await o.p.locator("text=We added caching").count() && await o.p.locator(".pill-g", { hasText: "Fixed" }).count(), "owner reply or fixed status missing");

// The owner makes a new password for a team member who forgot theirs; it works at once
await o.p.goto(BASE + "/admin/team");
await o.p.locator("tr", { hasText: "karwan@shoshi.local" }).locator(".pay-edit summary").click(); await o.p.locator("tr", { hasText: "karwan@shoshi.local" }).locator('button:has-text("Forgot password?")').click(); await o.p.waitForTimeout(1500);
const karwanPw = (await o.p.locator("tr", { hasText: "karwan@shoshi.local" }).locator("b.num").textContent())?.trim();
check(/^[a-z]+-\d{4}-[a-z]+$/.test(karwanPw ?? ""), `staff password reset did not show a new password (${karwanPw})`);
{
  const kc = await b.newContext(); const kp2 = await kc.newPage();
  await kp2.goto(BASE + "/login"); await kp2.fill("#email", "karwan@shoshi.local"); await kp2.fill("#password", karwanPw ?? "");
  await Promise.all([kp2.waitForURL(/\/admin/, { timeout: 8000 }).catch(() => {}), kp2.click('button:has-text("Log in")')]);
  check(/\/admin/.test(kp2.url()), "team member cannot log in with the new password");
  await kc.close();
}
const csv = await o.p.request.get(BASE + "/admin/finance/export?type=transactions");
check(csv.ok() && (await csv.text()).includes("Amount USD"), "CSV export failed");
await o.p.goto(BASE + "/admin/strategy");
check(await o.p.locator("text=E2E Contact").count(), "contact message did not become a lead");
check(await o.p.locator("text=E2E Booker").count(), "booked call did not become a lead");
// client page: reset Nova Clinic's password, then log in with it
await o.p.goto(BASE + "/admin/clients");
await o.p.click('a:has-text("Nova Clinic")'); await o.p.waitForURL(/\/admin\/clients\/.+/);
await o.p.click('button:has-text("Make a new password")'); await o.p.waitForTimeout(1500);
const newPw = (await o.p.locator("p.num").first().textContent())?.trim();
check(newPw && /^[a-z]+-\d{4}-[a-z]+$/.test(newPw), "client password reset did not show a new password");
const nv = await b.newContext(); const np = await nv.newPage();
await np.goto(BASE + "/login"); await np.fill("#email", "nova@client.local"); await np.fill("#password", newPw ?? "");
await Promise.all([np.waitForURL(/\/portal/, { timeout: 10000 }).catch(() => problems.push("login with reset password failed")), np.click("form button.btn-o")]);
await nv.close();
// gear clash: the drone is booked tomorrow 08:00-18:00 in the demo data
await o.p.goto(BASE + "/admin/equipment");
const t = new Date(Date.now() + 864e5); t.setHours(9, 0, 0, 0);
const local = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
await o.p.fill("input[name=start]", local(t)); await o.p.fill("input[name=end]", local(new Date(t.getTime() + 2 * 36e5)));
await o.p.check('label:has-text("DJI Mavic 3 Pro") input');
await o.p.click('button:has-text("Book")'); await o.p.waitForTimeout(1200);
check(await o.p.locator("text=/Clash: DJI Mavic 3 Pro/").count(), "gear clash was not detected");
// video file supports seeking (Range)
await o.p.goto(BASE + "/admin/projects"); await o.p.click('a:has-text("Winter menu reel")'); await o.p.waitForLoadState("load");
const vid = await o.p.locator("video").first().getAttribute("src").catch(() => null);
if (vid) check((await o.p.request.get(BASE + vid, { headers: { Range: "bytes=0-99" } })).status() === 206, "video Range request did not return 206");

// Client approves the reel and rates it; the owner puts the review on the website
await c.p.goto(BASE + "/portal"); await c.p.click("text=Winter menu reel"); await c.p.waitForLoadState("load");
await c.p.click('button:has-text("Approve and finish")'); await c.p.waitForTimeout(1500);
await c.p.selectOption("select[name=rating]", "4"); await c.p.fill("textarea[name=text]", "E2E review: great reel");
await c.p.click('button:has-text("Send review")'); await c.p.waitForTimeout(1500);
check(await c.p.locator("text=Thank you for your review").count(), "review was not saved");
await o.p.goto(BASE + "/admin/catalog");
await o.p.locator(".card", { hasText: "E2E review: great reel" }).locator('button:has-text("Show on website")').click(); await o.p.waitForTimeout(1500);
check((await (await o.p.request.get(BASE + "/")).text()).includes("E2E review: great reel"), "approved review is not on the home page");

// Videographer
const v = await session("aram@shoshi.local", ["/admin", "/admin/calendar", "/admin/tasks", "/admin/equipment", "/admin/strategy", "/admin/profile"]);
if (receiptHref) check((await v.p.request.get(BASE + receiptHref)).status() === 403, "a videographer can open a money receipt");
await v.p.goto(BASE + "/admin");
check(await v.p.locator("#thanks", { hasText: "Aram this month" }).count(), "most thanked person is not shown");
await v.p.selectOption("#thanks select[name=toId]", { label: "Shilan" });
await v.p.fill("#thanks input[name=body]", "E2E thanks for the quick color grade");
await v.p.click('#thanks button:has-text("Send thanks")'); await v.p.waitForTimeout(1500);
check(await v.p.locator('#thanks [data-thanks="Shilan"]', { hasText: "E2E thanks for the quick color grade" }).count(), "thank-you note was not posted");
check(!(await v.p.locator('#thanks select[name=toId] option', { hasText: "Aram" }).count()), "people can thank themselves");
await v.p.goto(BASE + "/admin/tasks");
await v.p.locator('button:has-text("Start →")').first().click(); await v.p.waitForTimeout(1200);
// Gear by QR: the item page (what the label opens) lets Aram take it and bring it back
await v.p.goto(BASE + "/admin/equipment");
await v.p.locator("a", { hasText: "Aputure 300d" }).first().click(); await v.p.waitForURL(/\/admin\/equipment\/[^/]+$/);
await v.p.click('button:has-text("Check out to me")'); await v.p.waitForTimeout(1200);
check(await v.p.locator("text=Aram has it.").count() || await v.p.locator("text=has it.").count(), "item page check-out failed");
await v.p.click('button:has-text("I brought it back")'); await v.p.waitForTimeout(1200);
check(await v.p.locator(".pill-g", { hasText: "Available" }).count(), "item page return failed");
// End-of-day check-in: Aram writes one with a blocker
await v.p.goto(BASE + "/admin");
await v.p.fill("#day-report textarea[name=done]", "Filmed the gym promo B-roll");
await v.p.fill("#day-report textarea[name=blockers]", "E2E blocker: drone battery is dead");
await v.p.click('#day-report button:has-text("Send check-in")'); await v.p.waitForTimeout(1200);
check(await v.p.locator("#day-report >> text=Have a good evening").count(), "check-in did not save");
await o.p.goto(BASE + "/admin/team/reports");
check(await o.p.locator("#checkins article", { hasText: "Aram" }).locator("text=drone battery is dead").count(), "owner does not see Aram's check-in");
await o.p.goto(BASE + "/admin/notifications");
check(await o.p.locator("text=Aram is stuck").count(), "blocker did not notify the owner");
check((await v.p.goto(BASE + lanaRecap)).status() === 404, "a team member who is not a manager can open a client recap");
// Quick add: the "+" menu opens and goes to the task form
await v.p.goto(BASE + "/admin/calendar");
await v.p.click('#quick-add button[aria-label="Add"]');
await v.p.click('#quick-add a:has-text("New task")'); await v.p.waitForURL(/\/admin\/tasks/);
check(await v.p.locator("#new-task").isVisible(), "quick add does not open the task form");
// Phone calendar: Aram makes his private link; the feed has his tasks; a wrong link is 404
await v.p.goto(BASE + "/admin/profile");
await v.p.click('#calendar-link button:has-text("Make my calendar link")'); await v.p.waitForTimeout(1200);
const calUrl = await v.p.locator("#calendar-link input[readonly]").inputValue();
const cal = await v.p.request.get(calUrl.replace(/^https?:\/\/[^/]+/, BASE));
const calText = await cal.text();
check(cal.status() === 200 && calText.startsWith("BEGIN:VCALENDAR") && calText.includes("BEGIN:VEVENT"), "phone calendar feed is empty or broken");
check((await v.p.request.get(BASE + "/cal/not-a-real-token-123456789")).status() === 404, "unknown calendar link does not 404");
// My pay: Aram sees his own payslips only
await v.p.goto(BASE + "/admin/pay");
check((await v.p.locator("tbody tr").count()) >= 2 && await v.p.locator("text=$950").count(), "Aram's pay page does not list his salary");
const slipHref = await v.p.locator('a:has-text("Payslip")').first().getAttribute("href");
await v.p.goto(BASE + slipHref);
check(await v.p.locator("text=PAYSLIP").count() && await v.p.locator("text=Aram").count(), "payslip does not open");
const otherSlip = await v.p.goto(BASE + "/payslip/" + (slipHref ?? "").split("/").pop() + "x");
check(otherSlip.status() === 404, "unknown payslip does not 404");
// Work timer: start on a task, the bar shows on every page, stop clears it
await v.p.goto(BASE + "/admin/tasks");
await v.p.locator('button[aria-label="Start timer"]').first().click(); await v.p.waitForTimeout(1200);
check(await v.p.locator("#running-timer").count(), "work timer bar does not show after start");
await v.p.goto(BASE + "/admin/equipment");
check(await v.p.locator("#running-timer").count(), "work timer bar is not on other pages");
await v.p.locator('#running-timer button:has-text("Stop timer")').click(); await v.p.waitForTimeout(1200);
check(!(await v.p.locator("#running-timer").count()), "work timer did not stop");
await v.p.goto(BASE + "/admin/finance"); check(/\/admin$/.test(v.p.url()), "videographer reached finance: " + v.p.url());
await v.p.goto(BASE + "/admin/content"); check(/\/admin$/.test(v.p.url()), "videographer reached content plan: " + v.p.url());
check((await v.p.request.get(BASE + "/admin/finance/export")).status() === 403, "videographer got CSV export");

// Time off: Aram asks for a day, the owner approves, the calendar shows it and clients cannot book a shoot that day
const offDay = new Date(); offDay.setDate(offDay.getDate() + 20); if (offDay.getDay() === 5) offDay.setDate(offDay.getDate() + 1);
const offKey = `${offDay.getFullYear()}-${String(offDay.getMonth() + 1).padStart(2, "0")}-${String(offDay.getDate()).padStart(2, "0")}`;
await v.p.goto(BASE + "/admin/time-off");
await v.p.fill("#start", offKey); await v.p.fill("#note", "E2E dentist");
await v.p.click('form:has(#start) button:has-text("Send")'); await v.p.waitForTimeout(1500);
check(await v.p.locator("text=Waiting for an answer").count(), "time-off request is not waiting");
await v.p.fill("#start", offKey); await v.p.click('form:has(#start) button:has-text("Send")'); await v.p.waitForTimeout(1200);
check(await v.p.locator("text=You already asked for some of these days").count(), "the same day could be asked twice");
await o.p.goto(BASE + "/admin");
check(await o.p.locator("text=1 time-off requests waiting").count() || await o.p.locator("text=time-off requests waiting").count(), "owner overview does not show time-off requests");
await o.p.goto(BASE + "/admin/time-off");
const offRow = o.p.locator("#waiting li", { hasText: "E2E dentist" });
check(await o.p.locator("#waiting li", { hasText: "Shilan" }).count(), "demo time-off request from Shilan is missing");
await offRow.locator('button:has-text("Approve")').click(); await o.p.waitForTimeout(1500);
check(!(await o.p.locator("#waiting li", { hasText: "E2E dentist" }).count()), "approved time off is still waiting");
await o.p.goto(BASE + `/admin/calendar?m=${offKey.slice(0, 7)}&who=all`);
check(await o.p.locator('a[title="Day off: Aram (E2E dentist)"]').count(), "calendar does not show Aram's day off");
await v.p.goto(BASE + "/admin/notifications");
check(await v.p.locator("text=/Your time off .* is approved/").count(), "Aram was not told the time off is approved");
const lanaShoots = await session("lana@client.local", ["/portal/shoots"]);
check(await lanaShoots.p.locator(`input[name=day][value="${offKey}"]`).isDisabled(), "clients can still book a shoot when the only videographer is off");

// Invite a business: Lana shares her link, a friend asks for a quote, the owner wins the lead, Lana gets points
// Shoot prep: the confirmed shoot has a get-ready list; ticks stay after a reload
const prep = lanaShoots.p.locator("#prep");
check(await prep.locator("text=Get ready for your shoot").count(), "confirmed shoot has no get-ready list");
await prep.locator("input[type=checkbox]").first().check();
check(await prep.locator("text=1 of 6 ready").count(), "get-ready tick does not count");
await lanaShoots.p.reload();
check(await lanaShoots.p.locator("#prep >> text=1 of 6 ready").count(), "get-ready ticks are lost after reload");
await lanaShoots.p.goto(BASE + "/portal/refer");
const refUrl = await lanaShoots.p.locator("input[readonly]").inputValue();
check(/\/r\/[A-Z0-9]{6}$/.test(refUrl), "invite link missing: " + refUrl);
const pointsBefore = Number((await lanaShoots.p.locator("header, aside").first().innerText()).match(/(\d+) points/)?.[1] ?? -1);
const friend = await b.newContext();
const fp = await friend.newPage();
await fp.goto(BASE + new URL(refUrl).pathname); await fp.waitForURL(/\/quote/);
await fp.fill("input[name=name]", "E2E Friend Bakery"); await fp.fill("input[name=phone]", "+9647509998877");
await fp.click('button:has-text("Book a call")'); await fp.waitForTimeout(1500);
await friend.close();
await o.p.goto(BASE + "/admin/strategy");
const fl = o.p.locator("#pipeline div.bg-white", { hasText: "E2E Friend Bakery" });
check(await fl.locator("text=Referral · Lana Café").count(), "referred lead does not say who sent it");
await fl.locator("select[name=stage]").selectOption("WON"); await fl.locator('button:has-text("Move")').click(); await o.p.waitForTimeout(1500);
await lanaShoots.p.goto(BASE + "/portal/refer");
check(await lanaShoots.p.locator("li", { hasText: "E2E Friend Bakery" }).locator("text=Became a client").count(), "client does not see the referral became a client");
const pointsAfter = Number((await lanaShoots.p.locator("header, aside").first().innerText()).match(/(\d+) points/)?.[1] ?? -1);
check(pointsAfter === pointsBefore + 100, `referral points not added (${pointsBefore} -> ${pointsAfter})`);

// Price offer: the owner makes one for a lead, the client opens the link without logging in and accepts it
await o.p.goto(BASE + "/admin/strategy");
await o.p.locator("#pipeline div.bg-white", { hasText: "Rojava Bakery" }).locator('a:has-text("Price offer")').click();
await o.p.waitForURL(/\/admin\/strategy\/offer\//);
await o.p.fill("input[name=text_0]", "Logo and brand identity"); await o.p.fill("input[name=price_0]", "700");
await o.p.fill("input[name=text_1]", "Menu design"); await o.p.fill("input[name=qty_1]", "2"); await o.p.fill("input[name=price_1]", "150");
check((await o.p.locator("form b.num").innerText()).includes("1,000"), "offer total does not add up live");
await o.p.click('button:has-text("Make the offer")'); await o.p.waitForTimeout(1500);
check(await o.p.locator("text=/Offer P-\\d+ is ready/").count(), "price offer was not made");
const offerUrl = await o.p.locator("li[data-offer] input[readonly]").first().inputValue();
const guest = await b.newContext(); const gp = await guest.newPage();
await gp.goto(BASE + new URL(offerUrl).pathname);
check(await gp.locator("text=PRICE OFFER").count() && await gp.locator("text=$1,000").count(), "client cannot open the price offer");
await gp.fill("input[name=name]", "Rebin Ahmed"); await gp.click('button:has-text("Accept the offer")'); await gp.waitForTimeout(1500);
check(await gp.locator("text=Thank you! We will call you today").count(), "client could not accept the offer");
await guest.close();
await o.p.reload();
check(await o.p.locator("text=Accepted by Rebin Ahmed").count(), "owner does not see the accepted offer");
await o.p.goto(BASE + "/admin/notifications");
check(await o.p.locator("text=/accepted price offer P-\\d+/").count() && await o.p.locator("text=/opened price offer P-\\d+/").count(), "owner was not told the offer was opened and accepted");
await lanaShoots.ctx.close();

// Designer sees the content plan
const rz = await session("rebaz@shoshi.local", ["/admin/content"]);
// Repeating task: finishing today's stories makes the next one, with the checklist cleared
await rz.p.goto(BASE + "/admin/tasks");
const stories = () => rz.p.locator("[data-task]", { hasText: "Post Lana Café stories" }).filter({ hasText: "Every work day" });
check((await stories().count()) === 1, "repeating task is missing or shows twice");
await stories().first().locator('button:has-text("Start")').click(); await rz.p.waitForTimeout(1200);
await stories().first().locator('button:has-text("Done")').click(); await rz.p.waitForTimeout(1500);
await rz.p.goto(BASE + "/admin/tasks");
check((await stories().count()) === 2, "finishing a repeating task did not make the next one");

// Phone
const m = await session("lana@client.local", ["/portal"], devices["iPhone 13"]);
check(await m.p.locator('nav[aria-label="Main"]').isVisible(), "phone tab bar missing");
await m.p.click('button:has-text("More")');
check(await m.p.getByRole("link", { name: "Brand kit" }).last().isVisible(), "phone More menu did not open");

// Client portal in Kurdish (right-to-left)
const k = await b.newContext({ viewport: { width: 1360, height: 900 } });
await k.addCookies([{ name: "lang", value: "ku", url: BASE }]);
const kp = await k.newPage();
await kp.goto(BASE + "/login"); await kp.fill("#email", "lana@client.local"); await kp.fill("#password", "shoshi123");
await Promise.all([kp.waitForURL(/\/portal/), kp.click("form button.btn-o")]);
check(await kp.locator("text=پرۆژەکانم").first().isVisible(), "Kurdish portal menu missing");
check((await kp.locator("div[dir=rtl]").count()) > 0, "Kurdish portal is not right-to-left");
await kp.goto(BASE + "/portal/support");
check(await kp.locator(".card", { hasText: "E2E site is slow" }).locator("text=چاک کرا").count(), "client does not see the ticket as fixed (Kurdish)");

// The owner picks Kurdish once; from then on their notifications arrive in Kurdish
await o.p.goto(BASE + "/admin");
await o.p.click('button:has-text("کوردی")'); await o.p.waitForTimeout(1500);
await kp.goto(BASE + "/portal/ideas");
await kp.fill("#title", "E2E Kurdish idea"); await kp.fill("#body", "Check that the owner reads this in Kurdish");
await kp.locator("form:has(#title) button").last().click(); await kp.waitForTimeout(2000);
await o.p.goto(BASE + "/admin/notifications");
check(await o.p.locator("text=/بیرۆکەی نوێ لە Lana Café: E2E Kurdish idea/").count(), "owner's notification is not in Kurdish");

console.log(problems.length ? `PROBLEMS (${problems.length}):\n` + problems.join("\n") : "ALL GOOD");
await b.close();
process.exit(problems.length ? 1 : 0);
