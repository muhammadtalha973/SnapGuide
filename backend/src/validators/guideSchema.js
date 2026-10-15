import { z } from 'zod'
import { GUIDE_STATUSES } from '../models/constants.js'

export const guideStepSchema = z.object({
  number: z.number().int().min(1).max(40),
  title: z.string().trim().min(1).max(160),
  instruction: z.string().trim().min(1).max(2000),
  illustrationKey: z.string().trim().max(512).optional(),
  warnings: z.array(z.string().max(400)).max(10).optional(),
  evidenceSummary: z.string().trim().max(1000).optional(),
})

export const guidePartSchema = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: z.number().int().min(1).max(999),
})

export const guideAnalysisSchema = z.object({
  objectCategory: z.string().trim().max(120).optional(),
  evidenceSufficient: z.boolean().optional(),
  needsMoreInformation: z.boolean().optional(),
  visibleComponentCount: z.number().int().min(0).max(500).optional(),
  uncertaintyNotes: z.array(z.string().max(400)).max(20).optional(),
  summary: z.string().trim().max(4000).optional(),
})

export const persistedGuideSchema = z.object({
  ownerId: z.string().trim().min(1).max(128),
  objectName: z.string().trim().max(160).optional(),
  status: z.enum(GUIDE_STATUSES),
  analysis: guideAnalysisSchema.optional(),
  steps: z.array(guideStepSchema).max(40).optional(),
  parts: z.array(guidePartSchema).max(80).optional(),
  safetyNotes: z.array(z.string().max(400)).max(20).optional(),
})
