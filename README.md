# QivaReview

Guests scan a table QR code, rate their visit, and speak or type their review in any language. AI tidies their own words (it never writes reviews for them), they post to Google from their own account, and 1 or 2 star guests can call the manager to their table while they're still there.

Stack: Next.js 16 (App Router, TypeScript), Supabase (Postgres, auth), Anthropic API, optional WhatsApp Cloud API. Hosts on Vercel.

## What's included

| Area | Where |
| --- | --- |
| Landing page with pricing and demo button | `app/page.tsx`, prices in `lib/plans.ts` |
| Owner login (email magic link) | `app/login`, `app/auth/callback` |
| Business setup, QR codes per table | `app/dashboard/setup`, `components/SetupForm.tsx` |
| Printable A6 table tents (4 per A4) | `app/dashboard/print` |
| Live dashboard (updates every 5 s): Save the Table alerts, ratings, tags, feedback | `app/dashboard`, `components/LiveBoard.tsx` |
| Weekly AI digest and Google review reply drafts | `app/dashboard/insights`, `app/api/digest`, `app/api/reply` |
| Guest page: stars, tags, voice in 8 Indian languages, AI tidy, Google button | `app/r/[slug]`, `components/GuestReview.tsx` |
| Guest API with edit tokens and per-IP rate limit | `app/api/feedback`, `app/api/tidy` |
| WhatsApp alert to manager | `lib/whatsapp.ts` |
| 14-day trial, paused when it ends | `lib/types.ts` (`isActive`), `components/PlanBanner.tsx` |
| Privacy and terms templates | `app/privacy`, `app/terms` |
| Database and security rules | `supabase/schema.sql` (`002_admin.sql` for existing installs) |
| Admin panel: customers, onboarding, plans, payments | `app/admin`, `components/admin`, `app/api/admin` |

## Server settings (keep these secret)

There is no settings file in this project, and none should ever be committed (`.gitignore` blocks `.env*`). Every value lives only in your host's encrypted environment variables and is read on the server. **Nothing is sent to the browser:** there are no `NEXT_PUBLIC_` variables, and the security scan checks the built browser files for them.

| Name | What it is | Where to get it |
| --- | --- | --- |
| `SUPABASE_URL` | Your Supabase project address | Supabase > Project Settings > API |
| `SUPABASE_ANON_KEY` | Supabase public API key (used only on the server here) | same page |
| `SUPABASE_SERVICE_ROLE_KEY` | Full database access. **Most sensitive value.** | same page |
| `APP_URL` | Your live address, e.g. `https://review.qivalabs.com` (no trailing slash). Used in QR codes and sign-in links | your domain |
| `IP_HASH_SALT` | Any long random string, e.g. from `openssl rand -hex 32` | make one |
| `ADMIN_EMAILS` | Who can open the admin panel, comma-separated, e.g. `you@qivalabs.com` | your login email |
| `ANTHROPIC_API_KEY` | AI key | console.anthropic.com |
| `ANTHROPIC_MODEL` | Optional, defaults to `claude-haiku-5-5` | |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ALERT_TEMPLATE`, `WHATSAPP_TEMPLATE_LANG` | Optional WhatsApp alerts | Meta Business, see below |

In Vercel: Project > Settings > Environment Variables. Add each one for **Production** only, and tick **Sensitive** so nobody can read it back from the dashboard. For local development, put them in `.env.local` on your own machine (git ignores it). If a key is ever exposed, rotate it in Supabase/Anthropic/Meta straight away.

## Deploy (about 45 minutes)

1. **Supabase.** Create a project at supabase.com (pick the Mumbai region). Open SQL Editor, paste all of `supabase/schema.sql`, and run it.
2. **Supabase auth.** Authentication > URL Configuration: set Site URL to your domain and add `https://YOUR-DOMAIN/auth/callback` to Redirect URLs. Set up custom SMTP (Authentication > Emails) so sign-in emails don't hit Supabase's low default sending limit. Under Authentication > Rate Limits, keep the email limits on.
3. **Anthropic.** Create an API key at console.anthropic.com, add billing credit, and set a monthly spend limit.
4. **Vercel.** Push this folder to a **private** GitHub repo, import it in Vercel, and add the server settings above. Deploy.
5. **Domain.** In Vercel, add your domain and point a CNAME at Vercel. Set `APP_URL` to it and redeploy. **Do this before printing any QR codes**, since the codes contain this address.
6. **Edit your details.** `lib/plans.ts`: prices and your sales WhatsApp number. `app/privacy` and `app/terms`: company name, address, email, city.
7. **Test.** Sign up, create a business, open a table QR code on your phone, rate 2 stars, call the manager, and watch the alert land on the dashboard (it updates every 5 seconds).

## Admin panel

