import mongoose from 'mongoose'
import { isDbConnected } from '../config/db.js'
import { evaluateAssemblyPlan, toPublicPlan } from '../services/assemblyPlanService.js'
import { deleteGuideAndFiles } from '../services/cleanupService.js'
import { composeGuide } from '../services/guideCompositionService.js'
import { assetKey, loadAuthorizedGuide, loadGuideForAsset } from '../services/guideAccessService.js'
import { createGuide, findGuidesByOwner } from '../services/guideRepository.js'
import { exportGuidePdf, exportGuidePng } from '../services/exportService.js'
import { generateStepIllustrations } from '../services/imageGenerationService.js'
import { getObject, putObject } from '../services/storageService.js'
import { assertGenerationAllowed, incrementUsage, getQuotaForUser } from '../services/usageService.js'
import { canUsePdf } from '../services/planService.js'
import { analyzeImage } from '../services/visionService.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { logger } from '../utils/logger.js'
import { ownerIdFromRequest, readOwnerId } from '../utils/owner.js'
import { signAssetPath, verifyAssetSignature } from '../utils/signedUrl.js'

function analysisFields(analysis, publicPlan, extra = {}) {
  return {
    objectName: analysis.objectName,
    analysis: {
      objectCategory: analysis.objectCategory,
      evidenceSufficient: analysis.evidenceSufficient,
      needsMoreInformation: analysis.needsMoreInformation,
      visibleComponentCount: analysis.visibleComponents.length,
      uncertaintyNotes: analysis.uncertainties,
      summary: analysis.clarificationMessage || analysis.objectCategory,
    },
    steps: publicPlan.steps.map((step) => ({
      number: step.number,
      title: step.title,
      instruction: step.instruction,
      warnings: step.warnings,
      evidenceSummary: step.evidenceSummary,
    })),
    parts: publicPlan.parts
      .filter((part) => part.quantity >= 1)
      .map((part) => ({ name: part.name, quantity: part.quantity })),
    safetyNotes: publicPlan.safetyNotes,
    clarificationMessage: analysis.clarificationMessage,
    ...extra,
  }
}

function publicGuide(guide, { includeOwner = false } = {}) {
  const payload = {
    success: true,
    guideId: guide.id,
    status: guide.status,
    objectName: guide.objectName,
    mimeType: guide.mimeType,
    steps: (guide.steps || []).map((step, index) => ({
      number: step.number,
      title: step.title,
      instruction: step.instruction,
      warnings: step.warnings,
      evidenceSummary: step.evidenceSummary,
      imageUrl: guide.stepImageKeys?.[index] ? signAssetPath(guide.id, `step-${index + 1}.png`) : undefined,
    })),
    parts: guide.parts || [],
    safetyNotes: guide.safetyNotes || [],
    uncertainties: guide.analysis?.uncertaintyNotes || [],
    partsImageUrl: guide.originalImageKey ? signAssetPath(guide.id, 'original.png') : undefined,
    assembledImageUrl: guide.assembledImageKey ? signAssetPath(guide.id, 'assembled.png') : undefined,
    guideImageUrl: guide.guideImageKey ? signAssetPath(guide.id, 'guide.png') : undefined,
    expiresAt: guide.expiresAt,
  }
  if (includeOwner) payload.ownerId = guide.ownerId
  return payload
}

async function storeGuideAssets(guideId, { parts, assembled, composed, illustrations }) {
  const prefix = `guides/${guideId}`
  const originalImageKey = `${prefix}/original.png`
  const assembledImageKey = `${prefix}/assembled.png`
  const guideImageKey = `${prefix}/guide.png`
  const stepImageKeys = []

  await putObject({ key: originalImageKey, body: parts.buffer, contentType: parts.mimeType || 'image/png' })
  await putObject({
    key: assembledImageKey,
    body: assembled.buffer,
    contentType: assembled.mimeType || 'image/png',
  })
  await putObject({ key: guideImageKey, body: composed.buffer, contentType: 'image/png' })

  for (const illustration of illustrations) {
    const key = `${prefix}/step-${illustration.number}.png`
    await putObject({ key, body: illustration.buffer, contentType: 'image/png' })
    stepImageKeys.push(key)
  }

  return { originalImageKey, assembledImageKey, guideImageKey, stepImageKeys }
}

