import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { env } from '../src/config/env.js'

const envPath = path.join(process.cwd(), '.env')
const headers = {
  Authorization: `Bearer ${env.PADDLE_API_KEY}`,
  'Content-Type': 'application/json',
}

const created = await fetch('https://sandbox-api.paddle.com/client-tokens', {
  method: 'POST',
  headers,
  body: JSON.stringify({ name: 'SnapGuide overlay' }),
})
const payload = await created.json()
const token = payload?.data?.token
if (!created.ok || !token) {
  console.error('Could not create Paddle client-side token.', created.status, payload?.error?.code || payload?.error?.detail || 'unknown')
  process.exit(1)
}

const next = readFileSync(envPath, 'utf8').replace(/^PADDLE_CLIENT_TOKEN=.*$/m, `PADDLE_CLIENT_TOKEN=${token}`)
writeFileSync(envPath, next)
console.log('Wrote a new sandbox client-side token to .env (length', token.length, ', status', payload.data.status, '). Restart the API.')
