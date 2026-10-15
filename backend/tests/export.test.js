import assert from 'node:assert/strict'
import { test } from 'node:test'
import sharp from 'sharp'
import { pngBufferToPdf } from '../src/services/exportService.js'

test('pngBufferToPdf writes a PDF that starts with the PDF header', async () => {
  const png = await sharp({
    create: { width: 80, height: 60, channels: 3, background: { r: 255, g: 255, b: 255 } },
  })
    .png()
    .toBuffer()

  const pdf = await pngBufferToPdf(png)
  assert.equal(pdf.subarray(0, 4).toString(), '%PDF')
})
