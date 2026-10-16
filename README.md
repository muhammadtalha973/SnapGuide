# SnapGuide

AI-assisted assembly guides from one photograph. The frontend is React; the API is Express.

A `200` from generate does **not** mean the illustrations are mechanically correct. Treat every result as a draft.

## Local development

### Backend

```bash
cd backend
copy .env.example .env
npm install
npm test
npm run dev
```

Required in `backend/.env` to start the server: `MONGODB_URI`. Required to analyze a real photo: `OPENAI_API_KEY`. Never put those values in frontend env files.

### Frontend

```bash
cd frontend
copy .env.example .env
npm install
npm test
npm run dev
```

Vite proxies `/api` to `http://127.0.0.1:4000`. Leave `VITE_API_BASE_URL` empty in local development.

Open `http://localhost:5173`, upload one JPG/PNG/WebP (max 8 MB), and generate a guide.

## Production (Cloudflare Pages + Render)

Free-tier split: static site on Cloudflare Pages, API on Render, MongoDB Atlas (existing). Generate can take over a minute; do not host the API on Vercel/Netlify functions.

### 0. Persistent files

Render disk is empty after every deploy. Production uses **MongoDB GridFS** (`STORAGE_PROVIDER=gridfs`) so guide images live in the same Atlas cluster as the rest of the app. No extra bucket is required. Switch to `s3` / Cloudflare R2 later if Atlas storage gets tight.

### 1. API on Render

1. Push this repo to GitHub.
2. [Render](https://render.com) → New → Blueprint, or New Web Service from `backend/`.
3. Root directory `backend`, build `npm ci`, start `npm start`, Node 20. Health check `/api/health`.
4. Set env vars: Atlas `MONGODB_URI`, `OPENAI_API_KEY`, `JWT_SECRET`, `FILE_SIGNING_SECRET`, Paddle keys, `FRONTEND_URL=https://getsnapguide.com`, `PADDLE_ENV=sandbox`, `NODE_ENV=production`, `STORAGE_PROVIDER=gridfs`.
5. After the first deploy, note the URL (for example `https://snapguide-api.onrender.com`). Add a custom domain `api.getsnapguide.com` in Render, then a CNAME at your registrar to the Render hostname.

### Keep the API awake

`.github/workflows/keepalive.yml` pings `/api/health` every 5 minutes after the repo is on GitHub with Actions enabled. Optional: deploy [`infra/keepalive`](infra/keepalive) with `npx wrangler deploy` if you are logged into Cloudflare.

### 2. Site on Cloudflare Pages

1. [Cloudflare Pages](https://pages.cloudflare.com) → create project from the same GitHub repo.
2. Root directory `frontend`, build `npm run build`, output `dist`.
3. Build env: `VITE_API_BASE_URL=https://api.getsnapguide.com` (use the Render URL until the API custom domain works).
4. Custom domains: `getsnapguide.com` and `www.getsnapguide.com`.

SPA fallback is [`frontend/public/_redirects`](frontend/public/_redirects).

### 3. DNS at the registrar

- `getsnapguide.com` / `www` → Cloudflare Pages (often by adding the domain in Pages so Cloudflare can set records).
- `api.getsnapguide.com` → CNAME to the Render service hostname.

### 4. Paddle sandbox

- Website approval: `https://getsnapguide.com`
- Default payment link: `https://getsnapguide.com/pricing`
- Webhook: `https://api.getsnapguide.com/api/billing/webhook`

Guides expire after `GUIDE_RETENTION_HOURS` (default 72). Guide images are stored in Atlas (GridFS), not on the Render disk.

## API contract the frontend uses

`POST /api/guides/generate`  
`multipart/form-data` field `image`  
Optional header `X-Owner-Id`

Success (`200`):

- `success`, `status`, `guideId`, `ownerId`, `objectName`
- `guideImageUrl`, `steps[]` (`number`, `title`, `instruction`, `imageUrl`, `warnings`)
- `parts[]`, `safetyNotes`, `uncertainties`

The frontend stores `ownerId` in `sessionStorage` and sends it on export/delete.

`GET /api/guides/:id/export?format=png|pdf` with `X-Owner-Id` downloads the composed sheet.
