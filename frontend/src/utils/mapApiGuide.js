export function mapApiGuide(payload, resolveUrl = (value) => value) {
  if (!payload || payload.success === false) return null

  const objectName = payload.objectName || 'Assembly'
  const steps = (payload.steps || []).map((step) => ({
    number: step.number,
    title: step.title,
    instruction: step.instruction,
    image: resolveUrl(step.imageUrl || step.image || ''),
    imageAlt: step.imageAlt || `${step.title} illustration`,
    warning: Array.isArray(step.warnings) ? step.warnings[0] : step.warning,
    callouts: [],
  }))

  const parts = (payload.parts || []).map((part, index) => ({
    id: part.id || `part-${index + 1}`,
    name: part.name,
    quantity: part.quantity,
  }))

  const safetyNotes = payload.safetyNotes || []

  return {
    id: payload.guideId,
    ownerId: payload.ownerId,
    isSample: false,
    objectName,
    title: `${objectName} assembly guide`,
    subtitle: 'Draft steps from your photo. Confirm them before you assemble.',
    difficulty: 'AI draft',
    steps,
    parts,
    completionNote: 'Draft complete. Check every step against the manufacturer’s instructions.',
    safetyNotice:
      safetyNotes.join(' ') ||
      'Always check AI-generated assembly instructions against the manufacturer’s manual before you begin.',
    partsImageUrl: resolveUrl(payload.partsImageUrl || ''),
    assembledImageUrl: resolveUrl(payload.assembledImageUrl || ''),
    guideImageUrl: resolveUrl(payload.guideImageUrl || ''),
    status: payload.status,
    uncertainties: payload.uncertainties || [],
    expiresAt: payload.expiresAt,
  }
}
