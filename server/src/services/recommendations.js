import mongoose from 'mongoose'
import { Recommendation } from '../models/Recommendation.js'
import { notFound } from '../utils/http.js'
import { oneOf } from '../utils/validate.js'
import { round } from './calculation.js'

const toPublic = (r) => ({
  id: r._id.toString(), rank: r.rank, key: r.key, title: r.title, detail: r.detail, category: r.category,
  fromActivity: r.fromActivity, toActivity: r.toActivity, quantity: r.quantity, unit: r.unit,
  oldFactor: r.oldFactor, newFactor: r.newFactor, estSavingKg: r.estSavingKg, status: r.status,
  completedAt: r.completedAt ? r.completedAt.toISOString() : null,
})

/*
 * Rank the user's open tips again (1 = biggest saving) and total the saving of the completed ones.
 * The same order as Alfi's insights service: biggest estSavingKg first, then by key.
 */
export async function rankRecommendations(uid) {
  const all = await Recommendation.find({ user: uid })
  const open = all.filter((r) => r.status === 'open').sort((a, b) => b.estSavingKg - a.estSavingKg || a.key.localeCompare(b.key))
  const completed = all.filter((r) => r.status === 'completed')

  // Every write is filtered by _id AND user, so it can only touch this user's tips.
  const ops = open
    .map((r, i) => ({ r, rank: i + 1 }))
    .filter(({ r, rank }) => r.rank !== rank)
    .map(({ r, rank }) => ({ updateOne: { filter: { _id: r._id, user: uid }, update: { $set: { rank } } } }))
  if (ops.length) await Recommendation.bulkWrite(ops)
  open.forEach((r, i) => { r.rank = i + 1 })

  return {
    recommendations: open.map(toPublic),
    stats: {
      open: open.length,
      completed: completed.length,
      savedKg: round(completed.reduce((s, r) => s + r.estSavingKg, 0), 2),
    },
  }
}

/*
 * PATCH /api/recommendations/:id — body { status: "completed" } (Task 08).
 * Marks the tip as done (it leaves the ranked list), re-ranks the rest and returns the total saved.
 * Marking an already completed tip again changes nothing.
 */
export async function completeRecommendation(userId, id, body) {
  oneOf(body?.status, 'status', ['completed'])
  if (!mongoose.isValidObjectId(id)) throw notFound('RECOMMENDATION_NOT_FOUND')
  const uid = new mongoose.Types.ObjectId(userId)

  const rec = await Recommendation.findOne({ _id: id, user: uid })
  if (!rec) throw notFound('RECOMMENDATION_NOT_FOUND')
  if (rec.status !== 'completed') {
    rec.set({ status: 'completed', completedAt: new Date(), rank: null })
    await rec.save()
  }

  const ranked = await rankRecommendations(uid)
  return { recommendation: toPublic(rec), ...ranked }
}
