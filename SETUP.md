# Team tasks: setup guide (Supabase)

Team tasks is a web app that installs on iPhone and Android from a link. It has its own icon, opens full screen and keeps working offline. Everyone on the team sees the same tasks, live.

The tasks are stored in **Supabase**, the same service your LIMS uses, in a new free project of their own. Phone notifications use standard web push, with no Google or Firebase involved.

Steps 1 to 6 take about 30 minutes and need no programming. Step 8 (phone notifications) is optional and best done by your developer.

---

## 1. Create a Supabase project
1. Sign in at **supabase.com/dashboard** with the account you use for the LIMS. Click **New project**.
2. Name: `team-tasks`. Region: **Mumbai (ap-south-1)**. Set a database password and store it safely. Plan: **Free**.
3. When the project is ready, open **Project Settings → API** (on newer dashboards, **Data API** and **API Keys**). Copy:
   - the **Project URL**, which looks like `https://abcdxyz.supabase.co`
   - the **anon / publishable** key
4. Open **config.js** in this folder and paste both values in place of the `PASTE_...` text. Keep the quotes.

> Never paste the **service_role / secret** key into config.js. The anon key is meant to be public, and your data is protected by the security rules in step 2.

## 2. Create the database tables
1. Open **supabase/schema.sql** in a text editor. On the **last line**, replace `YOUR-EMAIL@30mgenomics.com` with your own email, and change the name if you like.
2. In Supabase, open **SQL Editor → New query**. Paste the whole file and click **Run**. It should end with "Success".

This creates the members, tasks and phone tables, adds security rules so only people on your team list can see or change anything, turns on live updates, and makes you the first admin.

## 3. Set up sign-in emails
1. Go to **Authentication → Sign In / Providers → Email**. Make sure Email is **enabled** and **Confirm email** is on.
2. Go to **Authentication → URL Configuration**:
   - **Site URL:** your app's address from step 4, for example `https://YOURNAME.github.io/team-tasks/`
   - **Redirect URLs:** add the same address.
3. **Important:** Supabase's built-in email sender only allows a few emails per hour. That is not enough when your whole team signs up on the same day. Pick one of these:
   - **Recommended:** use your company email. Go to **Authentication → Emails → SMTP Settings** and enter the SMTP details for an address such as `info@30mgenomics.com` (your email provider supplies these).
   - **Or create accounts yourself:** go to **Authentication → Users → Add user → Create new user**, enter their email and a starting password, and tick **Auto Confirm User**. Then give them the password.

## 4. Put the app online (GitHub Pages)
1. On **github.com**, create a new repository called `team-tasks`, set it to **Public** (free accounts need this for Pages), and create it.
2. Click **uploading an existing file**. Drag in everything in this folder **except the `supabase` folder**, which is only needed during setup. Click **Commit changes**.
3. Go to **Settings → Pages → Deploy from a branch**, choose **main** and **/ (root)**, then **Save**.
4. A minute later the app is live at `https://YOURNAME.github.io/team-tasks/`. Check that this exact address is in step 3.2.

> The code is public, but your tasks are not. They live in Supabase, and only signed-in team members can read them.
> Your developer can host it on **Vercel** instead, next to the LIMS, or on an address like `tasks.30mgenomics.com`. If you do this, update step 3.2 with the new address.

## 5. Install on your phone and sign in
1. Open the link on your phone:
   - **iPhone:** open it in Safari, tap **Share**, then **Add to Home Screen**.
   - **Android:** open it in Chrome, tap **⋮**, then **Install app**.
2. Open the app from the new icon. Enter your email (the one from step 2) and a password, then tap **First time? Create my account**.
3. Open the confirmation email and tap the link. It may open in the browser, which is fine. Go back to the app and **sign in**.

## 6. Add your team
1. In the app, open the **Team** tab. For each person, enter their name, the **email they will sign in with**, their role and their WhatsApp number. Tick *Can add and remove team members* only for people who should manage the team.
2. Send them the link. Each person installs the app and taps **Create my account** with that same email. If you created their account yourself in step 3.3, they just sign in.
3. Removing someone in the Team tab cuts their access immediately. Their tasks remain, marked Unassigned.

## 7. What works now
- Tasks with the person assigned, due date, follow-up date, priority, status, notes and a full history of changes.
- **Today** screen: delayed tasks in red, follow-ups due, due today, and the next 7 days.
- A red alert strip, a badge on the app icon, and one-tap **WhatsApp reminders** for late tasks.
- **Calendar** month view, plus **Add to my calendar** so your phone reminds you.
- Works **offline**. Changes made without internet sync when the phone reconnects.

> **Free-plan note:** Supabase pauses a free project if nobody uses it for 7 days. If that happens, open the project in the Supabase dashboard and click **Restore**. Daily use by the team keeps it awake.

---

## 8. Optional: phone notifications for delays (for your developer)

This adds three notifications:
- **9:00 am IST daily:** each person gets a list of their delayed tasks and follow-ups due.
- **9:00 am IST daily:** admins get a team summary.
- **Straight away:** a person is notified when a task is assigned to them.

Everything here works on the **free plan**. It uses an Edge Function, pg_cron and pg_net.

1. **Create the notification keys** on any computer with Node.js:
   ```bash
   npx web-push generate-vapid-keys
   ```
   Put the **Public Key** into `VAPID_PUBLIC_KEY` in **config.js**, then upload config.js to GitHub again. Keep the Private Key secret.

2. **Deploy the function** with the Supabase CLI, from this folder:
   ```bash
   npm install -g supabase            # or: brew install supabase/tap/supabase
   supabase login
   supabase link --project-ref YOUR-PROJECT-REF
   supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... \
     CRON_SECRET=any-long-random-text APP_URL=https://YOURNAME.github.io/team-tasks/ \
     VAPID_SUBJECT=mailto:info@30mgenomics.com
   supabase functions deploy notify --no-verify-jwt
   ```

3. **Schedule it.** Open **supabase/alerts.sql** and fill in your function URL (`https://YOUR-PROJECT-REF.supabase.co/functions/v1/notify`) and the same `CRON_SECRET`. Then run it in the **SQL Editor**.

4. **Test it** from the SQL Editor: `select public.call_notify('{"type":"daily"}');`. Check the function's logs in **Edge Functions → notify → Logs**.

5. On each phone, open **Team → Turn on delay alerts** and tap **Allow**.
   - **iPhone** needs iOS 16.4 or newer, and the app must be opened from the Home Screen icon.
   - **Android** works in Chrome.

To change the time, edit `'30 3 * * *'` in alerts.sql. The schedule is in UTC, so 03:30 UTC is 09:00 IST. Run the file again after editing.

---

## Updating the app later
Upload the changed files to the GitHub repository and commit. Phones pick up the new version the next time they open the app with internet.

## Files
| File | What it is |
|---|---|
| index.html | The app |
| config.js | Your Supabase settings (you fill this in) |
| manifest.webmanifest, icons/ | App name and icon for the home screen |
| sw.js | Offline support and notifications |
| supabase/schema.sql | Database tables and security rules (step 2) |
| supabase/alerts.sql | Daily and new-task notifications (step 8) |
| supabase/functions/notify/ | The notification sender (step 8) |
