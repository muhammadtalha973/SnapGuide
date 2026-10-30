# SnapGuide Backend

REST API for SnapGuide. Phases 1–6 cover health, models, uploads, vision, illustrations, storage, and export. Phase 7 wires the React frontend and documents deployment.

## Requirements

- Node.js 20 or later
- npm 10 or later
- A MongoDB Atlas cluster (required to **start** the API from Phase 2; not required for unit tests)

An OpenAI API key is required to analyze a photo and generate illustrations. Local disk storage is the default in development. Production uses `STORAGE_PROVIDER=gridfs` (MongoDB Atlas) so files survive deploys.

Automated tests mock OpenAI and do not bill image or vision calls.

## Installation

```bash
cd backend
copy .env.example .env
npm install
```

On macOS or Linux, use `cp .env.example .env`.

Required in `.env` to start the server:

```
PORT=4000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/snapguide?retryWrites=true&w=majority
```

Do not put API keys in the frontend. Never commit `.env`.

### MongoDB Atlas

1. Create a free cluster.
2. Add a database user and allow your IP (or `0.0.0.0/0` for local development only).
3. Copy the connection string into `MONGODB_URI`.
4. Use a database name such as `snapguide`.

## Run locally

```bash
npm run dev
```

```bash
npm start
```

The process binds `PORT`, including a host-assigned port.

## Tests

```bash
npm test
```

Model tests validate Mongoose schemas in memory. They do not need Atlas.

Manual health check:

```bash
curl http://localhost:4000/api/health
```

Generate a guide:

```bash
curl -F "image=@path/to/unassembled-item.jpg" http://localhost:4000/api/guides/generate
```

- `VISION_MODEL` defaults to `gpt-4.1` (image input + structured JSON).
- `IMAGE_GENERATION_MODEL` defaults to `gpt-image-1.5`, using `images.edit` so the original photo is a reference. Do not set this to a text-only model.

A supported photo returns `200` with `status: "completed"`, an `ownerId`, and short-lived signed `guideImageUrl` / step `imageUrl` paths. Keep `ownerId` and send it as `X-Owner-Id` on later requests.

```bash
curl -H "X-Owner-Id: OWNER_ID" http://localhost:4000/api/guides/GUIDE_ID
curl -H "X-Owner-Id: OWNER_ID" -o guide.png "http://localhost:4000/api/guides/GUIDE_ID/export?format=png"
curl -H "X-Owner-Id: OWNER_ID" -o guide.pdf "http://localhost:4000/api/guides/GUIDE_ID/export?format=pdf"
curl -X DELETE -H "X-Owner-Id: OWNER_ID" http://localhost:4000/api/guides/GUIDE_ID
```

Guides expire after `GUIDE_RETENTION_HOURS` (default 72). Expired metadata and files are cleaned up hourly. A successful HTTP 200 does **not** prove the illustrations are mechanically correct.

A successful HTTP 200 does **not** prove the illustrations are mechanically correct.

If the photo is unclear, the API returns `422` with `INSUFFICIENT_INFORMATION` instead of guessing. Invalid files return:

```json
{
  "success": false,
  "error": {
    "code": "UNSUPPORTED_FILE_TYPE",
    "message": "Please upload a JPG, PNG, or WebP image.",
    "retryable": false
  }
}
```

Limits: one file named `image`, JPG/PNG/WebP, 8 MB, 20 million pixels, content-type checked from magic bytes and decoded with Sharp.

## Frontend contract (planned)

`POST /api/guides/generate` with `multipart/form-data` field `image`.

The frontend posts to `/api/guides/generate` and downloads PNG/PDF from `/api/guides/:id/export`. It stores `ownerId` in session storage and sends `X-Owner-Id`. Never put API keys in `VITE_*` variables.

Local Vite proxies `/api` to this server. In production set `FRONTEND_URL` to the deployed frontend origin and `VITE_API_BASE_URL` on the frontend build to this API origin.

## Remaining work

| Phase | Status |
| --- | --- |
| 1. Express + `/api/health` | Complete |
| 2. MongoDB, Guide and GenerationUsage models | Complete |
| 3. Secure image upload and validation | Complete |
| 4. Vision analysis and assembly-plan validation | Complete |
| 5. Image generation and guide composition | Complete |
| 6. Storage, retrieval, PNG/PDF export, cleanup | Complete |
| 7. Frontend integration, tests, security, deployment docs | Complete |
