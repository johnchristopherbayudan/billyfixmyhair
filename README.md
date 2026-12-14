# Billy Fix My Hair

Static HTML site + Vercel serverless API (`/api`) + Neon Postgres database.

## Setup (about 15 minutes)

### 1. Put the files on GitHub
Upload everything in this folder to your `billyfixmyhair` repo (keep the `api`, `lib` and `imgs` folders).

### 2. Import into Vercel
Vercel dashboard > Add New > Project > pick the repo. Framework Preset: **Other**. Leave Build Command empty. Don't deploy yet if it asks for environment variables; you can add them next.

### 3. Create the database (free)
In the Vercel project: **Storage** tab > **Create Database** > **Neon** (Postgres) > connect it to the project.
This adds `DATABASE_URL` for you. The tables are created automatically the first time the site is used.

### 4. Add environment variables
Project > Settings > Environment Variables (add to Production, Preview and Development):

| Name | Value |
|---|---|
| `ADMIN_PASSWORD` | A long password only Billy knows (not the old demo one) |
| `SESSION_SECRET` | Any long random string, 32+ characters |
| `NOTIFY_EMAIL` | Where new bookings and complaints are sent (optional) |
| `SITE_URL` | Your public address, e.g. `https://www.billyfixmyhair.com` (only needed once you use a custom domain) |
| `RESEND_API_KEY` | From resend.com (optional, enables emails) |
| `FROM_EMAIL` | e.g. `Billy Fix My Hair <bookings@yourdomain.com>` (optional) |

### 5. Deploy
Deployments tab > Redeploy (or push any commit). Then:
1. Open the site and make a test booking (try the Reschedule and Cancel buttons on the confirmation page too).
2. Open `/admin.html`, log in, and check the booking appears.
3. Delete the test booking.

## Emails (optional)
Without `RESEND_API_KEY` the site works but sends no email.
Resend's free test sender can only email the account owner. To email customers, add and verify your own domain in Resend, then set `FROM_EMAIL` to an address on it.

## Cancel / reschedule
Customers get a private link in their confirmation email (`manage.html?ref=...`) and on the confirmation page. They can cancel or move their appointment themselves until 24 hours before it starts. After that they are asked to call the salon.
Change the notice period or phone number in `lib/config.js` (`MIN_NOTICE_HOURS`, `SALON_PHONE`).
The link only appears in emails when `SITE_URL` is set or the site runs on Vercel.

## Changing services or opening hours
Edit `lib/config.js` (the server's allowed list) and the matching `<option>` lists in `booking.html`.

## Before going live
- Review `privacy.html` (written as a starting template, not legal advice).
- Confirm the "years of experience" wording on the home page (it says both 8+ and 12+).
- Use a custom domain (Vercel > Settings > Domains).
