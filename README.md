# Shoshi Platform

One system for **Shoshi Production** (video shooting, montage, graphic design) and **Shoshi Dev** (software, web, apps, hardware):

| Part | Who | What it does |
| --- | --- | --- |
| Public website (`/`) | Everyone | Home, Production, Dev, packages, offers, portfolio with case-study pages, client reviews, about and team, contact form, instant quote, common questions. Kurdish (Sorani), Arabic and English with right-to-left layout. Google preview card, sitemap, language links and business details for Google. WhatsApp button. Price offers open from a private link (`/p/...`) and are accepted with one tap. |
| Client portal (`/portal`) | Clients | In Kurdish, Arabic or English. Project tracker, review videos and designs with comments pinned to a second or a spot, approve or ask for changes, monthly content calendar with post approval, ideas with AI brief and price, rate finished work, files, invoices (print or PDF, in their language), brand kit, loyalty points, book a shoot on a free day, say yes to a quote, support tickets for websites and apps, invite another business with their own link (points when it signs), phone notifications, profile and password. |
| Shoshi Studio (`/portal/studio`, `/admin/studio`) | Clients and team | In-browser photo and video editor: adjust, filters, crop for social sizes, rotate and flip, draggable text, stickers, logo, undo and redo, trim and speed for video, export or save to Files. |
| Back office (`/admin`) | Owner and team | In Kurdish, Arabic or English (language switch in the menu). One-click monthly package bills and salary run. Client reviews to approve for the website. Role-based home (next 3 days of shoots and deadlines, what needs attention), team calendar, task boards per role with checklists, time logging with budget alerts at 80% and 100%, projects with stages and files, content plan for monthly clients, money and profit (per month, per side, per project, USD or IQD), printable invoices, CSV export, WhatsApp reminders, clients, client ideas to projects, strategy goals, sales pipeline (website quotes and contact messages land here), marketing plan, equipment check-out and booking with clash check, team and salaries, time off with approval, work timer on tasks, follow-up dates on leads, price offers sent by WhatsApp, 3-month money forecast, expenses in dinars with receipt photos, support tickets, activity log, monthly one-page report, morning reminders, packages, offers and case studies editor, search, profile. |
| Phone app | Everyone | Installable app (PWA) with bottom tab bar, install button and offline page. On iPhone: Safari, Share, "Add to Home Screen". |

## Roles

`OWNER`, `MANAGER`, `VIDEOGRAPHER`, `EDITOR` (montage), `DESIGNER`, `DEVELOPER`, `CLIENT`.
Owner and manager see money, clients, strategy and settings. Other staff see their own tasks, projects, equipment and goals. Only the owner sees salaries and can add team members.

## Put it online (Docker)

Any server with Docker (a VPS from Hetzner, DigitalOcean, or a local Iraqi host):

```bash
cp .env.example .env     # set AUTH_SECRET (openssl rand -base64 32), POSTGRES_PASSWORD and SITE_URL
docker compose up -d     # builds the app, starts PostgreSQL, creates the tables
```

Put a web server with HTTPS (Caddy or Nginx) in front of port 3000. Uploaded files and the database live in Docker volumes.
Set `SHOSHI_PHONE` and `SHOSHI_EMAIL` to the real WhatsApp number and email; they show on the website and invoices.
Phone notifications: run `npm run vapid` once and put the two keys in `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`. Each person then taps "Turn on" on their Notifications page (on iPhone, after adding the app to the Home Screen).

Every morning at 8 (change with `DAILY_HOUR`) the server marks unpaid invoices as late, reminds clients on day 1, 7, 14 and 30, reminds the team about tomorrow's shoots, tasks due today and gear to bring back, and sends the owner and managers a short brief. It runs once a day even after a restart. Nothing to set up.

Backups: the `backup` service saves the database every night into `./backups` (kept 14 days) and the uploaded files (kept 3 days). Copy that folder somewhere else (Google Drive, a USB disk) now and then. To restore the database:

