import mongoose from 'mongoose'

const generationUsageSchema = new mongoose.Schema(
  {
    ownerId: { type: String, required: true, trim: true, maxlength: 128 },
    period: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    successfulGenerations: { type: Number, required: true, min: 0, default: 0 },
    failedGenerations: { type: Number, required: true, min: 0, default: 0 },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
    versionKey: false,
  },
)

generationUsageSchema.index({ ownerId: 1, period: 1 }, { unique: true })

export const GenerationUsage =
  mongoose.models.GenerationUsage || mongoose.model('GenerationUsage', generationUsageSchema)
