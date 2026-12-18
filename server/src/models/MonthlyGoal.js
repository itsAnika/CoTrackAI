import mongoose from 'mongoose'

export const GOAL_TYPES = ['percent', 'kg_cap']

/*
 * Collection: monthly_goals — one reduction goal per user per month.
 * - percent: cut this month's emissions by goalValue % compared with last month (baselineKg).
 * - kg_cap:  keep this month's emissions under goalValue kg CO2e.
 * baselineKg is last month's total, saved when the goal is set (so the target doesn't move later).
 */
const monthlyGoalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    month: { type: String, required: true, match: /^\d{4}-\d{2}$/ }, // "YYYY-MM"
    goalType: { type: String, required: true, enum: GOAL_TYPES },
    goalValue: { type: Number, required: true, min: 0 },
    baselineKg: { type: Number, required: true, min: 0, default: 0 },
  },
  { collection: 'monthly_goals', timestamps: true },
)

monthlyGoalSchema.index({ user: 1, month: 1 }, { unique: true })

export const MonthlyGoal = mongoose.model('MonthlyGoal', monthlyGoalSchema)
