import mongoose from 'mongoose'

/*
 * Collection: recommendations — ranked "switch to a lower-emission option" tips (Task 06).
 * saving = quantity × (old factor − new factor), using the user's quantity of the last 30 days.
 * One document per user per tip (key, e.g. "transport.car>transport.bus").
 * status: open tips are ranked by saving (1 = biggest). "completed" is set later by
 * PATCH /api/recommendations/:id (Anika's Task 08); completed tips keep their status.
 */
const recommendationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    key: { type: String, required: true }, // "<from factor key>><to factor key>"
    category: { type: String, required: true, enum: ['transport', 'electricity', 'food'] },
    fromActivity: { type: String, required: true },
    toActivity: { type: String, required: true },
    title: { type: String, required: true },
    detail: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0 }, // km | kWh | meals in the last 30 days
    unit: { type: String, required: true },
    oldFactor: { type: Number, required: true, min: 0 },
    newFactor: { type: Number, required: true, min: 0 },
    estSavingKg: { type: Number, required: true, min: 0 },
    rank: { type: Number, default: null }, // 1 = biggest saving among open tips; null when completed
    status: { type: String, enum: ['open', 'completed'], default: 'open' },
    completedAt: { type: Date, default: null },
  },
  { collection: 'recommendations', timestamps: true },
)

recommendationSchema.index({ user: 1, key: 1 }, { unique: true })
recommendationSchema.index({ user: 1, status: 1, rank: 1 })

export const Recommendation = mongoose.model('Recommendation', recommendationSchema)
