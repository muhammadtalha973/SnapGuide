import sharp from 'sharp'
import { AppError } from '../utils/AppError.js'

export const GUIDE_PAGE_WIDTH = 1400
const MARGIN = 48
const GAP = 28
const CAPTION_HEIGHT = 300
const HEADER_HEIGHT = 150
const FOOTER_MIN = 260

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function wrapText(text, maxChars, maxLines = 5) {
  const words = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
  const lines = []
  let current = ''

  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (next.length > maxChars && current) {
      lines.push(current)
      current = word
    } else {
      current = next
    }
  }
  if (current) lines.push(current)
  return lines.slice(0, maxLines)
}

function svgBuffer(width, height, inner) {
  return Buffer.from(
    `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`,
  )
}

function headerSvg(objectName, stepCount) {
  const title = escapeXml(`${objectName} assembly guide`)
  return svgBuffer(
    GUIDE_PAGE_WIDTH,
    HEADER_HEIGHT,
    `<rect width="100%" height="100%" fill="#ffffff"/>
     <text x="${MARGIN}" y="54" font-family="sans-serif" font-size="30" font-weight="700" fill="#0E8A63">SnapGuide</text>
     <text x="${MARGIN}" y="108" font-family="sans-serif" font-size="44" font-weight="800" fill="#14343C">${title}</text>
     <text x="${GUIDE_PAGE_WIDTH - MARGIN}" y="54" text-anchor="end" font-family="sans-serif" font-size="22" fill="#4D6A71">${stepCount} illustrated steps</text>`,
  )
}

function captionSvg(width, step) {
  const titleLines = wrapText(`${step.number}. ${step.title}`, 28, 2)
  const bodyLines = wrapText(step.instruction, 36, 7)
  const title = titleLines
    .map((line, index) => `<tspan x="84" dy="${index === 0 ? 0 : 32}">${escapeXml(line)}</tspan>`)
    .join('')
  const body = bodyLines
    .map((line, index) => `<tspan x="84" dy="${index === 0 ? 36 : 28}">${escapeXml(line)}</tspan>`)
    .join('')

  return svgBuffer(
    width,
    CAPTION_HEIGHT,
    `<rect width="100%" height="100%" fill="#F6F3EC"/>
     <circle cx="40" cy="46" r="24" fill="#0E8A63"/>
     <text x="40" y="54" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="700" fill="#ffffff">${step.number}</text>
     <text y="42" font-family="sans-serif" font-size="26" font-weight="700" fill="#14343C">${title}</text>
     <text y="78" font-family="sans-serif" font-size="22" fill="#4D6A71">${body}</text>`,
  )
}

function footerSvg(width, height, parts, safetyNotes) {
  const partLine = parts.map((part) => `${part.name} × ${part.quantity}`).join('   ·   ')
    || 'No separate parts list was identifiable.'
  const partLines = wrapText(partLine, 72, 4)
  const partsText = partLines
    .map((line, index) => `<tspan x="${MARGIN}" dy="${index === 0 ? 0 : 28}">${escapeXml(line)}</tspan>`)
    .join('')
  const safety = wrapText(safetyNotes[0] || 'Verify these steps against the manufacturer’s instructions.', 76, 3)
  const safetyText = safety
    .map((line, index) => `<tspan x="${MARGIN}" dy="${index === 0 ? 0 : 26}">${escapeXml(line)}</tspan>`)
    .join('')
  const partsBlockHeight = 28 * Math.max(partLines.length - 1, 0)

  return svgBuffer(
    width,
    height,
    `<rect width="100%" height="100%" fill="#ffffff"/>
     <text x="${MARGIN}" y="48" font-family="sans-serif" font-size="26" font-weight="700" fill="#14343C">Parts list</text>
     <text x="${MARGIN}" y="86" font-family="sans-serif" font-size="22" fill="#4D6A71">${partsText}</text>
     <text x="${MARGIN}" y="${128 + partsBlockHeight}" font-family="sans-serif" font-size="18" fill="#4D6A71">${safetyText}</text>`,
  )
}

async function illustrationForSheet(buffer, width, height) {
  const flattened = await sharp(buffer)
    .rotate()
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .png()
    .toBuffer()

  let source = flattened
  try {
    const trimmed = await sharp(flattened).trim({ threshold: 18 }).toBuffer()
    const meta = await sharp(trimmed).metadata()
    if ((meta.width || 0) >= 24 && (meta.height || 0) >= 24) {
      source = trimmed
    }
  } catch {
    source = flattened
  }

  return sharp(source)
    .resize(width, height, {
      fit: 'contain',
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .png()
    .toBuffer()
}

export async function composeGuide({ objectName, steps, parts, safetyNotes, illustrations }) {
  if (!illustrations?.length) {
    throw new AppError('The guide could not be composed because no illustrations were produced.', {
      statusCode: 502,
      code: 'IMAGE_GENERATION_FAILURE',
      retryable: true,
    })
  }

  const columns = illustrations.length === 1 ? 1 : 2
  const innerWidth = GUIDE_PAGE_WIDTH - MARGIN * 2
  const cellWidth = columns === 1 ? innerWidth : Math.floor((innerWidth - GAP) / 2)
  const imageHeight = columns === 1 ? Math.min(720, cellWidth) : cellWidth
  const rows = Math.ceil(illustrations.length / columns)
  const gridHeight = rows * (imageHeight + CAPTION_HEIGHT + GAP) - GAP
  const height = HEADER_HEIGHT + GAP + gridHeight + GAP + FOOTER_MIN

  const composites = [
    { input: headerSvg(objectName, illustrations.length), top: 0, left: 0 },
  ]

  for (const [index, illustration] of illustrations.entries()) {
    const row = Math.floor(index / columns)
    const col = index % columns
    const left = MARGIN + col * (cellWidth + GAP)
    const top = HEADER_HEIGHT + GAP + row * (imageHeight + CAPTION_HEIGHT + GAP)
    const step = steps.find((item) => item.number === illustration.number) || steps[index]

    const fitted = await illustrationForSheet(illustration.buffer, cellWidth, imageHeight)

    composites.push({ input: fitted, top, left })
    composites.push({ input: captionSvg(cellWidth, step), top: top + imageHeight, left })
  }

  composites.push({
    input: footerSvg(GUIDE_PAGE_WIDTH, FOOTER_MIN, parts, safetyNotes),
    top: height - FOOTER_MIN,
    left: 0,
  })

  try {
    const buffer = await sharp({
      create: {
        width: GUIDE_PAGE_WIDTH,
        height,
        channels: 3,
        background: { r: 255, g: 255, b: 255 },
      },
    })
      .composite(composites)
      .png({ compressionLevel: 8 })
      .toBuffer()

    const metadata = await sharp(buffer).metadata()
    if (metadata.format !== 'png' || metadata.width !== GUIDE_PAGE_WIDTH || metadata.height !== height) {
      throw new Error('composed guide failed validation')
    }

    return {
      buffer,
      mimeType: 'image/png',
      width: metadata.width,
      height: metadata.height,
      bytes: buffer.length,
    }
  } catch (error) {
    if (error instanceof AppError) throw error
    throw new AppError('The assembly guide image could not be composed.', {
      statusCode: 502,
      code: 'IMAGE_GENERATION_FAILURE',
      retryable: true,
    })
  }
}

export function toDataUrl(buffer, mimeType = 'image/png') {
  return `data:${mimeType};base64,${buffer.toString('base64')}`
}
