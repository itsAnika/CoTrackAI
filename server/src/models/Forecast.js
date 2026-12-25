import mongoose from 'mongoose'

/*
 * Collection: forecasts — the next-week forecast for one user (Task 06).
 * One document per user per target week; it is updated when the user's weekly totals change.
 * predictedKg comes from the ML service (Task 05). When the service is asleep or fails, the
 * forecast falls back to the baseline (last week's total) and fallback is true.
 */
const forecastSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetWeekStart: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // first day of the forecast week
    predictedKg: { type: Number, required: true, min: 0 },
    baselineKg: { type: Number, required: true, min: 0 }, // last week's total
    modelVersion: { type: String, required: true }, // e.g. rf-delta-1.0+…, baseline-last-week, or fallback-last-week
    fallback: { type: Boolean, default: false }, // true = ML service unavailable, baseline used instead
    reason: { type: String, default: null }, // why the fallback was used (ML_NOT_CONFIGURED, ML_TIMEOUT, ML_ERROR)
    weeksUsed: { type: Number, required: true, min: 0 }, // weeks of history sent to the model
    inputHash: { type: String, required: true }, // fingerprint of the weekly totals, to reuse the forecast when nothing changed
  },
  { collection: 'forecasts', timestamps: true },
)

forecastSchema.index({ user: 1, targetWeekStart: 1 }, { unique: true })

export const Forecast = mongoose.model('Forecast', forecastSchema)
