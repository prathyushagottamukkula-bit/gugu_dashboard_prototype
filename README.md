# GUGU AI – Overview (prototype)

The GUGU AI dashboard **Overview** screen as a Next.js app: sidebar, animated Gugu hero, starter chips and the scripted Gugu assistant (interview setup, desktop downloads, API keys, free providers, plans), with light/dark themes.

Built with Next.js 16 (App Router), React 19 and TypeScript. No backend, no environment variables.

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
| `lib/gugu.ts` | All of Gugu's copy and flows: replies, buttons, chips, sidebar items, free-provider list, app version, and the `HAS_PLAN` prototype flag |
| `components/overview/Overview.tsx` | Page layout: sidebar, header, hero, chips, thread, composer, theme toggle |
| `components/overview/BotMessage.tsx` | One Gugu reply: "thinking" pause, word-by-word streaming, cards and option buttons |
| `app/globals.css` | All styles and the light/dark theme tokens |
| `public/` | Gugu logo, plus the body and head images used for the nodding hero animation |

### Common edits

- **Change what Gugu says:** edit `respond()` in `lib/gugu.ts`. Wrap words in `**double asterisks**` to make them bold.
- **Show the "already has a plan" flow:** set `HAS_PLAN = true` in `lib/gugu.ts`.
- **Hook sidebar items up to real pages:** sidebar clicks currently reply with "Opening …". Replace `openPage` in `Overview.tsx` with `router.push(...)` once those routes exist.
- **Move into the main site:** copy `components/overview`, `lib/gugu.ts`, the images in `public/` and the styles in `app/globals.css` into the existing Next.js app, then render `<Overview />` on the dashboard route.
