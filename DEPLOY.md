# GTC Admin Panel — Deployment Guide

## Required Environment Variables

Set these in your hosting platform's dashboard before deploying:

| Variable        | Description                              | Required |
|-----------------|------------------------------------------|----------|
| `SUPABASE_URL`  | Your Supabase project URL                | Yes      |
| `SUPABASE_KEY`  | Your Supabase anon/service key           | Yes      |
| `ADMIN_EMAIL`   | Admin login email (default: Gtech@panel) | Optional |
| `ADMIN_PASS`    | Admin password (default: GtechProject)   | Optional |
| `JWT_SECRET`    | Random secret for session tokens         | Optional |
| `BOT_TOKEN`     | Telegram bot token (for announcements)   | Optional |

---

## Deploy to Vercel (Recommended — Full Stack)

1. Install Vercel CLI: `npm i -g vercel`
2. Extract this ZIP and enter the folder
3. Run: `npm install`
4. Run: `vercel` and follow the prompts
5. Add the environment variables listed above in Vercel dashboard
6. Redeploy: `vercel --prod`

Or via Vercel Dashboard:
1. Push this folder to a GitHub repo
2. Import the repo in vercel.com/new
3. Vercel auto-detects `vercel.json` — click Deploy
4. Add env vars in Project Settings → Environment Variables

---

## Deploy to Netlify (Frontend Only)

The frontend can be deployed as a static site on Netlify.
The backend (API, database, bot) must run separately (e.g. Railway, Render).

1. Extract this ZIP, run `npm install && npm run build`
2. Upload the `dist/public/` folder via netlify.com (drag & drop)
3. Set `VITE_API_URL` env var pointing to your backend URL

Or via Netlify CLI:
```
npm install && npm run build
npx netlify deploy --dir=dist/public --prod
```

---

## Deploy to Railway (Full Stack — Easiest)

1. Push this folder to GitHub
2. Go to railway.app → New Project → Deploy from GitHub
3. Railway auto-detects Node.js, runs `npm run build` then `npm start`
4. Add environment variables in the Railway dashboard
5. Done — Railway gives you a public URL

---

## Deploy to Render (Full Stack)

1. Push to GitHub
2. render.com → New Web Service → connect repo
3. Build Command: `npm run build`
4. Start Command: `npm start`
5. Add environment variables
6. Deploy
