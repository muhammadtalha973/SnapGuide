export function evaluateAssemblyPlan(analysis) {
  if (analysis.isUnsafeOrUnsupported) {
    return {
      ok: false,
      statusCode: 400,
      code: 'UNSAFE_REQUEST',
      retryable: false,
      status: 'failed',
      message:
        analysis.unsafeReason ||
        'This photo appears to involve work SnapGuide cannot support safely.',
    }
  }

  if (!analysis.isHouseholdAssemblyObject) {
    return {
      ok: false,
      statusCode: 422,
      code: 'UNCLEAR_OBJECT',
      retryable: true,
      status: 'needs_more_information',
      message: 'The image does not clearly show an unassembled household object.',
    }
  }

  if (analysis.needsMoreInformation || !analysis.evidenceSufficient || analysis.confidence === 'low') {
    return {
      ok: false,
      statusCode: 422,
      code: 'INSUFFICIENT_INFORMATION',
      retryable: true,
      status: 'needs_more_information',
      message:
        analysis.clarificationMessage ||
        'The image does not show enough detail to create a reliable assembly guide.',
    }
  }

  if (!analysis.proposedSteps.length) {
    return {
      ok: false,
      statusCode: 422,
      code: 'INSUFFICIENT_INFORMATION',
      retryable: true,
      status: 'needs_more_information',
      message: 'The image does not show enough detail to create a reliable assembly guide.',
    }
  }

  const numbers = analysis.proposedSteps.map((step) => step.number)
  const sequential = numbers.every((value, index) => value === index + 1)
  if (!sequential) {
    return {
      ok: false,
      statusCode: 502,
      code: 'INVALID_AI_RESPONSE',
      retryable: true,
      status: 'failed',
      message: 'The assembly analysis was incomplete. Please try again.',
    }
  }

  return { ok: true, status: 'analyzing' }
}

export function toPublicPlan(analysis) {
  return {
    objectName: analysis.objectName,
    objectCategory: analysis.objectCategory,
    confidence: analysis.confidence,
    parts: analysis.visibleComponents.map((part) => ({
      name: part.name,
      quantity: part.quantityVisible,
      quantityIsEstimate: part.quantityIsEstimate,
    })),
    steps: analysis.proposedSteps.map((step) => ({
      number: step.number,
      title: step.title,
      instruction: step.instruction,
      warnings: step.warnings,
      evidenceSummary: step.evidenceSummary,
    })),
    safetyNotes: [
      'Verify these steps against the manufacturer’s instructions before you begin.',
      ...analysis.safetyConcerns,
    ],
    uncertainties: analysis.uncertainties,
  }
}
