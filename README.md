# Grandpal

Seniors (or their family) post when they need help: rides, groceries, tech help, company. Screened,
background-checked helpers take the visits. Helpers and seniors are matched by shared interests,
visits can be one-time or weekly, and seniors rate every visit (Uber/Lyft style).

**Live:** https://jobitz2.github.io/grandpal/ (GitHub Pages; every push to `main` redeploys via
`.github/workflows/pages.yml`, which reads the Supabase URL and anon key from repo variables).

Supabase dashboard settings the live site needs:
- Authentication → URL Configuration: Site URL `https://jobitz2.github.io/grandpal/`, and the same
  URL under Redirect URLs (confirmation emails link back there).
- Supabase's built-in email only reaches your own team's addresses and is rate-limited. For other
  people, add custom SMTP (e.g. Resend) or turn off "Confirm email" while piloting.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

With no Supabase keys it runs in **demo mode**: 11 sample people (seniors, a daughter, helpers at
different screening stages, a screener, a senior-center director), saved in your browser's
localStorage. Use "Switch person" to see each role and "Reset demo data" to start over.

## Go live on Supabase

1. Create a free project at supabase.com.
2. SQL editor → run the files in `supabase/migrations/` in order (0001, 0002, 0003).
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
   (Project settings → API).
4. `npm run dev`. Sign-ups now create real accounts.
5. Make yourself the screener: in the SQL editor,
   `update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@…');`
   An organization director: insert into `organizations`, then set that person's `role = 'org_admin'`
   and `org_id`.

## Roles

| Role | Can |
|---|---|
| Senior | Post requests, see matches, choose a helper, rate visits |
| Family / caregiver | Link to a senior by email, post and manage requests for them, rate visits |
| Helper | Sign up → screening (application, ID, background, references, interview) → once approved, accept requests and mark visits done |
| Admin (screener) | Move helpers through screening, see flagged (≤2★) ratings, see unfilled requests |
| Organization | See its members, their visits and open requests; members join with a code |

Self-signup can only choose senior, family or helper; admin and organization are set by an admin.

## How it works

- **Matching** (`src/lib/matching.ts`): shared interests 50 pts, offers the service 25, same town 10,
  rating 15 (pulled toward 4.0★ until a helper has 5 ratings). Only approved helpers are ranked.
- **Scheduling**: a request is once, or weekly on chosen days until an end date (8 weeks by default).
  Accepting it creates every visit (`accept_request` in SQL, `visitDates` in `src/lib/api.ts`).
- **Security**: row-level security on every table; accepting, completing, screening and linking go
  through `security definer` functions that check the caller's role.
- **Data layer** (`src/lib/api.ts`): one interface, two backends (`supabaseApi.ts`, `demoApi.ts`).

## Not built yet

- Payments and rates (helpers are meant to be paid; Stripe once pricing is decided).
- A real background-check provider (Checkr etc.); screening steps are recorded by a screener by hand.
- Email/SMS notifications, messaging between senior and helper, rescheduling a single visit.

The migrations are live on the project `nfvbirtcpwbzqwwtawze` (2026-12-16) and passed a 20-check
row-level-security test run as five simulated users (rolled back afterwards). Request times are stored
in the poster's browser time zone, so family posting from another zone would be off.
