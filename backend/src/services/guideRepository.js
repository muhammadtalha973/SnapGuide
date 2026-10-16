import mongoose from 'mongoose'
import { isDbConnected } from '../config/db.js'
import { Guide } from '../models/Guide.js'

const memory = new Map()

function asRecord(doc) {
  if (!doc) return null
  const raw = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc }
  const id = String(raw._id || raw.id)
  return { ...raw, id }
}

export function resetGuideMemory() {
  memory.clear()
}

export async function createGuide(fields) {
  if (isDbConnected()) {
    const doc = await Guide.create(fields)
    return asRecord(doc)
  }

  const id = String(fields._id || new mongoose.Types.ObjectId())
  const record = {
    ...fields,
    _id: id,
    id,
    createdAt: fields.createdAt || new Date(),
    updatedAt: fields.updatedAt || new Date(),
  }
  memory.set(id, record)
  return asRecord(record)
}

export async function findGuideById(id) {
  if (!id || !/^[a-f0-9]{24}$/i.test(String(id))) return null

  if (isDbConnected()) {
    const doc = await Guide.findById(id)
    return asRecord(doc)
  }

  return asRecord(memory.get(String(id)) || null)
}

export async function deleteGuideById(id) {
  if (isDbConnected()) {
    await Guide.deleteOne({ _id: id })
    return
  }
  memory.delete(String(id))
}

export async function transferOwnerGuides(fromOwnerId, toOwnerId) {
  if (!fromOwnerId || !toOwnerId || fromOwnerId === toOwnerId) return

  if (isDbConnected()) {
    await Guide.updateMany({ ownerId: fromOwnerId }, { $set: { ownerId: toOwnerId } })
    return
  }

  for (const guide of memory.values()) {
    if (guide.ownerId === fromOwnerId) {
      guide.ownerId = toOwnerId
      guide.updatedAt = new Date()
    }
  }
}

export async function countCompletedGuides(ownerId) {
  if (!ownerId) return 0

  if (isDbConnected()) {
    return Guide.countDocuments({ ownerId, status: 'completed' })
  }

  return [...memory.values()].filter((guide) => guide.ownerId === ownerId && guide.status === 'completed').length
}

export async function findGuidesByOwner(ownerId, { limit = 40, now = new Date() } = {}) {
  if (!ownerId) return []

  if (isDbConnected()) {
    const docs = await Guide.find({
      ownerId,
      status: 'completed',
      expiresAt: { $gt: now },
    })
      .sort({ createdAt: -1 })
      .limit(limit)
    return docs.map(asRecord)
  }

  return [...memory.values()]
    .filter(
      (guide) =>
        guide.ownerId === ownerId &&
        guide.status === 'completed' &&
        (!guide.expiresAt || new Date(guide.expiresAt) > now),
    )
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, limit)
    .map(asRecord)
}

export async function findExpiredGuides(now = new Date()) {
  if (isDbConnected()) {
    const docs = await Guide.find({ expiresAt: { $lte: now } }).limit(100)
    return docs.map(asRecord)
  }
  return [...memory.values()].filter((guide) => guide.expiresAt && new Date(guide.expiresAt) <= now).map(asRecord)
}
