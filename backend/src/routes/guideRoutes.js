import { Router } from 'express'
import { deleteGuide, exportGuide, getGuide, getGuideAsset } from '../controllers/guideController.js'

export const guideRouter = Router()

guideRouter.get('/:id/export', exportGuide)
guideRouter.get('/:id/assets/:asset', getGuideAsset)
guideRouter.get('/:id', getGuide)
guideRouter.delete('/:id', deleteGuide)
