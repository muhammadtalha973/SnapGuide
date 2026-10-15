import pino from 'pino'
import { env } from '../config/env.js'

const redact = {
  paths: [
    'req.headers.authorization',
    'req.headers.cookie',
    'res.headers["set-cookie"]',
    '*.apiKey',
    '*.api_key',
    '*.password',
    '*.token',
    '*.secret',
  ],
  censor: '[Redacted]',
}

export const logger = pino({
  level: env.LOG_LEVEL,
  redact,
  ...(env.NODE_ENV === 'development'
    ? {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:standard' },
        },
      }
    : {}),
})
