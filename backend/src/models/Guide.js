import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { GUIDE_MIME_TYPES, GUIDE_STATUSES } from './constants.js'

const stringList = ({ maxItems = 20, maxLength = 400 } = {}) => ({
  type: [String],
  default: [],
  validate: {
    validator(value) {
      return (
        Array.isArray(value) &&
        value.length <= maxItems &&
        value.every((item) => typeof item === 'string' && item.length <= maxLength)
      )
    },
    message: 'List contains too many or oversized values.',
  },
})

const analysisSchema = new mongoose.Schema(
  {
    objectCategory: { type: String, trim: true, maxlength: 120 },
    evidenceSufficient: { type: Boolean, default: false },
    needsMoreInformation: { type: Boolean, default: false },
    visibleComponentCount: { type: Number, min: 0, max: 500 },
    uncertaintyNotes: stringList({ maxItems: 20, maxLength: 400 }),
    summary: { type: String, trim: true, maxlength: 4000 },
  },
  { _id: false },
)

const partSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    quantity: { type: Number, required: true, min: 1, max: 999, default: 1 },
  },
  { _id: false },
)

const stepSchema = new mongoose.Schema(
  {
    number: { type: Number, required: true, min: 1, max: 40 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    instruction: { type: String, required: true, trim: true, maxlength: 2000 },
    illustrationKey: { type: String, trim: true, maxlength: 512 },
    warnings: stringList({ maxItems: 10, maxLength: 400 }),
    evidenceSummary: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: false },
)

const guideSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, trim: true, maxlength: 128, index: true },
    objectName: { type: String, trim: true, maxlength: 160 },
    status: {
      type: String,
      required: true,
      enum: GUIDE_STATUSES,
      default: 'queued',
      index: true,
    },
    analysis: { type: analysisSchema, default: () => ({}) },
    steps: { type: [stepSchema], default: [] },
    parts: { type: [partSchema], default: [] },
    safetyNotes: stringList({ maxItems: 20, maxLength: 400 }),
    originalImageKey: { type: String, trim: true, maxlength: 512 },
    assembledImageKey: { type: String, trim: true, maxlength: 512 },
    guideImageKey: { type: String, trim: true, maxlength: 512 },
    stepImageKeys: stringList({ maxItems: 40, maxLength: 512 }),
    mimeType: { type: String, enum: GUIDE_MIME_TYPES, default: 'image/png' },
    clarificationMessage: { type: String, trim: true, maxlength: 2000 },
    failureCode: { type: String, trim: true, maxlength: 64 },
    expiresAt: { type: Date },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

guideSchema.index({ ownerId: 1, createdAt: -1 })
guideSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

guideSchema.pre('validate', function setExpiration() {
  if (!this.expiresAt) {
    this.expiresAt = new Date(Date.now() + env.GUIDE_RETENTION_HOURS * 60 * 60 * 1000)
  }
})

export const Guide = mongoose.models.Guide || mongoose.model('Guide', guideSchema)
