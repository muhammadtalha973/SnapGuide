import { captureGuidePng } from './exportPng'

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not read the exported guide image.'))
    image.src = dataUrl
  })
}

export async function exportGuidePdf(node, filename = 'snapguide-assembly-guide.pdf') {
  let dataUrl
  try {
    dataUrl = await captureGuidePng(node)
  } catch {
    throw new Error(
      'Could not export PDF. Try Chrome or Edge, or print the page to PDF from your browser.',
    )
  }

  const { jsPDF } = await import('jspdf')
  const image = await loadImage(dataUrl)
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 10
  const usableWidth = pageWidth - margin * 2
  const usableHeight = pageHeight - margin * 2

  const ratio = image.height / image.width
  const drawWidth = usableWidth
  const drawHeight = drawWidth * ratio

  if (drawHeight <= usableHeight) {
    const offsetX = (pageWidth - drawWidth) / 2
    pdf.addImage(dataUrl, 'PNG', offsetX, margin, drawWidth, drawHeight)
    pdf.save(filename)
    return
  }

  let remaining = drawHeight
  let offsetY = margin

  pdf.addImage(dataUrl, 'PNG', margin, offsetY, drawWidth, drawHeight)
  remaining -= usableHeight

  while (remaining > 0) {
    offsetY -= pageHeight
    pdf.addPage()
    pdf.addImage(dataUrl, 'PNG', margin, offsetY, drawWidth, drawHeight)
    remaining -= pageHeight
  }

  pdf.save(filename)
}
