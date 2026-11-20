# Shoshi Platform

One system for **Shoshi Production** (video shooting, montage, graphic design) and **Shoshi Dev** (software, web, apps, hardware):

| Part | Who | What it does |
| --- | --- | --- |
| Public website (`/`) | Everyone | Home, Production, Dev, packages, offers, portfolio, instant quote. Kurdish (Sorani), Arabic and English with right-to-left layout. WhatsApp button. |
| Client portal (`/portal`) | Clients | Project tracker, review videos and designs with comments pinned to a second or a spot, approve or ask for changes, ideas with AI brief and price, files, invoices, brand kit, loyalty points. |
| Shoshi Studio (`/portal/studio`, `/admin/studio`) | Clients and team | In-browser photo and video editor: adjust, filters, crop for social sizes, rotate and flip, draggable text, stickers, logo, undo and redo, trim and speed for video, export or save to Files. |
| Back office (`/admin`) | Owner and team | Role-based home, task boards per role with checklists, time logging, projects with stages and files, money and profit (per month, per side, per project, USD or IQD), invoices with WhatsApp reminders, clients, client ideas to projects, strategy goals, sales pipeline, marketing plan, equipment check-out, team and salaries, packages and website editor. |
| Phone app | Everyone | Installable app (PWA) with offline page. Open the site on a phone and choose "Add to Home Screen". |

## Roles

`OWNER`, `MANAGER`, `VIDEOGRAPHER`, `EDITOR` (montage), `DESIGNER`, `DEVELOPER`, `CLIENT`.
Owner and manager see money, clients, strategy and settings. Other staff see their own tasks, projects, equipment and goals. Only the owner sees salaries and can add team members.

## Run it locally

Needs Node 20+ and PostgreSQL 14+.

```bash
cp .env.example .env          # then set DATABASE_URL and a long random AUTH_SECRET
npm install
npx prisma db push            # create tables
npm run db:seed               # demo data (optional)
npm run dev                   # http://localhost:3000
```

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
src/app/actions           server actions (auth, public, portal, admin)
src/components/studio     Shoshi Studio editor
src/lib                   auth, i18n, finance maths, quote calculator, AI brief helper, storage
```

## Before launch

- Hosting and domain (not chosen yet).
- File storage: `src/lib/storage.ts` saves to local disk. Switch to S3 or Cloudflare R2 for production.
- Payments: clients mark "I paid" and staff confirm. Online FIB / Qi Card / ZainCash gateways need a merchant account first.
- AI brief helper (`src/lib/brief.ts`) uses simple rules today; it can call Claude for better Kurdish and Arabic understanding once an API key is approved.
- WhatsApp alerts: in-app notifications work now; `src/lib/notify.ts` is where WhatsApp Business API delivery would plug in.
- Have a native speaker check the Kurdish and Arabic texts in `src/lib/i18n.ts`.
- `npm audit` reports advisories in Prisma's CLI tooling (dev-time only); upgrade to Prisma 7 when convenient.