```bash
docker compose exec -T db pg_restore -U shoshi -d shoshi --clean --if-exists < backups/shoshi-2026-11-23.dump
```
Set `SEED_DEMO=1` only on a test server to load the demo data.
The image is about 0.7 GB and holds only what the server needs. `SITE_URL` and `MAX_UPLOAD_MB` are built into it, so run `docker compose up -d --build` after changing them.

## Free demo online (Render)

`render.yaml` sets up a free demo with demo data: on render.com choose New > Blueprint, pick this repository and press Apply. It builds for about 10 minutes, then the link appears on the `shoshi` service. Free services sleep after 15 minutes without visitors, uploads are lost on restart and the free database is deleted after 30 days, so use it to show people, not for real clients.

## Run it locally

Needs Node 20+ and PostgreSQL 14+.

```bash
cp .env.example .env          # then set DATABASE_URL and a long random AUTH_SECRET
npm install
npx prisma migrate deploy     # create tables
npm run db:seed               # demo data (optional)
npm run dev                   # http://localhost:3000
```

Tests:

```bash
npm test                      # business rules: prices, AI brief, profit, budget alerts, rate limits
npm run test:e2e              # clicks through every screen; needs a running server with demo data
                              # and Playwright (npm i -D playwright && npx playwright install chromium)
```

On GitHub the same checks run on every push (`.github/workflows/checks.yml`): type check, unit tests, build, migrations with demo data and the full click-through test.

Changing the database: edit `prisma/schema.prisma`, then `npx prisma migrate dev --name what-changed`.

Demo logins (password `shoshi123`): `owner@shoshi.local`, `manager@shoshi.local`, `aram@shoshi.local` (videographer), `shilan@shoshi.local` (montage editor), `rebaz@shoshi.local` (designer), `karwan@shoshi.local` (developer), `lana@client.local` (client).
**Delete or change these accounts before going live.**

## Tech

Next.js 15 (App Router, server actions), React 19, TypeScript, Tailwind CSS 4, Prisma 6 with PostgreSQL, JWT session cookie (jose) with bcrypt passwords.

```
prisma/schema.prisma      data model (users, clients, packages, projects, tasks, time logs, files, ideas, leads, invoices, transactions, goals, equipment…)
prisma/seed.ts            demo data
src/app/(site)            public website
src/app/(auth)            login and sign-up
src/app/portal            client portal
src/app/admin             back office
src/app/actions           server actions (auth, account, public, portal, admin)
src/app/invoice           printable invoice
tests/                    unit tests and the end-to-end click-through
src/components/studio     Shoshi Studio editor
src/lib                   auth, i18n, finance maths, quote calculator, AI brief helper, storage
```

## Before launch

- Hosting and domain (not chosen yet).
- File storage: `src/lib/storage.ts` saves to local disk. Switch to S3 or Cloudflare R2 for production.
- Payments: clients mark "I paid" and staff confirm. Online FIB / Qi Card / ZainCash gateways need a merchant account first.
- AI brief helper (`src/lib/brief.ts`) uses simple rules today; it can call Claude for better Kurdish and Arabic understanding once an API key is approved.
- WhatsApp alerts: in-app notifications work now; `src/lib/notify.ts` is where WhatsApp Business API delivery would plug in.
- Have a native speaker check the Kurdish and Arabic texts in `src/lib/i18n.ts`, `src/lib/portal-i18n.ts`, `src/lib/admin-dict.ts`, `src/components/studio/studio-text.ts` and `prisma/seed-i18n.ts`. `npm test` fails if a back-office text has no Kurdish or Arabic version.
- Replace the demo phone number, email and address in the website footer, contact page and invoice.
- Security already in place: login and form rate limits, upload size and type limits, files served only to their owner, safe download headers, CSV formula protection. The rate limiter is per server; use Redis if you ever run more than one server.
- `npm audit` reports advisories in Prisma's CLI tooling (dev-time only); upgrade to Prisma 7 when convenient.
