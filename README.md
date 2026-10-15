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

## Production

Build the frontend:

```bash
cd frontend
npm run build
```

Host `frontend/dist` on a static platform. Set `VITE_API_BASE_URL` to the public API origin at build time.

Run the API with Node 20+:

```bash
cd backend
npm start
```

The process listens on `PORT`. Set:

- `FRONTEND_URL` to the exact frontend origin (CORS)
- `MONGODB_URI`
- `OPENAI_API_KEY`
- `FILE_SIGNING_SECRET` (long random string)
- `STORAGE_PROVIDER=local` or `s3` with bucket credentials

Guides expire after `GUIDE_RETENTION_HOURS` (default 72).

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
