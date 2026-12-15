import mongoose from 'mongoose'

/* Collection: carbon_summaries — per-user monthly totals, kept up to date whenever activities change. */
const carbonSummarySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    period: { type: String, enum: ['month'], default: 'month' },
    periodKey: { type: String, required: true }, // "2026-11"
    periodStart: { type: Date, required: true },
    totalKg: { type: Number, default: 0 },
    byCategory: {
      transport: { type: Number, default: 0 },
      electricity: { type: Number, default: 0 },
      food: { type: Number, default: 0 },
    },
    activityCount: { type: Number, default: 0 },
  },
  { collection: 'carbon_summaries', timestamps: true },
)

carbonSummarySchema.index({ userId: 1, period: 1, periodKey: 1 }, { unique: true })

export const CarbonSummary = mongoose.model('CarbonSummary', carbonSummarySchema)
