import { PDFDocument } from 'pdf-lib'
import sharp from 'sharp'
import { AppError } from '../utils/AppError.js'
import { getObject } from './storageService.js'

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

export async function exportGuidePng(guide) {
  const buffer = await loadGuidePng(guide)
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

export async function exportGuidePdf(guide) {
  try {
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
