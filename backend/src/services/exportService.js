import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import sharp from 'sharp'
import { AppError } from '../utils/AppError.js'
import { composeGuide } from './guideCompositionService.js'
import { getObject } from './storageService.js'

const PAGE_WIDTH = 612
const PAGE_HEIGHT = 792
const PAGE_MARGIN = 40
const BRAND = rgb(14 / 255, 138 / 255, 99 / 255)
const INK = rgb(20 / 255, 52 / 255, 60 / 255)
const MUTED = rgb(77 / 255, 106 / 255, 113 / 255)
const CAPTION_BG = rgb(246 / 255, 243 / 255, 236 / 255)

async function loadGuidePng(guide) {
  if (!guide?.guideImageKey) {
    throw new AppError('This guide does not have an exportable image yet.', {
      statusCode: 409,
      code: 'EXPORT_FAILURE',
      retryable: true,
    })
  }

  try {
    const buffer = await getObject(guide.guideImageKey)
    const metadata = await sharp(buffer).metadata()
    if (metadata.format !== 'png') {
      throw new Error('not png')
    }
    return buffer
  } catch (error) {
    if (error instanceof AppError) throw error
    throw new AppError('The guide image could not be exported.', {
      statusCode: 502,
      code: 'EXPORT_FAILURE',
      retryable: true,
    })
  }
}

async function composeFromStepImages(guide) {
  const keys = Array.isArray(guide.stepImageKeys) ? guide.stepImageKeys.filter(Boolean) : []
  if (!keys.length) return null

  const illustrations = []
  for (const [index, key] of keys.entries()) {
    const buffer = await getObject(key)
    illustrations.push({
      number: guide.steps?.[index]?.number || index + 1,
      buffer,
    })
  }

  const composed = await composeGuide({
    objectName: guide.objectName,
    steps: guide.steps,
    parts: guide.parts,
    safetyNotes: guide.safetyNotes,
    illustrations,
  })
  return composed.buffer
}

export async function exportGuidePng(guide) {
  let buffer
  try {
    buffer = await composeFromStepImages(guide)
  } catch {
    buffer = null
  }
  if (!buffer) buffer = await loadGuidePng(guide)
  return {
    buffer,
    mimeType: 'image/png',
    filename: `snapguide-${guide.id}.png`,
  }
}

export async function pngBufferToPdf(pngBuffer) {
  const metadata = await sharp(pngBuffer).metadata()
  const width = metadata.width || 1400
  const height = metadata.height || 900
  const pdf = await PDFDocument.create()
  const image = await pdf.embedPng(pngBuffer)
  const page = pdf.addPage([width, height])
  page.drawImage(image, { x: 0, y: 0, width, height })
  return Buffer.from(await pdf.save())
}

function wrapPdfLines(text, font, size, maxWidth) {
  const words = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
  const lines = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (font.widthOfTextAtSize(next, size) > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = next
    }
  }
  if (current) lines.push(current)
  return lines
}

async function embedStepImage(pdf, buffer) {
  const png = await sharp(buffer).rotate().flatten({ background: { r: 255, g: 255, b: 255 } }).png().toBuffer()
  return pdf.embedPng(png)
}