Open `/admin` (or the **Admin** link in your dashboard) while logged in with an email listed in `ADMIN_EMAILS`. Anyone else gets a 404. Setup: run `supabase/002_admin.sql` once in the Supabase SQL editor (it's already included in `schema.sql` for new installs) and add `ADMIN_EMAILS` in Vercel.

| Page | What you can do |
| --- | --- |
| **Customers** (`/admin`) | Totals: businesses, paying, on trial, trials ending in 3 days, scans in 30 days, money received this month. Searchable table of every business with owner email, plan, scans, rating, Google opens and last scan. Filters: trial, ending soon, trial ended, paying, paused, no scans in 7 days |
| **Onboard business** (`/admin/new`) | Set up a restaurant for its owner: details, Google link, tables, manager WhatsApp, owner email, and trial or paid. Creates the owner's account if needed, then gives you a ready-made login message to copy or open in WhatsApp |
| **Business page** (`/admin/b/...`) | The owner's stats, recent feedback, details and guest link. Activate the paid plan, extend the trial by 7, 14 or 30 days, or pause (with confirmation). Record payments (amount, UPI/bank/Razorpay/cash, reference, date, with an option to activate at the same time) and see payment history. Activity log of every admin action. Print the table tents yourself |

### Onboarding a restaurant in person
1. Admin, then Onboard business: fill in the details with the owner's email and choose a trial.
2. Copy the login message or send it on WhatsApp. The owner logs in at `/login` with that email.
3. Click **Print table tents** on the business page and bring the printouts.
4. When they pay, open their page, then **Record a payment** with "Also activate their paid plan" ticked.

### Without the panel
Plans can still be changed in the Supabase SQL editor, for example `update businesses set plan = 'active' where slug = '...';`.

## WhatsApp alerts (optional, for the Pro plan)

Without these settings, alerts still show live on the dashboard. To also send WhatsApp:

1. In Meta Business Manager, set up WhatsApp Business Platform (Cloud API) with a verified business and phone number.
2. Create a **utility** message template named `table_alert`, language English, with body text such as: `Guest needs you at {{1}}: {{2}}`. Wait for approval (usually minutes to a day).
3. Create a permanent system user token with `whatsapp_business_messaging` permission.
4. Set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ALERT_TEMPLATE=table_alert` and `WHATSAPP_TEMPLATE_LANG=en` in Vercel, and redeploy.

Meta charges per utility conversation; check current India rates in Meta's pricing page.

## Security

**What the browser gets:** only pages and the JSON the app's own server returns. It has no database keys and never talks to Supabase, Anthropic or Meta directly. Login, the dashboard and setup all go through server routes.

**Protections in place**
- Secrets are read only in files marked `server-only`; the build fails if one is imported into browser code.
- Session cookies are `HttpOnly`, `Secure` and `SameSite=Lax`.
- Every state-changing API checks the request's Origin and requires JSON, which blocks cross-site request forgery.
- Security headers on every page: a strict Content-Security-Policy (no outside scripts or connections), HSTS, `X-Frame-Options: DENY`, `nosniff`, and a Permissions-Policy that allows only the microphone.
- Database: row level security, plus column-level permissions. Logged-out visitors have no table access at all; owners can't read guests' edit tokens or IP hashes, and can only change alert status on feedback. A trigger stops owners from changing their own plan.
- Guests write only through `/api/feedback`, using a per-review secret token, whitelisted fields, a 6-hour edit window, and a limit of 30 scans per IP per hour (IP stored only as a salted hash).
- AI limits: 5 tidies per review and 20 per IP per hour; digests 10 per business per hour; replies 60 per business per hour. Guest text is treated as data, not instructions.
- Login: 5 attempts per IP and 3 per email every 15 minutes, with the same answer whether or not an account exists.
- Sign-in always lands on `/dashboard`, never on an address taken from the link.
- No source maps in production, no `X-Powered-By` header, and private pages are marked `noindex`.

**Scan results (17 Dec 2026):** `npm audit` 0 vulnerabilities (after upgrading to Next.js 16.5.3); secret scanner 0 findings; fake keys added at build time were not found in any browser file or page; no `dangerouslySetInnerHTML`, `eval` or `innerHTML` in the code.

**Known limits.** The in-memory rate limits reset when the server restarts and aren't shared between server instances; the database limits always apply. For heavy traffic, add Vercel's firewall rate limiting or Upstash Redis. Run `npm audit` monthly and keep Next.js updated.

## Policy rules this product follows (keep them when you change it)

- Every guest sees the Google button, whatever they rated (Google forbids review gating).
- AI only tidies the guest's own words; never add a "generate review for me" feature.
- No staff names, keywords or set phrases requested in reviews, and no rewards for reviews.

## Roadmap ideas

- Razorpay subscriptions with automatic activation by webhook.
- Google Business Profile API: pull new reviews and post AI replies after approval (needs Google's API access application).
- QivaPOS: send the review link on the bill or over WhatsApp after payment, and tag feedback by dish and server.

## Local development

```bash
# create .env.local with the server settings above (never commit it)
npm install
npm run dev                  # http://localhost:3000
```
