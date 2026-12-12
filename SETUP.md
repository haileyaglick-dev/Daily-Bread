# Daily Bread — Notes Reader Setup

One-time setup, about 20–30 minutes. Do it on a computer, not your phone.

## What's in this folder
- `index.html` — the app
- `netlify.toml` — tells Netlify where things are
- `netlify/functions/sermon.mjs` — the notes reader (sends your note photos to Claude)
- `SETUP.md` — this guide

Keep the folder structure exactly as is.

---

## Step 1 — Get a Claude API key (5 min)
1. Go to **platform.claude.com** (the Claude Console) and create an account. This is separate from your regular Claude login and subscription.
2. **Billing** → **Buy credits** → buy $5–10. The API is prepaid, so it stops working at $0 and can never charge you more than you've loaded. Leave **auto-reload off**.
3. Optional: **Limits** → set a monthly spend limit (for example, $5).
4. **API Keys** → **Create key** → name it "Daily Bread" → copy it somewhere safe. You only see it once.

## Step 2 — Put the files on GitHub (10 min)
1. Create a free account at **github.com**.
2. Click **+** (top right) → **New repository** → name it `daily-bread` → **Private** → **Create repository**.
3. Click **uploading an existing file**.
4. Unzip the download. Open the folder, select **everything inside it** (including the `netlify` folder), and drag it into the upload box.
5. Click **Commit changes**.
6. Check that the repository shows `index.html`, `netlify.toml`, `SETUP.md`, and a `netlify` folder.

## Step 3 — Connect Netlify to GitHub (5 min)
**Use your existing Daily Bread site.** If you keep the same web address, your streak and saved data stay.

1. In Netlify, open your Daily Bread site.
2. **Site configuration** → **Build & deploy** → **Continuous deployment** → **Link repository**.
3. Choose **GitHub**, allow access, and pick `daily-bread`.
4. Leave **Build command** blank and click **Deploy**.

> If Netlify won't link your existing site, create a new one from the repo instead (**Add new site → Import an existing project**). The web address changes, and data saved on your phone won't carry over.

## Step 4 — Add your secret settings (3 min)
1. **Site configuration** → **Environment variables** → **Add a variable**:
   - `ANTHROPIC_API_KEY` = the key from Step 1
   - `APP_PASSCODE` = any passcode you make up (for example, `rooted2026`)
2. **Deploys** → **Trigger deploy** → **Deploy site**.

## Step 5 — Turn it on in the app (1 min)
1. Open your site on your phone at its main address. The app is now `index.html`.
2. Tap the **gear icon** → **Sermon notes reader** → enter the same passcode.
3. Set your **Message reminder time** while you're there.

## Step 6 — Test it
**Church** tab → add a photo of any handwritten notes → **Save notes**. Within about a minute, **This week's message** appears on Today.

---

## After every service
1. **Church tab** → photos of your notes → **Save**.
2. On **Today**, tap **Add this week's reminders**, then **Add All**. That's one tap a week.

## Uploading old notes
Upload each one in the **Church** tab with its **actual date**. Older messages go into your library and come back on **Today** every couple of days ("Remember this message"). They also feed your prayers and the devotional's Reflect step whenever you don't have a current message.

## Good to know
- **Cost:** a few cents per upload.
- **Privacy:** photos of your notes are sent to Anthropic's API to be read. They're stored only on your phone.
- **Future app updates:** upload the new `index.html` to GitHub (**Add file → Upload files**). Netlify redeploys on its own. Don't drag files onto Netlify directly anymore, because that would skip the notes reader.
- **Errors:**
  - "Wrong passcode" → the passcode in the app doesn't match `APP_PASSCODE`.
  - "Not set up on this site yet" → Step 3 or 4 isn't finished, or you didn't redeploy.
  - "Credit balance" errors → add credits in the Console.
  - Anything else → tap **Try again**.
