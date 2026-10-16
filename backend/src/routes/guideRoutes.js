import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { deleteGuide, exportGuide, getGuide, getGuideAsset, listGuides } from '../controllers/guideController.js'

export const guideRouter = Router()

guideRouter.get('/', requireAuth, listGuides)
guideRouter.get('/:id/export', requireAuth, exportGuide)
guideRouter.get('/:id/assets/:asset', getGuideAsset)
guideRouter.get('/:id', requireAuth, getGuide)
guideRouter.delete('/:id', requireAuth, deleteGuide)
