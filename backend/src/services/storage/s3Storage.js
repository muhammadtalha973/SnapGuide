import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { env } from '../../config/env.js'
import { AppError } from '../../utils/AppError.js'

function storageError(message) {
  return new AppError(message, {
    statusCode: 502,
    code: 'STORAGE_FAILURE',
    retryable: true,
  })
}

async function streamToBuffer(body) {
  if (!body) return Buffer.alloc(0)
  if (Buffer.isBuffer(body)) return body
  const chunks = []
  for await (const chunk of body) chunks.push(chunk)
  return Buffer.concat(chunks)
}

export function createS3Storage() {
  if (!env.STORAGE_BUCKET || !env.STORAGE_ACCESS_KEY || !env.STORAGE_SECRET_KEY) {
    throw new AppError('Object storage is not configured.', {
      statusCode: 503,
      code: 'STORAGE_FAILURE',
      retryable: false,
    })
  }

  const client = new S3Client({
    region: env.STORAGE_REGION,
    endpoint: env.STORAGE_ENDPOINT || undefined,
    forcePathStyle: Boolean(env.STORAGE_ENDPOINT),
    credentials: {
      accessKeyId: env.STORAGE_ACCESS_KEY,
      secretAccessKey: env.STORAGE_SECRET_KEY,
    },
    // R2 rejects AWS SDK v3 default CRC checksums.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })

  return {
    kind: 's3',
    async put({ key, body, contentType }) {
      try {
        await client.send(
          new PutObjectCommand({
            Bucket: env.STORAGE_BUCKET,
            Key: key,
            Body: body,
            ContentType: contentType,
          }),
        )
        return { key, contentType }
      } catch {
        throw storageError('The file could not be stored.')
      }
    },
    async get(key) {
      try {
        const result = await client.send(
          new GetObjectCommand({
            Bucket: env.STORAGE_BUCKET,
            Key: key,
          }),
        )
        return streamToBuffer(result.Body)
      } catch {
        throw storageError('The file could not be read.')
      }
    },
    async remove(key) {
      try {
        await client.send(
          new DeleteObjectCommand({
            Bucket: env.STORAGE_BUCKET,
            Key: key,
          }),
        )
      } catch {
        throw storageError('The file could not be deleted.')
      }
    },
    async signedUrl(key, expiresIn = env.SIGNED_URL_TTL_SECONDS) {
      return getSignedUrl(
        client,
        new GetObjectCommand({
          Bucket: env.STORAGE_BUCKET,
          Key: key,
        }),
        { expiresIn },
      )
    },
  }
}
