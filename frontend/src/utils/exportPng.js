async function waitForImages(node) {
  const images = Array.from(node.querySelectorAll('img'))
  await Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve()
      return new Promise((resolve) => {
        img.addEventListener('load', resolve, { once: true })
        img.addEventListener('error', resolve, { once: true })
      })
    }),
  )
}

export async function captureGuidePng(node) {
  if (!node) {
    throw new Error('The guide preview is not ready to export.')
  }

  await waitForImages(node)

  try {
    const { toPng } = await import('html-to-image')
    return await toPng(node, {
      backgroundColor: '#ffffff',
      pixelRatio: 2,
      cacheBust: true,
      // Google Fonts stylesheets are cross-origin, so embedding them throws.
      skipFonts: true,
    })
  } catch {
    throw new Error(
      'Could not export PNG. Try Chrome or Edge, or save a screenshot of the guide instead.',
    )
  }
}

export async function exportGuidePng(node, filename = 'snapguide-assembly-guide.png') {
  const dataUrl = await captureGuidePng(node)
  const link = document.createElement('a')
  link.download = filename
  link.href = dataUrl
  link.click()
}
