import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160, unique: true },
    passwordHash: { type: String, required: true, maxlength: 256 },
    plan: { type: String, enum: ['free', 'standard', 'premium'], default: 'free' },
    planExpiresAt: { type: Date, default: null },
    paddleCustomerId: { type: String, default: '', maxlength: 128 },
    paddleSubscriptionId: { type: String, default: '', maxlength: 128 },
    paddlePriceId: { type: String, default: '', maxlength: 128 },
    paddleEnv: { type: String, enum: ['sandbox', 'production'], default: undefined },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

export const User = mongoose.models.User || mongoose.model('User', userSchema)