export const generateGuide = asyncHandler(async (req, res) => {
  const ownerId = ownerIdFromRequest(req)
  await assertGenerationAllowed(ownerId, req.user)
  const analysis = await analyzeImage(req.validatedPartsImage, req.validatedAssembledImage)
  const decision = evaluateAssemblyPlan(analysis)
  const publicPlan = toPublicPlan(analysis)

  if (!decision.ok) {
    await createGuide({
      ownerId,
      status: decision.status,
      failureCode: decision.code,
      ...analysisFields(analysis, publicPlan),
    })
    throw new AppError(decision.message, {
      statusCode: decision.statusCode,
      code: decision.code,
      retryable: decision.retryable,
      details: { missingInformation: analysis.uncertainties },
    })
  }

  let illustrations
  let composed
  try {
    illustrations = await generateStepIllustrations({
      partsImage: req.validatedPartsImage,
      assembledImage: req.validatedAssembledImage,
      analysis,
      steps: publicPlan.steps,
    })
    composed = await composeGuide({
      objectName: publicPlan.objectName,
      steps: publicPlan.steps,
      parts: publicPlan.parts,
      safetyNotes: publicPlan.safetyNotes,
      illustrations,
    })
  } catch (error) {
    await createGuide({
      ownerId,
      status: 'failed',
      failureCode: error.code || 'IMAGE_GENERATION_FAILURE',
      ...analysisFields(analysis, publicPlan),
    })
    throw error
  }

  const guideId = new mongoose.Types.ObjectId()
  let keys
  try {
    keys = await storeGuideAssets(String(guideId), {
      parts: req.validatedPartsImage,
      assembled: req.validatedAssembledImage,
      composed,
      illustrations,
    })
  } catch (error) {
    logger.error({ err: { name: error.name, message: error.message } }, 'Failed to store guide assets')
    throw new AppError('The guide files could not be stored.', {
      statusCode: 502,
      code: 'STORAGE_FAILURE',
      retryable: true,
    })
  }

  const saved = await createGuide({
    _id: guideId,
    ownerId,
    status: 'completed',
    mimeType: composed.mimeType,
    ...analysisFields(analysis, publicPlan, {
      steps: publicPlan.steps.map((step, index) => ({
        ...step,
        illustrationKey: keys.stepImageKeys[index],
      })),
    }),
    originalImageKey: keys.originalImageKey,
    assembledImageKey: keys.assembledImageKey,
    guideImageKey: keys.guideImageKey,
    stepImageKeys: keys.stepImageKeys,
  })

  if (isDbConnected()) {
    await incrementUsage(ownerId, { success: true })
  }

  const quota = await getQuotaForUser(ownerId, req.user)
  res.status(200).json({
    ...publicGuide(saved, { includeOwner: true }),
    ...quota,
    message:
      'Illustrated steps were composed from the photo and a validated plan. Treat the drawings as a draft and confirm them against the manufacturer’s instructions.',
  })
})

export const listGuides = asyncHandler(async (req, res) => {
  const ownerId = readOwnerId(req)
  const guides = await findGuidesByOwner(ownerId)
  const quota = await getQuotaForUser(ownerId, req.user)
  res.status(200).json({
    success: true,
    ...quota,
    guides: guides.map((guide) => ({
      guideId: guide.id,
      objectName: guide.objectName || 'Assembly',
      status: guide.status,
      stepCount: Array.isArray(guide.steps) ? guide.steps.length : 0,
      createdAt: guide.createdAt,
      expiresAt: guide.expiresAt,
      thumbnailUrl: (() => {
        if (guide.originalImageKey) return signAssetPath(guide.id, 'original.png')
        const stepCount = Array.isArray(guide.stepImageKeys) ? guide.stepImageKeys.length : 0
        if (stepCount > 0) return signAssetPath(guide.id, `step-${stepCount}.png`)
        if (guide.guideImageKey) return signAssetPath(guide.id, 'guide.png')
        return undefined
      })(),
    })),
  })
})

export const getGuide = asyncHandler(async (req, res) => {
  const guide = await loadAuthorizedGuide(req.params.id, readOwnerId(req))
  res.status(200).json(publicGuide(guide))
})

export const exportGuide = asyncHandler(async (req, res) => {
  const format = String(req.query.format || 'png').toLowerCase()
  if (format !== 'png' && format !== 'pdf') {
    throw new AppError('Export format must be png or pdf.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      retryable: false,
    })
  }

  if (format === 'pdf' && !canUsePdf(req.user)) {
    throw new AppError('PDF export is included on Standard and Premium.', {
      statusCode: 403,
      code: 'PLAN_LIMIT',
      retryable: false,
    })
  }

  const guide = await loadAuthorizedGuide(req.params.id, readOwnerId(req))
  if (guide.status !== 'completed') {
    throw new AppError('This guide is not ready to export.', {
      statusCode: 409,
      code: 'EXPORT_FAILURE',
      retryable: true,
    })
  }

  const exported = format === 'pdf' ? await exportGuidePdf(guide) : await exportGuidePng(guide)
  res.setHeader('Content-Type', exported.mimeType)
  res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`)
  res.status(200).send(exported.buffer)
})

export const getGuideAsset = asyncHandler(async (req, res) => {
  const { id, asset } = req.params
  verifyAssetSignature(id, asset, req.query.exp, req.query.sig)
  const guide = await loadGuideForAsset(id)
  const key = assetKey(guide, asset)
  if (!key) {
    throw new AppError('The requested file was not found.', {
      statusCode: 404,
      code: 'NOT_FOUND',
      retryable: false,
    })
  }

  const buffer = await getObject(key)
  res.setHeader('Content-Type', 'image/png')
  res.setHeader('Cache-Control', 'private, max-age=60')
  res.status(200).send(buffer)
})

export const deleteGuide = asyncHandler(async (req, res) => {
  const guide = await loadAuthorizedGuide(req.params.id, readOwnerId(req))
  await deleteGuideAndFiles(guide)
  res.status(200).json({ success: true, deleted: true, guideId: guide.id })
})
