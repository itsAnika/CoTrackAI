import mongoose from 'mongoose'

/*
 * Collection: anomalies — weekly spikes found by the spike rule (Task 06).
 * Rule: a category's latest week is a spike when it is above the highest of that user's mean + 2 × standard deviation,
 * 1.2 × mean and mean + 1 kg of the previous weeks, with at least 4 previous weeks of data.
 * The collection is a history log: one document per spike, updated while the same spike is still in the latest week.
 */
const anomalySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, required: true, enum: ['transport', 'electricity', 'food'] },
    weekStart: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // the 7-day week the spike was seen in
    weekEnd: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    observedKg: { type: Number, required: true, min: 0 }, // that week's total for the category
    expectedKg: { type: Number, required: true, min: 0 }, // the user's usual week (mean of the previous weeks)
    stdKg: { type: Number, required: true, min: 0 },
    thresholdKg: { type: Number, required: true, min: 0 }, // the bar: max(mean + 2 × std, 1.2 × mean, mean + 1 kg)
    weeksOfHistory: { type: Number, required: true, min: 4 },
    mainActivity: { type: String, default: null }, // biggest activity type in that week, e.g. "car"
    explanation: { type: String, required: true }, // one sentence for the user
  },
  { collection: 'anomalies', timestamps: true },
)

anomalySchema.index({ user: 1, category: 1, weekStart: -1 })

export const Anomaly = mongoose.model('Anomaly', anomalySchema)
