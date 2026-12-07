# GUGU AI – Dashboard Overview

The upgraded GUGU AI Overview is a Next.js App Router workspace with:

- a simplified Overview-only sidebar and account menu
- current-plan and plan-upgrade controls
- a three-step desktop setup journey
- Interview Copilot session creation and session history
- Shadow Friend remote-screen connection controls
- a Gugu AI chatbot with setup and provider guidance
- profile settings, light/dark themes, and responsive mobile behavior

Built with Next.js 16 (App Router), React 19 and TypeScript. Session, profile and setup interactions are browser-backed prototypes until the existing account APIs are supplied.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel

1. Push this folder to a new GitHub (or GitLab/Bitbucket) repository:
   ```bash
   git init && git add . && git commit -m "GUGU AI overview prototype"
   git branch -M main
   git remote add origin https://github.com/<your-org>/gugu-ai-overview.git
   git push -u origin main
   ```
2. In Vercel, choose **Add New… → Project**, import the repository, and click **Deploy**. Vercel detects Next.js automatically; no settings need changing.
3. Share the production URL with the team. Every later push redeploys it, and pull requests get their own preview links.

Alternatively, without Git: `npx vercel` from this folder (then `npx vercel --prod`).

If teammates see a Vercel login screen instead of the app, check **Project → Settings → Deployment Protection**.

## Where things live

| File | What it holds |
| --- | --- |
| `lib/gugu.ts` | Gugu's copy and flows: replies, setup actions, plans and free-provider links |
| `lib/client.ts` | Browser setup progress, detected OS and returning-visit state |
| `components/overview/Overview.tsx` | Sidebar, setup cards, primary features, account menu, modals and chatbot |
| `components/overview/SetupStrip.tsx` | The setup progress strip under the header |
| `components/overview/BotMessage.tsx` | One Gugu reply: "thinking" pause, word-by-word streaming, cards and option buttons |
| `components/overview/UploadCard.tsx` | The resume drop zone and file picker shown in the chat |
| `app/globals.css` | All styles and the light/dark theme tokens |
| `public/` | Gugu logo, plus the body and head images used for the nodding hero animation |

### Common edits

- **Change what Gugu says:** edit `respond()` in `lib/gugu.ts`. Wrap words in `**double asterisks**` to make them bold.
- **Change the setup steps:** edit `STEPS` in `lib/gugu.ts`. The strip shows "You're all set" when the last step is done and stays hidden on later visits.
- **Set the real plans and prices:** edit `PLANS` in `lib/gugu.ts`. Live payments must use the existing Razorpay checkout.
- **Set the link that opens the desktop app:** replace the placeholder `APP_KEYS_LINK` (`gugu://api-keys`) in `lib/gugu.ts` with the link the desktop app registers.
- **Start the setup flow again:** progress is saved in the browser, so clear this site's data (or remove `gugu-setup` from `localStorage`) and reload.
- **Connect real data:** setup progress, the plan, the download and the resume upload are simulated in the browser. Replace `lib/client.ts` and `setupAfter()` in `lib/gugu.ts` with calls to the account, checkout and installers.
- **Hook sidebar items up to real pages:** sidebar clicks currently reply with "Opening …". Replace `openPage` in `Overview.tsx` with `router.push(...)` once those routes exist.
- **Move into the main site:** copy `components/overview`, `lib/gugu.ts`, the images in `public/` and the styles in `app/globals.css` into the existing Next.js app, then render `<Overview />` on the dashboard route.