async function buildSteppedPdf(guide, illustrations) {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const contentWidth = PAGE_WIDTH - PAGE_MARGIN * 2

  const cover = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  cover.drawText('SnapGuide', {
    x: PAGE_MARGIN,
    y: PAGE_HEIGHT - 56,
    size: 18,
    font: fontBold,
    color: BRAND,
  })
  const coverTitleLines = wrapPdfLines(
    `${guide.objectName || 'Assembly'} assembly guide`,
    fontBold,
    26,
    contentWidth,
  )
  let coverTitleY = PAGE_HEIGHT - 92
  for (const line of coverTitleLines.slice(0, 2)) {
    cover.drawText(line, {
      x: PAGE_MARGIN,
      y: coverTitleY,
      size: 26,
      font: fontBold,
      color: INK,
    })
    coverTitleY -= 32
  }
  cover.drawText(`${illustrations.length} illustrated steps`, {
    x: PAGE_MARGIN,
    y: coverTitleY - 8,
    size: 14,
    font,
    color: MUTED,
  })

  cover.drawText('Parts list', {
    x: PAGE_MARGIN,
    y: coverTitleY - 48,
    size: 18,
    font: fontBold,
    color: INK,
  })
  const parts = Array.isArray(guide.parts) ? guide.parts : []
  let partsY = coverTitleY - 78
  if (!parts.length) {
    cover.drawText('No separate parts list was identifiable.', {
      x: PAGE_MARGIN,
      y: partsY,
      size: 14,
      font,
      color: MUTED,
    })
  } else {
    for (const part of parts) {
      cover.drawText(`${part.name}  ×${part.quantity}`, {
        x: PAGE_MARGIN,
        y: partsY,
        size: 16,
        font,
        color: INK,
      })
      partsY -= 24
    }
  }
  const safety = guide.safetyNotes?.[0] || 'Verify these steps against the manufacturer’s instructions.'
  const safetyLines = wrapPdfLines(safety, font, 13, contentWidth)
  let safetyY = Math.min(partsY - 28, 120)
  for (const line of safetyLines) {
    cover.drawText(line, { x: PAGE_MARGIN, y: safetyY, size: 13, font, color: MUTED })
    safetyY -= 18
  }

  for (const [index, illustration] of illustrations.entries()) {
    const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])
    const step = guide.steps?.find((item) => item.number === illustration.number) || guide.steps?.[index]
    page.drawText('SnapGuide', {
      x: PAGE_MARGIN,
      y: PAGE_HEIGHT - 40,
      size: 12,
      font: fontBold,
      color: BRAND,
    })
    page.drawText(`Step ${illustration.number} of ${illustrations.length}`, {
      x: PAGE_WIDTH - PAGE_MARGIN - 120,
      y: PAGE_HEIGHT - 40,
      size: 12,
      font,
      color: MUTED,
    })

    const image = await embedStepImage(pdf, illustration.buffer)
    const maxImageHeight = 430
    const scale = Math.min(contentWidth / image.width, maxImageHeight / image.height)
    const drawW = image.width * scale
    const drawH = image.height * scale
    const imageX = PAGE_MARGIN + (contentWidth - drawW) / 2
    const imageY = PAGE_HEIGHT - 58 - drawH
    page.drawImage(image, { x: imageX, y: imageY, width: drawW, height: drawH })

    const boxTop = imageY - 18
    const boxHeight = boxTop - PAGE_MARGIN
    page.drawRectangle({
      x: PAGE_MARGIN,
      y: PAGE_MARGIN,
      width: contentWidth,
      height: boxHeight,
      color: CAPTION_BG,
    })

    const title = `${illustration.number}. ${step?.title || 'Assembly step'}`
    const titleSize = 20
    const bodySize = 16
    const titleLines = wrapPdfLines(title, fontBold, titleSize, contentWidth - 36)
    let textY = PAGE_MARGIN + boxHeight - 32
    for (const line of titleLines.slice(0, 3)) {
      page.drawText(line, {
        x: PAGE_MARGIN + 18,
        y: textY,
        size: titleSize,
        font: fontBold,
        color: INK,
      })
      textY -= titleSize + 8
    }
    const bodyLines = wrapPdfLines(step?.instruction || '', font, bodySize, contentWidth - 36)
    textY -= 6
    for (const line of bodyLines) {
      if (textY < PAGE_MARGIN + 20) break
      page.drawText(line, {
        x: PAGE_MARGIN + 18,
        y: textY,
        size: bodySize,
        font,
        color: MUTED,
      })
      textY -= bodySize + 7
    }
  }

  return Buffer.from(await pdf.save())
}

export async function exportGuidePdf(guide) {
  try {
    const keys = Array.isArray(guide.stepImageKeys) ? guide.stepImageKeys.filter(Boolean) : []
    if (keys.length) {
      const illustrations = []
      for (const [index, key] of keys.entries()) {
        const buffer = await getObject(key)
        illustrations.push({
          number: guide.steps?.[index]?.number || index + 1,
          buffer,
        })
      }
      const buffer = await buildSteppedPdf(guide, illustrations)
      return {
        buffer,
        mimeType: 'application/pdf',
        filename: `snapguide-${guide.id}.pdf`,
      }
    }

    const png = await loadGuidePng(guide)
    const buffer = await pngBufferToPdf(png)
    return {
      buffer,
      mimeType: 'application/pdf',
      filename: `snapguide-${guide.id}.pdf`,
    }
  } catch (error) {
    if (error instanceof AppError) throw error
    throw new AppError('The PDF could not be created.', {
      statusCode: 502,
      code: 'EXPORT_FAILURE',
      retryable: true,
    })
  }
}
