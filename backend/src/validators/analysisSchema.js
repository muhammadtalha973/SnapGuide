import { z } from 'zod'

const trimmed = (max) => z.string().trim().max(max)

export const visionComponentSchema = z.object({
  name: trimmed(120),
  quantityVisible: z.number().int().min(0).max(500),
  quantityIsEstimate: z.boolean(),
  evidence: trimmed(400),
})

export const visionStepSchema = z.object({
  number: z.number().int().min(1).max(40),
  title: trimmed(160),
  instruction: trimmed(2000),
  evidenceSummary: trimmed(1000),
  warnings: z.array(trimmed(400)).max(10),
})

export const visionAnalysisSchema = z.object({
  objectName: trimmed(160),
  objectCategory: trimmed(120),
  isHouseholdAssemblyObject: z.boolean(),
  isUnsafeOrUnsupported: z.boolean(),
  unsafeReason: trimmed(400),
  evidenceSufficient: z.boolean(),
  needsMoreInformation: z.boolean(),
  clarificationMessage: trimmed(2000),
  visibleComponents: z.array(visionComponentSchema).max(80),
  visibleFastenersAndTools: z.array(trimmed(160)).max(40),
  supportedRelationships: z.array(trimmed(400)).max(40),
  uncertainties: z.array(trimmed(400)).max(20),
  safetyConcerns: z.array(trimmed(400)).max(20),
  proposedSteps: z.array(visionStepSchema).max(20),
  confidence: z.enum(['low', 'medium', 'high']),
})

export const OPENAI_ANALYSIS_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'objectName',
    'objectCategory',
    'isHouseholdAssemblyObject',
    'isUnsafeOrUnsupported',
    'unsafeReason',
    'evidenceSufficient',
    'needsMoreInformation',
    'clarificationMessage',
    'visibleComponents',
    'visibleFastenersAndTools',
    'supportedRelationships',
    'uncertainties',
    'safetyConcerns',
    'proposedSteps',
    'confidence',
  ],
  properties: {
    objectName: { type: 'string' },
    objectCategory: { type: 'string' },
    isHouseholdAssemblyObject: { type: 'boolean' },
    isUnsafeOrUnsupported: { type: 'boolean' },
    unsafeReason: { type: 'string' },
    evidenceSufficient: { type: 'boolean' },
    needsMoreInformation: { type: 'boolean' },
    clarificationMessage: { type: 'string' },
    visibleComponents: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'quantityVisible', 'quantityIsEstimate', 'evidence'],
        properties: {
          name: { type: 'string' },
          quantityVisible: { type: 'integer' },
          quantityIsEstimate: { type: 'boolean' },
          evidence: { type: 'string' },
        },
      },
    },
    visibleFastenersAndTools: { type: 'array', items: { type: 'string' } },
    supportedRelationships: { type: 'array', items: { type: 'string' } },
    uncertainties: { type: 'array', items: { type: 'string' } },
    safetyConcerns: { type: 'array', items: { type: 'string' } },
    proposedSteps: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['number', 'title', 'instruction', 'evidenceSummary', 'warnings'],
        properties: {
          number: { type: 'integer' },
          title: { type: 'string' },
          instruction: { type: 'string' },
          evidenceSummary: { type: 'string' },
          warnings: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
  },
}
