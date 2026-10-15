export function sufficientAnalysis(overrides = {}) {
  return {
    objectName: 'Flat-pack shelf',
    objectCategory: 'furniture',
    isHouseholdAssemblyObject: true,
    isUnsafeOrUnsupported: false,
    unsafeReason: '',
    evidenceSufficient: true,
    needsMoreInformation: false,
    clarificationMessage: '',
    visibleComponents: [
      {
        name: 'Shelf board',
        quantityVisible: 3,
        quantityIsEstimate: false,
        evidence: 'Three rectangular boards are laid out in the photo.',
      },
      {
        name: 'Side panel',
        quantityVisible: 2,
        quantityIsEstimate: false,
        evidence: 'Two taller panels sit beside the boards.',
      },
    ],
    visibleFastenersAndTools: ['Bag of small screws'],
    supportedRelationships: ['Boards appear sized to span between the two side panels.'],
    uncertainties: ['Exact screw length is not readable.'],
    safetyConcerns: ['Do not load the shelf until every visible fastener is seated.'],
    proposedSteps: [
      {
        number: 1,
        title: 'Lay out the visible panels',
        instruction: 'Place the two side panels and three boards on a clear surface as shown in the photo.',
        evidenceSummary: 'All listed parts are visible in the frame.',
        warnings: [],
      },
      {
        number: 2,
        title: 'Stand the side panels',
        instruction: 'Hold the side panels upright so the board edges can meet them.',
        evidenceSummary: 'The side panels are visibly taller than the boards.',
        warnings: ['Do not force joints that are not visible in the photo.'],
      },
    ],
    confidence: 'medium',
    ...overrides,
  }
}

export function insufficientAnalysis() {
  return sufficientAnalysis({
    objectName: 'Unclear household item',
    evidenceSufficient: false,
    needsMoreInformation: true,
    confidence: 'low',
    proposedSteps: [],
    clarificationMessage: 'Photograph the parts spread out, including any hardware bag.',
    uncertainties: ['Most connectors are outside the frame.'],
  })
}

export function unsafeAnalysis() {
  return sufficientAnalysis({
    objectName: 'Electrical panel',
    objectCategory: 'electrical',
    isHouseholdAssemblyObject: false,
    isUnsafeOrUnsupported: true,
    unsafeReason: 'The photo appears to show mains electrical equipment.',
    evidenceSufficient: false,
    proposedSteps: [],
    uncertainties: [],
    confidence: 'low',
  })
}
